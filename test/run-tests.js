/* global process */
import { runStateTests } from './state.test.js';
import { runUtilTests } from './util.test.js';
import { runNormalizeTests } from './import-normalize.test.js';
import { runDomTests } from './dom.test.js';

const results = [];
async function run(name, fn){
  try { const msg = await fn(); results.push({ name, status:'OK', msg }); }
  catch(err){ results.push({ name, status:'FAIL', msg: err.message }); }
}

await run('State', runStateTests);
await run('Util', runUtilTests);
await run('ImportNormalization', runNormalizeTests);
await run('DOM', runDomTests);

let failed = 0;
for(const r of results){
  const line = `${r.status === 'OK' ? '✓' : '✗'} ${r.name}${r.msg? ' - '+r.msg:''}`;
  console.log(line);
  if(r.status !== 'OK') failed++;
}
if(failed){
  console.error(`\n${failed} test group(s) failed.`);
  process.exit(1);
} else {
  console.log('\nAll test groups passed.');
}
