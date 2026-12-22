// Run with: node --test
const test = require('node:test');
const assert = require('node:assert/strict');
const { BAYES, evalNum, tryNum, fp, pct, cnt, divSign, niceNum } = require('../js/bayes.js');

const near = (a, b, tol = 1e-12) => assert.ok(Math.abs(a - b) <= tol, `${a} is not close to ${b}`);
const posterior = (prior, liks) => BAYES.run(prior, liks).at(-1).post;
const allNear = (a, b) => { assert.equal(a.length, b.length); a.forEach((x, i) => near(x, b[i])); };

test('textbook problems give their hand-worked exact answers', () => {
  allNear(posterior([.01, .99], [[.9, .09]]), [10 / 109, 99 / 109]);                          // Pinker
  allNear(posterior([.01, .99], [[.9, .09], [.9, .09]]), [100 / 199, 99 / 199]);              // positive twice
  allNear(posterior([1 / 3, 1 / 3, 1 / 3], [[.5, 1, 0]]), [1 / 3, 2 / 3, 0]);                 // Monty Hall
  allNear(posterior([.01, .99], [[.8, .096]]), [800 / 10304, 9504 / 10304]);                  // Gigerenzer & Hoffrage
  allNear(posterior([.15, .85], [[.8, .2]]), [12 / 29, 17 / 29]);                             // cabs
  allNear(posterior([1e-6, 1 - 1e-6], [[.9, .01]]), [90 / 1000089, 999999 / 1000089]);        // psychic
  allNear(posterior([.5, .3, .2], [[.2, .6, .8]]), [10 / 44, 18 / 44, 16 / 44]);              // seismic test
  allNear(posterior([.25, .25, .25, .25], [[0, 1 / 6, 1 / 8, 1 / 12], [0, 0, 1 / 8, 1 / 12]]), [0, 0, 9 / 13, 4 / 13]); // dice
  allNear(posterior([.4, .3, .2, .1], [[.2, .8, .1, .5], [.9, .1, .3, .2]]), [72 / 112, 24 / 112, 6 / 112, 10 / 112]); // suspects
});

test('evidence order does not matter, and updating in steps equals updating at once', () => {
  const pr = [.2, .5, .3], a = [.9, .1, .4], b = [.3, .7, .6];
  allNear(posterior(pr, [a, b]), posterior(pr, [b, a]));
  allNear(posterior(pr, [a, b]), posterior(pr, [a.map((x, i) => x * b[i])]));
});

test('impossible evidence has no posterior', () => {
  assert.equal(BAYES.update([.5, .5], [0, 0]).post, null);
  assert.equal(BAYES.run([1, 0], [[0, 1], [.5, .5]]).length, 1);
});

test('odds, break-even prior and number of tests', () => {
  near(BAYES.fromOdds(BAYES.odds(.2) * BAYES.requiredLR(.2, .7)), .7);
  const p = BAYES.breakEvenPrior(.9, .09, .5);
  near(posterior([p, 1 - p], [[.9, .09]])[0], .5);
  assert.equal(BAYES.testsNeeded(.01, .9, .09, .5), 2);
  assert.equal(BAYES.testsNeeded(0, .9, 0, .5), Infinity);
  assert.equal(BAYES.testsNeeded(.1, .5, .5, .5), Infinity);
});

test('icon counts are whole and add up to N', () => {
  assert.deepEqual(BAYES.roundCounts([.009, .001, .0891, .9009], 1000), [9, 1, 89, 901]);
  assert.equal(BAYES.roundCounts([1 / 3, 1 / 3, 1 / 3], 100).reduce((a, b) => a + b), 100);
});

test('circle overlap has the requested area', () => {
  near(BAYES.lensArea(1, 1, 1), 2 * Math.PI / 3 - Math.sqrt(3) / 2);
  for (const [r1, r2, share] of [[1, 1, .3], [2, .5, .9], [3, 2.9, .01]]) {
    const want = share * Math.PI * Math.min(r1, r2) ** 2;
    near(BAYES.lensArea(r1, r2, BAYES.distForOverlap(r1, r2, want)), want, 1e-9);
  }
});

test('typed numbers', () => {
  const ok = { '.3': .3, '30%': .3, '30 %': .3, '1/3': 1 / 3, '1/1,000,000': 1e-6, '1e-6': 1e-6, '$1,000': 1000, '1.3(10)': 13,
    '2(−5) + 1': -9, '(1/2)%': .005, '(2)3': 6, '1 − .2 − .3': .5, '2+3*4': 14, '8/4/2': 1 };
  for (const [s, v] of Object.entries(ok)) near(evalNum(s), v);
  assert.equal(evalNum('  '), null);
  // these must be refused, not silently read as some other number
  for (const s of ['0,001', '0,5', '.5.5', '1 000', '1/0', '1,00', '(1', 'abc', '1e']) assert.ok(tryNum(s).err, s);
});

test('displayed numbers', () => {
  const want = [[10 / 109, '.0917'], [1 / 3, '.333'], [9.9, '9.9'], [1e-6, '10⁻⁶'], [9e-5, '9 × 10⁻⁵'], [9.96e-5, '10⁻⁴'],
    [.9996, '.9996'], [1 - 1e-6, '.999999'], [1, '1'], [0, '0'], [1234.5, '1,235']];
  for (const [x, s] of want) assert.equal(fp(x), s);
  assert.equal(pct(10 / 109), '9.2%'); assert.equal(pct(.99987), '99.987%'); assert.equal(pct(9e-5), '.009%');
  for (let k = 1; k < 1000; k++) assert.ok(pct(1 - k * 1e-6).length <= 10);
  assert.equal(cnt(89.1), '89'); assert.equal(cnt(8.12), '8.1'); assert.equal(cnt(9999.99), '10,000');
  assert.equal(divSign(9, 98, 10 / 109), '≈'); assert.equal(divSign(12, 29, 12 / 29), '=');
});

test('a filled-in prior reads back as the same number', () => {
  for (const x of [0, .99, 1 / 3, .667, 1e-7, 100 / 101, 1 - 1e-6]) near(evalNum(niceNum(x)), x, 1e-15);
});
