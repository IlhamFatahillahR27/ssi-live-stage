import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { analyzeChat } from './chatFilter.js';

const verdict = (text) => analyzeChat(text, 45).verdict;
const reasons = (text) => analyzeChat(text, 45).reasons;

describe('analyzeChat', () => {
  it('komentar wajar lolos, termasuk kata "slot" untuk parkir', () => {
    for (const text of ['Wah seru banget parkirannya!', 'slot parkirnya penuh ya', 'halo dari Bandung', 'bandara jauh nggak?']) {
      assert.equal(verdict(text), 'ok', text);
    }
  });

  it('kosong atau hanya emoji dibuang', () => {
    assert.equal(verdict(''), 'empty');
    assert.equal(verdict('   '), 'empty');
    assert.equal(verdict('🔥🔥'), 'empty');
    assert.equal(verdict(null), 'empty');
  });

  it('judol terdeteksi walau dikaburkan dengan leetspeak, spasi, dan simbol', () => {
    for (const text of ['SLOT GACOR hari ini', 'g 4 c 0 r banget', 'g.a.c.o.r', 'gaaacooor', 'maxwin parah', 'main slot88 yuk', '777 slot', 'rtp tinggi', 'bandar togel']) {
      assert.equal(verdict(text), 'flagged', text);
      assert.ok(reasons(text).includes('judol'), text);
    }
  });

  it('promosi, link, mention, dan nomor HP terdeteksi', () => {
    assert.ok(reasons('cek bio ya kak').includes('promosi'));
    assert.ok(reasons('jualan baju murah').includes('promosi'));
    assert.ok(reasons('klik https://contoh.xyz').includes('link'));
    assert.ok(reasons('www.contoh.com').includes('link'));
    assert.ok(reasons('wa.me/62812345').includes('link'));
    assert.ok(reasons('follow @tokoku_id dong').includes('link'));
    assert.ok(reasons('hubungi 0812-3456-7890').includes('kontak'));
    assert.ok(reasons('+62 812 3456 7890').includes('kontak'));
  });

  it('kata kasar terdeteksi dan satu komentar bisa punya beberapa alasan', () => {
    assert.ok(reasons('dasar anjing').includes('kasar'));
    assert.deepEqual(reasons('anjing slot gacor'), ['judol', 'kasar']);
  });

  it('teks tampil dipotong ke batas, preview untuk operator maksimal 100 karakter', () => {
    const long = 'ini komentar yang panjang sekali sampai melebihi batas karakter tampil di stage ya'.repeat(2);
    const result = analyzeChat(long, 45);
    assert.equal(result.verdict, 'ok');
    assert.ok(Array.from(result.text).length <= 45);
    assert.equal(result.preview.length, 100);
  });

  it('komentar yang ditandai tidak punya teks tampil', () => {
    assert.equal(analyzeChat('gacor', 45).text, '');
  });

  it('speak hanya untuk teks bersih, tanpa spam huruf atau angka', () => {
    assert.equal(analyzeChat('Wah seru banget!', 45).speak, true);
    assert.equal(analyzeChat('haaaaaaai semua', 45).speak, false);
    assert.equal(analyzeChat('nomor 1 2 3 4 5 6', 45).speak, false);
    assert.equal(analyzeChat('mantap :) <3 #fyp', 45).speak, false);
    assert.equal(analyzeChat('a', 45).speak, false);
  });
});
