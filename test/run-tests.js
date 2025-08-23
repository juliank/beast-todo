/* global process */
import { runStateTests } from './state.test.js';
import { runUtilTests } from './util.test.js';
import { runNormalizeTests } from './import-normalize.test.js';

const results = [];
function run(name, fn){
  try { const msg = fn(); results.push({ name, status:'OK', msg }); }
  catch(err){ results.push({ name, status:'FAIL', msg: err.message }); }
}

run('State', runStateTests);
run('Util', runUtilTests);
run('ImportNormalization', runNormalizeTests);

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
