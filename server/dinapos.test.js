import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';
import { EFFECTS, FLOWS, PHASES, THEMES } from '../shared/events.js';
import { DINAPOS, getFlow, getProduct, PARIS, PRODUCTS, resolveServiceMs } from '../shared/products/index.js';
import { readMenu } from '../scripts/build-menu.js';
import { parseCommand } from './commandParser.js';
import { Engine } from './engine.js';
import { createFlow } from './flowFactory.js';

const fixture = (name) => JSON.parse(readFileSync(new URL(`../shared/fixtures/dinapos/${name}.json`, import.meta.url), 'utf8'));
const comment = (userId, value) => ({ type: 'comment', userId, username: userId, avatarUrl: '', value });

describe('registry produk', () => {
  it('memuat PARIS dan Dinapos, id tidak dikenal menjadi PARIS', () => {
    assert.deepEqual(Object.keys(PRODUCTS), ['paris', 'dinapos']);
    assert.equal(getProduct('dinapos'), DINAPOS);
    assert.equal(getProduct('medieva'), PARIS);
    assert.equal(getProduct('toString'), PARIS);
  });

  it('flow berasal dari tema', () => {
    assert.equal(getFlow(PARIS, THEMES.RUKO), FLOWS.LANE);
    assert.equal(getFlow(DINAPOS, THEMES.TRUCK_CAFE), FLOWS.DINEIN);
    assert.equal(getFlow(DINAPOS, THEMES.RESTORAN), FLOWS.DINEIN);
    assert.equal(getFlow(DINAPOS, THEMES.MINIMARKET), FLOWS.LANE);
  });

  it('flow yang belum dikenal ditolak', () => {
    const clinic = { themes: { klinik: { flow: 'clinic' } } };
    assert.throws(() => createFlow(clinic, 'klinik'), /clinic/);
  });

  it('resolveServiceMs memahami serviceMs per mode gate dan per phase', () => {
    assert.equal(resolveServiceMs(PARIS, { gateMode: 'operator' }, PHASES.PAYING), 2000);
    assert.equal(resolveServiceMs(DINAPOS, { gateMode: null }, PHASES.PAYING), 1500);
  });

  it('dinapos-menu.json sama dengan docs/dinapos/menu.md (jalankan scripts/build-menu.js)', () => {
    const { menus } = readMenu();
    for (const [theme, items] of Object.entries(menus)) assert.deepEqual(DINAPOS.themes[theme].menu, items);
  });

  it('tiap tema Dinapos punya 8 pengumuman unik dan komposisi 5 slot yang bisa diisi', () => {
    for (const theme of Object.values(DINAPOS.themes)) {
      assert.ok(new Set(theme.announcements).size >= 8, theme.label);
      const slots = Object.entries(theme.menuSlots);
      assert.equal(slots.reduce((total, [, count]) => total + count, 0), DINAPOS.ordering.menuVisible, theme.label);
      for (const [category, count] of slots) {
        assert.ok(theme.menu.filter((item) => item.category === category).length >= count, `${theme.label} ${category}`);
      }
      assert.ok(theme.menu.every((item) => Object.hasOwn(theme.menuSlots, item.category)), theme.label);
    }
  });
});

describe('commandParser', () => {
  const parse = (text, theme = THEMES.TRUCK_CAFE) => parseCommand(text, DINAPOS, theme);

  it('PARIS: hanya 1, 2, 3', () => {
    assert.deepEqual(parseCommand(' 2 ', PARIS, THEMES.RUKO), { vehicle: 'mobil' });
    for (const text of ['4', '1 2', '01', 'halo', '1 bungkus']) assert.equal(parseCommand(text, PARIS, THEMES.RUKO), null);
  });

  it('nomor menu dine-in dan takeaway', () => {
    assert.deepEqual(parse(' 13 '), { no: 13, mode: 'dinein' });
    for (const text of ['13 bungkus', '13bungkus', '13 BUNGKUS', '13 take', '13 takeaway', '13  tw']) {
      assert.deepEqual(parse(text), { no: 13, mode: 'takeaway' }, text);
    }
  });

  it('di luar rentang menu tema atau kata lain = komentar bebas', () => {
    for (const text of ['0', '17', '40', '13 pedas', '13 bungkus dong', '1 2', 'bungkus', '', '-1']) assert.equal(parse(text), null, text);
    assert.deepEqual(parse('23', THEMES.RESTORAN), { no: 23, mode: 'dinein' });
    assert.equal(parse('11', THEMES.MINIMARKET), null);
  });

  it('Minimarket: semua pesanan dibawa pulang', () => {
    assert.deepEqual(parse('2', THEMES.MINIMARKET), { no: 2, mode: 'takeaway' });
    assert.deepEqual(parse('2 bungkus', THEMES.MINIMARKET), { no: 2, mode: 'takeaway' });
  });
});

describe('Engine: ganti produk dan flow', () => {
  const create = () => {
    const states = [];
    const effects = [];
    const engine = new Engine({ emitState: (state) => states.push(state), emitEffect: (effect) => effects.push(effect) });
    return { engine, states, effects };
  };

  it('PARIS tidak membawa field tambahan', () => {
    const { engine } = create();
    const state = engine.getState();
    engine.dispose();
    assert.equal('flow' in state, false);
    assert.equal('product' in state.setup, false);
  });

  it('pindah ke Dinapos: tema pertama, gateMode null, antrean kosong', () => {
    const { engine, states } = create();
    engine.handleEvent(comment('u1', '1'));
    engine.applySetup({ product: 'dinapos' });
    engine.dispose();

    const state = states.at(-1);
    assert.deepEqual(state.setup, { username: '', theme: 'truck-cafe', gateMode: null, product: 'dinapos' });
    assert.equal(state.flow, 'dinein');
    assert.deepEqual(state.lanes.regular, { visible: [], waiting: 0 });
    assert.equal(engine.queue.size, 0);
  });

  it('menolak tema milik produk lain, produk tidak dikenal, dan gateMode di Dinapos', () => {
    const { engine } = create();
    engine.applySetup({ theme: 'truck-cafe' });
    assert.equal(engine.getState().setup.theme, 'ruko');
    engine.applySetup({ product: 'medieva', theme: 'kampus' });
    assert.equal(engine.product, PARIS);

    engine.applySetup({ product: 'dinapos', theme: 'ruko', gateMode: 'operator' });
    assert.equal(engine.getState().setup.theme, 'truck-cafe');
    assert.equal(engine.getState().setup.gateMode, null);
    engine.dispose();
  });

  it('kembali ke PARIS: antrean dan akumulasi gift mulai dari nol, id entri tidak terulang', () => {
    const { engine, effects } = create();
    engine.handleEvent(comment('u1', '1'));
    engine.handleEvent({ type: 'gift', userId: 'u2', username: 'u2', avatarUrl: '', value: 15 });
    engine.applySetup({ product: 'dinapos' });
    engine.applySetup({ product: 'paris' });
    assert.deepEqual(engine.getState().setup, { username: '', theme: 'ruko', gateMode: 'manless' });
    assert.equal(engine.queue.size, 0);

    effects.length = 0;
    engine.handleEvent({ type: 'gift', userId: 'u2', username: 'u2', avatarUrl: '', value: 15 });
    assert.deepEqual(effects.map((effect) => effect.type), [EFFECTS.JOIN, EFFECTS.TIP]);
    assert.equal(engine.getState().lanes.regular.visible[0].id, 'e3');
    engine.dispose();
  });

  it('Truck Cafe ke Restoran tidak mengganti flow, ke Minimarket menggantinya', () => {
    const { engine } = create();
    engine.applySetup({ product: 'dinapos' });
    const dinein = engine.queue;
    engine.applySetup({ theme: 'restoran' });
    assert.equal(engine.queue, dinein);
    engine.applySetup({ theme: 'minimarket' });
    assert.notEqual(engine.queue, dinein);
    assert.equal(engine.getState().flow, 'lane');
    engine.dispose();
  });

  it('komentar menu Dinapos masuk antrean, komentar bebas menjadi pejalan kaki', () => {
    const { engine, effects } = create();
    engine.applySetup({ product: 'dinapos' });
    engine.handleEvent(comment('u1', '13 bungkus'));
    engine.handleEvent(comment('u2', 'halo'));
    engine.dispose();
    assert.deepEqual(effects.map((effect) => effect.type), [EFFECTS.JOIN, EFFECTS.CHAT_WALKER]);
  });
});

describe('fixture Dinapos', () => {
  const states = ['state-dinein', 'state-dinein-eating', 'state-dinein-sequence', 'state-minimarket'];

  it('bentuk state sama dengan yang dipancarkan engine', () => {
    const engine = new Engine();
    engine.applySetup({ product: 'dinapos' });
    const state = engine.getState();
    engine.dispose();
    for (const name of states) {
      const data = fixture(name);
      assert.deepEqual(Object.keys(data).sort(), Object.keys(state).sort(), name);
      assert.deepEqual(Object.keys(data.setup).sort(), Object.keys(state.setup).sort(), name);
      assert.equal(data.flow, getFlow(DINAPOS, data.setup.theme), name);
    }
  });

  it('entri unik, memakai nomor menu permanen, dan tidak melebihi batas tampil', () => {
    const { maxVisible } = DINAPOS.rules;
    for (const name of states) {
      const { setup, lanes, dining, menu } = fixture(name);
      const seated = (dining?.seats ?? []).map((seat) => seat.entry).filter(Boolean);
      const entries = [...lanes.regular.visible, ...lanes.vvip.visible, ...(dining?.waitingArea.visible ?? []), ...seated];
      assert.equal(new Set(entries.map((entry) => entry.id)).size, entries.length, name);
      for (const { order } of entries) {
        const item = DINAPOS.themes[setup.theme].menu.find((candidate) => candidate.no === order.no);
        assert.equal(order.name, item.name, name);
      }
      assert.ok(lanes.regular.visible.length <= maxVisible.regular, name);
      assert.ok(lanes.vvip.visible.length <= maxVisible.vvip, name);
      assert.equal(menu.visible.length, DINAPOS.ordering.menuVisible, name);
      if (dining) assert.equal(dining.seats.length, dining.settings.capacity, name);
    }
  });

  it('ada contoh tiap effect baru dan yang diperluas', () => {
    const effects = fixture('stage-effects');
    for (const type of ['join', 'overtake', 'batch_treat', 'batch_tour', 'batch_end', 'menu_rotate', 'chat_bubble']) {
      assert.equal(effects[type].type, type);
    }
  });
});
