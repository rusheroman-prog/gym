import test from 'node:test';
import assert from 'node:assert/strict';
import { load } from './helpers.mjs';

const { fn } = load();
const d = (s) => fn.fromIso(s);

test('ISO-даты: туда и обратно, сложение и разница дней', () => {
  assert.equal(fn.iso(d('2026-12-31')), '2026-12-31');
  assert.equal(fn.iso(fn.addDays(d('2026-12-31'), 1)), '2027-01-01');
  assert.equal(fn.diffDays(d('2027-03-01'), d('2027-02-28')), 1);
  assert.equal(fn.diffDays(d('2028-03-01'), d('2028-02-28')), 2, 'високосный год');
  assert.equal(fn.iso(fn.mondayOf(d('2026-12-20'))), '2026-12-14');
});

test('недели программы считаются от понедельника 28.09.2026', () => {
  assert.equal(fn.weekNo(d('2026-09-28')), 1);
  assert.equal(fn.weekNo(d('2026-10-04')), 1);
  assert.equal(fn.weekNo(d('2026-10-05')), 2);
  assert.equal(fn.weekNo(d('2026-12-14')), 12);
});

test('A и B чередуются по тренировкам Пн/Ср/Пт и не сбиваются между неделями', () => {
  const seq = [];
  for (let i = 0; i < 21; i++) { const w = fn.workoutFor(fn.addDays(d('2026-09-28'), i)); if (w) seq.push(w); }
  assert.deepEqual(seq, ['A', 'B', 'A', 'B', 'A', 'B', 'A', 'B', 'A']);
  assert.equal(fn.workoutFor(d('2026-12-15')), null, 'вторник — отдых');
  assert.equal(fn.workoutFor(d('2026-12-14')), 'B');
  assert.equal(fn.iso(fn.nextTraining(d('2026-12-15'))), '2026-12-16');
});

test('разгрузка — каждая 7-я неделя: 14, 21…', () => {
  const deloads = [];
  for (let w = 1; w <= 22; w++) if (fn.isDeload(fn.addDays(d('2026-09-28'), (w - 1) * 7))) deloads.push(w);
  assert.deepEqual(deloads, [7, 14, 21]);
  assert.equal(fn.isDeload(d('2026-12-28')), true);
  assert.equal(fn.isDeload(d('2027-01-04')), false);
});

test('вес из поля ввода: «88,4», «88.4», «884» → 88,4; мусор → null', () => {
  assert.equal(fn.parseWeight('88,4'), 88.4);
  assert.equal(fn.parseWeight('88.4'), 88.4);
  assert.equal(fn.parseWeight('884'), 88.4);
  assert.equal(fn.parseWeight('88 4'), 88.4);
  assert.equal(fn.parseWeight('5'), null);
  assert.equal(fn.parseWeight('abc'), null);
});
