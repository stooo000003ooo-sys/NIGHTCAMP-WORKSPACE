// Run: node scripts/watchdog_test.js   (offline logic test with fake clock; no browser needed)
const assert = require('assert');
const { CFG, readState, createEngine } = require('./NIGHTCAMP_WATCHDOG.user.js');

const base = (now, o = {}) => Object.assign({
  now, mapId: 'x', hp: 498, maxHp: 498, dead: false,
  auto: { on: false, state: '', note: '' },
  online: { status: 'online', lastSnapAt: now - 200, mandatory: false, refused: false },
  redPotions: 5, sig: '17|100|14|50'
}, o);
const ids = (a) => a.map((x) => x.id).join(',');
let n = 0; const ok = (name) => { n++; console.log('ok', n, name); };

{ const e = createEngine(CFG); assert.strictEqual(e.evaluate(base(0)).length, 0); ok('normal state -> no alerts'); }

{ const e = createEngine(CFG);
  assert.strictEqual(ids(e.evaluate(base(0, { dead: true }))), 'dead');
  assert.strictEqual(e.evaluate(base(1000, { dead: true })).length, 0);
  assert.strictEqual(ids(e.evaluate(base(31000, { dead: true }))), 'dead'); ok('dead + cooldown'); }

{ const e = createEngine(CFG);
  assert.strictEqual(ids(e.evaluate(base(0, { hp: 149 }))), 'lowhp');
  const e2 = createEngine(CFG);
  assert.strictEqual(e2.evaluate(base(0, { hp: 150 })).length, 0); ok('low HP threshold 30%'); }

{ const e = createEngine(CFG);
  assert.strictEqual(ids(e.evaluate(base(0, { online: { status: 'offline', lastSnapAt: -1, mandatory: false, refused: false } }))), 'offline');
  const e2 = createEngine(CFG);
  assert.strictEqual(ids(e2.evaluate(base(100000, { online: { status: 'online', lastSnapAt: 88000, mandatory: false, refused: false } }))), 'offline');
  const e3 = createEngine(CFG);
  assert.strictEqual(e3.evaluate(base(100000, { online: { status: 'online', lastSnapAt: 95000, mandatory: false, refused: false } })).length, 0); ok('offline / stalled snapshot'); }

{ const e = createEngine(CFG); const on = { on: true, state: 'x', note: '' };
  for (let t = 0; t <= 40000; t += 5000) e.evaluate(base(t, { auto: on, sig: 's' + t }));
  const a = e.evaluate(base(41000, { auto: { on: false, state: '', note: 'น้ำหนักเต็ม' } }));
  assert.strictEqual(ids(a), 'autooff'); assert.ok(a[0].msg.includes('น้ำหนักเต็ม'));
  const e2 = createEngine(CFG);
  e2.evaluate(base(0, { auto: on })); e2.evaluate(base(10000, { auto: on, sig: 'b' }));
  assert.strictEqual(e2.evaluate(base(11000, { auto: { on: false, state: '', note: '' } })).length, 0);
  const e3 = createEngine(CFG);
  e3.evaluate(base(0, { auto: on })); e3.evaluate(base(40000, { auto: on, sig: 'c' }));
  assert.strictEqual(e3.evaluate(base(41000, { dead: true, auto: { on: false, state: '', note: '' } })).filter((x) => x.id === 'autooff').length, 0);
  ok('AUTO off transition (min runtime, death excluded)'); }

{ const e = createEngine(CFG); const on = { on: true, state: '', note: '' };
  let got = [];
  for (let t = 0; t <= 179000; t += 1000) got = got.concat(e.evaluate(base(t, { auto: on })));
  assert.strictEqual(got.filter((x) => x.id === 'noprog').length, 0);
  assert.strictEqual(ids(e.evaluate(base(181000, { auto: on })).filter((x) => x.id === 'noprog')), 'noprog');
  const e2 = createEngine(CFG);
  let any = false;
  for (let t = 0; t <= 400000; t += 1000) if (e2.evaluate(base(t, { auto: on, sig: 'x' + Math.floor(t / 60000) })).some((x) => x.id === 'noprog')) any = true;
  assert.strictEqual(any, false); ok('no-progress fires after 180s, not when EXP moves'); }

{ const e = createEngine(CFG); const on = { on: true, state: '', note: '' };
  assert.strictEqual(ids(e.evaluate(base(0, { auto: on, redPotions: 0 }))), 'potion');
  assert.strictEqual(e.evaluate(base(60000, { auto: on, redPotions: 0, sig: 'z' })).filter((x) => x.id === 'potion').length, 0);
  assert.strictEqual(e.evaluate(base(601000, { auto: on, redPotions: 0, sig: 'y' })).filter((x) => x.id === 'potion').length, 1);
  const e2 = createEngine(CFG);
  assert.strictEqual(e2.evaluate(base(0, { redPotions: 0 })).length, 0); ok('potion alert only while AUTO on'); }

{ const NC = { game: { mapId: 'camp', player: { hp: 498, maxHp: 498, dead: 0, lv: 17, xp: 1, jobLv: 14, jobXp: 2, potions: 0, potionsL: 0, potionsM: 0 } },
    Auto: { on: false, state: '', note: '' }, Online: { status: 'online', lastSnapAt: 5, mandatoryUpdate: null, refusedServer: null, snap: { self: {} } } };
  const s = readState(NC, 10);
  assert.strictEqual(s.dead, false); assert.strictEqual(s.redPotions, 0); assert.strictEqual(s.online.lastSnapAt, 5);
  NC.game.player.dead = 1; assert.strictEqual(readState(NC, 10).dead, true);
  delete NC.Online.snap.self; assert.strictEqual(readState(NC, 10), null);
  assert.strictEqual(readState(undefined, 10), null); ok('readState mapping + null when game not ready'); }

console.log('ALL ' + n + ' TESTS PASSED');
