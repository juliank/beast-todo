import { isValidDateString } from '../util.js';

function assert(c,m){ if(!c) throw new Error(m||'Assertion failed'); }

export function runUtilTests(){
  assert(isValidDateString('2025-01-31'), 'valid date rejected');
  assert(!isValidDateString('2025-13-01'), 'invalid month accepted');
  assert(!isValidDateString('not-a-date'), 'nonsense accepted');
  return 'Util tests passed';
}
