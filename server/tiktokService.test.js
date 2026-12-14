import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import { describe, it } from 'node:test';
import { InvalidResponseCompositeError, InvalidUniqueIdError, SignatureRateLimitError, UserOfflineError } from 'tiktok-live-connector';
import { ALERT_CODES, CONNECTION } from '../shared/events.js';
import { classifyError, FAILURE, TikTokService } from './tiktokService.js';

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/** Koneksi palsu: `outcomes` dipakai satu per connect() (Error = gagal, lainnya = berhasil). */
function fakeFactory(outcomes) {
  const made = [];
  const createConnection = () => {
    const connection = new EventEmitter();
    connection.disconnected = false;
    connection.connect = async () => {
      const outcome = outcomes.shift();
      if (outcome instanceof Error) throw outcome;
      return { roomId: 'r1' };
    };
    connection.disconnect = async () => {
      connection.disconnected = true;
    };
    made.push(connection);
    return connection;
  };
  return { createConnection, made };
}

function setup(outcomes, options = {}) {
  const { createConnection, made } = fakeFactory(outcomes);
  const log = { events: [], statuses: [], alerts: [] };
  const service = new TikTokService({
    onEvent: (event) => log.events.push(event),
    onStatus: (status) => log.statuses.push(status),
    onAlert: (alert) => log.alerts.push(alert),
    createConnection,
    retryDelaysMs: [5, 10, 20],
    log: () => {},
    ...options,
  });
  return { service, made, ...log };
}

const user = { id: '1', displayId: 'budi', avatarThumb: { urlList: [] } };

describe('classifyError', () => {
  it('membedakan akun tidak live, username salah, dan rate limit', () => {
    assert.equal(classifyError(new UserOfflineError('x')), FAILURE.OFFLINE);
    assert.equal(classifyError(new InvalidUniqueIdError('x')), FAILURE.INVALID_USERNAME);
    assert.equal(classifyError(Object.create(InvalidResponseCompositeError.prototype)), FAILURE.INVALID_USERNAME);
    const limited = Object.create(SignatureRateLimitError.prototype);
    assert.equal(classifyError(limited), FAILURE.RATE_LIMIT);
    assert.equal(classifyError(new Error('HTTP 429 Too Many Requests')), FAILURE.RATE_LIMIT);
    assert.equal(classifyError(new Error('boom')), FAILURE.UNKNOWN);
  });

  it('membaca penyebab yang terbungkus', () => {
    assert.equal(classifyError(new Error('gagal', { cause: new UserOfflineError('x') })), FAILURE.OFFLINE);
  });
});

describe('TikTokService', () => {
  it('connect berhasil: status connecting lalu connected, event dinormalisasi', async () => {
    const { service, made, events, statuses } = setup([{}]);
    await service.connect('@budi');
    assert.deepEqual(statuses, [CONNECTION.CONNECTING, CONNECTION.CONNECTED]);

    made[0].emit('chat', { user, content: '2', common: { msgId: 'm1' } });
    made[0].emit('gift', { user, gift: { type: 1, diamondCount: 1 }, repeatCount: 5, repeatEnd: 0, common: { msgId: 'm2' } });
    made[0].emit('gift', { user, gift: { type: 1, diamondCount: 1 }, repeatCount: 5, repeatEnd: 1, common: { msgId: 'm3' } });
    made[0].emit('like', { user, count: 3, common: { msgId: 'm4' } });
    made[0].emit('follow', { user, common: { msgId: 'm5' } });
    made[0].emit('share', { user, common: { msgId: 'm6' } });
    await service.disconnect();

    assert.deepEqual(events.map((event) => [event.type, event.value]), [
      ['comment', '2'],
      ['gift', 5], // combo hanya dihitung saat selesai
      ['like', 3],
      ['follow', null],
      ['share', null],
    ]);
  });

  it('pesan dengan msgId yang sama hanya diproses sekali', async () => {
    const { service, made, events } = setup([{}]);
    await service.connect('budi');
    const message = { user, content: '1', common: { msgId: 'dup' } };
    made[0].emit('chat', message);
    made[0].emit('chat', message);
    await service.disconnect();
    assert.equal(events.length, 1);
  });

  it('username kosong ditolak dengan alert, tanpa membuat koneksi', async () => {
    const { service, made, alerts, statuses } = setup([]);
    await service.connect('  ');
    assert.equal(made.length, 0);
    assert.equal(alerts[0].code, ALERT_CODES.ERROR);
    assert.deepEqual(statuses, []);
  });

  it('akun tidak live saat pertama menyambung: alert error, tidak dicoba ulang', async () => {
    const { service, made, alerts, statuses } = setup([new UserOfflineError('offline')]);
    await service.connect('budi');
    await sleep(40);
    assert.equal(made.length, 1);
    assert.equal(alerts.length, 1);
    assert.equal(alerts[0].code, ALERT_CODES.ERROR);
    assert.match(alerts[0].message, /tidak sedang live/);
    assert.equal(statuses.at(-1), CONNECTION.DISCONNECTED);
  });

  it('username salah memberi pesan sendiri dan tidak dicoba ulang', async () => {
    const { service, made, alerts } = setup([new InvalidUniqueIdError('salah')]);
    await service.connect('budi');
    await sleep(40);
    assert.equal(made.length, 1);
    assert.match(alerts[0].message, /tidak ditemukan/);
  });

  it('rate limit dicoba ulang dengan jeda bertahap lalu pulih', async () => {
    const limited = Object.assign(Object.create(SignatureRateLimitError.prototype), { message: 'limit' });
    const { service, made, alerts, statuses } = setup([limited, limited, {}]);
    await service.connect('budi');
    assert.equal(statuses.at(-1), CONNECTION.RECONNECTING);
    await sleep(80);
    assert.equal(made.length, 3);
    assert.equal(statuses.at(-1), CONNECTION.CONNECTED);
    assert.match(alerts[0].message, /rate limit/);
    assert.equal(alerts.length, 1); // pesan sama berturut-turut tidak diulang
    await service.disconnect();
  });

  it('jeda mengikuti urutan dan berhenti naik di batas maksimal', async () => {
    const delays = [];
    const log = (message) => {
      const match = /coba lagi dalam (\d+) ms/.exec(message);
      if (match) delays.push(Number(match[1]));
    };
    const fail = new Error('jaringan');
    const { service } = setup([fail, fail, fail, fail, fail, {}], { retryDelaysMs: [2, 3, 4], log });
    await service.connect('budi');
    await sleep(80);
    await service.disconnect();
    assert.deepEqual(delays, [2, 3, 4, 4, 4]);
  });

  it('terputus saat sedang tersambung: alert disconnect lalu reconnect otomatis', async () => {
    const { service, made, alerts, statuses } = setup([{}, {}]);
    await service.connect('budi');
    made[0].emit('disconnected', { code: 1006 });
    assert.equal(statuses.at(-1), CONNECTION.RECONNECTING);
    assert.equal(alerts[0].code, ALERT_CODES.DISCONNECT);
    assert.equal(made[0].disconnected, true);
    await sleep(30);
    assert.equal(made.length, 2);
    assert.equal(statuses.at(-1), CONNECTION.CONNECTED);
    await service.disconnect();
  });

  it('event dari koneksi lama diabaikan setelah reconnect', async () => {
    const { service, made, events } = setup([{}, {}]);
    await service.connect('budi');
    made[0].emit('disconnected', {});
    await sleep(30);
    made[0].emit('chat', { user, content: '1' });
    made[1].emit('chat', { user, content: '2' });
    await service.disconnect();
    assert.deepEqual(events.map((event) => event.value), ['2']);
  });

  it('disconnect oleh operator membatalkan reconnect yang tertunda', async () => {
    const { service, made, statuses } = setup([new Error('jaringan'), {}]);
    await service.connect('budi');
    await service.disconnect();
    await sleep(40);
    assert.equal(made.length, 1);
    assert.equal(statuses.at(-1), CONNECTION.DISCONNECTED);
  });
});
