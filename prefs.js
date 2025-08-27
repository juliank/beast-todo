// Deprecated legacy JS preferences module. See src/prefs.ts.

export function loadPref(key, fallback) {
  try { const v = localStorage.getItem(key); return v === null ? fallback : v; } catch { /* ignore storage errors */ return fallback; }
}
export function savePref(key, value) {
  try { localStorage.setItem(key, value); } catch { /* ignore */ }
}
export function loadBooleanPref(key, fallback=true) {
  const v = loadPref(key, fallback ? 'on':'off');
  return v === 'on';
}
export function saveBooleanPref(key, val) { savePref(key, val ? 'on':'off'); }
