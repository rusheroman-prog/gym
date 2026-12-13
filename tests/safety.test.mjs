import test from 'node:test';
import assert from 'node:assert/strict';
import { load, emptyState, plain } from './helpers.mjs';

const { fn, run } = load();

test('cleanText убирает разметку, кавычки и управляющие символы', () => {
  assert.equal(fn.cleanText('<img src=x onerror=alert(1)>Жим'), 'img src=x onerror=alert(1)Жим');
  assert.equal(fn.cleanText('a"b`c\u0000d  e'), 'abcd e');
  assert.equal(fn.cleanText('x'.repeat(100), 10).length, 10);
});

test('своё упражнение с HTML в названии не попадает в разметку', () => {
  const S = emptyState({ cfg: { cex: { cabc: { name: '<b onmouseover="x()">Тяга</b>', sets: 3, lo: 8, hi: 12, kind: 'w' } } } });
  const ctx = load({ S });
  ctx.fn.applyProgram();
  const name = ctx.run('EX.cabc.name');
  assert.ok(!/[<>"]/.test(name), name);
});

test('Open Food Facts: нереальные КБЖУ и пустые названия отбрасываются', () => {
  const ok = fn.offMap({ product_name: 'Йогурт "Деревенский"', brands: 'Х, Y', code: '460', nutriments: { 'energy-kcal_100g': 80, proteins_100g: 4, fat_100g: 3, carbohydrates_100g: 9 } });
  assert.equal(ok.n, 'Йогурт Деревенский'); assert.equal(ok.brand, 'Х');
  assert.equal(fn.offMap({ product_name: 'Ошибка', nutriments: { 'energy-kcal_100g': 4000 } }), null);
  assert.equal(fn.offMap({ product_name: 'Ошибка', nutriments: { 'energy-kcal_100g': 100, proteins_100g: 80, fat_100g: 50 } }), null);
  assert.equal(fn.offMap({ product_name: '', nutriments: { 'energy-kcal_100g': 100 } }), null);
});

test('проверка копии: битые записи выбрасываются, целые — сохраняются как есть', () => {
  const good = { w: 'A', done: true, ex: { squat: { wt: 60, r: [10, 10, 10], rir: 1 } } };
  const d = {
    days: { '2026-12-14': good, 'плохая-дата': good, '2026-12-16': { w: 'B', ex: { row: { wt: 'много', r: [10] } } } },
    body: { '2026-12-14': { w: 85.2, t: 92, x: 5 }, '2026-12-15': { w: 900 } },
    food: { '2026-12-14': [{ n: 'Гречка', b: [110, 4, 1, 21], g: 150, m: 1 }, { n: 'x', b: [1, 2], g: 1, m: 0 }, { n: 'Шейк', b: [244, 29.5, 7.8, 14.2], q: 1, m: 0 }] },
    my: [{ n: '<script>', b: [100, 1, 1, 1] }, { n: 'bad', b: [-5, 1, 1, 1] }],
    sets: [], cfg: { kbju: { k: 99999, p: 1, f: 1, c: 1 }, theme: 'violet' }, fc: { '2026-12-14': 1, '2026-12-15': 7 },
  };
  const { data, dropped } = plain(fn.validateBackup(d));
  assert.deepEqual(Object.keys(data.days), ['2026-12-14', '2026-12-16']);
  assert.deepEqual(data.days['2026-12-14'], good);
  assert.deepEqual(Object.keys(data.days['2026-12-16'].ex), []);
  assert.deepEqual(data.body, { '2026-12-14': { w: 85.2, t: 92 } });
  assert.equal(data.food['2026-12-14'].length, 2);
  assert.deepEqual(data.my.map(x => x.n), ['script']);
  assert.equal(data.cfg.kbju, undefined); assert.equal(data.cfg.theme, 'violet');
  assert.deepEqual(data.fc, { '2026-12-14': 1 });
  assert.equal(dropped, 8);
});

test('миграции: старые данные (v3) поднимаются до текущей версии, новые не трогаются', () => {
  assert.equal(run('SCHEMA'), 4);
  const st = { days: {}, body: { '2026-12-14': { w: 85 } }, food: {}, my: [{ n: 'a"b', b: [1, 1, 1, 1] }], sets: [], cfg: {}, fc: {} };
  const out = fn.migrateState(JSON.parse(JSON.stringify(st)), 3);
  assert.equal(out.my[0].n, 'ab');
  const same = fn.migrateState(st, 4);
  assert.equal(same, st);
});
