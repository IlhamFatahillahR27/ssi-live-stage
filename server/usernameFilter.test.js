import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { FALLBACK_NAME, sanitizeUsername } from './usernameFilter.js';

describe('sanitizeUsername', () => {
  it('nama biasa tidak berubah', () => {
    assert.equal(sanitizeUsername('budi_santoso'), 'budi_santoso');
    assert.equal(sanitizeUsername('Siti Aminah'), 'Siti Aminah');
  });

  it('menghapus emoji, termasuk gabungan dan bendera', () => {
    assert.equal(sanitizeUsername('budi😀'), 'budi');
    assert.equal(sanitizeUsername('🔥rina🔥'), 'rina');
    assert.equal(sanitizeUsername('andi👨‍👩‍👧'), 'andi');
    assert.equal(sanitizeUsername('🇮🇩 dewi'), 'dewi');
    assert.equal(sanitizeUsername('joko 👍🏽'), 'joko');
  });

  it('angka tetap utuh', () => {
    assert.equal(sanitizeUsername('user2024'), 'user2024');
  });

  it('memotong nama panjang menjadi 15 karakter', () => {
    assert.equal(sanitizeUsername('namayangpanjangsekali'), 'namayangpanjang');
    assert.equal(sanitizeUsername('namayangpanjang').length, 15);
  });

  it('memotong per karakter, bukan merusak karakter di luar BMP', () => {
    assert.equal(sanitizeUsername('𝓪𝓫𝓬𝓭𝓮𝓯𝓰𝓱𝓲𝓳𝓴𝓵𝓶𝓷𝓸𝓹𝓺').length, 30); // 15 karakter, 2 unit UTF-16 masing-masing
  });

  it('merapikan spasi dan karakter kontrol', () => {
    assert.equal(sanitizeUsername('  budi \n  santoso\u0000 '), 'budi santoso');
  });

  it('nama kosong atau hanya emoji menjadi nama pengganti', () => {
    assert.equal(sanitizeUsername(''), FALLBACK_NAME);
    assert.equal(sanitizeUsername('😀😀'), FALLBACK_NAME);
    assert.equal(sanitizeUsername(undefined), FALLBACK_NAME);
    assert.equal(sanitizeUsername(null), FALLBACK_NAME);
  });

  it('memblokir kata kasar, termasuk variasi huruf dan angka', () => {
    for (const name of ['anjing', 'ANJING', 'anj1ng', 'anjiiing', 'a.n.j.i.n.g', 'si_bangsat', 'fuck_you', 'f u c k', 'asu', 'kontol99', 'Ngentot']) {
      assert.equal(sanitizeUsername(name), FALLBACK_NAME, name);
    }
  });

  it('kata kasar yang tersamar emoji tetap diblokir', () => {
    assert.equal(sanitizeUsername('an😀jing'), FALLBACK_NAME);
  });

  it('tidak salah blokir nama yang mengandung kata pendek sebagai bagian nama', () => {
    for (const name of ['Dickson', 'Basuki', 'Tailor', 'Rahmat Taibah', 'Assistant']) {
      assert.equal(sanitizeUsername(name), name, name);
    }
  });
});
