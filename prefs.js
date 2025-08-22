import { GROUP_KEY, THEME_KEY } from './constants.js';

export function loadPref(key, fallback) {
  try { const v = localStorage.getItem(key); return v === null ? fallback : v; } catch { return fallback; }
}
export function savePref(key, value) {
  try { localStorage.setItem(key, value); } catch {}
}
export function loadBooleanPref(key, fallback=true) {
  const v = loadPref(key, fallback ? 'on':'off');
  return v === 'on';
}
export function saveBooleanPref(key, val) { savePref(key, val ? 'on':'off'); }
