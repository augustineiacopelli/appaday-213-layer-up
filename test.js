// Layer Up (AppADay 213) calc tests. Run: node test.js
// Extracts the CALC-START / CALC-END region of index.html and runs it in a Node vm.
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const assert = require('assert');

const html = fs.readFileSync(path.join(__dirname, 'index.html'), 'utf8');
const m = /\/\* CALC-START \*\/([\s\S]*?)\/\* CALC-END \*\//.exec(html);
assert(m, 'CALC region not found');
const ctx = vm.createContext({});
vm.runInContext(m[1] + '\nthis.LAYER = LAYER;', ctx, { filename: 'calc' });
const L = ctx.LAYER;

let passed = 0;
function test(name, fn) {
  try { fn(); passed++; console.log('ok   ' + name); }
  catch (e) { console.error('FAIL ' + name + '\n     ' + e.message); process.exitCode = 1; }
}
const base = { temp: 20, wind: 15, precip: 'none', time: 'day', sky: 'cloud', activity: 'easyrun', pref: 'normal', personal: 0 };
const w = (o) => Object.assign({}, base, o);

test('LAYER is frozen and has no DOM', () => {
  assert(Object.isFrozen(L));
  assert(!/document|window/.test(m[1]));
});

test('wind chill matches NWS chart', () => {
  assert.strictEqual(L.windChill(20, 15), 6);
  assert.strictEqual(L.windChill(0, 10), -16);
  assert.strictEqual(L.windChill(-10, 20), -35);
});

test('wind chill null cases', () => {
  assert.strictEqual(L.windChill(51, 10), null);
  assert.strictEqual(L.windChill(30, 3), null);
  assert.strictEqual(L.windChill(50, 4) !== null, true);
  assert.strictEqual(L.feelsLike(51, 10), 51);
  assert.strictEqual(L.feelsLike(20, 15), 6);
});

test('safety band edges', () => {
  const cases = [[-45, 'inside'], [-44, 'fb10'], [-35, 'fb10'], [-34, 'fb30'], [-18, 'fb30'], [-17, 'cold'], [29, 'cold'], [30, 'ok']];
  cases.forEach(([f, id]) => assert.strictEqual(L.safetyBand(f).id, id, 'feels ' + f));
  assert.strictEqual(L.safetyBand(-50).msg, 'Stay inside or use the treadmill');
});

test('outfit edges for every zone', () => {
  L.ZONES.forEach((z) => {
    const rows = L.THRESHOLDS[z];
    rows.forEach((r, i) => {
      if (r[0] === -999) return;
      assert.strictEqual(L.outfit(r[0])[z], r[1], z + ' at ' + r[0]);
      assert.strictEqual(L.outfit(r[0] - 1)[z], rows[i + 1][1], z + ' at ' + (r[0] - 1));
    });
    assert.strictEqual(L.outfit(-60)[z], rows[rows.length - 1][1]);
  });
  // spot checks from the manifest table
  assert.strictEqual(L.outfit(35).head, 'ear_band');
  assert.strictEqual(L.outfit(34).head, 'beanie');
  assert.strictEqual(L.outfit(9).hands, 'mittens_liners');
  assert.strictEqual(L.outfit(60).base, 'ss_tee');
  assert.strictEqual(L.outfit(44).outer, 'wind_vest');
  assert.strictEqual(L.outfit(50).legs, 'shorts');
  assert.strictEqual(L.outfit(14).feet, 'heavy_wool_socks');
});

test('every item ID has a default name', () => {
  L.ZONES.forEach((z) => L.THRESHOLDS[z].forEach((r) => { if (r[1] !== 'none') assert(L.DEFAULT_NAMES[r[1]], r[1]); }));
  L.ADDON_IDS.forEach((id) => assert(L.DEFAULT_NAMES[id], id));
});

test('dressLike reference values', () => {
  assert.strictEqual(L.dressLike(base), 21);
  assert.strictEqual(L.dressLike(w({ time: 'night', precip: 'snow' })), 13);
  assert.strictEqual(L.dressLike(w({ time: 'day', sky: 'sun' })), 24);
  assert.strictEqual(L.dressLike(w({ time: 'night', sky: 'sun' })), 16, 'sky ignored at night');
  assert.strictEqual(L.dressLike(w({ pref: 'cold', personal: -4 })), 12);
  assert.strictEqual(L.dressLike(w({ activity: 'easywalk' })), 11);
  assert.strictEqual(L.dressLike(w({ activity: 'hardrun', precip: 'rain' })), 18);
});

test('add-on triggers', () => {
  const has = (inp, feels, id) => L.addOns(inp, feels).indexOf(id) >= 0;
  assert(has(w({ time: 'night' }), 6, 'reflective'));
  assert(has(w({ time: 'night' }), 6, 'light'));
  assert(!has(w({ time: 'day' }), 6, 'light'));
  assert(has(w({ precip: 'snow', temp: 40 }), 40, 'traction'));
  assert(has(w({ precip: 'sleet', temp: 40 }), 40, 'traction'));
  assert(has(w({ precip: 'lightrain', temp: 34 }), 34, 'traction'));
  assert(!has(w({ precip: 'rain', temp: 40 }), 40, 'traction'), 'rain at 40F no traction');
  assert(!has(w({ precip: 'none', temp: 10 }), 10, 'traction'));
  assert(has(w({ precip: 'rain', temp: 40 }), 40, 'shell'));
  assert(has(w({ precip: 'lightrain' }), 6, 'shell'));
  assert(has(w({ precip: 'sleet' }), 6, 'shell'));
  assert(!has(w({ precip: 'snow' }), 6, 'shell'));
  assert(has(base, -18, 'cover_skin'));
  assert(!has(base, -17, 'cover_skin'));
  assert.strictEqual(L.addOns(base, 6).length, 0);
});

test('nudge and clamp', () => {
  assert.strictEqual(L.nudge(0, 'cold'), -2);
  assert.strictEqual(L.nudge(0, 'warm'), 2);
  assert.strictEqual(L.nudge(4, 'right'), 4);
  assert.strictEqual(L.nudge(-10, 'cold'), -10);
  assert.strictEqual(L.nudge(-9, 'cold'), -10);
  assert.strictEqual(L.nudge(10, 'warm'), 10);
  assert.strictEqual(L.nudge(9, 'warm'), 10);
});

test('weather code mapping', () => {
  [[0,'none'],[3,'none'],[45,'none'],[51,'lightrain'],[61,'lightrain'],[80,'lightrain'],[63,'rain'],[65,'rain'],[82,'rain'],[95,'rain'],
   [56,'sleet'],[67,'sleet'],[71,'snow'],[75,'snow'],[77,'snow'],[85,'snow'],[86,'snow']].forEach(([c, p]) => assert.strictEqual(L.precipFromCode(c), p, 'code ' + c));
  assert.strictEqual(L.skyFrom(0, 80), 'cloud');
  assert.strictEqual(L.skyFrom(3, 10), 'sun');
  assert.strictEqual(L.skyFrom(1), 'sun');
  assert.strictEqual(L.skyFrom(3), 'cloud');
});

test('unit round trip within 0.1', () => {
  [-40, -12.3, 0, 21, 37.7, 70].forEach((f) => assert(Math.abs(L.cToF(L.fToC(f)) - f) < 0.1));
  [0, 3.3, 25, 60].forEach((v) => assert(Math.abs(L.kmhToMph(L.mphToKmh(v)) - v) < 0.1));
  assert(Math.abs(L.fToC(32)) < 1e-9);
  assert(Math.abs(L.cToF(-40) + 40) < 1e-9);
});

console.log('\n' + passed + ' tests passed' + (process.exitCode ? ', with failures' : ''));
