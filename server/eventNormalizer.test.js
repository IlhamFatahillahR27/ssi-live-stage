import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { normalizeSimulated, normalizeTikTok } from './eventNormalizer.js';

const tiktokUser = {
  id: '123',
  displayId: 'budi_01',
  nickname: 'Budi Santoso',
  avatarThumb: { urlList: ['https://cdn.example/a.jpg'] },
};

describe('normalizeTikTok', () => {
  it('chat menjadi comment dengan isi komentar', () => {
    assert.deepEqual(normalizeTikTok('chat', { user: tiktokUser, content: '2' }), {
      type: 'comment',
      userId: '123',
      username: 'budi_01',
      avatarUrl: 'https://cdn.example/a.jpg',
      value: '2',
    });
  });

  it('memakai nickname jika displayId kosong dan avatar kosong jika tidak ada', () => {
    const event = normalizeTikTok('follow', { user: { id: 7, nickname: 'Rina' } });
    assert.deepEqual(event, { type: 'follow', userId: '7', username: 'Rina', avatarUrl: '', value: null });
  });

  it('gift dihitung coin per gift x jumlah combo hanya saat combo selesai', () => {
    const gift = { type: 1, diamondCount: 1 };
    assert.equal(normalizeTikTok('gift', { user: tiktokUser, gift, repeatCount: 3, repeatEnd: 0 }), null);
    assert.equal(normalizeTikTok('gift', { user: tiktokUser, gift, repeatCount: 7, repeatEnd: 1 }).value, 7);
  });

  it('gift tanpa combo (type bukan 1) langsung dihitung', () => {
    const event = normalizeTikTok('gift', { user: tiktokUser, gift: { type: 2, diamondCount: 500 }, repeatCount: 1 });
    assert.equal(event.type, 'gift');
    assert.equal(event.value, 500);
  });

  it('like membawa jumlah like tambahan', () => {
    assert.equal(normalizeTikTok('like', { user: tiktokUser, count: 15, total: '900' }).value, 15);
  });

  it('event tanpa user atau tidak dikenal menghasilkan null', () => {
    assert.equal(normalizeTikTok('chat', { content: '1' }), null);
    assert.equal(normalizeTikTok('member', { user: tiktokUser }), null);
    assert.equal(normalizeTikTok('gift', { user: tiktokUser, gift: {}, repeatEnd: 1 }), null);
  });
});

describe('normalizeSimulated', () => {
  const sim = { userId: 'sim-1', username: 'budi_1', avatarUrl: '' };

  it('menghasilkan bentuk yang sama dengan event asli', () => {
    assert.deepEqual(normalizeSimulated({ kind: 'comment', value: '1' }, sim), {
      type: 'comment',
      userId: 'sim-1',
      username: 'budi_1',
      avatarUrl: '',
      value: '1',
    });
    assert.equal(normalizeSimulated({ kind: 'gift', value: { coins: 30 } }, sim).value, 30);
    assert.equal(normalizeSimulated({ kind: 'like', value: 100 }, sim).value, 100);
    assert.equal(normalizeSimulated({ kind: 'follow' }, sim).type, 'follow');
    assert.equal(normalizeSimulated({ kind: 'share' }, sim).value, null);
  });

  it('payload tidak valid menghasilkan null', () => {
    assert.equal(normalizeSimulated({ kind: 'boom' }, sim), null);
    assert.equal(normalizeSimulated({ kind: 'gift', value: { coins: 0 } }, sim), null);
    assert.equal(normalizeSimulated({ kind: 'gift', value: 5 }, sim), null);
    assert.equal(normalizeSimulated({ kind: 'like', value: -1 }, sim), null);
    assert.equal(normalizeSimulated(null, sim), null);
  });
});
