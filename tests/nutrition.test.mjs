import test from 'node:test';
import assert from 'node:assert/strict';
import { load, emptyState, plain } from './helpers.mjs';

/** Вес каждый день с шагом slope кг/день за n дней до today включительно. */
function weights(today, start, slope, n, noise = () => 0) {
  const { fn } = load({ today });
  const body = {};
  for (let i = n - 1; i >= 0; i--) { const ds = fn.iso(fn.addDays(fn.fromIso(today), -i)); body[ds] = { w: +(start + slope * (n - 1 - i) + noise(i)).toFixed(2) }; }
  return body;
}
function food(today, kcal, n, meals = 4) {
  const { fn } = load({ today });
  const f = {};
  for (let i = 1; i <= n; i++) { const ds = fn.iso(fn.addDays(fn.fromIso(today), -i)); f[ds] = Array.from({ length: meals }, (_, m) => ({ n: 'x', b: [kcal / meals, 30, 10, 40], g: 100, m })); }
  return f;
}

test('белок по умолчанию 2,0 г/кг среднего веса прошлой недели, углеводы — остаток калорий', () => {
  const S = emptyState({ body: weights('2026-12-14', 85, 0, 14) });
  const { fn } = load({ S });
  const T = fn.kbju();
  assert.equal(T.p, 170);
  assert.equal(T.c, Math.round((2300 - 170 * 4 - 75 * 9) / 4));
  S.cfg.pAuto = false;
  assert.equal(fn.kbju().p, 160, 'выключено — как задано');
});

test('план: −0,5% веса в неделю, дефицит считается от текущего веса', () => {
  const S = emptyState({ body: weights('2026-12-14', 85, 0, 14) });
  const { fn } = load({ S });
  assert.equal(fn.planWeight(fn.fromIso('2026-09-28')), 90);
  assert.equal(fn.planWeight(fn.fromIso('2026-10-05')), 89.55);
  assert.equal(fn.planRate(), 0.42);
  assert.equal(fn.planDef(), 460);
});

test('реальная поддержка: 2400 ккал при −0,5 кг/нед ≈ 2950; один скачок воды почти не влияет', () => {
  const base = { body: weights('2026-12-14', 86, -0.5 / 7, 28), food: food('2026-12-14', 2400, 27) };
  const a = load({ S: emptyState(base) }).fn.tdeeEstimate();
  assert.ok(Math.abs(a.tdee - 2950) <= 20, `tdee ${a.tdee}`);
  const spike = { ...base, body: weights('2026-12-14', 86, -0.5 / 7, 28, i => (i === 1 ? 1.5 : 0)) };
  const b = load({ S: emptyState(spike) }).fn.tdeeEstimate();
  assert.ok(Math.abs(b.tdee - a.tdee) <= 60, `с выбросом ${b.tdee} против ${a.tdee}`);
});

test('в расчёт идут только полные дни: 3+ приёма и от 1000 ккал, либо отметка вручную', () => {
  const S = emptyState({ food: { '2026-12-10': [{ n: 'x', b: [1500, 1, 1, 1], g: 100, m: 0 }], '2026-12-11': food('2026-12-12', 2400, 1)['2026-12-11'] } });
  const { fn } = load({ S });
  assert.equal(fn.dayComplete('2026-12-10'), false, 'один приём');
  assert.equal(fn.dayComplete('2026-12-11'), true);
  S.fc['2026-12-10'] = 1; assert.equal(fn.dayComplete('2026-12-10'), true, 'отмечен вручную');
  S.fc['2026-12-11'] = 0; assert.equal(fn.dayComplete('2026-12-11'), false, 'исключён вручную');
});

test('коррекция калорий: шаг не больше 250 и не ниже 1700', () => {
  const S = emptyState({ body: weights('2026-12-14', 86, 0, 28), food: food('2026-12-14', 1800, 27) });
  const x = load({ S }).fn.calAdj();
  assert.ok(x && x.k >= 1700 && Math.abs(x.diff) <= 250, JSON.stringify(x));
});

test('КБЖУ записи и дня: граммы и порции', () => {
  const { fn } = load();
  assert.deepEqual(plain(fn.entryTotals({ b: [100, 10, 5, 2], g: 150 })), [150, 15, 7.5, 3]);
  assert.deepEqual(plain(fn.entryTotals({ b: [244, 29.5, 7.8, 14.2], q: 2 })), [488, 59, 15.6, 28.4]);
});
