// Загружает food-db.js и core.js в изолированный контекст Node — без браузера и Telegram.
// Даты в приложении локальные, программа живёт по Ташкенту: фиксируем часовой пояс и «сегодня».
import vm from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

process.env.TZ = 'Asia/Tashkent';
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const src = ['food-db.js', 'core.js'].map(f => [f, fs.readFileSync(path.join(root, f), 'utf8')]);

export function emptyState(extra = {}) {
  return { cfg: {}, days: {}, body: {}, food: {}, fc: {}, my: [], sets: [], freq: {}, ...extra };
}

/** Новый контекст: today — 'YYYY-MM-DD' (полдень по Ташкенту), S — состояние приложения. */
export function load({ today = '2026-12-14', S = emptyState() } = {}) {
  const ctx = vm.createContext({ console, S });
  const [y, m, d] = today.split('-').map(Number);
  const now = new Date(y, m - 1, d, 12).getTime();
  vm.runInContext(`(() => { const R = Date; globalThis.Date = class extends R {
    constructor(...a){ if (a.length) super(...a); else super(${now}); } static now(){ return ${now}; } }; })()`, ctx);
  for (const [f, code] of src) vm.runInContext(code, ctx, { filename: f });
  const run = (expr) => vm.runInContext(expr, ctx);
  return { ctx, S, run, fn: new Proxy({}, { get: (_, name) => vm.runInContext(name, ctx) }) };
}

/** Тренировка: [дата, вес, повторы, rir?] → запись в S.days для упражнения key. */
export function withSessions(S, key, list, w = 'A') {
  S.days = {};
  for (const [ds, wt, r, rir] of list) S.days[ds] = { w, done: true, ex: { [key]: { wt, r, ...(rir != null ? { rir } : {}) } } };
  return S;
}

/** Объект из контекста core.js → обычный объект Node (у контекста свои Array и Object). */
export const plain = (x) => JSON.parse(JSON.stringify(x));
