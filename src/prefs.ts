export function loadPref(key: string, fallback: string | null): string | null {
  try { const v = localStorage.getItem(key); return v === null ? fallback : v; } catch { return fallback; }
}
export function savePref(key: string, value: string): void {
  try { localStorage.setItem(key, value); } catch { /* ignore */ }
}
export function loadBooleanPref(key: string, fallback=true): boolean {
  const v = loadPref(key, fallback ? 'on':'off');
  return v === 'on';
}
export function saveBooleanPref(key: string, val: boolean): void { savePref(key, val ? 'on':'off'); }