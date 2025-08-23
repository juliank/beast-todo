import { isValidDateString, uuidv4 } from './util.js';
import type { Todo } from './types.d.ts';

export function normalizeImported(raw: string): Todo[] {
  const data = JSON.parse(raw);
  if(!Array.isArray(data)) throw new Error('Invalid');
  const MAX=5000;
  const seen=new Set<string>();
  const valid:any[]=[];
  for(const item of data){
    if(!item || typeof item.title!=='string') continue;
    let id = (item.id && typeof item.id==='string')? item.id as string : null;
    if(!id || seen.has(id)) id = (typeof crypto!=='undefined' && (crypto as any).randomUUID)?(crypto as any).randomUUID():uuidv4();
  seen.add(id as string);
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