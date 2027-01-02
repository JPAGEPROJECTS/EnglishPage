// node scripts/noche.test.mjs
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const { esDeNoche, aMin, texto12 } = createRequire(import.meta.url)('../../noche.js');

const d = aMin('20:00'), h = aMin('06:00');
assert.equal(esDeNoche(aMin('20:00'), d, h), true);
assert.equal(esDeNoche(aMin('19:59'), d, h), false);
assert.equal(esDeNoche(aMin('05:59'), d, h), true);
assert.equal(esDeNoche(aMin('06:00'), d, h), false);
assert.equal(esDeNoche(d, d, d), false);
assert.equal(esDeNoche(aMin('13:00'), aMin('12:00'), aMin('14:00')), true);
assert.equal(esDeNoche(aMin('14:00'), aMin('12:00'), aMin('14:00')), false);
assert.equal(texto12('20:00'), '8:00 p. m.');
assert.equal(texto12('00:05'), '12:05 a. m.');
console.log('noche.js: OK');
