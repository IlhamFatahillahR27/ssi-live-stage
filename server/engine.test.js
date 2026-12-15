import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { after, before, describe, it } from 'node:test';
import { Server } from 'socket.io';
import { io as connect } from 'socket.io-client';
import { EVENTS, ROLES } from '../shared/events.js';
import { Engine } from './engine.js';
import { createBroadcaster, registerSockets } from './sockets.js';

const tiktokEvent = (overrides) => ({
  type: 'comment',
  userId: 'tt-1',
  username: 'budi_01',
  avatarUrl: 'https://cdn.example/budi.jpg',
  value: '1',
  ...overrides,
});

/** TikTokService palsu: mencatat panggilan dan menyimpan callback engine. */
function fakeTikTok() {
  const fake = { calls: [], status: 'disconnected', callbacks: null };
  fake.create = (callbacks) => {
    fake.callbacks = callbacks;
    return {
      get status() {
        return fake.status;
      },
      connect: async (username) => {
        fake.calls.push(['connect', username]);
        if (!username) return;
        fake.status = 'connected';
        callbacks.onStatus('connected');
      },
      disconnect: async () => {
        fake.calls.push(['disconnect']);
        fake.status = 'disconnected';
        callbacks.onStatus('disconnected');
      },
    };
  };
  return fake;
}

describe('Engine', () => {
  it('komentar angka menu memasukkan user ke antrean, teks lain diabaikan', () => {
    const effects = [];
    const engine = new Engine({ emitEffect: (effect) => effects.push(effect) });
    engine.handleEvent(tiktokEvent({ value: ' 2 ' })); // toleransi spasi
    engine.handleEvent(tiktokEvent({ userId: 'tt-2', value: 'halo' }));
    engine.handleEvent(tiktokEvent({ userId: 'tt-3', value: '4' }));
    engine.dispose();

    // 'halo' dan '4' bukan perintah menu: tidak masuk antrean, hanya jadi pejalan kaki.
    const joins = effects.filter((effect) => effect.type === 'join');
    assert.equal(joins.length, 1);
    assert.equal(joins[0].data.vehicle, 'mobil');
    assert.deepEqual(effects.filter((effect) => effect.type === 'chat_walker').map((effect) => effect.data.text), ['halo', '4']);
    assert.equal(engine.getState().lanes.regular.visible.length, 1);
  });

  it('username disaring sebelum masuk state dan effect', () => {
    const effects = [];
    const engine = new Engine({ emitEffect: (effect) => effects.push(effect) });
    engine.handleEvent(tiktokEvent({ username: '🔥namayangpanjangsekali🔥' }));
    engine.handleEvent(tiktokEvent({ userId: 'tt-2', username: 'anjing' }));
    const [first, second] = engine.getState().lanes.regular.visible;
    engine.dispose();

    assert.equal(first.username, 'namayangpanjang');
    assert.equal(effects[0].user.username, 'namayangpanjang');
    assert.equal(second.username, 'Penonton');
  });

  it('foto profil asli disimpan di server dan stage hanya menerima URL proxy', () => {
    const engine = new Engine();
    engine.handleEvent(tiktokEvent());
    engine.handleEvent(tiktokEvent({ userId: 'tt-2', avatarUrl: '' }));
    const [withAvatar, withoutAvatar] = engine.getState().lanes.regular.visible;
    engine.dispose();

    assert.equal(withAvatar.avatarUrl, '/api/avatar?u=tt-1');
    assert.equal(engine.avatarSources.get('tt-1'), 'https://cdn.example/budi.jpg');
    assert.equal(withoutAvatar.avatarUrl, '');
  });

  it('gift dari user yang sedang antre mentraktir yang di depannya (uji lewat simulate)', () => {
    const effects = [];
    const engine = new Engine({ emitEffect: (effect) => effects.push(effect) });
    for (const value of ['1', '2', '3']) engine.simulate({ kind: 'comment', value });
    const [, , third] = engine.getState().lanes.regular.visible;

    engine.simulate({ kind: 'gift', value: { coins: 30, userId: third.userId } });
    const state = engine.getState();
    engine.dispose();

    assert.deepEqual(effects.map((effect) => effect.type), ['join', 'join', 'join', 'spotlight', 'treat']);
    assert.equal(effects.at(-1).user.username, third.username);
    assert.equal(state.lanes.vvip.visible[0].userId, third.userId);
    assert.equal(state.lanes.regular.visible.length, 2);
    assert.ok(state.lanes.regular.visible.every((entry) => entry.paid));
  });

  it('simulasi menghasilkan penonton baru setiap kali sehingga tidak terkena anti-duplikat', () => {
    const engine = new Engine();
    for (let n = 0; n < 3; n += 1) engine.simulate({ kind: 'comment', value: '1' });
    const total = engine.getState().lanes.regular.visible.length;
    engine.dispose();
    assert.equal(total, 3);
  });

  it('follow dan share menjadi stage:effect tanpa mengubah antrean', () => {
    const effects = [];
    const engine = new Engine({ emitEffect: (effect) => effects.push(effect) });
    engine.simulate({ kind: 'follow' });
    engine.simulate({ kind: 'share' });
    engine.simulate({ kind: 'like', value: 100 });
    engine.dispose();

    assert.deepEqual(effects.map((effect) => effect.type), ['follow', 'share']);
    assert.equal(engine.getState().lanes.regular.visible.length, 0);
  });

  it('payload simulasi rusak diabaikan', () => {
    const engine = new Engine();
    for (const payload of [null, {}, { kind: 'gift' }, { kind: 'gift', value: { coins: -1 } }, { kind: 'nope' }]) {
      engine.simulate(payload);
    }
    engine.dispose();
    assert.equal(engine.queue.size, 0);
  });

  it('applySetup hanya menerima nilai yang valid', () => {
    const engine = new Engine();
    engine.applySetup({ username: '  @akun_uji ', theme: 'kampus', gateMode: 'operator' });
    assert.deepEqual(engine.getState().setup, { username: 'akun_uji', theme: 'kampus', gateMode: 'operator' });

    engine.applySetup({ username: 5, theme: 'luar-angkasa', gateMode: 'drive-thru' });
    assert.deepEqual(engine.getState().setup, { username: 'akun_uji', theme: 'kampus', gateMode: 'operator' });
    engine.dispose();
  });

  it('event TikTok: hanya komentar angka menu yang diproses dan dicatat ke log', () => {
    const logged = [];
    const effects = [];
    const engine = new Engine({
      emitEffect: (effect) => effects.push(effect),
      eventLog: { start() {}, stop() {}, write: (event) => logged.push(event) },
    });
    engine.handleTikTokEvent(tiktokEvent({ value: ' 1 ' }));
    engine.handleTikTokEvent(tiktokEvent({ userId: 'tt-2', value: 'halo semua' }));
    engine.handleTikTokEvent(tiktokEvent({ userId: 'tt-3', value: '1 2' }));
    engine.handleTikTokEvent(tiktokEvent({ userId: 'tt-4', type: 'like', value: 5 }));
    engine.dispose();

    assert.equal(effects.filter((effect) => effect.type === 'join').length, 1);
    assert.deepEqual(logged.map((event) => event.type), ['comment', 'like']);
  });

  it('status koneksi TikTok masuk ke state dan dipancarkan', async () => {
    const fake = fakeTikTok();
    const states = [];
    const engine = new Engine({ emitState: (state) => states.push(state.connection), createTikTok: fake.create });
    engine.applySetup({ username: 'akun_uji' });
    await engine.connectTikTok();
    assert.deepEqual(fake.calls, [['connect', 'akun_uji']]);
    assert.equal(engine.getState().connection, 'connected');
    await engine.disconnectTikTok();
    assert.equal(engine.getState().connection, 'disconnected');
    assert.ok(states.includes('connected'));
    engine.dispose();
  });

  it('alert dari service diteruskan, username kosong tidak membuka log', async () => {
    const fake = fakeTikTok();
    const alerts = [];
    const started = [];
    const engine = new Engine({
      emitAlert: (alert) => alerts.push(alert),
      createTikTok: fake.create,
      eventLog: { start: (name) => started.push(name), stop() {}, write() {} },
    });
    await engine.connectTikTok();
    assert.deepEqual(started, []);
    fake.callbacks.onAlert({ code: 'error', message: 'x' });
    assert.deepEqual(alerts, [{ code: 'error', message: 'x' }]);
    engine.dispose();
  });

  it('state sesuai kontrak bagian 5.2', () => {
    const engine = new Engine();
    const state = engine.getState();
    engine.dispose();
    assert.deepEqual(Object.keys(state).sort(), ['chatCooldownSec', 'chatTtsEnabled', 'connection', 'fever', 'lanes', 'muted', 'npcEnabled', 'setup', 'ttsEnabled']);
    assert.deepEqual(state.fever, { active: false, likes: 0, target: 500, endsAt: null });
    assert.equal(state.connection, 'disconnected');
  });
});

describe('Socket.io', () => {
  let httpServer;
  let io;
  let engine;
  let url;
  const tiktok = fakeTikTok();
  const sockets = [];

  const client = (role) => {
    const socket = connect(url, { auth: { role }, forceNew: true });
    sockets.push(socket);
    return socket;
  };
  const next = (socket, event) => new Promise((resolve) => socket.once(event, resolve));
  const collect = (socket, event) => {
    const received = [];
    socket.on(event, (payload) => received.push(payload));
    return received;
  };
  const settle = () => new Promise((resolve) => setTimeout(resolve, 250));

  before(async () => {
    httpServer = createServer();
    io = new Server(httpServer);
    engine = new Engine({ ...createBroadcaster(io), createTikTok: tiktok.create });
    registerSockets(io, engine);
    await new Promise((resolve) => httpServer.listen(0, '127.0.0.1', resolve));
    url = `http://127.0.0.1:${httpServer.address().port}`;
  });

  after(async () => {
    sockets.forEach((socket) => socket.disconnect());
    engine.dispose();
    await io.close();
  });

  it('client langsung menerima state:update saat tersambung', async () => {
    const stage = client(ROLES.STAGE);
    const state = await next(stage, EVENTS.STATE_UPDATE);
    assert.equal(state.setup.theme, 'ruko');
    assert.deepEqual(state.lanes.regular, { visible: [], waiting: 0 });
  });

  it('simulasi dari control sampai ke stage, dan state pulih setelah refresh', async () => {
    const stage = client(ROLES.STAGE);
    const control = client(ROLES.CONTROL);
    const states = collect(stage, EVENTS.STATE_UPDATE);
    const effects = collect(stage, EVENTS.STAGE_EFFECT);
    const controlStates = collect(control, EVENTS.STATE_UPDATE);
    const alerts = collect(stage, EVENTS.ALERT_OPERATOR);
    await next(stage, EVENTS.STATE_UPDATE);
    await next(control, EVENTS.STATE_UPDATE);

    control.emit(EVENTS.CONTROL_SIMULATE, { kind: 'comment', value: '3' });
    control.emit(EVENTS.CONTROL_SIMULATE, { kind: 'gift', value: { coins: 30 } });
    await settle();

    assert.deepEqual(effects.map((effect) => effect.type), ['join', 'spotlight']);
    assert.equal(effects[0].data.vehicle, 'bus');
    assert.ok(states.length >= 2);
    assert.ok(controlStates.length >= 2);
    assert.equal(alerts.length, 0);

    // Refresh = sambungan baru. State penuh harus langsung ada.
    stage.disconnect();
    const reloaded = client(ROLES.STAGE);
    const restored = await next(reloaded, EVENTS.STATE_UPDATE);
    assert.equal(restored.lanes.regular.visible.length, 1);
    assert.equal(restored.lanes.regular.visible[0].vehicle, 'bus');
    assert.equal(restored.lanes.vvip.visible.length, 1);
  });

  it('stage:effect tidak dikirim ke control, dan stage tidak boleh mengirim perintah', async () => {
    const stage = client(ROLES.STAGE);
    const control = client(ROLES.CONTROL);
    const controlEffects = collect(control, EVENTS.STAGE_EFFECT);
    await Promise.all([next(stage, EVENTS.STATE_UPDATE), next(control, EVENTS.STATE_UPDATE)]);
    const before = engine.queue.size;

    stage.emit(EVENTS.CONTROL_SIMULATE, { kind: 'comment', value: '1' });
    control.emit(EVENTS.CONTROL_SIMULATE, { kind: 'follow' });
    await settle();

    assert.equal(engine.queue.size, before);
    assert.equal(controlEffects.length, 0);
  });

  it('control:setup mengubah state untuk semua client', async () => {
    const stage = client(ROLES.STAGE);
    const control = client(ROLES.CONTROL);
    await Promise.all([next(stage, EVENTS.STATE_UPDATE), next(control, EVENTS.STATE_UPDATE)]);

    const updated = next(stage, EVENTS.STATE_UPDATE);
    control.emit(EVENTS.CONTROL_SETUP, { username: 'akun_uji', theme: 'rumah-sakit', gateMode: 'operator' });
    const state = await updated;
    assert.deepEqual(state.setup, { username: 'akun_uji', theme: 'rumah-sakit', gateMode: 'operator' });
  });

  it('control:connect dan disconnect diteruskan, alert hanya ke control', async () => {
    const stage = client(ROLES.STAGE);
    const control = client(ROLES.CONTROL);
    const stageAlerts = collect(stage, EVENTS.ALERT_OPERATOR);
    const controlAlerts = collect(control, EVENTS.ALERT_OPERATOR);
    await Promise.all([next(stage, EVENTS.STATE_UPDATE), next(control, EVENTS.STATE_UPDATE)]);

    control.emit(EVENTS.CONTROL_SETUP, { username: 'akun_uji' });
    await settle();
    const connected = new Promise((resolve) =>
      control.on(EVENTS.STATE_UPDATE, (state) => state.connection === 'connected' && resolve(state)),
    );
    control.emit(EVENTS.CONTROL_CONNECT);
    assert.equal((await connected).connection, 'connected');

    tiktok.callbacks.onAlert({ code: 'disconnect', message: 'putus' });
    await settle();
    assert.deepEqual(controlAlerts, [{ code: 'disconnect', message: 'putus' }]);
    assert.equal(stageAlerts.length, 0);

    // Stage tidak boleh mengendalikan koneksi.
    const callsBefore = tiktok.calls.length;
    stage.emit(EVENTS.CONTROL_DISCONNECT);
    await settle();
    assert.equal(tiktok.calls.length, callsBefore);

    control.emit(EVENTS.CONTROL_DISCONNECT);
    await settle();
    assert.deepEqual(tiktok.calls.at(-1), ['disconnect']);
  });

  it('control:override mengubah mute dan NPC untuk semua client, stage tidak boleh mengirimnya', async () => {
    const stage = client(ROLES.STAGE);
    const control = client(ROLES.CONTROL);
    await Promise.all([next(stage, EVENTS.STATE_UPDATE), next(control, EVENTS.STATE_UPDATE)]);

    stage.emit(EVENTS.CONTROL_OVERRIDE, { action: 'set_mute', value: true });
    await settle();
    assert.equal(engine.getState().muted, false);

    const updated = next(stage, EVENTS.STATE_UPDATE);
    control.emit(EVENTS.CONTROL_OVERRIDE, { action: 'set_mute', value: true });
    control.emit(EVENTS.CONTROL_OVERRIDE, { action: 'set_npc', value: false });
    const state = await updated;
    assert.equal(state.muted, true);
    await settle();
    assert.equal(engine.getState().npcEnabled, false);

    control.emit(EVENTS.CONTROL_OVERRIDE, { action: 'set_mute', value: false });
    control.emit(EVENTS.CONTROL_OVERRIDE, { action: 'set_npc', value: true });
    await settle();
    assert.equal(engine.getState().muted, false);
    assert.equal(engine.getState().npcEnabled, true);
  });

  it('payload rusak dari control tidak menjatuhkan server', async () => {
    const control = client(ROLES.CONTROL);
    await next(control, EVENTS.STATE_UPDATE);
    control.emit(EVENTS.CONTROL_SIMULATE, undefined);
    control.emit(EVENTS.CONTROL_SETUP, 'bukan objek');
    control.emit(EVENTS.CONTROL_SIMULATE, { kind: 'gift', value: null });
    await settle();

    const probe = client(ROLES.STAGE);
    assert.ok(await next(probe, EVENTS.STATE_UPDATE));
  });
});
