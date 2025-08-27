// Deprecated legacy JS import normalization. See src/import-normalize.ts.

import { isValidDateString } from './util.js';

// Normalize imported raw JSON string of todos; returns validated array.
export function normalizeImported(raw){
  const data = JSON.parse(raw);
  if(!Array.isArray(data)) throw new Error('Invalid');
  const MAX=5000;
  const seen=new Set();
  const valid=[];
  for(const item of data){
    if(!item || typeof item.title!=='string') continue;
    let id = (item.id && typeof item.id==='string')? item.id : null;
    if(!id || seen.has(id)) id = (crypto.randomUUID?crypto.randomUUID():Math.random().toString(36).slice(2));
    seen.add(id);
    valid.push({ ...item, id });
    if(valid.length>=MAX) break;
  }
  const now=Date.now();
  return valid.map(v=>({
    id: v.id,
    title: String(v.title).trim().slice(0,200)||'Untitled',
    description: v.description? String(v.description).slice(0,500):'',
    completed: !!v.completed,
    createdAt: typeof v.createdAt==='number'? v.createdAt: now,
    updatedAt: typeof v.updatedAt==='number'? v.updatedAt: now,
    due: isValidDateString(v.due)? v.due: null
  }));
}
