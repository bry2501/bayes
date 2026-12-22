/* ===================== Bayes engine (pure; tested in tests/bayes.test.js) ===================== */
const BAYES = (function () {
  // One step of Bayes' rule. prior: P(H_i), sums to 1. lik: P(what was observed | H_i).
  function update(prior, lik) {
    const joint = prior.map((p, i) => p * lik[i]);
    const total = joint.reduce((a, b) => a + b, 0);
    const post = total > 0 ? joint.map(j => j / total) : null;
    return { prior, lik, joint, total, post };
  }
  // Several pieces of evidence, each assumed independent given the hypothesis:
  // yesterday's posterior is today's prior.
  function run(prior, likSeq) {
    const steps = []; let cur = prior;
    for (const l of likSeq) { const s = update(cur, l); steps.push(s); if (!s.post) break; cur = s.post; }
    return steps;
  }
  const odds = p => (p >= 1 ? Infinity : p / (1 - p));
  const fromOdds = o => (o === Infinity ? 1 : o / (1 + o));
  // likelihood ratio needed to carry a prior to a target posterior
  const requiredLR = (prior, target) => odds(target) / odds(prior);
  // the prior at which the evidence leaves you exactly at the target posterior
  function breakEvenPrior(l1, l0, target) { const a = target * l0, b = (1 - target) * l1; return a + b > 0 ? a / (a + b) : NaN; }
  // how many independent pieces of this evidence it takes to reach the target
  function testsNeeded(prior, l1, l0, target) {
    if (prior >= target) return 0;
    if (prior <= 0) return Infinity;   // no evidence can move a prior of 0
    if (l0 === 0) return l1 > 0 ? 1 : Infinity;
    const lr = l1 / l0; if (!(lr > 1)) return Infinity;
    const need = requiredLR(prior, target);
    return Math.max(1, Math.ceil(Math.log(need) / Math.log(lr) - 1e-9));
  }
  // round shares of N to whole counts that still add up to N (largest remainder)
  function roundCounts(vals, N) {
    const raw = vals.map(v => v * N), fl = raw.map(Math.floor);
    let rest = N - fl.reduce((a, b) => a + b, 0);
    raw.map((r, i) => [r - fl[i], i]).sort((a, b) => b[0] - a[0]).forEach(([, i]) => { if (rest > 0) { fl[i]++; rest--; } });
    return fl;
  }
  // area shared by two circles of radius r1, r2 whose centres are d apart
  function lensArea(r1, r2, d) {
    if (d >= r1 + r2) return 0;
    if (d <= Math.abs(r1 - r2)) return Math.PI * Math.min(r1, r2) ** 2;
    const a = r1 * r1 * Math.acos(clampU((d * d + r1 * r1 - r2 * r2) / (2 * d * r1)));
    const b = r2 * r2 * Math.acos(clampU((d * d + r2 * r2 - r1 * r1) / (2 * d * r2)));
    const c = 0.5 * Math.sqrt(Math.max(0, (-d + r1 + r2) * (d + r1 - r2) * (d - r1 + r2) * (d + r1 + r2)));
    return a + b - c;
  }
  const clampU = v => Math.max(-1, Math.min(1, v));
  // centre distance that makes the shared area equal to `area` (area-proportional Venn diagram)
  function distForOverlap(r1, r2, area) {
    const lo0 = Math.abs(r1 - r2), hi0 = r1 + r2, full = Math.PI * Math.min(r1, r2) ** 2;
    if (area <= 0) return hi0;
    if (area >= full) return lo0;
    let lo = lo0, hi = hi0;
    for (let i = 0; i < 80; i++) { const mid = (lo + hi) / 2; if (lensArea(r1, r2, mid) > area) lo = mid; else hi = mid; }
    return (lo + hi) / 2;
  }
  return { update, run, odds, fromOdds, requiredLR, breakEvenPrior, testsNeeded, roundCounts, lensArea, distForOverlap };
})();

/* ===== Numbers typed in boxes: 5, −10, .3, 1/3, 35%, $1,000, 1.3(10), 2(−5) + 1, 1e-6 ===== */
function evalNum(src) {
  let s = String(src == null ? '' : src).replace(/[−–—]/g, '-').replace(/[·×∙]/g, '*').replace(/\$/g, '').trim();
  // thousands commas only in a well-formed number: 1,000 but not 0,001 (a decimal comma, which is then reported as an error)
  s = s.replace(/(^|[^\d.,])([1-9]\d{0,2}(?:,\d{3})+)(?![\d,])/g, (_, a, b) => a + b.replace(/,/g, ''));
  if (!s) return null;
  let i = 0;
  const err = m => { throw new Error(m); };
  const ws = () => { while (i < s.length && s[i] === ' ') i++; };
  const peek = () => { ws(); return s[i]; };
  function expr() { let v = term(); for (;;) { const c = peek(); if (c === '+') { i++; v += term(); } else if (c === '-') { i++; v -= term(); } else return v; } }
  function term() {
    let v = unary();
    for (;;) {
      const c = peek();
      if (c === '*') { i++; v *= unary(); }
      else if (c === '/') { i++; const d = unary(); if (d === 0) err('Division by zero'); v /= d; }
      else if (c === '(' || (c && /[\d.]/.test(c) && /[)%]\s*$/.test(s.slice(0, i)))) v *= atom();   // 1.3(10), (2)3; but “.5.5” is a typo, not .25
      else return v;
    }
  }
  function unary() { const c = peek(); if (c === '-') { i++; return -unary(); } if (c === '+') { i++; return unary(); } return atom(); }
  function atom() {
    const c = peek();
    if (c === undefined) err('Ends too early');
    if (c === '(') { i++; const v = expr(); if (peek() !== ')') err('Missing “)”'); i++; return percent(v); }
    const m = /^(\d+(\.\d*)?|\.\d+)([eE][-+]?\d+)?/.exec(s.slice(i));
    if (!m) err('Unexpected “' + c + '”');
    i += m[0].length;
    return percent(parseFloat(m[0]));
  }
  function percent(v) { while (peek() === '%') { i++; v /= 100; } return v; }
  const v = expr(); ws();
  if (i < s.length) err('Unexpected “' + s[i] + '”');
  if (!isFinite(v)) err('Not a number');
  return v;
}
function tryNum(s) { try { return { v: evalNum(s) }; } catch (e) { return { err: e.message }; } }

/* ===== Numbers the way the textbooks print them: .0917, .333, 9.9, 10⁻⁶ ===== */
const SUP = { '-': '⁻', 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹' };
function fp(x) {
  if (x === Infinity) return '∞'; if (x === -Infinity) return '−∞';
  if (x == null || !isFinite(x)) return '—';
  if (x === 0) return '0';
  const a = Math.abs(x); let s;
  if (a >= 1000) s = Math.round(x).toLocaleString('en-US');
  else if (a >= 1) s = (+x.toPrecision(3)).toString();
  else if (a >= 1e-4) { s = (+x.toPrecision(3)).toString(); if (+s === 1) s = (+x.toPrecision(Math.min(12, 2 + Math.ceil(-Math.log10(1 - a))))).toString(); }
  else {
    const [mn, e] = a.toExponential(1).split('e').map(Number);   // rounds first, so 9.96e-5 is 10⁻⁴, not “10 × 10⁻⁵”
    const pow = '10' + String(e).split('').map(ch => SUP[ch]).join('');
    return (x < 0 ? '−' : '') + (mn === 1 ? pow : String(mn) + ' × ' + pow);
  }
  if (/e/.test(s)) s = x.toPrecision(3);
  return s.replace(/^(-?)0\./, '$1.').replace(/^-/, '−');
}
function pct(x) {
  if (x == null || !isFinite(x)) return '—';
  if (x <= 0) return '0%'; if (x >= 1) return '100%';
  if (x < 0.001) return fp(x * 100) + '%';
  if (x > 0.999) return +(100 - +((1 - x) * 100).toPrecision(2)).toPrecision(15) + '%';
  return (x * 100).toFixed(1).replace(/\.0$/, '') + '%';
}
// counts out of a population: 89.1 → 89, 8.1 → 8.1, 1,000
const cntVal = v => (v >= 10 ? Math.round(v) : +v.toPrecision(2));   // the number that cnt() displays
function cnt(v) {
  if (v == null || !isFinite(v)) return '—';
  return v >= 10 ? cntVal(v).toLocaleString('en-US') : fp(cntVal(v));
}
// “=” if dividing the counts as displayed gives the exact answer as displayed, else “≈”: 9 ÷ 98 ≈ .0917
const divSign = (shownA, shownB, exact) => (shownB > 0 && fp(shownA / shownB) !== fp(exact) ? '≈' : '=');
// odds as “1 to 9.9” or “2 to 1”
function oddsStr(o) {
  if (o == null || isNaN(o)) return '—';
  if (o === Infinity) return '1 to 0'; if (o === 0) return '0 to 1';
  return o >= 1 ? fp(o) + ' to 1' : '1 to ' + fp(1 / o);
}
// a number as someone would type it: .99, 1/3, 0
function niceNum(x) {
  if (Math.abs(x) < 1e-12) return '0';
  for (let d = 1; d <= 100; d++) { const k = Math.round(x * d); if (Math.abs(k / d - x) < 1e-12) return d === 1 ? String(k) : Number.isInteger(k * 1000 / d) ? String(+(k / d).toFixed(3)).replace(/^0\./, '.') : `${k}/${d}`; }
  return String(+x.toPrecision(15)).replace(/^0\./, '.');
}

if (typeof module !== 'undefined') module.exports = { BAYES, evalNum, tryNum, fp, pct, cnt, cntVal, divSign, oddsStr, niceNum };
