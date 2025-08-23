import { normalizeImported } from '../import-normalize.js';

function assert(c,m){ if(!c) throw new Error(m||'Assertion failed'); }

export function runNormalizeTests(){
  const raw = JSON.stringify([
    { title:'A', id:'dup', createdAt: 1, updatedAt:1, due:'2030-01-01' },
    { title:'B', id:'dup', due:'invalid-date' },
    { notTitle:'skip' }
  ]);
  const out = normalizeImported(raw);
  assert(out.length===2, 'expected 2 valid');
  assert(out[0].id !== out[1].id, 'ids not de-duplicated');
  assert(out[0].title==='A', 'first title mismatch');
  assert(out[1].due===null, 'invalid due not nulled');
  return 'Normalization tests passed';
}
