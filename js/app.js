/* ===================== Bayes Drafter ===================== */
const $ = s => document.querySelector(s);
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const IS_MAC = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent || '');
const MOD = IS_MAC ? '⌘' : 'Ctrl+';
const SUBS = '₀₁₂₃₄₅₆₇₈₉';
const subN = n => String(n).split('').map(d => SUBS[+d]).join('');
const frac = (a, b) => `<span class="frac"><span>${a}</span><span>${b}</span></span>`;
const HC = i => `var(--h${i % 6})`;
const MAXH = 6, MAXE = 4;

/* ---------- examples ---------- */
const EX = [
  { key: 'mammo', group: 'Pinker, Rationality', name: 'Breast cancer screening (ch. 5)',
    caption: 'Pinker’s example: 1% of women have breast cancer, the test catches 90% of cancers, and it comes back positive for 9% of women without cancer. A woman tests positive. Doctors’ most popular answer was 80 to 90%; Bayes’ rule gives about 9%. Pinker then retells it in counts: of 1,000 women, 98 test positive and 9 of them have cancer.',
    hyps: [['Cancer', '1%'], ['No cancer', '']], evs: [{ name: 'Mammogram', yes: 'Positive', no: 'Negative', result: 'yes', lik: ['90%', '9%'] }], pop: '1000', unit: 'women' },
  { key: 'mammo2', group: 'Pinker, Rationality', name: 'The same test, positive twice',
    caption: 'Pinker’s numbers, plus a second test with the same accuracy that comes back positive too. The second test is for illustration and is assumed independent of the first given the truth. Yesterday’s posterior becomes today’s prior: about .09 after the first test, about .50 after the second.',
    hyps: [['Cancer', '1%'], ['No cancer', '']], evs: [{ name: 'Mammogram', yes: 'Positive', no: 'Negative', result: 'yes', lik: ['90%', '9%'] }, { name: 'Second test', yes: 'Positive', no: 'Negative', result: 'yes', lik: ['90%', '9%'] }], pop: '1000', unit: 'women' },
  { key: 'monty', group: 'Pinker, Rationality', name: 'The Monty Hall problem (ch. 1)',
    caption: 'You pick door 1. Monty, who knows where the car is and never reveals it, opens door 3. If the car is behind door 1 he could have opened door 2 or 3 (½ each); if it is behind door 2 he had to open door 3; if it is behind door 3 he could not open it. Switching wins 2 times in 3.',
    hyps: [['Car behind door 1', '1/3'], ['Car behind door 2', '1/3'], ['Car behind door 3', '']], evs: [{ name: 'Monty’s move', yes: 'Opens door 3', no: 'Opens door 2', result: 'yes', lik: ['1/2', '1', '0'] }], pop: '300', unit: 'games' },
  { key: 'gh', group: 'Gigerenzer & Hoffrage (1995)', name: 'Mammography in natural frequencies',
    caption: 'The version Gigerenzer and Hoffrage used to show that counts beat percentages: 1% prevalence, 80% of cancers detected, 9.6% false positives. In counts, 10 of 1,000 women have cancer and 8 of them test positive; 95 of the 990 without cancer also test positive. The answer is about 7.8%.',
    hyps: [['Cancer', '1%'], ['No cancer', '']], evs: [{ name: 'Mammogram', yes: 'Positive', no: 'Negative', result: 'yes', lik: ['80%', '9.6%'] }], pop: '1000', unit: 'women' },
  { key: 'cab', group: 'Kahneman & Tversky', name: 'The cab problem',
    caption: 'The classic base-rate problem: 85% of a city’s cabs are Green and 15% Blue. A witness to a hit-and-run says the cab was Blue, and tests show the witness names the colour correctly 80% of the time. Most people answer 80%; the base rate pulls it down to about 41%.',
    hyps: [['Blue cab', '15%'], ['Green cab', '']], evs: [{ name: 'Witness', yes: 'Says “Blue”', no: 'Says “Green”', result: 'yes', lik: ['80%', '20%'] }], pop: '100', unit: 'cabs' },
  { key: 'psychic', group: 'Extraordinary claims', name: 'A psychic passes a test',
    caption: 'Hume on miracles and Sagan’s “extraordinary claims require extraordinary evidence,” in Bayesian terms. A one-in-a-million prior for real psychic powers, and a test that a genuine psychic would pass 90% of the time but luck or a trick passes 1% of the time. Numbers for illustration. Odds show why: the evidence multiplies the odds by 90, but the prior odds are a million to one against.',
    hyps: [['Real psychic powers', '1/1000000'], ['Luck or a trick', '']], evs: [{ name: 'Test', yes: 'Passes', no: 'Fails', result: 'yes', lik: ['90%', '1%'] }], pop: '1000000', unit: 'claimants' },
  { key: 'oil', group: 'Decision analysis', name: 'Flipping a tree: the seismic test',
    caption: 'The situation where decision analysts flip a probability tree (Clemen & Reilly do it with PrecisionTree). You know the numbers in the order “state of the ground, then test result,” but you learn them in the order “test result, then the ground.” Switch the Probability tree to Flipped to see the tree the decision needs. Numbers for illustration.',
    hyps: [['Dry', '.5'], ['Wet', '.3'], ['Soaking', '']], evs: [{ name: 'Seismic test', yes: 'Closed structure', no: 'Open structure', result: 'yes', lik: ['.2', '.6', '.8'] }], pop: '100', unit: 'sites', tree: { view: 'flipped' } },
  { key: 'dice', group: 'Several hypotheses', name: 'Which die was rolled? (4 dice)',
    caption: 'A version of Allen Downey’s dice problem (Think Bayes). A box holds a 4-, 6-, 8- and 12-sided die; one is picked at random and rolled twice. The first roll is a 5, which rules out the 4-sided die; the second is a 7, which rules out the 6-sided die too. Each surviving die is favoured in proportion to how likely it was to produce those rolls, so the smaller the die, the stronger it gets.',
    hyps: [['4-sided die', '1/4'], ['6-sided die', '1/4'], ['8-sided die', '1/4'], ['12-sided die', '']],
    evs: [{ name: 'First roll', yes: 'Rolls a 5', no: 'Something else', result: 'yes', lik: ['0', '1/6', '1/8', '1/12'] },
          { name: 'Second roll', yes: 'Rolls a 7', no: 'Something else', result: 'yes', lik: ['0', '0', '1/8', '1/12'] }], pop: '1000', unit: 'games' },
  { key: 'suspects', group: 'Several hypotheses', name: 'Four suspects, two clues',
    caption: 'A whodunit with four suspects. Opportunity sets the priors. The first clue, muddy prints under the window, points to the gardener; the second, a safe opened with its combination rather than forced, swings the case back to the butler. The Answer card shows each step. Numbers for illustration.',
    hyps: [['The butler', '.4'], ['The gardener', '.3'], ['The cook', '.2'], ['The chauffeur', '']],
    evs: [{ name: 'Clue 1', yes: 'Muddy prints', no: 'No prints', result: 'yes', lik: ['.2', '.8', '.1', '.5'] },
          { name: 'Clue 2', yes: 'Safe opened by combination', no: 'Safe forced', result: 'yes', lik: ['.9', '.1', '.3', '.2'] }], pop: '1000', unit: 'cases' },
];

/* ---------- problems ---------- */
const LS_KEY = 'bd.v1';
let problems = [], cur = null, db = null, undoS = [], redoS = [], lastKey = '', lastT = 0, lastOwnId = null;
const uid = () => 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const deep = o => JSON.parse(JSON.stringify(o));
function normalize(p) {
  const hs = Array.isArray(p.hyps) && p.hyps.length >= 2 ? p.hyps : [{ name: '' }, { name: '' }];
  // each row is labelled H₁, H₂, … permanently; `name` is the optional description.
  // Old default names (“H”, “H₂”, or “Not H” beside other hypotheses) duplicate that label, so they are cleared.
  const nH = Math.min(hs.length, MAXH);
  p.hyps = hs.slice(0, MAXH).map(h => {
    let d = h.name == null ? '' : h.name;
    if (/^H[₀-₉]*$/.test(d.trim()) || (nH > 2 && d.trim() === 'Not H')) d = '';
    return { name: d, sym: h.sym == null ? '' : h.sym, prior: h.prior == null ? '' : h.prior };
  });
  p.evs = (Array.isArray(p.evs) ? p.evs : []).slice(0, MAXE).map(e => ({ name: e.name == null ? '' : e.name, yes: e.yes == null ? 'Yes' : e.yes, no: e.no == null ? 'No' : e.no,
    result: ['yes', 'no', 'off'].includes(e.result) ? e.result : 'yes', lik: p.hyps.map((_, i) => (e.lik && e.lik[i] != null ? e.lik[i] : '')) }));
  p.pop = p.pop == null ? '1000' : p.pop; p.unit = p.unit == null ? 'cases' : p.unit;
  p.focus = clamp(p.focus | 0, 0, p.hyps.length - 1);
  p.tree = Object.assign({ view: 'forward', mode: 'prob', only: false }, p.tree || {});
  p.pic = Object.assign({ mode: 'icons', only: false }, p.pic || {});
  p.venn = Object.assign({ div: 'post', mode: 'prob' }, p.venn || {});
  delete p.graph; delete p.graphWin; delete p.gx; delete p.back;
  p.back = Object.assign({ p: '', t: '', l1: '', l0: '' }, p.back || {});
  return p;
}
function fromExample(ex) {
  return normalize({ id: 'ex-' + ex.key, example: true, src: ex.key, name: ex.name, caption: ex.caption,
    hyps: ex.hyps.map(([name, prior]) => ({ name, prior })), evs: deep(ex.evs), pop: ex.pop, unit: ex.unit, tree: ex.tree ? deep(ex.tree) : undefined });
}
function blankProblem() {
  return normalize({ id: uid(), name: 'Untitled problem', caption: '', hyps: [{ name: '', prior: '' }, { name: '', prior: '' }],
    evs: [{ name: 'Evidence', yes: 'Yes', no: 'No', result: 'yes', lik: ['', ''] }], pop: '1000', unit: 'cases', updated: Date.now(), pristine: true });
}
const serialize = p => { const o = deep(p); delete o.example; delete o.synced; return o; };
const snap = () => JSON.stringify(serialize(cur));
function restore(s) { const o = JSON.parse(s); const keep = { id: cur.id, example: cur.example, src: cur.src, synced: cur.synced }; Object.keys(cur).forEach(k => delete cur[k]); Object.assign(cur, normalize(o), keep); }

function edit(fn, key, rebuild) {
  const now = Date.now();
  if (!(key && key === lastKey && now - lastT < 1200)) { undoS.push(snap()); if (undoS.length > 120) undoS.shift(); redoS = []; }
  lastKey = key || ''; lastT = now;
  fn(); cur.updated = Date.now(); delete cur.pristine;
  if (rebuild) renderAll(); else refresh();
  scheduleSave();
}
function undo() { if (!undoS.length) return; redoS.push(snap()); restore(undoS.pop()); lastKey = ''; renderAll(); scheduleSave(); }
function redo() { if (!redoS.length) return; undoS.push(snap()); restore(redoS.pop()); lastKey = ''; renderAll(); scheduleSave(); }

/* ---------- saving: the artifact's database, with a browser copy as backup ---------- */
function saveLocal() { try { localStorage.setItem(LS_KEY, JSON.stringify({ problems: problems.map(p => ({ ...serialize(p), synced: !!p.synced })), last: lastOwnId })); } catch (e) {} }
let saveTimer = null; const dirty = new Set();
function setStatus(s) { $('#status').textContent = s; }
function scheduleSave() {
  if (cur.example) { setStatus('Example · not saved'); return; }
  dirty.add(cur.id); saveLocal(); clearTimeout(saveTimer); setStatus('Saving…'); saveTimer = setTimeout(flush, 700);
}
async function flush() {
  if (!db) { setStatus('Saved in this browser'); return; }
  let failed = false;
  for (const id of [...dirty]) {
    dirty.delete(id);
    const p = problems.find(x => x.id === id); if (!p || p.pristine) continue;
    const body = serialize(p); delete body.id;
    try { await db.collection('problems').doc(id).set(body); p.synced = true; }
    catch (e) {
      if (e && e.code === 'unavailable') { try { await new Promise(r => setTimeout(r, 900)); await db.collection('problems').doc(id).set(body); p.synced = true; continue; } catch (e2) {} }
      failed = true; dirty.add(id);
    }
  }
  saveLocal(); setStatus(failed ? 'Saved in this browser only' : 'Saved');
}
async function initDb() {
  try {
    if (!window.claude || !window.claude.use) { setStatus(cur.example ? 'Example · not saved' : 'Saved in this browser'); return; }
    const d = await window.claude.use('db');
    if (!d) { setStatus(cur.example ? 'Example · not saved' : 'Saved in this browser'); return; }
    const q = await d.collection('problems').get();
    db = d;
    const remote = q.docs.map(x => normalize({ ...JSON.parse(JSON.stringify(x.data())), id: x.id, synced: true }));
    const byId = new Map();
    for (const lp of problems) { const rp = remote.find(x => x.id === lp.id); if (rp) byId.set(lp.id, (lp.updated || 0) > (rp.updated || 0) ? lp : rp); else if (!lp.synced) byId.set(lp.id, lp); }
    for (const rp of remote) if (!byId.has(rp.id)) byId.set(rp.id, rp);
    problems = [...byId.values()];
    problems.forEach(p => { const rp = remote.find(r => r.id === p.id); if (!p.pristine && (!rp || (rp.updated || 0) < (p.updated || 0))) dirty.add(p.id); });
    if (!cur.example) { const nc = problems.find(p => p.id === cur.id); if (nc && nc !== cur) { cur = nc; undoS = []; redoS = []; renderAll(); } }
    if (dirty.size) flush(); else setStatus(cur.example ? 'Example · not saved' : 'Saved');
    saveLocal();
  } catch (e) { setStatus('Saved in this browser'); }
}
function openProblem(p) {
  cur = p; undoS = []; redoS = []; lastKey = '';
  if (!p.example) lastOwnId = p.id;
  saveLocal(); renderAll();
  setStatus(p.example ? 'Example · not saved' : db ? 'Saved' : 'Saved in this browser');
}
function saveCopy() {
  const p = normalize(deep(serialize(cur))); p.id = uid(); p.updated = Date.now(); delete p.pristine;
  if (cur.example) p.name = cur.name + ' (my copy)';
  problems.push(p); openProblem(p); dirty.add(p.id); scheduleSave(); toast('Saved to your problems.');
}
function deleteProblem(p) {
  const backup = serialize(p);
  problems = problems.filter(x => x !== p);
  if (db && p.synced) db.collection('problems').doc(p.id).delete().catch(() => {});
  const next = problems.slice().sort((a, b) => (b.updated || 0) - (a.updated || 0))[0];
  openProblem(next || fromExample(EX[0]));
  toast('Problem deleted.', 'Undo', () => { const r = normalize(backup); r.id = p.id; problems.push(r); openProblem(r); dirty.add(r.id); scheduleSave(); });
}

/* ---------- names ---------- */
const hs = i => 'H' + subN(i + 1);                                 // the permanent label
const hn = i => (cur.hyps[i].name || '').trim() || hs(i);         // description, else the label
const en = j => (cur.evs[j].name || '').trim() || 'Evidence ' + (j + 1);
const on = (j, o) => (cur.evs[j][o] || '').trim() || (o === 'yes' ? 'Yes' : 'No');
const sym = i => (cur.hyps[i].sym || '').trim() || (cur.hyps.length === 2 ? 'p' : 'p' + subN(i + 1));
const obsLabel = m => m.used.map(j => on(j, cur.evs[j].result)).join(', ');       // for P(H | …)
const obsWords = m => m.used.map(j => '“' + on(j, cur.evs[j].result) + '”').join(' then ');

/* ---------- the model ---------- */
function model(c) {
  const n = c.hyps.length, errs = {}, ph = {}; let k = 0;
  const num = (key, s) => {
    const r = tryNum(s);
    if (r.err) { errs[key] = r.err; return null; }
    if (r.v == null) { ph[key] = 'x' + subN(++k); return null; }
    if (r.v > 1 && r.v < 1 + 1e-12) r.v = 1;   // floating-point dust, e.g. 1.1 − .1
    if (r.v < 0 || r.v > 1) { errs[key] = 'A probability is between 0 and 1, e.g. .3, 30% or 1/3.'; return null; }
    return r.v;
  };
  const pri = []; let sum = 0, ok = true;
  for (let i = 0; i < n - 1; i++) { const v = num('pr' + i, c.hyps[i].prior); pri.push(v); if (v == null) ok = false; else sum += v; }
  let last = null;
  if (ok) {
    last = 1 - sum;
    if (last < -1e-9) { errs.sum = `The priors you typed add up to ${fp(sum)}, more than 1, which leaves nothing for “${hn(n - 1)}”.`; ok = false; last = null; }
    else { last = Math.max(0, last); if (last < 1e-12) last = 0; }
  }
  pri.push(last);
  const L = c.evs.map((e, j) => e.lik.map((s, i) => num(`l${j}_${i}`, s)));
  const used = c.evs.map((_, j) => j).filter(j => c.evs[j].result !== 'off');
  const m = { n, pri, L, used, errs, ph, priOk: ok, ready: false };
  m.likOk = used.every(j => L[j].every(v => v != null));
  if (!ok || !m.likOk) return m;
  m.seq = used.map(j => L[j].map(v => (c.evs[j].result === 'yes' ? v : 1 - v)));
  m.steps = BAYES.run(pri, m.seq);
  const ls = m.steps[m.steps.length - 1];
  if (m.steps.length && !ls.post) {
    const j = used[m.steps.length - 1];
    errs.imp = `“${on(j, c.evs[j].result)}” (${en(j)}) has probability 0 under every hypothesis${m.steps.length > 1 ? ' that is still possible' : ''}, so observing it is impossible. Check its likelihoods.`;
    return m;
  }
  m.post = m.steps.length ? ls.post : pri.slice();
  m.comb = pri.map((_, i) => m.seq.reduce((a, l) => a * l[i], 1));
  m.pE = pri.reduce((a, p, i) => a + p * m.comb[i], 0);
  m.ready = true;
  return m;
}

/* ---------- hypotheses and evidence card (built once per structure; typing never rebuilds it) ---------- */
function buildTable() {
  $('#pName').value = cur.name || '';
  $('#pCaption').textContent = cur.caption || '';
  $('#exNote').hidden = !cur.example;
  const n = cur.hyps.length;
  $('#hrows').innerHTML = `<div class="hhead"><span>Hypothesis</span><span>Description</span><span>Prior (base rate)</span><span></span></div>` + cur.hyps.map((h, i) => {
    const pr = i < n - 1
      ? `<span class="peq" id="prl${i}"></span><span class="peq">=</span><input class="cin math boxed" id="pr${i}" data-h="${i}" data-f="prior" value="${esc(h.prior)}" inputmode="decimal" autocomplete="off" aria-label="Prior probability">`
      : `<span class="peq" id="prl${i}"></span><span class="auto" id="prAuto"></span>`;
    return `<div class="hrow" style="--hc:${HC(i)}"><span class="hlab">${hs(i)}</span><input class="cin boxed hn" data-h="${i}" data-f="name" value="${esc(h.name)}" placeholder="Description" aria-label="Description of hypothesis ${i + 1}" spellcheck="false"><span class="pbox">${pr}</span>` +
      (n > 2 ? `<button class="xbtn" data-delh="${i}" title="Remove this hypothesis" aria-label="Remove this hypothesis">✕</button>` : '<span></span>') + `</div>`;
  }).join('');
  $('#evs').innerHTML = cur.evs.length ? cur.evs.map((e, j) =>
    `<div class="evb${e.result === 'off' ? ' off' : ''}" id="evb${j}">` +
    `<div class="evtop"><span class="num">${j + 1}</span><input class="cin en" data-e="${j}" data-f="name" value="${esc(e.name)}" placeholder="Evidence ${j + 1}" aria-label="Name of evidence ${j + 1}" spellcheck="false">` +
    `<button class="xbtn" data-dele="${j}" title="Remove this evidence" aria-label="Remove this evidence">✕</button></div>` +
    `<div class="evouts"><span>Outcomes</span><input class="cin boxed" data-e="${j}" data-f="yes" value="${esc(e.yes)}" aria-label="First outcome" spellcheck="false"><span>/</span><input class="cin boxed" data-e="${j}" data-f="no" value="${esc(e.no)}" aria-label="Second outcome" spellcheck="false">` +
    `<label>Observed <select data-e="${j}" data-f="result" id="res${j}"></select></label></div>` +
    cur.hyps.map((_, i) => `<div class="lrow" style="--hc:${HC(i)}"><span class="pbox"><span class="peq" id="ll${j}_${i}"></span><span class="peq">=</span><input class="cin math boxed" id="l${j}_${i}" data-e="${j}" data-i="${i}" data-f="lik" value="${esc(e.lik[i])}" inputmode="decimal" autocomplete="off"></span><span class="auto" id="lc${j}_${i}"></span><span class="ldesc" id="ld${j}_${i}"></span></div>`).join('') +
    `</div>`).join('') : '<p class="wait">No evidence yet. Add some to update the priors.</p>';
  $('#addHyp').disabled = n >= MAXH; $('#addEv').disabled = cur.evs.length >= MAXE;
  $('#popN').value = cur.pop; $('#popU').value = cur.unit;
  $('#tOnly').checked = !!cur.tree.only; $('#picOnly').checked = !!cur.pic.only;
}
function updateTableBits(m) {
  const n = cur.hyps.length;
  for (let i = 0; i < n; i++) {
    $('#prl' + i).textContent = `P(${hs(i)})`;
    if (i < n - 1) { const b = $('#pr' + i); b.placeholder = m.ph['pr' + i] || ''; b.classList.toggle('missing', !!m.ph['pr' + i]); b.classList.toggle('bad', !!m.errs['pr' + i] || !!m.errs.sum); b.title = m.errs['pr' + i] || m.errs.sum || ''; }
  }
  const syms = cur.hyps.slice(0, n - 1).map((_, i) => `P(${hs(i)})`).join(' − ');
  $('#prAuto').innerHTML = `= ${m.pri[n - 1] != null ? fp(m.pri[n - 1]) : '<span style="color:var(--muted)">…</span>'}`;
  $('#prAuto').title = `Whatever is left over: 1 − ${syms.replace(/<[^>]+>/g, '')}`;
  $('#prAuto').style.color = m.errs.sum ? 'var(--danger)' : '';
  cur.evs.forEach((e, j) => {
    const sel = $('#res' + j);
    const want = [['yes', on(j, 'yes')], ['no', on(j, 'no')], ['off', 'Not yet']];
    const html = want.map(([v, t]) => `<option value="${v}">${esc(t)}</option>`).join('');
    if (sel.innerHTML !== html) sel.innerHTML = html;
    sel.value = e.result;
    $('#evb' + j).classList.toggle('off', e.result === 'off');
    for (let i = 0; i < n; i++) {
      $(`#ll${j}_${i}`).textContent = `P(${on(j, 'yes')} | ${hs(i)})`;
      $(`#ld${j}_${i}`).textContent = (cur.hyps[i].name || '').trim();
      const k = `l${j}_${i}`, b = $('#' + k), v = m.L[j][i];
      b.placeholder = m.ph[k] || ''; b.classList.toggle('missing', !!m.ph[k]); b.classList.toggle('bad', !!m.errs[k]); b.title = m.errs[k] || '';
      $(`#lc${j}_${i}`).innerHTML = `P(${esc(on(j, 'no'))} | ${hs(i)}) = 1 − ${v != null ? fp(v) + ' = ' + fp(1 - v) : m.ph[k] ? `<span style="color:var(--pending);font-style:italic">${m.ph[k]}</span>` : '…'}`;
    }
  });
  const pn = tryNum(cur.pop).v; $('#popN').classList.toggle('bad', !(pn >= 1) && cur.pop.trim() !== '');
}
document.addEventListener('input', e => {
  const t = e.target, d = t.dataset || {};
  if (d.h != null && d.f) edit(() => { cur.hyps[+d.h][d.f] = d.f === 'sym' ? t.value.trim() : t.value; }, 'h' + d.h + d.f);
  else if (d.e != null && d.f === 'lik') edit(() => { cur.evs[+d.e].lik[+d.i] = t.value; }, t.id);
  else if (d.e != null && d.f && d.f !== 'result') edit(() => { cur.evs[+d.e][d.f] = t.value; }, 'e' + d.e + d.f);
  else if (t.id === 'pName') edit(() => { cur.name = t.value; }, 'name');
  else if (t.id === 'popN') edit(() => { cur.pop = t.value; }, 'pop');
  else if (t.id === 'popU') edit(() => { cur.unit = t.value; }, 'unit');
  else if (d.b) edit(() => { cur.back[d.b] = t.value; }, 'b' + d.b);
});
document.addEventListener('change', e => {
  const t = e.target, d = t.dataset || {};
  if (d.e != null && d.f === 'result') edit(() => { cur.evs[+d.e].result = t.value; });
  else if (t.id === 'tOnly') edit(() => { cur.tree.only = t.checked; });
  else if (t.id === 'picOnly') edit(() => { cur.pic.only = t.checked; });
  else if (t.id === 'focusSel') edit(() => { cur.focus = +t.value; });
});
document.addEventListener('click', e => {
  const t = e.target.closest('button'); if (!t) return;
  if (t.dataset.delh != null) {
    const i = +t.dataset.delh;
    edit(() => {
      const n = cur.hyps.length;
      // keep every typed prior; if the last one goes, the new last becomes the automatic remainder
      cur.hyps.splice(i, 1); cur.evs.forEach(ev => ev.lik.splice(i, 1));
      if (i === n - 1) cur.hyps[cur.hyps.length - 1].prior = '';
      if (i === cur.focus) cur.focus = 0; else if (i < cur.focus) cur.focus--;   // stay on the same hypothesis
    }, null, true);
  } else if (t.dataset.dele != null) {
    const j = +t.dataset.dele; edit(() => { cur.evs.splice(j, 1); }, null, true);
  } else if (t.id === 'addHyp') {
    edit(() => {
      // the new hypothesis goes at the end and takes over as the remainder (starting at 0),
      // so the old last one gets its current value typed in and nothing changes
      const m = model(cur), n = cur.hyps.length, r = m.pri[n - 1];
      cur.hyps[n - 1].prior = r != null ? niceNum(r) : '';
      cur.hyps.push({ name: '', sym: '', prior: '' });
      cur.evs.forEach(ev => ev.lik.push(''));
    }, null, true);
  } else if (t.id === 'addEv') {
    edit(() => { const j = cur.evs.length; cur.evs.push({ name: 'Evidence ' + (j + 1), yes: 'Yes', no: 'No', result: 'yes', lik: cur.hyps.map(() => '') }); }, null, true);
  } else if (t.dataset.v && t.parentElement.classList.contains('seg')) {
    const g = t.parentElement.id, v = t.dataset.v;
    edit(() => { if (g === 'tView') cur.tree.view = v; else if (g === 'tMode') cur.tree.mode = v; else if (g === 'picMode') cur.pic.mode = v; else if (g === 'vDiv') cur.venn.div = v; else if (g === 'vMode') cur.venn.mode = v; });
  }
});
$('#exSave').addEventListener('click', saveCopy);
/* ---------- answer ---------- */
const popN = () => { const v = tryNum(cur.pop).v; return v >= 1 ? v : 1000; };
function issues(m) {
  const out = [];
  const lab = k => {
    if (k.startsWith('pr')) return `Prior for “${hn(+k.slice(2))}”`;
    const mm = /^l(\d+)_(\d+)$/.exec(k); if (mm) return `P(${on(+mm[1], 'yes')} | ${hn(+mm[2])})`;
    return '';
  };
  Object.entries(m.errs).forEach(([k, v]) => { const l = lab(k); out.push(l ? `${l}: ${v}` : v); });
  if (m.ready && m.used.length) {
    m.pri.forEach((p, i) => { if (p === 0 || p === 1) out.push(`“${hn(i)}” has a prior of ${p}. No evidence can ever move a prior of 0 or 1 (Cromwell’s rule); if you aren’t certain, give it a small nonzero value.`); });
    m.used.forEach(j => { const L = m.L[j]; if (L.every(v => Math.abs(v - L[0]) < 1e-12)) out.push(`“${on(j, cur.evs[j].result)}” (${en(j)}) is equally likely under every hypothesis, so it can’t change anything.`); });
  }
  return out;
}
function pbars(m, vals, before) {
  return `<div class="pbars">` + cur.hyps.map((_, i) => {
    const po = vals[i], pr = m.pri[i];
    const arrow = before !== false && m.used.length && pr != null;
    return `<span class="nm" style="--hc:${HC(i)}" title="${esc(hn(i))}">${esc(hn(i))}</span>` +
      `<span class="bar" style="--hc:${HC(i)}"><i style="width:${(po * 100).toFixed(2)}%"></i>${arrow ? `<b style="left:calc(${(pr * 100).toFixed(2)}% - 1px)" title="prior"></b>` : ''}</span>` +
      `<span class="v">${arrow ? `<s>${fp(pr)} →</s> ` : ''}${fp(po)}</span>`;
  }).join('') + `</div>`;
}
function renderAnswer(m) {
  const n = m.n, f = cur.focus, H = i => esc(hn(i));
  let h = '';
  const iss = issues(m);
  if (!m.ready) {
    const missing = Object.keys(m.ph).filter(k => k.startsWith('pr') || m.used.includes(+/^l(\d+)_/.exec(k)[1])).length;
    h += `<div class="alt"><span class="nm">${missing || !iss.length ? 'Waiting for numbers' : 'These numbers don’t work yet: see Checks'}</span><span class="ev">${missing ? `${missing} ${missing === 1 ? 'box is' : 'boxes are'} still empty (shown as <span style="color:var(--pending);font-style:italic">x${subN(1)}</span>${missing > 1 ? ', …' : ''}). ` : ''}${missing || !iss.length ? 'Every prior, and every likelihood of the evidence you have observed, needs a number.' : 'The posterior can’t be worked out until the problem below is fixed.'}</span></div>`;
    if (m.priOk) h += `<div class="sec"><h3>Priors so far</h3>${pbars(m, m.pri, false)}</div>`;
    h += `<div class="sec"><h3>Bayes’ rule</h3><div class="eq"><span class="ln">P(<i>H</i> | <i>E</i>) = ${frac('P(<i>H</i>) · P(<i>E</i> | <i>H</i>)', 'P(<i>E</i>)')}</span></div><p class="why">Posterior = prior × likelihood, divided by how common the evidence is overall.</p></div>`;
    if (iss.length) h += `<div class="sec"><h3>Checks</h3><ul class="issues">${iss.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>`;
    $('#ans').innerHTML = h; return;
  }
  const E = esc(obsLabel(m)), post = m.post;
  // headline
  if (!m.used.length) {
    h += `<div class="alt"><span class="nm">No evidence observed yet</span><span class="chip q">prior only</span><span class="ev">Pick an outcome under “Observed” for a piece of evidence. Until then, the posterior is just the prior.</span></div>`;
  } else if (n === 2) {
    const r = post[f] / m.pri[f];
    const move = !isFinite(r) ? '' : Math.abs(r - 1) < 1e-9 ? ' The evidence left it where it was' : r > 1 ? (fp(r) === '1' ? ' The evidence barely raised it' : ` The evidence made it <b>${fp(r)} times</b> as likely as before`) : ` The evidence cut it to <b>${fp(r)}</b> of what it was`;
    const verdict = post[f] > 0.5 + 1e-9 ? 'more likely than not' : post[f] < 0.5 - 1e-9 ? 'less likely than not' : 'even odds';
    h += `<div class="alt"><span class="nm">P(${H(f)} | ${E}) = ${fp(post[f])}</span><span class="chip">${pct(post[f])}</span>` +
      `<span class="ev">Before the evidence: ${fp(m.pri[f])}.${move}${move ? `, and it is now ${verdict}.` : ''}</span></div>`;
  } else {
    let b = 0; post.forEach((p, i) => { if (p > post[b]) b = i; });
    const ties = post.filter(p => Math.abs(p - post[b]) < 1e-9).length;
    h += `<div class="alt"><span class="nm">${ties > 1 ? 'A tie for most probable' : `Most probable now: ${H(b)}`}</span><span class="chip">${pct(post[b])}</span><span class="ev">After ${esc(obsWords(m))}.</span></div>`;
  }
  h += pbars(m, post);

  if (m.used.length) {
    // Bayes' rule, step by step
    const fsel = `<select class="focuspick" id="focusSel" aria-label="Show the working for">${cur.hyps.map((_, i) => `<option value="${i}"${i === f ? ' selected' : ''}>${H(i)}</option>`).join('')}</select>`;
    h += `<div class="sec"><h3>Bayes’ rule <span class="aside">working for ${fsel}</span></h3><div class="eq">`;
    m.steps.forEach((s, k) => {
      const j = m.used[k], Ek = esc(on(j, cur.evs[j].result));
      const given = k ? esc(m.used.slice(0, k).map(q => on(q, cur.evs[q].result)).join(', ')) : '';
      const P = i => (k ? `P(${H(i)} | ${given})` : `P(${H(i)})`);
      const cond = k ? `${given}, ${Ek}` : Ek;
      if (m.steps.length > 1) h += `<span class="stepno">Step ${k + 1} · ${esc(en(j))}: ${Ek}${k ? ` · the prior is the posterior from step ${k}` : ''}</span>`;
      h += `<span class="ln"><span class="nmx">P(${H(f)} | ${cond}) =</span> ${frac(`<span class="nmx">${P(f)} · P(${Ek} | ${H(f)})</span>`, `<span class="nmx">${s.prior.map((_, i) => `${P(i)} · P(${Ek} | ${H(i)})`).join(' + ')}</span>`)}</span>`;
      h += `<span class="ln cont">= ${frac(`${fp(s.prior[f])}(${fp(s.lik[f])})`, s.prior.map((p, i) => `${fp(p)}(${fp(s.lik[i])})`).join(' + '))} = ${frac(fp(s.joint[f]), fp(s.total))} = <span class="res">${fp(s.post[f])}</span></span>`;
    });
    h += `</div>`;
    if (m.steps.length > 1) h += `<p class="note">Each posterior becomes the prior for the next piece of evidence. That assumes the pieces are independent once you know which hypothesis is true (a second test that repeats the first one’s mistakes would count for less).</p>`;
    const s0 = m.steps[0], j0 = m.used[0];
    if (n === 2 && Math.abs(s0.lik[f] - s0.post[f]) > 0.15) {
      const e0 = esc(on(j0, cur.evs[j0].result));
      h += `<p class="note">Don’t mix up the two directions: P(${e0} | ${H(f)}) = ${fp(s0.lik[f])}, but P(${H(f)} | ${e0}) = ${fp(s0.post[f])}. Treating one as the other while ignoring the prior of ${fp(s0.prior[f])} is base-rate neglect.</p>`;
    }
    h += `</div>`;

  }
  if (iss.length) h += `<div class="sec"><h3>Checks</h3><ul class="issues">${iss.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>`;
  $('#ans').innerHTML = h;
}

/* ---------- probability tree ---------- */
const cardW = sel => Math.round(clamp(($(sel).clientWidth || 640) - 40, 280, 1400));
function lab(v, missTxt) { return v != null ? { t: fp(v) } : { t: missTxt || '?', miss: true }; }
function treeData(m) {
  const n = m.n, used = m.used;
  const leafCount = cur.tree.view === 'flipped' ? n * 2 ** used.length : n * 2 ** used.length;
  const forced = !cur.tree.only && leafCount > 32;
  const only = cur.tree.only || forced;
  const priLab = i => (i < n - 1 ? lab(m.pri[i], m.ph['pr' + i]) : lab(m.pri[i], '1 − …'));
  const pOf = (j, i, o) => { const v = m.L[j][i]; return v == null ? null : o === 'yes' ? v : 1 - v; };
  const pLab = (j, i, o) => { const v = pOf(j, i, o); if (v != null) return { t: fp(v) }; const ph = m.ph[`l${j}_${i}`] || '?'; return { t: o === 'yes' ? ph : '1 − ' + ph, miss: true }; };
  const root = { kids: [], cum: 1, obs: true, depth: 0 };
  if (cur.tree.view === 'forward') {
    for (let i = 0; i < n; i++) {
      const node = { name: hn(i), pl: priLab(i), cum: m.pri[i], obs: true, hyp: i, depth: 1, kids: [], terms: [m.pri[i]] };
      root.kids.push(node);
      let frontier = [node];
      used.forEach(j => {
        const nf = [];
        frontier.forEach(par => ['yes', 'no'].forEach(o => {
          const isObs = cur.evs[j].result === o;
          if (only && !isObs) return;
          const p = pOf(j, i, o);
          const ch = { name: on(j, o), pl: pLab(j, i, o), cum: par.cum != null && p != null ? par.cum * p : null, obs: par.obs && isObs, hyp: i, depth: par.depth + 1, kids: [], terms: [...par.terms, p] };
          par.kids.push(ch); nf.push(ch);
        }));
        frontier = nf;
      });
    }
  } else {
    if (!used.length || !m.priOk || !m.likOk) return { root: null, forced };
    let combos = [[]];
    used.forEach(j => { combos = combos.flatMap(cb => ['yes', 'no'].map(o => [...cb, o])); });
    const obsCombo = used.map(j => cur.evs[j].result);
    if (only) combos = [obsCombo];
    combos.forEach(cb => {
      const lk = m.pri.map((_, i) => cb.reduce((a, o, k) => a * pOf(used[k], i, o), 1));
      const joint = m.pri.map((p, i) => p * lk[i]);
      const P = joint.reduce((a, b) => a + b, 0);
      const isObs = cb.every((o, k) => o === obsCombo[k]);
      const node = { name: cb.map((o, k) => on(used[k], o)).join(', '), pl: { t: fp(P) }, cum: P, obs: isObs, depth: 1, kids: [], terms: [P] };
      m.pri.forEach((_, i) => node.kids.push({ name: hn(i), pl: { t: P > 0 ? fp(joint[i] / P) : '—' }, cum: joint[i], obs: isObs, hyp: i, depth: 2, kids: [], terms: [P, P > 0 ? joint[i] / P : null] }));
      root.kids.push(node);
    });
  }
  return { root, forced };
}
function renderTree(m) {
  const host = $('#tree');
  document.querySelectorAll('#tView button').forEach(b => b.classList.toggle('on', b.dataset.v === cur.tree.view));
  document.querySelectorAll('#tMode button').forEach(b => b.classList.toggle('on', b.dataset.v === cur.tree.mode));
  const { root, forced } = treeData(m);
  if (!root) { host.innerHTML = `<p class="wait">${m.used.length ? 'Fill in the priors and likelihoods to flip the tree.' : 'Mark at least one piece of evidence as observed to flip the tree.'}</p>`; return; }
  const freq = cur.tree.mode === 'freq', N = popN(), hi = m.used.length > 0;
  const leaves = []; let D = 0;
  (function walk(nd) { D = Math.max(D, nd.depth); if (!nd.kids.length && nd !== root) leaves.push(nd); nd.kids.forEach(walk); })(root);
  const gap = 42, mt = 10, avail = cardW('.treecard');
  const leafW = freq ? 70 : Math.min(190, 30 + 8.2 * Math.max(...leaves.map(l => leafText(l).length)));
  const badgeW = t => 12 + 7.2 * t.length;
  const rootW = freq ? badgeW(cnt(N)) : 10;
  const ml = freq ? rootW / 2 + 6 : 12;
  // the division, drawn to the right of the leaves: the main hypothesis's blue leaf over the sum of all blue leaves
  const showV = v => (freq ? cnt(N * v) : fp(v));
  const obsL = hi && m.ready ? leaves.filter(l => l.obs && l.cum != null) : [];
  const fl = obsL.find(l => l.hyp === cur.focus);
  let div = null;
  if (fl) {
    const num = showV(fl.cum), den = obsL.map(l => showV(l.cum)).join(' + ');
    const q = m.post[cur.focus], sign = freq ? divSign(cntVal(N * fl.cum), obsL.reduce((a, l) => a + cntVal(N * l.cum), 0), q) : '=';
    const fracW = Math.max(num.length, den.length) * 7.4 + 12;
    div = { num, den, fracW, res: sign + ' ' + fp(q), gapX: 96 };
  }
  const colW = clamp(Math.floor((avail - ml - leafW - (div ? div.gapX + div.fracW + 80 : 0)) / Math.max(D, 1)), 100, 230);
  leaves.forEach((l, k) => { l.y = mt + k * gap + gap / 2; });
  (function place(nd) { nd.x = ml + nd.depth * colW; if (nd.kids.length) { nd.kids.forEach(place); nd.y = (nd.kids[0].y + nd.kids[nd.kids.length - 1].y) / 2; } })(root);
  const W = ml + D * colW + leafW + (div ? div.gapX + div.fracW + 80 : 0), H = mt + leaves.length * gap + 26;
  let s = `<svg class="tsvg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="Probability tree">`;
  const cls = nd => (!hi ? '' : nd.obs ? ' obs' : ' dim');
  const halfOut = nd => (nd === root ? (freq ? rootW / 2 : 5) : freq && nd.kids.length && nd.cum != null ? badgeW(cnt(N * nd.cum)) / 2 : 5);
  const nodes = [];
  (function draw(nd) {
    nd.kids.forEach(ch => {
      const sx = nd.x + halfOut(nd), ex = ch.kids.length ? ch.x - (freq && ch.cum != null ? badgeW(cnt(N * ch.cum)) / 2 : 5) : ch.x;
      const kx = Math.min(sx + 22, ex - 20);
      s += `<path class="br${cls(ch)}" d="M${sx.toFixed(1)} ${nd.y.toFixed(1)} L${kx.toFixed(1)} ${ch.y.toFixed(1)} L${ex.toFixed(1)} ${ch.y.toFixed(1)}"/>`;
      const room = Math.max(3, Math.floor((ex - kx - 8) / 7));
      const nm = ch.name.length > room ? ch.name.slice(0, room - 1) + '…' : ch.name;
      s += `<text class="bn${hi && !ch.obs ? ' dim' : ''}" x="${kx + 4}" y="${ch.y - 7}"><title>${esc(ch.name)}</title>${esc(nm)}</text>`;
      s += `<text class="bp${ch.pl.miss ? ' miss' : hi && !ch.obs ? ' dim' : ''}" x="${kx + 4}" y="${ch.y + 16}">${esc(ch.pl.t)}</text>`;
      nodes.push(ch); draw(ch);
    });
  })(root);
  // nodes on top of the branches
  const badge = (x, y, t, c) => { const w = badgeW(t); return `<rect class="cntb${c}" x="${x - w / 2}" y="${y - 10}" width="${w}" height="20" rx="10"/><text class="cntt${c === ' dim' ? ' dim' : ''}" x="${x}" y="${y + 4.5}" text-anchor="middle">${t}</text>`; };
  if (freq) s += badge(root.x, root.y, cnt(N), '') + `<text class="rootl" x="${root.x}" y="${root.y + 26}" text-anchor="middle">${esc(cur.unit || 'cases')}</text>`;
  else s += `<circle class="cn" cx="${root.x}" cy="${root.y}" r="5"/>`;
  nodes.forEach(nd => {
    if (nd.kids.length) {
      s += freq && nd.cum != null ? badge(nd.x, nd.y, cnt(N * nd.cum), cls(nd)) : `<circle class="cn${cls(nd)}" cx="${nd.x}" cy="${nd.y}" r="5"/>`;
    } else {
      const col = nd.hyp != null ? HC(nd.hyp) : 'var(--ink2)';
      s += `<polygon points="${nd.x},${nd.y} ${nd.x + 10},${nd.y - 6} ${nd.x + 10},${nd.y + 6}" style="fill:${col};opacity:${hi && !nd.obs ? 0.35 : 1}"/>`;
      const li = obsL.indexOf(nd);
      s += `<text class="lf${hi && !nd.obs ? ' dim' : ''}"${li >= 0 ? ` data-lf="${li}"` : ''} x="${nd.x + 16}" y="${nd.y + 5}">${freq ? (nd.cum != null ? `<tspan class="res">${cnt(N * nd.cum)}</tspan>` : '') : leafSvg(nd)}</text>`;
    }
  });
  if (div) {
    const fx = ml + D * colW + leafW + div.gapX, fy = obsL.reduce((a, l) => a + l.y, 0) / obsL.length;
    const colF = HC(cur.focus);
    // dashed like a branch: straight out from the leaf, then diagonal, then straight into the fraction
    obsL.forEach((l, k) => { s += `<path class="dl" data-from="${k}" data-y="${l.y}" data-tx="${fx - 6}" data-ty="${fy + 11}"/>`; });
    s += `<path class="dl num" data-from="${obsL.indexOf(fl)}" data-y="${fl.y}" data-tx="${fx - 6}" data-ty="${fy - 11}" style="stroke:${colF}"/>`;
    const cx = fx + div.fracW / 2;
    s += `<text class="dv" x="${cx}" y="${fy - 6}" text-anchor="middle">${div.num}</text>`;
    s += `<line class="dbar" x1="${fx}" x2="${fx + div.fracW}" y1="${fy}" y2="${fy}"/>`;
    s += `<text class="dv" x="${cx}" y="${fy + 17}" text-anchor="middle">${div.den}</text>`;
    s += `<text class="dv" x="${fx + div.fracW + 8}" y="${fy + 5}">${div.res.slice(0, 2)}<tspan class="res">${div.res.slice(2)}</tspan></text>`;
  }
  s += `</svg>`;
  host.innerHTML = `<div class="twrap">${s}</div>` + treeReading(m, freq, N, forced);
  // start each dashed line just after the number it comes from
  const dls = [...host.querySelectorAll('path.dl[data-from]')];
  if (dls.length) {
    const ends = dls.map(pa => { const t = host.querySelector(`text[data-lf="${pa.dataset.from}"]`); let e = 0; try { e = +t.getAttribute('x') + t.getComputedTextLength() + 6; } catch (err) { e = +t.getAttribute('x') + 60; } return e; });
    const tx = +dls[0].dataset.tx, out = Math.min(Math.max(...ends) + 16, tx - 30), inn = tx - 12;
    dls.forEach((pa, k) => { const y = +pa.dataset.y, ty = +pa.dataset.ty; pa.setAttribute('d', `M${ends[k].toFixed(1)} ${y} H${out.toFixed(1)} L${inn.toFixed(1)} ${ty} H${tx}`); });
  }
}
function leafText(l) { const ok = l.terms.every(t => t != null); if (!ok) return '…'; return l.terms.length === 1 ? fp(l.terms[0]) : l.terms.map(fp).join(' × ') + ' = ' + fp(l.cum); }
function leafSvg(l) {
  if (!l.terms.every(t => t != null)) return '';
  if (l.terms.length === 1) return `<tspan class="res">${fp(l.terms[0])}</tspan>`;
  return `${esc(l.terms.map(fp).join(' × '))} = <tspan class="res">${fp(l.cum)}</tspan>`;
}
function treeReading(m, freq, N, forced) {
  let r = '';
  if (forced) r += `<p class="hint">The full tree would have too many branches, so only what was observed is shown.</p>`;
  if (!m.ready || !m.used.length) return r + `<p class="greading">${m.used.length ? '' : 'Mark what you observed under Evidence and the tree grows a branch for each outcome.'}</p>`;
  const E = esc(obsLabel(m)), parts = m.pri.map((p, i) => p * m.comb[i]);
  const show = v => (freq ? cnt(N * v) : fp(v));
  const eqSign = (a, b, exact) => (freq ? divSign(cntVal(N * a), cntVal(N * b), exact) : '=');
  const flipped = cur.tree.view === 'flipped';
  // one line, for the main hypothesis only; the dashed lines show where the numbers come from
  const f = cur.focus;
  const h = `<div class="eq" style="margin-top:8px"><span class="ln">P(${esc(hn(f))} | ${E}) = ${frac(show(parts[f]), show(m.pE))} ${eqSign(parts[f], m.pE, m.post[f])} <span class="res">${fp(m.post[f])}</span></span></div>`;
  return r + h;
}

/* ---------- picture: icon array or area square ---------- */
function renderPicture(m) {
  const host = $('#pic');
  document.querySelectorAll('#picMode button').forEach(b => b.classList.toggle('on', b.dataset.v === cur.pic.mode));
  $('#picOnlyWrap').hidden = cur.pic.mode !== 'icons';
  if (!m.ready) { host.innerHTML = '<p class="wait">Fill in the priors and likelihoods to draw the picture.</p>'; return; }
  const avail = cardW('.piccard'), n = m.n, hasE = m.used.length > 0, E = esc(obsWords(m)), f = cur.focus;
  if (cur.pic.mode === 'icons') {
    const N0 = popN(), N = Number.isInteger(N0) && N0 >= 10 && N0 <= 1000 ? N0 : 1000;
    const vals = []; m.pri.forEach((p, i) => { vals.push(p * m.comb[i], p * (1 - m.comb[i])); });
    const counts = BAYES.roundCounts(vals, N);
    let icons = [];
    for (let i = 0; i < n; i++) { for (let k = 0; k < counts[2 * i]; k++) icons.push([i, 1]); for (let k = 0; k < counts[2 * i + 1]; k++) icons.push([i, 0]); }
    const only = cur.pic.only && hasE;
    if (only) icons = icons.filter(x => x[1]);
    const total = icons.length;
    const cols = N <= 100 ? 10 : N <= 200 ? 20 : N <= 500 ? 25 : 40;
    const useCols = only ? (total <= 100 ? 10 : total <= 200 ? 20 : total <= 500 ? 25 : 40) : cols;
    const cell = Math.max(6, Math.min(26, Math.floor(avail / useCols)));
    const rows = Math.max(1, Math.ceil(total / useCols));
    const W = useCols * cell, H = rows * cell;
    let s = `<svg class="psvg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="Icon array of ${N} ${esc(cur.unit)}">`;
    icons.forEach(([i, ev], k) => {
      const x = (k % useCols) * cell + cell / 2, y = Math.floor(k / useCols) * cell + cell / 2;
      s += `<circle cx="${x}" cy="${y}" r="${(cell * 0.38).toFixed(2)}" style="fill:${ev || !hasE ? HC(i) : `color-mix(in srgb, ${HC(i)} 20%, transparent)`}"/>`;
    });
    s += `</svg>`;
    const withE = counts.filter((_, k) => k % 2 === 0).reduce((a, b) => a + b, 0);
    let leg = `<div class="plegend">`;
    leg += cur.hyps.map((_, i) => `<div class="lr"><span><i class="dot" style="background:${HC(i)}"></i>${esc(hn(i))}${hasE ? `, ${E}` : ''}: <b>${counts[2 * i]}</b></span>` +
      (hasE && !only ? `<span><i class="dot" style="background:color-mix(in srgb, ${HC(i)} 20%, transparent)"></i>${esc(hn(i))}, anything else: <b>${counts[2 * i + 1]}</b></span>` : '') + `</div>`).join('');
    if (hasE) leg += `<div style="margin-top:4px">Of the <b>${withE}</b> ${esc(cur.unit)} that show ${E}, <b>${counts[2 * f]}</b> are ${esc(hn(f))}${withE ? `: ${counts[2 * f]} ÷ ${withE} = <b>${fp(counts[2 * f] / withE)}</b>` : ''}.${!withE || fp(counts[2 * f] / withE) !== fp(m.post[f]) ? ` (Rounded to whole ${esc(cur.unit)}; the exact posterior is ${fp(m.post[f])}.)` : ''}</div>`;
    if (N !== N0) leg += `<div class="muted">Drawn as ${N} icons; ${N0 > 1000 ? `a picture of ${cnt(N0)} wouldn’t fit` : 'the picture needs a whole number of at least 10'}.</div>`;
    if (counts.some((c, k) => c === 0 && vals[k] > 0)) leg += `<div class="muted">Some groups are too rare to get even one icon out of ${N}.</div>`;
    leg += `</div>`;
    host.innerHTML = `<div class="twrap">${s}</div>` + leg + (hasE ? `<p class="greading">${only ? 'These are only the ones that show the evidence, the group the posterior is about.' : 'Solid icons show the evidence; faint ones don’t. Tick “Only those with the evidence” to keep just the solid ones.'}</p>` : '');
    return;
  }
  // area square: width = prior, dark height = likelihood, so dark area = prior × likelihood
  const S = Math.round(clamp(avail - 190, 180, 360)), x0 = 8, y0 = 8, MINW = 0.025;
  const vis = m.pri.map(p => (p > 0 ? Math.max(p, MINW) : 0)), vs = vis.reduce((a, b) => a + b, 0);
  const widened = m.pri.some(p => p > 0 && p < MINW);
  let x = x0, s = '';
  const W = x0 + S + 190, H = y0 + S + 34;
  s += `<svg class="psvg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="Area square">`;
  m.pri.forEach((p, i) => {
    const w = S * vis[i] / vs; if (w <= 0) return;
    const dh = S * m.comb[i];
    s += `<rect x="${x}" y="${y0}" width="${w}" height="${S}" style="fill:color-mix(in srgb, ${HC(i)} 16%, transparent)"/>`;
    s += `<rect x="${x}" y="${y0 + S - dh}" width="${w}" height="${dh}" style="fill:${HC(i)}"/>`;
    if (w > 54) {
      const nm = hn(i), room = Math.floor((w - 8) / 6.6), t = nm.length > room ? nm.slice(0, room - 1) + '…' : nm;
      s += `<text class="lbl b" x="${x + 5}" y="${y0 + 15}">${esc(t)}</text><text class="num" x="${x + 5}" y="${y0 + 31}">prior ${fp(p)}</text>`;
      if (hasE && dh > 18) s += `<text class="num" x="${x + 5}" y="${y0 + S - dh + 16}" style="fill:var(--paper)">${fp(m.comb[i])}</text>`;
    }
    s += `<line class="div" x1="${x + w}" x2="${x + w}" y1="${y0}" y2="${y0 + S}"/>`;
    x += w;
  });
  s += `<rect class="frame" x="${x0}" y="${y0}" width="${S}" height="${S}"/>`;
  // posterior bar: the dark areas, stacked and rescaled to fill the height
  const bx = x0 + S + 44, bw = 30;
  let yb = y0 + S;
  s += `<text class="lbl" x="${x0 + S + 22}" y="${y0 + S / 2 + 4}" text-anchor="middle">→</text>`;
  const labs = [];
  m.post.forEach((q, i) => { const h = S * q; if (h <= 0) return; yb -= h; s += `<rect x="${bx}" y="${yb}" width="${bw}" height="${h}" style="fill:${HC(i)}"/>`; labs.push({ y: yb + h / 2, t: `${hn(i)} ${fp(q)}`, h }); });
  s += `<rect class="frame" x="${bx}" y="${y0}" width="${bw}" height="${S}"/>`;
  labs.filter(l => l.h >= 13).forEach(l => { const t = l.t.length > 22 ? l.t.slice(0, 21) + '…' : l.t; s += `<text class="lbl" x="${bx + bw + 6}" y="${l.y + 4}">${esc(t)}</text>`; });
  s += `<text class="lbl" x="${x0 + S / 2}" y="${y0 + S + 22}" text-anchor="middle">width = prior${hasE ? ', dark height = likelihood' : ''}</text>`;
  s += `<text class="lbl" x="${bx + bw / 2}" y="${y0 + S + 22}" text-anchor="middle">posterior</text></svg>`;
  let leg = `<div class="plegend">` + cur.hyps.map((_, i) => `<div class="lr"><span><i class="dot" style="background:${HC(i)}"></i>${esc(hn(i))}: ${fp(m.pri[i])}${hasE ? ` × ${fp(m.comb[i])} = <b>${fp(m.pri[i] * m.comb[i])}</b> of the square` : ''}</span></div>`).join('');
  if (hasE) leg += `<div style="margin-top:4px">Dark area in all: ${fp(m.pE)}. Keep only the dark areas and rescale them to fill the bar: each one’s share is its posterior, e.g. ${fp(m.pri[f] * m.comb[f])} ÷ ${fp(m.pE)} = <b>${fp(m.post[f])}</b>.</div>`;
  if (widened) leg += `<div class="muted">Very thin columns are drawn wider than their prior so you can see them.</div>`;
  leg += `</div>`;
  host.innerHTML = `<div class="twrap">${s}</div>` + leg;
}

/* ---------- overlapping circles: an area-proportional Venn diagram ---------- */
function renderVenn(m) {
  const host = $('#venn');
  document.querySelectorAll('#vDiv button').forEach(b => b.classList.toggle('on', b.dataset.v === cur.venn.div));
  document.querySelectorAll('#vMode button').forEach(b => b.classList.toggle('on', b.dataset.v === cur.venn.mode));
  const f = cur.focus;
  const Hn = hn(f), En = m.used.length ? obsLabel(m) : 'E';
  $('#vDivPost').textContent = `P(${Hn} | ${En})`; $('#vDivLik').textContent = `P(${En} | ${Hn})`;
  if (!m.ready) { host.innerHTML = '<p class="wait">Fill in the priors and likelihoods to draw the circles.</p>'; return; }
  if (!m.used.length) { host.innerHTML = '<p class="wait">Mark some evidence as observed to draw its circle.</p>'; return; }
  const pH = m.pri[f], pE = m.pE, pB = pH * m.comb[f];
  const pHo = Math.max(0, pH - pB), pEo = Math.max(0, pE - pB), pN = Math.max(0, 1 - pH - pE + pB);
  const freq = cur.venn.mode === 'freq', N = popN(), show = v => (freq ? cnt(N * v) : fp(v));
  const post = cur.venn.div === 'post';
  // geometry: the box has area 1; each circle's area is its probability
  const W = Math.min(cardW('.venncard'), 560), Hh = Math.round(W * 0.62), pad = 8, A = (W - 2 * pad) * (Hh - 2 * pad);
  const rH0 = Math.sqrt(pH * A / Math.PI), rE0 = Math.sqrt(pE * A / Math.PI);
  const d0 = BAYES.distForOverlap(rH0, rE0, pB * A);
  const left = Math.min(-rH0, d0 - rE0), right = Math.max(rH0, d0 + rE0);
  const top = pad + 26, bot = Hh - pad - 20;   // room for the circle names above and the corner labels below
  const k = Math.min(1, (W - 2 * pad - 12) / (right - left), (bot - top) / (2 * Math.max(rH0, rE0)));
  const MINR = 2.5, tinyH = rH0 * k < MINR, tinyE = rE0 * k < MINR;
  const rH = Math.max(MINR, rH0 * k), rE = Math.max(MINR, rE0 * k), d = pB > 0 ? d0 * k : Math.max(d0 * k, rH + rE);
  const x0 = pad + (W - 2 * pad - (right - left) * k) / 2 - left * k, xH = x0, xE = x0 + d, cy = (top + bot) / 2;
  const colH = HC(f);
  let s = `<svg class="vsvg" viewBox="0 0 ${W} ${Hh}" width="${W}" height="${Hh}" role="img" aria-label="Overlapping circles for ${esc(Hn)} and ${esc(En)}">`;
  s += `<defs><clipPath id="vclipH"><circle cx="${xH}" cy="${cy}" r="${rH}"/></clipPath></defs>`;
  s += `<rect class="uni" x="${pad}" y="${pad}" width="${W - 2 * pad}" height="${Hh - 2 * pad}" rx="3"/>`;
  s += `<circle cx="${xE}" cy="${cy}" r="${rE}" style="fill:color-mix(in srgb, var(--ink2) 13%, transparent)"/>`;
  s += `<circle cx="${xH}" cy="${cy}" r="${rH}" style="fill:color-mix(in srgb, ${colH} 26%, transparent)"/>`;
  s += `<circle cx="${xE}" cy="${cy}" r="${rE}" clip-path="url(#vclipH)" style="fill:${colH}"/>`;
  s += `<circle class="cir${post ? '' : ' den'}" cx="${xH}" cy="${cy}" r="${rH}"/><circle class="cir${post ? ' den' : ''}" cx="${xE}" cy="${cy}" r="${rE}"/>`;
  // values written in the regions that are wide enough to hold them
  const seg = (a, b) => ({ c: (a + b) / 2, w: b - a });
  const both = seg(Math.max(xH - rH, xE - rE), Math.min(xH + rH, xE + rE));
  const hOnly = seg(xH - rH, Math.min(xE - rE, xH + rH)), eOnly = seg(Math.max(xH + rH, xE - rE), xE + rE);
  const put = (r, v, cls) => { if (r.w >= 7.5 * v.length + 8) s += `<text class="rv${cls || ''}" x="${r.c}" y="${cy + 5}" text-anchor="middle">${v}</text>`; };
  if (pB > 0) put(both, show(pB), ' b');
  if (pHo > 0 && hOnly.w > 0) put(hOnly, show(pHo));
  if (pEo > 0 && eOnly.w > 0) put(eOnly, show(pEo));
  // circle names above the circles, pushed apart if they would collide
  const trunc = (t, n) => (t.length > n ? t.slice(0, n - 1) + '…' : t);
  const ny = r => Math.max(pad + 16, cy - r - 8);
  let nH = { x: xH, y: ny(rH), t: trunc(Hn, 22) }, nE = { x: xE, y: ny(rE), t: trunc(En, 22) };
  if (Math.abs(nH.y - nE.y) < 16 && Math.abs(nH.x - nE.x) < 7 * (nH.t.length + nE.t.length) / 2 + 12) { nH.x = Math.min(nH.x, xE - 7 * (nH.t.length + nE.t.length) / 2 - 12); }
  s += `<text class="nm" x="${Math.max(pad + 6 + 3.5 * nH.t.length, nH.x)}" y="${nH.y}" text-anchor="middle" style="fill:${colH}">${esc(nH.t)}</text>`;
  s += `<text class="nm" x="${Math.min(W - pad - 6 - 3.5 * nE.t.length, nE.x)}" y="${nE.y}" text-anchor="middle">${esc(nE.t)}</text>`;
  s += `<text class="ul" x="${pad + 6}" y="${Hh - pad - 7}">${freq ? `all ${cnt(N)} ${esc(cur.unit || 'cases')}` : 'everything = 1'}</text>`;
  s += `<text class="ul" x="${W - pad - 6}" y="${Hh - pad - 7}" text-anchor="end">neither: ${show(pN)}</text></svg>`;
  // the division, both ways round
  const approx = (a, b, exact) => (freq ? divSign(cntVal(N * a), cntVal(N * b), exact) : '=');
  const the = x => (/^the\s/i.test(x) ? '' : 'the ');   // no “the The butler circle”
  const H = esc(Hn), E = esc(En), qPost = pE > 0 ? pB / pE : NaN, qLik = pH > 0 ? pB / pH : NaN;
  const line = (lhs, den, q, a, b) => `<span class="ln"><span class="nmx">${lhs} =</span> ${frac('<span class="nmx">overlap</span>', `<span class="nmx">${den} circle</span>`)} = ${frac(show(a), show(b))} ${approx(a, b, q)} <span class="res">${fp(q)}</span></span>`;
  let eq = `<div class="eq" style="margin-top:6px">`;
  eq += post ? line(`P(${H} | ${E})`, E, qPost, pB, pE) : line(`P(${E} | ${H})`, H, qLik, pB, pH);
  eq += `</div>`;
  const other = post
    ? `Divide the same overlap by ${the(Hn)}${H} circle instead and you get the other direction, P(${E} | ${H}) = ${show(pB)} ÷ ${show(pH)} ${approx(pB, pH, qLik)} ${fp(qLik)}.`
    : `Divide the same overlap by ${the(En)}${E} circle instead and you get the answer Bayes’ rule gives, P(${H} | ${E}) = ${show(pB)} ÷ ${show(pE)} ${approx(pB, pE, qPost)} ${fp(qPost)}.`;
  let leg = `<div class="vleg">` +
    `<span class="sw2" style="background:color-mix(in srgb, ${colH} 26%, transparent)"></span><span>${H}, but not ${E}</span><span class="v">${show(pHo)}</span>` +
    `<span class="sw2" style="background:${colH}"></span><span><b>Overlap</b>: ${H} and ${E}</span><span class="v"><b>${show(pB)}</b></span>` +
    `<span class="sw2" style="background:color-mix(in srgb, var(--ink2) 13%, transparent)"></span><span>${E}, but not ${H}</span><span class="v">${show(pEo)}</span>` +
    `<span class="sw2" style="background:var(--paper)"></span><span>Neither</span><span class="v">${show(pN)}</span></div>`;
  const notes = [];
  if (m.n > 2) notes.push(`Outside ${the(Hn)}${H} circle are all the other hypotheses together.`);
  if (k < 1) notes.push('The circles are to scale with each other, but too big to fit the box at true size, so the box is smaller than it should be.');
  if (tinyH || tinyE) notes.push(`${the(tinyH ? Hn : En) ? 'The ' : ''}${tinyH ? H : E} circle is too small to see at true size, so it is drawn a little larger.`);
  host.innerHTML = `<div class="twrap">${s}</div>` + eq +
    `<p class="greading">${other} The overlap is the same in both; only the circle you divide by changes. That is why P(${H} | ${E}) and P(${E} | ${H}) can be so different.</p>` +
    leg + notes.map(t => `<p class="hint">${t}</p>`).join('');
}
/* ---------- render ---------- */
function refresh() {
  const m = model(cur);
  updateTableBits(m); renderAnswer(m); renderTree(m); renderPicture(m); renderVenn(m);
  const nm = (cur.name || 'Untitled problem').trim() || 'Untitled problem';
  $('#probBtn').textContent = nm; $('#probBtn').title = nm;
  $('#undoBtn').disabled = !undoS.length; $('#redoBtn').disabled = !redoS.length;
}
function renderAll() { buildTable(); refresh(); }

/* ---------- menus ---------- */
let menuEl = null;
function closeMenu() { if (menuEl) { menuEl.remove(); menuEl = null; } }
function openMenu(anchor, html, onPick, cls) {
  closeMenu();
  menuEl = document.createElement('div'); menuEl.className = 'menu' + (cls ? ' ' + cls : ''); menuEl.innerHTML = html;
  document.body.appendChild(menuEl);
  const r = anchor.getBoundingClientRect(); const w = menuEl.offsetWidth;
  menuEl.style.left = Math.max(16, Math.min(window.innerWidth - w - 16, r.left + window.scrollX)) + 'px';
  menuEl.style.top = (r.bottom + window.scrollY + 6) + 'px';
  menuEl.addEventListener('click', e => { const b = e.target.closest('[data-m]'); if (b) onPick(b.dataset.m); });
  setTimeout(() => menuEl && menuEl.querySelector('button') && menuEl.querySelector('button').focus(), 0);
}
document.addEventListener('pointerdown', e => { if (menuEl && !menuEl.contains(e.target) && !e.target.closest('#probBtn,#helpBtn')) closeMenu(); });
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') closeMenu();
  const inField = e.target.closest && e.target.closest('input,textarea,select');
  if ((e.ctrlKey || e.metaKey) && !inField) {
    const k = e.key.toLowerCase();
    if (k === 'z' && !e.shiftKey) { e.preventDefault(); undo(); } else if ((k === 'z' && e.shiftKey) || k === 'y') { e.preventDefault(); redo(); }
  }
});
$('#undoBtn').addEventListener('click', undo); $('#redoBtn').addEventListener('click', redo);
$('#undoBtn').title = 'Undo (' + MOD + 'Z)'; $('#redoBtn').title = IS_MAC ? 'Redo (⇧⌘Z)' : 'Redo (Ctrl+Y)';
$('#probBtn').addEventListener('click', () => {
  if (menuEl) { closeMenu(); return; }
  const mine = problems.slice().sort((a, b) => (b.updated || 0) - (a.updated || 0));
  let h = `<h4>Your problems</h4>` + (mine.length ? mine.map(p => `<button class="item${p === cur ? ' cur' : ''}" data-m="open:${p.id}">${esc(p.name || 'Untitled problem')}</button>`).join('') : `<div class="small muted" style="padding:4px 8px 6px">None yet. Start one, or save a copy of an example.</div>`);
  h += `<button class="item" data-m="new">+ New problem</button>`;
  if (!cur.example) h += `<button class="item" data-m="dup">Duplicate this problem</button><button class="item danger" data-m="del">Delete this problem</button>`;
  h += `<hr>`;
  let g = '';
  EX.forEach(ex => { if (ex.group !== g) { g = ex.group; h += `<h4>${esc(g)}</h4>`; } h += `<button class="item${cur.example && cur.src === ex.key ? ' cur' : ''}" data-m="ex:${ex.key}">${esc(ex.name)}</button>`; });
  openMenu($('#probBtn'), h, mm => {
    closeMenu();
    if (mm === 'new') { const p = blankProblem(); delete p.pristine; problems.push(p); openProblem(p); scheduleSave(); setTimeout(() => $('#pName').select(), 0); }
    else if (mm === 'dup') saveCopy();
    else if (mm === 'del') deleteProblem(cur);
    else if (mm.startsWith('open:')) { const p = problems.find(x => x.id === mm.slice(5)); if (p) openProblem(p); }
    else if (mm.startsWith('ex:')) openProblem(fromExample(EX.find(x => x.key === mm.slice(3))));
  });
});
$('#helpBtn').addEventListener('click', () => {
  if (menuEl) { closeMenu(); return; }
  const h = `<div class="help"><h4>The idea</h4><p>Bayes’ rule says how much to believe a hypothesis after seeing evidence: the <b>posterior</b> is the <b>prior</b> times the <b>likelihood</b> of the evidence, divided by how common the evidence is overall (Pinker, <i>Rationality</i>, ch. 5).</p>` +
    `<h4>Hypotheses and evidence</h4><p>List two or more hypotheses that can’t both be true. Type a prior for each one except the last, which gets whatever is left over. For each piece of evidence, name its two outcomes, give the chance of the first outcome under each hypothesis, and pick what you observed. “Not yet” leaves it out. Numbers can be .09, 9% or 1/3.</p>` +
    `<h4>Probability tree</h4><p><b>Hypothesis first</b> is the tree in the order you know the numbers. <b>Flipped</b> puts the evidence first, the order a decision tree needs; the leaves stay the same. <b>Counts</b> turns it into a natural-frequency tree out of the number under “Picture it as.”</p>` +
    `<h4>Picture</h4><p>The <b>icon array</b> shows each case as a dot; solid dots show the evidence. The <b>area square</b> gives each hypothesis a column as wide as its prior, shaded as high as its likelihood, so the shaded areas are prior × likelihood.</p>` +
    `<h4>Overlapping circles</h4><p>A Venn diagram drawn to scale: the box is everything, one circle is the hypothesis, the other is the evidence, and each area is a probability. The overlap divided by the evidence circle is P(H | E); the same overlap divided by the hypothesis circle is P(E | H). The bold circle is the one being divided by.</p>` +
    `<h4>Cards</h4><p style="margin:0">Drag a card by its <b>⋮⋮</b> handle to reorder it or move it to the other column. <button class="linkbtn" data-m="resetlayout">Reset the layout</button> · Undo ${MOD}Z, redo ${IS_MAC ? '⇧⌘Z' : 'Ctrl+Y'}.</p></div>`;
  openMenu($('#helpBtn'), h, mm => { if (mm === 'resetlayout') { closeMenu(); window.resetLayout(); } });
});
let toastT = null;
function toast(msg, act, fn) {
  document.querySelectorAll('.toast').forEach(t => t.remove());
  const t = document.createElement('div'); t.className = 'toast'; t.setAttribute('role', 'status');
  const sp = document.createElement('span'); sp.textContent = msg; t.appendChild(sp);
  if (act) { const b = document.createElement('button'); b.textContent = act; b.onclick = () => { t.remove(); fn(); }; t.appendChild(b); }
  document.body.appendChild(t); clearTimeout(toastT); toastT = setTimeout(() => t.remove(), act ? 6000 : 2600);
}

/* ---------- movable cards and column splitter (kept per browser) ---------- */
(function () {
  const work = $('#work'), cols = { L: $('#colL'), R: $('#colR') };
  const DEFAULT = { L: ['table', 'evidence', 'answer'], R: ['tree', 'picture', 'venn'] };
  const ALL = ['answer', 'evidence', 'picture', 'table', 'tree', 'venn'].join();
  // a layout saved before a card existed keeps its order; the new card goes in after the card it follows by default
  const upgrade = sv => {
    if (!sv) return null; const L = [...(sv.L || [])], R = [...(sv.R || [])];
    const put = (id, after) => { if (L.includes(id) || R.includes(id)) return; const col = L.includes(after) ? L : R; const at = col.indexOf(after); col.splice(at < 0 ? col.length : at + 1, 0, id); };
    put('venn', 'picture'); put('evidence', 'table');
    [L, R].forEach(c => ['back', 'graph'].forEach(gone => { const k = c.indexOf(gone); if (k >= 0) c.splice(k, 1); }));   // cards that were removed
    return { L, R };
  };
  const cardEl = id => document.querySelector(`.card[data-card="${id}"]`);
  const refreshEmpty = () => Object.values(cols).forEach(c => { c.querySelector(':scope > .coldrop').hidden = !!c.querySelector(':scope > .card'); });
  const apply = lay => { for (const k of ['L', 'R']) (lay[k] || []).forEach(id => { const c = cardEl(id); if (c) cols[k].insertBefore(c, cols[k].querySelector(':scope > .coldrop')); }); refreshEmpty(); };
  const current = () => ({ L: [...cols.L.querySelectorAll(':scope > .card')].map(c => c.dataset.card), R: [...cols.R.querySelectorAll(':scope > .card')].map(c => c.dataset.card) });
  try { const saved = upgrade(JSON.parse(localStorage.getItem('bd.layout') || 'null')); apply(saved && [...(saved.L || []), ...(saved.R || [])].sort().join() === ALL ? saved : DEFAULT); } catch (e) { apply(DEFAULT); }
  window.resetLayout = () => { apply(DEFAULT); work.style.removeProperty('--leftw'); try { localStorage.removeItem('bd.layout'); localStorage.removeItem('bd.leftw'); } catch (e) {} refresh(); };
  work.addEventListener('pointerdown', e => {
    const g = e.target.closest('.cgrip'); if (!g || e.button > 0) return;
    const card = g.closest('.card'); if (!card) return;
    e.preventDefault();
    const place = document.createElement('div'); place.className = 'cplace'; place.style.height = Math.min(card.offsetHeight, 220) + 'px';
    card.after(place); card.classList.add('cdragging');
    const chip = document.createElement('div'); chip.className = 'dragchip'; chip.textContent = 'Move ' + (card.getAttribute('aria-label') || 'card'); document.body.appendChild(chip);
    const move = ev => {
      chip.style.left = (ev.clientX + 14) + 'px'; chip.style.top = (ev.clientY + 12) + 'px';
      let col = Object.values(cols).find(c => { const r = c.getBoundingClientRect(); return ev.clientX >= r.left && ev.clientX <= r.right && ev.clientY >= r.top && ev.clientY <= r.bottom; });
      if (!col) col = Object.values(cols).sort((a, b) => { const d = c => { const r = c.getBoundingClientRect(); return Math.abs(ev.clientX - (r.left + r.right) / 2) + Math.abs(ev.clientY - (r.top + r.bottom) / 2); }; return d(a) - d(b); })[0];
      const others = [...col.querySelectorAll(':scope > .card')].filter(c => c !== card);
      const before = others.find(c => { const r = c.getBoundingClientRect(); return ev.clientY < r.top + r.height / 2; });
      col.insertBefore(place, before || col.querySelector(':scope > .coldrop'));
      Object.values(cols).forEach(c => { c.querySelector(':scope > .coldrop').hidden = true; });
      const r = col.getBoundingClientRect(); if (ev.clientY < r.top + 40) col.scrollTop -= 14; else if (ev.clientY > r.bottom - 40) col.scrollTop += 14;
    };
    const up = () => {
      g.removeEventListener('pointermove', move); g.removeEventListener('pointerup', up); g.removeEventListener('pointercancel', up);
      place.replaceWith(card); card.classList.remove('cdragging'); chip.remove(); refreshEmpty();
      try { localStorage.setItem('bd.layout', JSON.stringify(current())); } catch (e) {}
      refresh();
    };
    g.setPointerCapture(e.pointerId); g.addEventListener('pointermove', move); g.addEventListener('pointerup', up); g.addEventListener('pointercancel', up);
    move(e);
  });
  try { const w = localStorage.getItem('bd.leftw'); if (w) work.style.setProperty('--leftw', w); } catch (e) {}
  const sp = $('#splitter');
  sp.addEventListener('pointerdown', e => {
    e.preventDefault(); sp.classList.add('on'); sp.setPointerCapture(e.pointerId);
    const x0 = work.getBoundingClientRect().left;
    const mv = ev => { work.style.setProperty('--leftw', clamp(ev.clientX - x0, 380, work.clientWidth - 360) + 'px'); };
    const upH = () => { sp.classList.remove('on'); sp.removeEventListener('pointermove', mv); sp.removeEventListener('pointerup', upH); try { localStorage.setItem('bd.leftw', work.style.getPropertyValue('--leftw')); } catch (e) {} refresh(); };
    sp.addEventListener('pointermove', mv); sp.addEventListener('pointerup', upH);
  });
})();
let rsT = null;
window.addEventListener('resize', () => { clearTimeout(rsT); rsT = setTimeout(refresh, 120); });

/* ---------- boot ---------- */
(function boot() {
  let saved = null;
  try { saved = JSON.parse(localStorage.getItem(LS_KEY) || 'null'); } catch (e) {}
  if (saved && Array.isArray(saved.problems)) problems = saved.problems.map(normalize);
  cur = (saved && problems.find(p => p.id === saved.last)) || problems.slice().sort((a, b) => (b.updated || 0) - (a.updated || 0))[0] || fromExample(EX[0]);
  if (!cur.example) lastOwnId = cur.id;
  renderAll();
  setStatus(cur.example ? 'Example · not saved' : 'Saved in this browser');
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => refresh());
  initDb();
})();
