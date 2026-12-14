import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { AvatarProxy } from './avatarProxy.js';

const image = (bytes = [1, 2, 3], type = 'image/jpeg', ok = true) =>
  new Response(Buffer.from(bytes), { status: ok ? 200 : 403, headers: { 'content-type': type } });

function make(fetchImpl, extra = {}) {
  const sources = new Map([['u1', 'https://p16.tiktokcdn.com/a.jpg']]);
  let clock = 0;
  const proxy = new AvatarProxy({ getSource: (id) => sources.get(id), fetchImpl, now: () => clock, ttlMs: 1000, ...extra });
  return { proxy, sources, tick: (ms) => (clock += ms) };
}

describe('AvatarProxy', () => {
  it('mengambil foto sekali lalu melayani dari cache', async () => {
    let calls = 0;
    const { proxy } = make(async () => (calls += 1, image()));
    const first = await proxy.get('u1');
    const second = await proxy.get('u1');
    assert.equal(calls, 1);
    assert.equal(first.type, 'image/jpeg');
    assert.equal(second.buffer.length, 3);
  });

  it('permintaan bersamaan hanya satu fetch', async () => {
    let calls = 0;
    const { proxy } = make(async () => (calls += 1, image()));
    await Promise.all([proxy.get('u1'), proxy.get('u1'), proxy.get('u1')]);
    assert.equal(calls, 1);
  });

  it('cache kedaluwarsa diambil ulang, dan jika gagal foto lama tetap dipakai', async () => {
    const responses = [image([1]), image([], 'text/html', false)];
    const { proxy, tick } = make(async () => responses.shift());
    await proxy.get('u1');
    tick(5000);
    const stale = await proxy.get('u1');
    assert.deepEqual([...stale.buffer], [1]);
  });

  it('menolak sumber tak dikenal, bukan https, alamat lokal, bukan gambar, atau terlalu besar', async () => {
    let calls = 0;
    const { proxy, sources } = make(async () => (calls += 1, image()));
    assert.equal(await proxy.get('tidak-ada'), null);
    for (const url of ['http://cdn.example/a.jpg', 'https://127.0.0.1/a.jpg', 'https://localhost/a.jpg', 'https://[::1]/a.jpg', 'bukan url']) {
      sources.set('u2', url);
      assert.equal(await proxy.get('u2'), null, url);
    }
    assert.equal(calls, 0);

    const notImage = make(async () => image([1], 'text/html'));
    assert.equal(await notImage.proxy.get('u1'), null);
    const huge = make(async () => image(new Array(1024 * 1024 + 1).fill(0)));
    assert.equal(await huge.proxy.get('u1'), null);
  });

  it('fetch yang melempar error menghasilkan null', async () => {
    const { proxy } = make(async () => {
      throw new Error('timeout');
    });
    assert.equal(await proxy.get('u1'), null);
  });

  it('cache dibatasi jumlahnya', async () => {
    const { proxy, sources } = make(async () => image(), { maxEntries: 2 });
    for (const id of ['a', 'b', 'c']) {
      sources.set(id, 'https://cdn.example/x.jpg');
      await proxy.get(id);
    }
    assert.equal(proxy.cache.size, 2);
    assert.equal(proxy.cache.has('a'), false);
  });
});
