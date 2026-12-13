import test from 'node:test';
import assert from 'node:assert/strict';
import { load, emptyState, plain } from './helpers.mjs';

const { fn, run } = load();
const first = (q) => { const r = fn.phraseParse(q); return r && r[0]; };

test('количество: числа, слова, дроби, граммы', () => {
  const a = fn.parseAmt('2 яйца'); assert.equal(a.n, 2); assert.deepEqual([...a.rest], ['яйца']);
  assert.equal(fn.parseAmt('150 г гречки').g, 150);
  assert.equal(fn.parseAmt('полтора банана').n, 1.5);
  assert.equal(fn.parseAmt('1/2 авокадо').n, 0.5);
});

test('фраза разбирается на продукты с весом по порциям из базы', () => {
  const r = fn.phraseParse('2 яйца, 150 г гречки, протеин');
  assert.equal(r.length, 3);
  assert.equal(r[0].it.n, 'Яйцо куриное'); assert.equal(r[0].g, 110);
  assert.equal(r[1].it.n, 'Гречка варёная'); assert.equal(r[1].g, 150);
  assert.equal(r[2].it.n, 'Протеин на молоке 2,5%');
});

test('поиск: при равном счёте — базовый продукт раньше блюда', () => {
  assert.equal(fn.searchLocal('яйцо')[0].n, 'Яйцо куриное');
  assert.equal(fn.searchLocal('рис')[0].n, 'Рис белый варёный');
  assert.equal(fn.searchLocal('сыр')[0].n, 'Сыр твёрдый (гауда, российский)');
});

test('мои продукты выше базы, частые — выше редких', () => {
  const S = emptyState({ my: [{ n: 'Гречка моя', b: [110, 4, 1, 21] }] });
  const ctx = load({ S });
  assert.equal(ctx.fn.searchLocal('гречка')[0].n, 'Гречка моя');
  const S2 = emptyState({ freq: { 'Яйцо варёное': 10 } });
  assert.equal(load({ S: S2 }).fn.searchLocal('яйцо')[0].n, 'Яйцо варёное');
});

test('блюдо из ингредиентов: продукты до готовки и вес «по штукам»', () => {
  const names = plain(fn.recParse('рис 300 г, куриное бедро 500 г, морковь 200 г, яйца 2 шт').map(x => x.it.n));
  assert.deepEqual(names, ['Рис белый (сухой)', 'Куриное бедро без кожи (сырой вес)', 'Морковь', 'Яйцо куриное']);
  assert.equal(fn.recParse('яйца 2 шт')[0].g, 110);
});

test('вся встроенная база проходит проверку КБЖУ', () => {
  assert.equal(run('FOOD_DB.filter(it => !validB(it.b)).length'), 0);
  assert.ok(run('FOOD_DB.length') > 1000);
});
