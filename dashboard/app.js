// Launchscope front page. Every figure comes from window.RADAR, written by main.ts from the
// same board as board.json, so the page, the coefficients and the code cannot disagree.
const R = window.RADAR;
const $ = (s) => document.querySelector(s);
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const money = (v) => v >= 1e9 ? `$${(v / 1e9).toFixed(2)}B` : v >= 1e6 ? `$${(v / 1e6).toFixed(1)}M`
  : v >= 1e3 ? `$${Math.round(v / 1e3)}k` : `$${Math.round(v)}`;
const pct = (v, d = 0) => `${(v * 100).toFixed(d)}%`;
const sgn = (v, d = 3) => `${v >= 0 ? '+' : '−'}${Math.abs(v).toFixed(d)}`;
let sortKey = 'rank', sortDir = 1, query = '', catFilter = 'all', verdictFilter = 'all', watchOnly = false;
let detailSlug = null;

function strip() {
  const v = R.validation, vc = R.farmEcon.verdictCounts;
  const cell = (b, s, small) => `<div class="metric"><b>${b}</b><span>${s}</span><small>${small}</small></div>`;
  return `<section class="strip">
    ${cell(`×${v.value.wfMiss.toFixed(2)}`, 'Walk-forward miss', 'median, newer listings')}
    ${cell(`×${v.value.medianMiss.toFixed(2)}`, 'Held-out miss', `5-fold, ${R.comps} clean comps`)}
    ${cell(pct(v.value.rangeCover), 'Range honesty', 'inside stated P25–P75')}
    ${cell(v.odds.brier.toFixed(3), 'Odds Brier', `${R.peers} peers held out`)}
    ${cell(v.odds.auc.toFixed(3), 'Odds AUC', 'launch ranking power')}
    ${cell(`${R.counts.watchCovered}/${R.counts.watchlist}`, 'Watchlist covered', 'every house name ranked ★')}
    ${cell(`${vc.FARM} FARM`, 'Worth farming', `${vc.MARGINAL} marginal · ${vc.SKIP} skip, costed`)}
  </section>`;
}
function accounting() {
  const c = R.counts;
  const rows = R.asideByReason.map((a) =>
    `<tr><td>Set aside — ${esc(a.reason)}</td><td>${a.n}</td></tr>`).join('');
  const terms = R.termTests.map((t) => `<tr><td>${esc(t.term)}</td><td>×${t.valueMiss.toFixed(2)}</td>
    <td>${t.oddsBrier.toFixed(3)}</td><td class="${t.kept ? 'kept' : 'out'}">${t.kept ? 'kept' : 'cut'}</td></tr>`).join('');
  return `<div class="panel"><h3>Accounting — all ${c.total} protocols</h3>
  <table class="mini"><tr><th>Disposition</th><th>Count</th></tr>
  <tr><td><b>Ranked pre-token</b> (no token recorded)</td><td><b>${c.ranked}</b></td></tr>
  <tr><td>Token trading — comps/peers, never ranked</td><td>${c.trading}</td></tr>
  ${rows}
  <tr><td><b>Total sealed snapshot</b></td><td><b>${c.total}</b></td></tr></table>
  <p>${c.ranked} + ${c.trading} + ${c.aside} = ${c.total}; watchlist covered ${c.watchCovered}/${c.watchlist} ★.
  Clean comps: cap/TVL in [0.05, 2], n=${R.comps}, value capped at ${money(R.cap)} (P80).</p>
  <h3 class="teal" style="margin-top:8px">Term ablation — held out</h3>
  <table class="mini"><tr><th>Term removed</th><th>Value miss</th><th>Odds Brier</th><th></th></tr>${terms}</table>
  <p>Kept: ${R.keptTerms.join(', ')}. No name is hardcoded anywhere.</p></div>`;
}
function coefficients() {
  const vc = R.valueCoef.map((m) => `<table class="mini"><tr><th>Value · ${esc(m.reading)}</th><th>coef</th></tr>
    ${m.rows.map(([l, w]) => `<tr><td>${esc(l)}</td><td class="${w >= 0 ? 'pos' : 'neg'}">${sgn(w)}</td></tr>`).join('')}
    <tr><td>category effect range</td><td>${sgn(m.cat[m.cat.length - 1][1], 2)}…${sgn(m.cat[0][1], 2)}</td></tr></table>`).join('');
  const oc = `<table class="mini"><tr><th>Odds · logistic logit</th><th>coef</th></tr>
    ${R.oddsCoef.map(([l, w]) => `<tr><td>${esc(l)}</td><td class="${w >= 0 ? 'pos' : 'neg'}">${sgn(w)}</td></tr>`).join('')}
    <tr><td>peer base rate</td><td>${pct(R.derivation.baseRate)}</td></tr></table>`;
  const cats = R.catRates.slice(0, 3).map(([c, r]) => `${esc(c)} ${sgn(r, 2)}`).join(' · ');
  const catsLo = R.catRates.slice(-3).map(([c, r]) => `${esc(c)} ${sgn(r, 2)}`).join(' · ');
  return `<div class="panel"><h3>Fitted coefficients — printed, not promised</h3>
  <div class="coefgrid"><div>${vc}</div><div>${oc}
  <p style="margin-top:5px">Category launch-rate shift, top: ${cats}.<br>Bottom: ${catsLo}.
  Value = mean of three age readings in log10, Huber-robust; odds = ridge logistic, size spline.</p></div></div></div>`;
}
function derivation() {
  const d = R.derivation, fe = R.farmEcon;
  const readings = d.readings.map((r) => `<tr><td>${esc(r.reading)}: ${r.parts.map(([l, x, w]) =>
    `${esc(l.split(' ')[0])} ${x.toFixed(2)}×${sgn(w, 2)}`).join(' + ')} + cat ${sgn(r.catEffect, 2)}</td>
    <td>${r.logValue.toFixed(3)}</td></tr>`).join('');
  const oddsLine = d.oddsParts.map(([l, x, w]) => `${esc(l.split(' ')[0])} ${x.toFixed(2)}×${sgn(w, 2)}`).join(' + ');
  return `<div class="panel"><h3>Worked derivation — #${d.rank} ${esc(d.name)}</h3>
  <table class="mini">
  <tr><td>TVL ${money(d.tvl)} → size term log10(TVL)−7.5</td><td>${d.lt.toFixed(3)}</td></tr>
  <tr><td>Age ${d.age === null ? 'undated' : `${d.age.toFixed(1)}y`} · 7d ${d.change7d === null ? '—' : `${d.change7d.toFixed(1)}%`} · ${d.chains.length} chain(s) · ${esc(d.category)}</td><td></td></tr>
  ${readings}
  <tr><td>Mean log10 value → value if it launches</td><td><b>${money(d.value)}</b></td></tr>
  <tr><td>Odds logit: ${oddsLine}</td><td>${d.logit.toFixed(2)}</td></tr>
  <tr><td>Launch odds = 1/(1+e<sup>−logit</sup>)</td><td><b>${pct(d.odds, 1)}</b></td></tr>
  <tr><td><b>Implied = ${money(d.value)} × ${pct(d.odds, 1)}</b> (range ${money(d.lo)}–${money(d.hi)})</td><td><b>${money(d.implied)}</b></td></tr></table>
  <h3 class="teal" style="margin-top:8px">Farm economics — every verdict costed</h3>
  <table class="mini">
  <tr><td>Reference position / horizon</td><td>$${fe.position.toLocaleString('en-US')} / ${fe.weeks} weeks</td></tr>
  <tr><td>Carry at ${pct(fe.carryRate)} p.a.</td><td>−${money(fe.carry)}</td></tr>
  <tr><td>Gas, 6 tx: ${fe.gasExamples.map(([c, g]) => `${esc(c)} $${g.toFixed(0)}`).join(' · ')}</td><td></td></tr>
  <tr><td>Farmer share of supply assumed</td><td>${pct(fe.farmerShare)}</td></tr>
  <tr><td>Hours worked per protocol</td><td>${fe.hoursMin.toFixed(1)}–${fe.hoursMax.toFixed(1)}h</td></tr>
  <tr><td>${esc(d.name)}: expected ${money(d.farm.expected)} − gas ${money(d.farm.gas)} − carry ${money(d.farm.carry)}</td>
  <td><b>${money(d.farm.net)} · $${d.farm.perHour.toFixed(0)}/h ${d.farm.verdict}</b></td></tr>
  <tr><td>Median FARM net</td><td>$${fe.medianFarmNetPerHour.toFixed(0)}/h</td></tr></table></div>`;
}
function boardRows() {
  let rows = R.rows.filter((r) =>
    (catFilter === 'all' || r.category === catFilter) &&
    (verdictFilter === 'all' || r.farm.verdict === verdictFilter) &&
    (!watchOnly || r.watchlist) &&
    (!query || `${r.name} ${r.slug} ${r.category}`.toLowerCase().includes(query)));
  const val = (r) => sortKey === 'perHour' ? r.farm.perHour : sortKey === 'name' ? r.name : r[sortKey];
  rows.sort((a, b) => (val(a) < val(b) ? -1 : val(a) > val(b) ? 1 : 0) * sortDir);
  return rows;
}
function board() {
  const rows = boardRows(), vc = R.farmEcon.verdictCounts;
  const cats = [...new Set(R.rows.map((r) => r.category))].sort();
  const th = (key, label, cls = '') => `<th class="${cls}" data-sort="${key}">${label}${sortKey === key ? (sortDir > 0 ? ' ↑' : ' ↓') : ''}</th>`;
  const body = rows.slice(0, 60).map((r) => `<tr class="row" data-slug="${r.slug}">
    <td>${r.rank}</td>
    <td class="l"><span class="name">${esc(r.name)}</span>${r.watchlist ? ' <span class="watch">★</span>' : ''}
      <span class="sub">${esc(r.category)} · ${esc(r.chains.slice(0, 3).join(', '))}</span></td>
    <td>${money(r.tvl)}</td><td>${r.change7d === null ? '—' : `${r.change7d > 0 ? '+' : ''}${r.change7d.toFixed(1)}%`}</td>
    <td>${r.age === null ? 'undated' : `${r.age.toFixed(1)}y`}</td>
    <td><span class="odds"><i style="width:${Math.round(r.odds * 100)}%"></i></span>${pct(r.odds)}</td>
    <td>${money(r.value)}</td>
    <td><b>${money(r.implied)}</b><span class="sub">${money(r.lo)} – ${money(r.hi)}</span></td>
    <td><span class="verdict v-${r.farm.verdict}">${r.farm.verdict}</span></td>
    <td>${r.farm.perHour >= 0 ? '$' : '−$'}${Math.abs(r.farm.perHour).toFixed(0)}/h</td></tr>`).join('');
  const vbtn = (v, label) => `<button class="vbtn ${verdictFilter === v ? 'on' : ''}" data-v="${v}">${label}</button>`;
  return `<div class="panel"><div class="boardhead"><h3>Board — ranked by implied value</h3>
    <span>implied = value if launches × launch odds · click a row for its dossier</span></div>
  <div class="controls">
    <input id="q" type="search" placeholder="Search name, slug, category" value="${esc(query)}">
    <select id="cat"><option value="all">All categories</option>${cats.map((c) =>
      `<option ${c === catFilter ? 'selected' : ''}>${esc(c)}</option>`).join('')}</select>
    ${vbtn('all', `ALL ${R.counts.ranked}`)}${vbtn('FARM', `FARM ${vc.FARM}`)}
    ${vbtn('MARGINAL', `MARGINAL ${vc.MARGINAL}`)}${vbtn('SKIP', `SKIP ${vc.SKIP}`)}
    <label><input id="watch" type="checkbox" ${watchOnly ? 'checked' : ''}> ★ watchlist</label>
    <span class="count">showing ${Math.min(60, rows.length)} of ${rows.length}</span>
  </div>
  <table class="board"><tr>${th('rank', '#')}${th('name', 'Protocol', 'l')}${th('tvl', 'TVL')}
  ${th('change7d', '7d')}${th('age', 'Age')}${th('odds', 'Launch odds')}${th('value', 'If launches')}
  ${th('implied', 'Implied (P25–P75)')}${th('verdict', 'Verdict')}${th('perHour', 'Net')}</tr>${body}</table></div>`;
}
function calibration() {
  return R.validation.deciles.filter((d) => d.n > 0).map((d) =>
    `<div class="bar-row"><span class="lab">${pct(d.stated)} stated</span>
     <span class="bar ${Math.abs(d.stated - d.realised) > 0.15 ? 'red' : ''}"><i style="width:${Math.round(d.realised * 100)}%"></i></span>
     <span>${pct(d.realised)} realised · n=${d.n}</span></div>`).join('');
}
function rail() {
  const r = R.rows.find((x) => x.slug === R.derivation.slug) ?? R.rows[0];
  const peers = r.nearPeers.map((p) => `<tr><td>${esc(p.name)}</td><td>${money(p.tvl)}</td>
    <td>${money(p.mcap)}</td><td>×${p.ratio.toFixed(2)}</td></tr>`).join('');
  return `<div class="panel rail"><h3>Dossier — #${r.rank} ${esc(r.name)}${r.watchlist ? ' ★' : ''}</h3>
  <div class="big">${money(r.implied)} implied · ${pct(r.odds)} odds · ${r.farm.verdict} $${r.farm.perHour.toFixed(0)}/h</div>
  <p class="dek">${esc(r.category)} on ${esc(r.chains.join(', '))} — ${money(r.tvl)} TVL,
  ${r.age === null ? 'undated' : `${r.age.toFixed(1)}y tracked, no token recorded`}.
  Value if launches ${money(r.value)}, range ${money(r.lo)}–${money(r.hi)}.</p>
  <table class="mini"><tr><th>Nearest priced peers</th><th>TVL</th><th>Cap</th><th>Cap/TVL</th></tr>${peers}</table>
  <h3 class="teal" style="margin-top:8px">Odds calibration — held out</h3>${calibration()}
  <h3 style="margin-top:8px">Farm plan — ${r.farm.verdict}</h3>
  <ol class="steps">${r.farm.steps.slice(0, 3).map((s) => `<li>${esc(s)}</li>`).join('')}</ol>
  <p>Full dossier: click any board row.</p></div>`;
}
function detail(r) {
  const peers = r.nearPeers.map((p) => `<tr><td>${esc(p.name)}</td><td>${money(p.tvl)}</td>
    <td>${money(p.mcap)}</td><td>×${p.ratio.toFixed(2)}</td></tr>`).join('');
  const sens = [0.5, 1, 2].map((m) => `<tr><td>TVL ×${m}</td><td>${money(r.implied * Math.pow(m, 0.55))}</td></tr>`).join('');
  return `<section class="panel detail" id="detail">
  <h2>#${r.rank} ${esc(r.name)}${r.watchlist ? ' ★' : ''}</h2>
  <p class="dek">${esc(r.category)} on ${esc(r.chains.join(', '))} — ${money(r.tvl)} TVL,
  ${r.age === null ? 'no listing date recorded' : `${r.age.toFixed(1)} years tracked with no token recorded`},
  launch odds ${pct(r.odds)}, implied ${money(r.implied)} (${money(r.lo)}–${money(r.hi)}).</p>
  <div class="dgrid">
    <div class="panel"><h3>How the value is built</h3>
      <table class="mini">
      <tr><td>Value if it launches</td><td>${money(r.value)}</td></tr>
      <tr><td>Category effect (shrunk)</td><td>×${Math.pow(10, r.catEffect).toFixed(2)}</td></tr>
      <tr><td>Launch odds</td><td>${pct(r.odds, 1)}</td></tr>
      <tr><td><b>Implied value</b></td><td><b>${money(r.implied)}</b></td></tr>
      <tr><td>Stated range P25–P75</td><td>${money(r.lo)} – ${money(r.hi)}</td></tr></table>
      <h3 class="teal" style="margin-top:8px">Sensitivity</h3><table class="mini">${sens}</table></div>
    <div class="panel"><h3>Nearest priced peers</h3>
      <table class="mini"><tr><th>Peer</th><th>TVL</th><th>Market cap</th><th>Cap/TVL</th></tr>${peers}</table>
      <h3 class="teal" style="margin-top:8px">Odds calibration, held out</h3>${calibration()}</div>
    <div class="panel"><h3>Farm plan — ${r.farm.verdict}</h3>
      <table class="mini">
      <tr><td>Reference position</td><td>$${r.farm.position.toLocaleString('en-US')} / ${r.farm.weeks} weeks</td></tr>
      <tr><td>Expected drop value</td><td>${money(r.farm.expected)}</td></tr>
      <tr><td>Gas + carry</td><td>−${money(r.farm.gas + r.farm.carry)}</td></tr>
      <tr><td>Net / per hour</td><td>${money(r.farm.net)} / $${r.farm.perHour.toFixed(1)}h</td></tr></table>
      <ol class="steps">${r.farm.steps.map((s) => `<li>${esc(s)}</li>`).join('')}</ol></div>
  </div></section>`;
}
function render() {
  const top = R.rows[0];
  $('#page').innerHTML = `
  <header class="topbar">
    <div><div class="logo">LAUNCH<b>SCOPE</b></div>
    <div class="tagline">Pre-token protocols ranked by implied launch value — every coefficient printed, every verdict costed.</div></div>
    <div class="topmeta">Snapshot <b>${R.asOf}</b> · DefiLlama sealed<br>
    <b>${R.counts.total}</b> examined · <b>${R.counts.ranked}</b> ranked · #1 ${esc(top.name)} ${money(top.implied)}</div>
  </header>
  ${strip()}
  <section class="grid3">${accounting()}${coefficients()}${derivation()}</section>
  <section class="boardwrap">${board()}${rail()}</section>
  ${detailSlug ? detail(R.rows.find((r) => r.slug === detailSlug) ?? top) : ''}
  <footer class="foot"><span>Launchscope · implied value is this dashboard's claim, not a promise</span>
  <span>Source: ${esc(R.source)}</span></footer>`;
  $('#q').addEventListener('input', (e) => { query = e.target.value.toLowerCase(); render(); $('#q').focus();
    $('#q').setSelectionRange(query.length, query.length); });
  $('#cat').addEventListener('change', (e) => { catFilter = e.target.value; render(); });
  document.querySelectorAll('.vbtn').forEach((el) => el.addEventListener('click', () => {
    verdictFilter = el.dataset.v; render();
  }));
  $('#watch').addEventListener('change', (e) => { watchOnly = e.target.checked; render(); });
  document.querySelectorAll('[data-sort]').forEach((el) => el.addEventListener('click', () => {
    const k = el.dataset.sort;
    if (sortKey === k) sortDir *= -1; else { sortKey = k; sortDir = k === 'rank' || k === 'name' ? 1 : -1; }
    render();
  }));
  document.querySelectorAll('tr.row').forEach((el) => el.addEventListener('click', () => {
    detailSlug = el.dataset.slug; render();
    document.getElementById('detail').scrollIntoView();
  }));
}
// Deep links for the printed screenshots: #detail=<slug>, #verdict=FARM, #watch=1
const hash = new URLSearchParams(location.hash.slice(1));
if (hash.get('detail')) detailSlug = hash.get('detail');
if (hash.get('verdict')) verdictFilter = hash.get('verdict');
if (hash.get('watch')) watchOnly = true;
render();
if (detailSlug) document.getElementById('detail')?.scrollIntoView();
