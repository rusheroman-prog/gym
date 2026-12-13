import test from 'node:test';
import assert from 'node:assert/strict';
import { load, emptyState, withSessions, plain } from './helpers.mjs';

const T = '2026-12-07';
function sug(list, key = 'squat', deload = false) {
  const S = withSessions(emptyState(), key, list);
  const { fn } = load({ today: T, S });
  return fn.suggest(key, T, deload);
}

test('двойная прогрессия: все подходы на максимуме → прибавка, иначе тот же вес', () => {
  assert.deepEqual(plain(sug([['2026-12-02', 60, [10, 10, 10]]])), { wt: 65, up: true, hold: false });
  assert.equal(sug([['2026-12-02', 60, [10, 9, 8]]]).wt, 60);
});

test('базовое упражнение «на пределе» не прибавляет, изоляция — прибавляет', () => {
  assert.equal(sug([['2026-12-02', 60, [10, 10, 10], 0]]).up, false);
  assert.equal(sug([['2026-12-02', 6, [15, 15], 0]], 'latraise').up, true);
});

test('разгрузочная неделя: 60% от рабочего веса, округление до 2,5', () => {
  assert.equal(sug([['2026-12-02', 60, [9, 9, 9]]], 'squat', true).wt, 35);
});

test('перерывы: до 10 дней — как обычно, 14 — без прибавки, 21 — −10%, 42 — −20%, 97 — −30%', () => {
  assert.equal(sug([['2026-12-02', 60, [10, 10, 10]]]).gap, undefined);
  const g14 = sug([['2026-11-23', 60, [10, 10, 10]]]); assert.equal(g14.wt, 60); assert.equal(g14.up, false);
  assert.equal(sug([['2026-11-16', 60, [9, 9, 9]]]).wt, 55);
  assert.equal(sug([['2026-10-26', 60, [9, 9, 9]]]).wt, 47.5);
  assert.equal(sug([['2026-09-01', 60, [9, 9, 9]]]).wt, 42.5);
});

test('возврат после перерыва идёт шагами и не форсирует, если прошлый раз был «на пределе»', () => {
  const r1 = sug([['2026-10-19', 60, [9, 9, 9]], ['2026-11-30', 47.5, [10, 10, 10]]]);
  assert.equal(r1.wt, 52.5); assert.equal(r1.ret, true);
  const r2 = sug([['2026-10-19', 60, [9, 9, 9]], ['2026-11-27', 47.5, [10, 10, 10]], ['2026-12-02', 52.5, [10, 10, 9]]]);
  assert.equal(r2.wt, 55);
  const hard = sug([['2026-10-19', 60, [9, 9, 9]], ['2026-11-27', 47.5, [10, 10, 10]], ['2026-12-02', 52.5, [9, 8, 7], 0]]);
  assert.equal(hard.wt, 52.5); assert.equal(hard.ret, undefined);
});

test('после разгрузки подсказка берёт вес до разгрузки, а не 60%', () => {
  // неделя 14 (28.12–03.01) — разгрузка
  const S = withSessions(emptyState(), 'squat', [['2026-12-25', 70, [10, 10, 10]], ['2026-12-30', 42.5, [8, 8]]]);
  const { fn } = load({ today: '2027-01-04', S });
  assert.equal(fn.suggest('squat', '2027-01-04', false).wt, 75);
});

test('объём по мышцам: прямой подход = 1, косвенный = 0,5', () => {
  const S = emptyState({ days: { '2026-12-14': { w: 'A', done: true, ex: { bench: { wt: 60, r: [8, 8, 8] }, rdl: { wt: 60, r: [10, 10, 10] } } } } });
  const { fn, run } = load({ S });
  const { v } = fn.muscleVolume(fn.fromIso('2026-12-14'));
  const at = (g) => v[run(`MG.indexOf(${JSON.stringify(g)})`)];
  assert.equal(at('Грудь'), 3); assert.equal(at('Трицепс'), 1.5); assert.equal(at('Бицепс бедра'), 3); assert.equal(at('Спина'), 1.5);
});

test('каждое упражнение программы описано: параметры, мышцы, техника', () => {
  const { run } = load();
  const bad = run(`[...WORKOUTS.A, ...WORKOUTS.B, ...NC_ADD.A.flatMap(x => x[1]), ...NC_ADD.B.flatMap(x => x[1])]
    .filter(k => !EX[k] || !MUS[k] || !(EX[k].sets > 0) || !(EX[k].hi >= EX[k].lo))`);
  assert.deepEqual(plain(bad), []);
});
