#!/usr/bin/env node
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import test from 'node:test';
import vm from 'node:vm';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const html = readFileSync(join(root, 'index.html'), 'utf8');
const syncStart = html.indexOf('function syncCoins(alpha){');
const tiltStart = html.indexOf('const tiltOf=q=>');
const geometryStart = html.indexOf('const axisOf = q => {');
const judgeStart = html.indexOf('function judge(){');
const judgeEnd = html.indexOf('function syncTouchLine(){', judgeStart);
assert.ok(syncStart >= 0 && tiltStart > syncStart && geometryStart > tiltStart
  && judgeStart > geometryStart && judgeEnd > judgeStart,
  'production coin display adjustment, geometry and judge code must be present');

const syncCoins = html.slice(syncStart, tiltStart);
const tilt = html.slice(tiltStart, geometryStart);
const geometry = html.slice(geometryStart, judgeStart);
const judge = html.slice(judgeStart, judgeEnd);
const IDENTITY = Object.freeze({ x: 0, y: 0, z: 0, w: 1 });
const EDGE_ON = Object.freeze({ x: 0, y: 0, z: Math.SQRT1_2, w: Math.SQRT1_2 });

function judgeCoins(coins, { syncDisplay = false, padToSeven = true } = {}) {
  const all = coins.slice();
  while (padToSeven && all.length < 7) all.push({ p: { x: 0.2 + all.length * 0.04, y: 0.001, z: 0 }, q: IDENTITY });
  const context = {
    R_C: 0.012,
    H_C: 0.001,
    TOUCH: 0.0004,
    bodies: all.map(c => ({ rotation: () => c.q, translation: () => c.p })),
    meshes: all.map(c => {
      const position = { ...c.p, set(x, y, z) { Object.assign(this, { x, y, z }); } };
      const quaternion = { set(x, y, z, w) { Object.assign(this, { x, y, z, w }); } };
      return { position, quaternion, material: null };
    }),
    coinDead: 'dead',
    coinMat: 'clean',
    buildUI() {},
    syncTouchLine() {},
  };
  vm.createContext(context);
  vm.runInContext(`${syncCoins}\n${tilt}\n${geometry}\n${judge}\nglobalThis.__result=()=>({links:touchLinks,materials:meshes.map(m=>m.material),cleanCount,parityCount,allCoinsOverlapped,faceAll,faceClean,mode});`, context);
  if (syncDisplay) vm.runInContext('syncCoins()', context);
  vm.runInContext('judge()', context);
  return JSON.parse(vm.runInContext('JSON.stringify(__result())', context));
}
const coin = (x, y = 0.001, q = IDENTITY, z = 0) => ({ p: { x, y, z }, q });

test('close horizontal centers separated in height are not classified as overlap', () => {
  const result = judgeCoins([coin(0), coin(0.020, 0.008)]);
  assert.deepEqual(result.links, []);
  assert.equal(result.materials[0], 'clean');
  assert.equal(result.materials[1], 'clean');
});

// 은호당님 판정(2026-12-14): 상판에 나란히 누워 테두리만 닿은 닢은 낱개다. 기대거나 얹힌 닢만 버린다.
test('two flat coins lying side by side with touching rims are both singles', () => {
  for (const x of [0.0235, 0.0240, 0.0242]) {
    const result = judgeCoins([coin(0), coin(x)]);
    assert.deepEqual(result.links, [], x * 1000 + ' mm');
    assert.equal(result.materials[0], 'clean');
    assert.equal(result.materials[1], 'clean');
  }
});

test('a single next to the rim of a raised stack stays clean in either order', () => {
  // 아래 두 닢의 중심은 32mm 간격. 얹힌 닢만 옆 낱개와 테가 닿는다.
  const lower = coin(-0.038), upper = coin(-0.030, 0.003);
  for (const gap of [0, 0.0001]) {
    const side = coin(-0.006 + gap);
    for (const [row, pair, single] of [
      [[lower, upper, side], [0, 1], 2],
      [[side, upper, lower], [1, 2], 0],
    ]) {
      const result = judgeCoins(row, { syncDisplay: true });
      assert.deepEqual(result.links, [pair]);
      assert.equal(result.materials[single], 'clean');
      assert.equal(result.cleanCount, 5);
      assert.equal(result.parityCount, 5);
    }
  }
});

test('two stacks touching only at the upper rims have no cross-link', () => {
  const result = judgeCoins([
    coin(0, 0.001, IDENTITY, -0.020), coin(0, 0.003, IDENTITY, -0.012),
    coin(0, 0.003, IDENTITY, 0.012), coin(0, 0.001, IDENTITY, 0.020),
  ]);
  assert.deepEqual(result.links, [[0, 1], [2, 3]]);
  assert.equal(result.cleanCount, 3);
});

test('a raised rim that actually extends over a third coin still links it', () => {
  const result = judgeCoins([coin(-0.038), coin(-0.030, 0.003), coin(-0.007)]);
  assert.deepEqual(result.links, [[0, 1], [1, 2]]);
  assert.equal(result.parityCount, 4);
});

test('a shallow overlap at different levels counts, a side contact does not', () => {
  for (const distance of [0.02331, 0.0237, 0.02399]) {
    assert.deepEqual(judgeCoins([coin(0), coin(distance, 0.00304)]).links, [[0, 1]]);
    assert.deepEqual(judgeCoins([coin(0), coin(distance)]).links, []);
  }
  assert.deepEqual(judgeCoins([coin(0), coin(0.024, 0.00304)]).links, []);
  assert.deepEqual(judgeCoins([coin(0), coin(0.02365, 0.00345)]).links, []);
});

test('a raised coin bridges two lower coins while the separate rim pair stays clean', () => {
  // 12월 15일 배치를 mm로 근사. 왼쪽 두 번째 받침까지 약 23.30mm다.
  const result = judgeCoins([
    [-52.009, 3.04, -4.798], [-38.561, 1.02, -11.213], [-37.993, 1.02, 13.819],
    [-0.117, 1.02, -24.145], [21.683, 1.02, -10.789],
    [-1.383, 1.02, 14.640], [19.415, 1.02, 26.632],
  ].map(([x,y,z]) => coin(x/1000, y/1000, IDENTITY, z/1000)), { syncDisplay: true });
  assert.deepEqual(result.links, [[0, 1], [0, 2]]);
  assert.deepEqual(result.materials, ['dead','dead','dead','clean','clean','clean','clean']);
  assert.equal(result.cleanCount, 4);
  assert.equal(result.parityCount, 4);
});

test('screenshot case: seven flat coins, two touching side by side, count as seven singles (odd)', () => {
  const result = judgeCoins([
    coin(-0.05), coin(-0.02, 0.001, IDENTITY, -0.03), coin(0.0, 0.001, IDENTITY, 0.03),
    coin(0.03), coin(0.06, 0.001, IDENTITY, -0.02),
    coin(0.10, 0.001, IDENTITY, -0.012), coin(0.10, 0.001, IDENTITY, 0.0121),
  ], { padToSeven: false });
  assert.deepEqual(result.links, []);
  assert.equal(result.cleanCount, 7);
  assert.equal(result.parityCount % 2 ? '홀' : '짝', '홀');
});

test('flat coins drawn visibly overlapped (centres inside 1.94R) still count as overlap', () => {
  const result = judgeCoins([coin(0), coin(0.023)]);
  assert.deepEqual(result.links, [[0, 1]]);
});

test('a coin leaning on a flat neighbour is overlap even though its lowest rim is on the board', () => {
  const a = 6 * Math.PI / 180;
  const q = { x: 0, y: 0, z: Math.sin(a / 2), w: Math.cos(a / 2) };
  // 오른쪽 테가 상판에, 왼쪽 테가 이웃 닢(두께 2mm) 위에 얹혀 6° 기울었다.
  const y = (Math.cos(a) + 12 * Math.sin(a)) / 1000;
  const result = judgeCoins([coin(0), coin(0.0225, y + 0.00005, q)]);
  assert.deepEqual(result.links, [[0, 1]]);
});

test('nearby edge-on coins are not classified by their horizontal centers alone', () => {
  const result = judgeCoins([coin(0, 0.012, EDGE_ON), coin(0.020, 0.012, EDGE_ON)]);
  assert.deepEqual(result.links, []);
});

test('the documented 0.4 mm surface-contact tolerance is preserved for a coin resting on another', () => {
  // 위 닢이 아래 닢 위에 반쯤 얹혔다(밑면이 아래 닢 윗면 2mm 에서 틈만큼 뜸).
  const withinTolerance = judgeCoins([coin(0), coin(0.012, 0.003 + 0.00035)]);
  const outsideTolerance = judgeCoins([coin(0), coin(0.012, 0.003 + 0.00045)]);
  assert.deepEqual(withinTolerance.links, [[0, 1]]);
  assert.deepEqual(outsideTolerance.links, []);
});

test('only directly touching links are recorded in a three-coin chain', () => {
  // 계단처럼 반씩 얹힌 세 닢: 0-1, 1-2 만 닿고 0-2 는 2mm 떨어졌다.
  const result = judgeCoins([coin(0), coin(0.012, 0.003), coin(0.024, 0.005)]);
  assert.deepEqual(result.links, [[0, 1], [1, 2]]);
});

test('display correction keeps the close lower pair separate: five singles are counted and odd', () => {
  const result = judgeCoins([
    coin(0), coin(0.010),
    coin(0.060), coin(0.080, 0.00875),
    coin(0.130), coin(0.170), coin(0.210),
  ], { syncDisplay: true });
  assert.deepEqual(result.links, [[0, 1]]);
  assert.equal(result.cleanCount, 5);
  assert.equal(result.parityCount, 5);
  assert.equal(result.parityCount % 2 ? '홀' : '짝', '홀');
  assert.equal(result.faceClean, 5);
});

test('when exactly five actual coins all overlap, each is counted once and the verdict is odd', () => {
  const result = judgeCoins(Array.from({ length: 5 }, () => coin(0)), { syncDisplay: true, padToSeven: false });
  assert.equal(result.allCoinsOverlapped, true);
  assert.equal(result.cleanCount, 0);
  assert.equal(result.parityCount, 5);
  assert.equal(result.parityCount % 2 ? '홀' : '짝', '홀');
});

test('when every coin overlaps, parity falls back to the actual seven-coin count', () => {
  const result = judgeCoins(Array.from({ length: 7 }, () => coin(0)), { syncDisplay: true });
  assert.equal(result.allCoinsOverlapped, true);
  assert.equal(result.cleanCount, 0);
  assert.equal(result.parityCount, 7);
  assert.equal(result.parityCount % 2 ? '홀' : '짝', '홀');
  assert.match(html, /\$\{parityCount%2\?'홀':'짝'\}/,
    'the displayed verdict must be derived from the computed coin count');
});

// At +9 mm the lowest edge of the tilted upper coin is over the lower face.
// Its distance to that face is exactly gap, independent of the tilt.
test('offset, tilted coins use the real edge-to-face gap on either side of 0.4 mm', () => {
  for (const degrees of [1, 2, 5, 12, 20]) {
    const a = degrees * Math.PI / 180;
    const q = { x: 0, y: 0, z: Math.sin(a / 2), w: Math.cos(a / 2) };
    for (const gap of [0.35, 0.399, 0.4, 0.401, 0.45]) {
      const y = (2 + Math.cos(a) + 12 * Math.sin(a) + gap) / 1000;
      const result = judgeCoins([coin(0), coin(0.009, y, q)]);
      assert.deepEqual(result.links, gap <= 0.4 ? [[0, 1]] : [], degrees + ' deg / ' + gap + ' mm');
    }
  }
});

const phys = html.slice(html.indexOf('/* COIN_PHYS_BEGIN */'), html.indexOf('/* COIN_PHYS_END */'));
const project = Function(phys + '; return projectCoinBodies')();
function body(x, y, speed, tilt = 0) {
  let v = {x:0, y:speed, z:0}, w = {x:0, y:0, z:0};
  return {
    translation: () => ({x, y, z:0}), rotation: () => ({x:0,y:0,z:Math.sin(tilt/2),w:Math.cos(tilt/2)}),
    isSleeping: () => false, gravityScale: () => 1, setTranslation() {},
    linvel: () => v, angvel: () => w, setLinvel(p) {v=p;}, setAngvel(p) {w=p;},
  };
}
test('a hard wooden impact rebounds and signals once, resting pressure stays silent', () => {
  const hits = [], b = body(0, 0.001, -1.2);
  project([b], (...args) => hits.push(args));
  assert.ok(b.linvel().y > 0.4);
  assert.deepEqual(hits, [['f0', 1.2]]);
  project([body(0,0.001,-0.041)], (...args) => hits.push(args));
  assert.equal(hits.length, 1);
});
test('a second coin catches a landing and emits a metal contact', () => {
  const hits = [];
  project([body(0,0.001,0), body(0.008,0.003,-0.75)], key => hits.push(key));
  assert.deepEqual(hits, ['c0:1', 'f0']);
});
test('a coin at one degree still rolls toward flat instead of freezing above the board', () => {
  const b = body(0,0.00121,0,Math.PI/180);
  project([b]);
  assert.ok(b.angvel().z < -0.08);
});
