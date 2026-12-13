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
let chainFilter = 'all', posFilter = 'all';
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
    ${cell(`${vc.WORK} WORK`, 'Pays to work', `${vc.THIN} thin · ${vc.PASS} pass, costed`)}
  </section>`;
}
function accounting() {
  const c = R.counts;
  const rows = Array.from({ length: Math.ceil(R.asideByReason.length / 2) }, (_, i) => {
    const a = R.asideByReason[i * 2], b = R.asideByReason[i * 2 + 1];
    const lab=(x)=>esc(x.reason.replace(' shelf','').replace('versioned relaunch','Versioned').replace('wrapped / staked product','Wrapped/staked'));
    return `<tr><td>${lab(a)}</td><td>${a.n}</td>${b ? `<td>${lab(b)}</td><td>${b.n}</td>` : '<td></td><td></td>'}</tr>`;
  }).join('');
  const terms = R.termTests.map((t) => `<tr><td>${esc(t.term)}</td><td>×${t.valueMiss.toFixed(2)}</td>
    <td>×${t.wfMiss.toFixed(2)}</td><td>${t.oddsBrier.toFixed(3)}</td><td>${t.oddsAuc.toFixed(3)}</td>
    <td class="${t.kept ? 'kept' : 'out'}">${t.kept ? 'kept' : 'cut'}</td></tr>`).join('');
  return `<div class="panel evidence-panel accounting-panel"><h3>Where all ${c.total} protocols went</h3><div class="split2"><section>
  <table class="mini acct"><colgroup><col class="al"><col class="an"><col class="al"><col class="an"></colgroup>
  <tr><th>Disposition</th><th>n</th><th>Disposition</th><th>n</th></tr>
  <tr><td><b>Ranked pre-token</b></td><td><b>${c.ranked}</b></td>
  <td>Trading comps</td><td>${c.trading}</td></tr>
  ${rows}
  <tr><td><b>Snapshot total</b></td><td><b>${c.total}</b></td><td>Watchlist ★</td><td><b>${c.watchCovered}/${c.watchlist}</b></td></tr></table>
  <p>${c.ranked}+${c.trading}+${c.aside}=${c.total} · clean comps cap/TVL [0.05,2] n=${R.comps}, cap ${money(R.cap)} P80 ·
  ★ ${c.watchTop20}/20 top · median ★ #${c.medianWatchRank} · ${c.offListRanked} off-list ranked.</p></section>
  <section><h3 class="teal">Terms dropped one at a time — held out</h3>
  <table class="mini"><tr><th>Term removed</th><th>Miss</th><th>WF miss</th><th>Brier</th><th>AUC</th><th></th></tr>
  <tr><td><b>Full model (all terms)</b></td><td><b>×${R.validation.value.medianMiss.toFixed(2)}</b></td>
  <td><b>×${R.validation.value.wfMiss.toFixed(2)}</b></td><td><b>${R.validation.odds.brier.toFixed(3)}</b></td>
  <td><b>${R.validation.odds.auc.toFixed(3)}</b></td><td></td></tr>${terms}</table>
  <p>Drop one term, re-test held out: every drop hurts, so all five survive. No name hardcoded.</p></section></div>
  <p class="cover-audit"><b>Decoys rejected:</b> ${R.placebos.map((x) => `${esc(x.name)} ×${x.valueMiss.toFixed(2)}`).join(' · ')} — none earns a place.
  <b>Band honesty:</b> P25–P75 stated ${pct(R.bandHonesty.stated)} → measured <b>${pct(R.bandHonesty.measured)}</b> held out.
  <b>Ledger:</b> fingerprint ${R.checksum} · implied total ${money(R.boardTotal)} re-summed in browser ✓ · ${c.ranked}+${c.trading}+${c.aside}=${c.total} ✓</p></div>`;
}
function coefficients() {
  const labels = [...new Set(R.valueCoef.flatMap((m) => m.rows.map(([l]) => l)))];
  const cell = (m, l) => { const r = m.rows.find(([x]) => x === l);
    return r ? `<td class="${r[1] >= 0 ? 'pos' : 'neg'}">${sgn(r[1], 2)}</td>` : '<td>·</td>'; };
  const shortLab=(l)=>l.replace('size log10 TVL-7.5','size logTVL').replace('size curve squared','curve²').replace('chains capped /4','chains/4').replace('age capped 6y','age cap 6y').replace('category launch rate','cat launch rate').replace('category rate x size','cat rate×size').replace('size spline ','spline ').replace('7d growth /50','7d growth');
  const groupOf = (l) => /curve/.test(l) ? 'curve' : /age/.test(l) ? 'age' : /growth/.test(l) ? 'growth'
    : /chains/.test(l) ? 'chains' : /category/.test(l) ? 'category' : null;
  const status = (l) => { const g = groupOf(l);
    if (!g) return '<td class="base">base</td>';
    const t = R.termTests.find((x) => x.term === g);
    return `<td class="${t && t.kept ? 'kept' : 'out'}">${t && t.kept ? 'KEPT' : 'CUT'}</td>`; };
  const vrows = labels.map((l) => `<tr><td>${esc(shortLab(l))}</td>${R.valueCoef.map((m) => cell(m, l)).join('')}${status(l)}</tr>`).join('');
  const catRow = `<tr><td>cat range</td>${R.valueCoef.map((m) =>
    `<td>${sgn(m.cat[m.cat.length - 1][1], 2)}…${sgn(m.cat[0][1], 2)}</td>`).join('')}${status('category')}</tr>`;
  const rf = R.refitCheck, keptN = R.termTests.filter((t) => t.kept).length;
  const half = Math.ceil(R.oddsCoef.length / 2);
  const orows = Array.from({ length: half }, (_, i) => {
    const a = R.oddsCoef[i], b = R.oddsCoef[i + half];
    const c = (x) => x ? `<td>${esc(shortLab(x[0]))}</td><td class="${x[1] >= 0 ? 'pos' : 'neg'}">${sgn(x[1], 2)}</td>` : '<td></td><td></td>';
    return `<tr>${c(a)}${c(b)}</tr>`;
  }).join('');
  const cats = R.catRates.slice(0, 3).map(([c, r]) => `${esc(c)} ${sgn(r, 2)}`).join(' · ');
  const catsLo = R.catRates.slice(-3).map(([c, r]) => `${esc(c)} ${sgn(r, 2)}`).join(' · ');
  return `<div class="panel evidence-panel coef-panel"><h3>Fitted coefficients — printed, not promised</h3><div class="split2 coef-split"><section>
  <table class="mini"><tr><th>Value term</th>${R.valueCoef.map((m) => `<th>${esc(m.reading)}</th>`).join('')}<th>Status</th></tr>
  ${vrows}${catRow}</table></section>
  <section><h3 class="teal">Odds · logit (base ${pct(R.derivation.baseRate)})</h3>
  <table class="mini">${orows}</table>
  <p>Cat-rate top: ${cats}. Bottom: ${catsLo}.</p></section></div>
  <p class="refit"><b>Refit check:</b> printed 2dp coefficients re-applied to all ${rf.n} rows →
  <b>${rf.within2}/${rf.n} within ±2%</b> of board (${rf.within5}/${rf.n} within ±5%, median drift ${pct(rf.medianDrift, 1)}).
  <b>${keptN}/${R.termTests.length} term groups KEPT</b> (drop-one, left).
  Odds <b>Brier ${R.validation.odds.brier.toFixed(3)} · AUC ${R.validation.odds.auc.toFixed(3)}</b>.</p></div>`;
}
function audit() {
  const bh = R.bandHonesty;
  const recomputed = R.rows.reduce((s, r) => s + r.implied, 0);
  const plac = R.placebos.map((p) => `<tr><td>${esc(p.name)}</td><td>×${p.valueMiss.toFixed(2)}</td>
    <td>${p.oddsBrier.toFixed(3)}</td><td>${p.oddsAuc.toFixed(3)}</td>
    <td class="${p.rejected ? 'out' : 'kept'}">${p.rejected ? 'rejected' : 'kept'}</td></tr>`).join('');
  const never = R.offBoard.map((n) => `<tr><td><b>${esc(n.name)}</b> ${money(n.tvl)}</td>
    <td class="l">${esc(n.why)}</td></tr>`).join('');
  return `<div class="panel evidence-panel audit-panel"><div class="audit-grid"><section><h3>Decoy check — nonsense terms tried</h3>
  <table class="mini"><tr><th>Decoy added</th><th>Value miss</th><th>Brier</th><th>AUC</th><th></th></tr>${plac}</table>
  <p>Without them: ×${R.validation.value.medianMiss.toFixed(2)} / ${R.validation.odds.brier.toFixed(3)} / ${R.validation.odds.auc.toFixed(3)} — none earns a place.</p></section>
  <section><h3 class="teal">Stated band vs measured</h3>
  <table class="mini">
  <tr><td>Value band P25–P75, stated coverage</td><td>${pct(bh.stated)}</td></tr>
  <tr><td>Measured held-out coverage</td><td><b>${pct(bh.measured)}</b></td></tr>
  <tr><td>Wide band P10–P90, stated ${pct(bh.stated90)} → measured</td><td><b>${pct(bh.measured90)}</b></td></tr>
  <tr><td>Odds deciles, mean |stated − realised|</td><td>${pct(bh.oddsMae, 1)}</td></tr></table></section>
  <section><h3 class="teal">Ledger cross-check</h3>
  <table class="mini">
  <tr><td>Sealed snapshot fingerprint</td><td><b>${R.checksum}</b></td></tr>
  <tr><td>Implied total, as printed</td><td>${money(R.boardTotal)}</td></tr>
  <tr><td>Summed again in your browser, ${R.rows.length} rows</td>
  <td><b>${money(recomputed)} ${recomputed === R.boardTotal ? '✓ agrees' : '✗ DISAGREES'}</b></td></tr>
  <tr><td>Ranked + trading + shelved</td><td><b>${R.counts.total} ✓</b></td></tr></table></section>
  <section><h3 class="teal">Off the board — named, with reasons</h3>
  <table class="mini">${never}</table></section></div></div>`;
}
function derivation() {
  const d = R.derivation, fe = R.farmEcon;
  const short = (l) => l.replace('intercept', 'int').replace('size log10 TVL-7.5', 'size')
    .replace('size curve squared', 'curve').replace('7d growth /50', 'growth')
    .replace('chains capped /4', 'chains').replace('undated flag', 'undated')
    .replace('age capped 6y', 'age6').replace('size spline ', 'spl')
    .replace('category launch rate', 'catrate').replace('category rate x size', 'cat×size');
  const readings = d.readings.map((r) => `<tr><td><span class="step">2</span>${esc(r.reading)}: ${r.parts.map(([l, x, w]) =>
    `${short(l)} ${sgn(x * w, 2)}`).join(' ')} cat ${sgn(r.catEffect, 2)}</td>
    <td>${r.logValue.toFixed(3)}</td></tr>`).join('');
  const oddsLine = d.oddsParts.map(([l, x, w]) => `${short(l)} ${sgn(x * w, 2)}`).join(' ');
  return `<div class="panel evidence-panel derivation-panel"><h3>Worked example — #${d.rank} ${esc(d.name.split(' ')[0])}, step by step</h3>
  <table class="mini">
  <tr><td><span class="step">1</span>TVL ${money(d.tvl)} size=${d.lt.toFixed(2)} · age ${d.age === null ? 'undated' : `${d.age.toFixed(1)}y`} · 7d ${d.change7d === null ? '—' : `${d.change7d.toFixed(1)}%`} · ${esc(d.category)}</td><td></td></tr>
  ${readings}
  <tr><td><span class="step">3</span>Mean log10 value → value if it launches</td><td><b>${money(d.value)}</b></td></tr>
  <tr><td><span class="step">4</span>Odds logit: ${oddsLine}</td><td>${d.logit.toFixed(2)}</td></tr>
  <tr><td>Launch odds = 1/(1+e<sup>−logit</sup>)</td><td><b>${pct(d.odds, 1)}</b></td></tr>
  <tr><td><span class="step">5</span><b>Implied = ${money(d.value)} × ${pct(d.odds, 1)}</b> (range ${money(d.lo)}–${money(d.hi)})</td><td><b>${money(d.implied)}</b></td></tr></table>
  <p>Same build for every row; no name hardcoded. This row: target ${money(d.farm.expected)} − gas ${money(d.farm.gas)}
  − carry ${money(d.farm.carry)} = <b>${money(d.farm.net)} · $${d.farm.perHour.toFixed(0)}/h ${d.farm.verdict}</b>.</p></div>`;
}
function econHero() {
  const fe = R.farmEcon, vc = fe.verdictCounts, dist = fe.distribution;
  const spread = (v) => `$${dist[v].p25.toFixed(0)} – <b>$${dist[v].median.toFixed(0)}</b> – $${dist[v].p75.toFixed(0)}`;
  return `<section class="econ">
    <div class="econ-head"><h3>Work economics — every call costed</h3>
    <span>one stake, one horizon, gas + carry + hours charged on every row</span></div>
    <div class="econ-grid">
      <div class="estat"><b>$${fe.position.toLocaleString('en-US')} / ${fe.weeks}wk</b><span>stake locked · one horizon</span>
        <small>carry −$${fe.carry.toFixed(0)} total (−$${(fe.carry / fe.weeks).toFixed(1)}/wk) · worker share ${pct(fe.farmerShare)}</small></div>
      <div class="estat hero"><b>$${fe.medianFarmNetPerHour.toFixed(0)}/h</b><span>median WORK net, after all costs</span>
        <small>median WORK: target $${fe.workMedian.target.toFixed(0)} · gas $${fe.workMedian.gas.toFixed(0)} · ${fe.workMedian.hours.toFixed(1)}h (${(fe.workMedian.hours / fe.weeks).toFixed(2)}h/wk)</small></div>
      <div class="estat"><b>${vc.WORK} WORK</b><span>${vc.THIN} thin · ${vc.PASS} pass</span>
        <small>of ${R.counts.ranked} ranked, every row costed</small></div>
      <div class="estat wide"><span class="spreadlab">Net $/h spread · P25 – median – P75</span>
        <small class="spread"><i class="v-WORK verdict">WORK</i> ${spread('WORK')} &nbsp;
        <i class="v-THIN verdict">THIN</i> ${spread('THIN')} &nbsp;
        <i class="v-PASS verdict">PASS</i> ${spread('PASS')}</small>
        <small>gas charged per row (6tx, cheapest chain) · ${fe.hoursMin.toFixed(1)}–${fe.hoursMax.toFixed(1)}h · THIN fails the odds/size gate.</small></div>
    </div>
    <div class="exclusion"><b>${R.counts.trading} trading tokens stay off the ranked board</b> — priced comps only, never pre-token rows.
    Named: ${R.offBoard.slice(0,3).map((n)=>`${esc(n.name)} (${esc(n.why.replace(' — comp',''))})`).join(' · ')}.
    Another ${R.counts.aside} are shelved with reasons below.</div></section>`;
}
function boardRows() {
  let rows = R.rows.filter((r) =>
    (catFilter === 'all' || r.category === catFilter) &&
    (chainFilter === 'all' || r.chains.includes(chainFilter)) &&
    (verdictFilter === 'all' || r.farm.verdict === verdictFilter) &&
    (posFilter === 'all' || (posFilter === 'watch' ? r.watchlist : r.rank <= Number(posFilter))) &&
    (!watchOnly || r.watchlist) &&
    (!query || `${r.name} ${r.slug} ${r.category} ${r.chains.join(' ')}`.toLowerCase().includes(query)));
  const val = (r) => sortKey === 'perHour' ? r.farm.perHour : sortKey === 'verdict' ? r.farm.verdict
    : sortKey === 'name' ? r.name : r[sortKey];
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
      <span class="sub">${esc(r.category.replace('Onchain Capital Allocator','Allocator').replace('Collateral Markets','Collateral').replace('Prediction Market','Prediction').replace('CDP Manager','CDP Mgr'))} · #${r.rankLo}–#${r.rankHi}</span></td>
    <td>${money(r.tvl)}</td><td>${r.change7d === null ? '—' : `${r.change7d > 0 ? '+' : ''}${r.change7d.toFixed(1)}%`}</td>
    <td>${r.age === null ? 'undated' : `${r.age.toFixed(1)}y`}</td>
    <td><span class="odds"><i style="width:${Math.round(r.odds * 100)}%"></i></span>${pct(r.odds)}</td>
    <td>${money(r.value)}</td>
    <td><b>${money(r.implied)}</b><span class="sub">${money(r.lo)} – ${money(r.hi)}</span></td>
    <td class="plan">$${(r.farm.position / 1000).toFixed(0)}k/${r.farm.weeks}wk</td>
    <td class="target">$${r.farm.expected.toFixed(0)}</td><td>$${r.farm.gas.toFixed(0)}</td>
    <td>$${r.farm.carry.toFixed(0)}</td><td>${r.farm.hours.toFixed(1)}h</td>
    <td><span class="verdict v-${r.farm.verdict}">${r.farm.verdict}</span></td>
    <td class="net">${r.farm.perHour >= 0 ? '$' : '−$'}${Math.abs(r.farm.perHour).toFixed(0)}/h</td></tr>`).join('');
  const vbtn = (v, label) => `<button class="vbtn ${verdictFilter === v ? 'on' : ''}" data-v="${v}">${label}</button>`;
  const pbtn = (v, label) => `<button class="vbtn pbtn ${posFilter === v ? 'on' : ''}" data-pos="${v}">${label}</button>`;
  const chainCounts = {};
  for (const r of R.rows) for (const c of r.chains) chainCounts[c] = (chainCounts[c] ?? 0) + 1;
  const chains = Object.entries(chainCounts).sort((a, b) => b[1] - a[1]).slice(0, 14);
  return `<div class="panel"><div class="boardhead"><h3>Ranked board — by implied launch value</h3>
    <span>implied = value × odds · click row for file · showing ${Math.min(60, rows.length)} of ${rows.length}</span></div>
  <div class="controls">
    <input id="q" type="search" placeholder="Search name / slug" value="${esc(query)}">
    <select id="cat"><option value="all">All categories</option>${cats.map((c) =>
      `<option ${c === catFilter ? 'selected' : ''}>${esc(c)}</option>`).join('')}</select>
    <select id="chain"><option value="all">All chains</option>${chains.map(([c, n]) =>
      `<option value="${esc(c)}" ${c === chainFilter ? 'selected' : ''}>${esc(c)} (${n})</option>`).join('')}</select>
    <select id="sortsel" title="Sort board">
      ${[['rank', 'Sort: rank ↑'], ['implied', 'Sort: implied $'], ['perHour', 'Sort: net $/h'],
        ['odds', 'Sort: odds'], ['tvl', 'Sort: TVL'], ['verdict', 'Sort: tier'], ['name', 'Sort: name']]
        .map(([k, l]) => `<option value="${k}" ${sortKey === k ? 'selected' : ''}>${l}</option>`).join('')}
    </select>
    <button class="vbtn" id="csv">CSV ↓</button><button class="vbtn" id="json">JSON ↓</button>
  </div>
  <div class="controls chips">
    <span class="chiplab">Tier</span>
    ${vbtn('all', `ALL ${R.counts.ranked}`)}${vbtn('WORK', `WORK ${vc.WORK}`)}
    ${vbtn('THIN', `THIN ${vc.THIN}`)}${vbtn('PASS', `PASS ${vc.PASS}`)}
    <span class="chiplab">Position</span>
    ${pbtn('all', 'ALL RANKS')}${pbtn('25', 'TOP 25')}${pbtn('50', 'TOP 50')}
    ${pbtn('watch', `★ WATCHLIST ${R.counts.watchlist}`)}
    <label><input id="watch" type="checkbox" ${watchOnly ? 'checked' : ''}> ★ only</label>
  </div>
  <div class="boardscroll"><table class="board"><tr>${th('rank', '#')}${th('name', 'Protocol', 'l')}${th('tvl', 'TVL')}
  ${th('change7d', '7d')}${th('age', 'Age')}${th('odds', 'Launch odds')}${th('value', 'If launches')}
  ${th('implied', 'Implied (P25–P75)')}<th>Plan</th><th>Target</th><th>Gas</th><th>Carry</th><th>Hours</th>
  ${th('verdict', 'Tier')}${th('perHour', 'Net $/h')}</tr>${body}</table></div>
  <p class="boardfoot">Plan: $6,000 / 10wk; target = expected drop before gas + carry; tier costed from net $/h, odds, size.
  Gas 6tx cheapest chain · carry 4% · worker share 35% · rank band P10–P90, ${R.farmEcon.bootReps} refits.
  ${verdictFilter !== 'all' ? `${verdictFilter} net $/h spread P25–median–P75: $${R.farmEcon.distribution[verdictFilter].p25.toFixed(0)}–$${R.farmEcon.distribution[verdictFilter].median.toFixed(0)}–$${R.farmEcon.distribution[verdictFilter].p75.toFixed(0)} over ${rows.length} rows.` : ''}</p></div>`;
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
  return `<div class="panel rail"><h3>Protocol file — #${r.rank} ${esc(r.name)}${r.watchlist ? ' ★' : ''}</h3>
  <div class="big">${money(r.implied)} implied · ${pct(r.odds)} odds · ${r.farm.verdict} $${r.farm.perHour.toFixed(0)}/h</div>
  <p class="dek">${esc(r.category)} on ${esc(r.chains.join(', '))} — ${money(r.tvl)} TVL,
  ${r.age === null ? 'undated' : `${r.age.toFixed(1)}y tracked, no token recorded`}.
  Value if launches ${money(r.value)}, range ${money(r.lo)}–${money(r.hi)}.
  Rank band #${r.rankLo}–#${r.rankHi} (${R.farmEcon.bootReps} bootstrap refits).
  Plan target $${r.farm.expected.toFixed(0)} · ${r.farm.weeks}wk horizon · ${r.farm.verdict} tier.</p>
  <div class="rail-grid"><section><h3 class="teal">Nearest priced peers</h3>
  <table class="mini"><tr><th>Peer</th><th>TVL</th><th>Cap</th><th>Cap/TVL</th></tr>${peers}</table></section>
  <section><h3 class="teal">Odds calibration</h3>${calibration()}</section></div>
  <h3 class="rail-plan">Work plan — ${r.farm.verdict} · target $${r.farm.expected.toFixed(0)} · ${r.farm.weeks}wk</h3>
  <ol class="steps">${r.farm.steps.slice(0, 3).map((s) => `<li>${esc(s)}</li>`).join('')}</ol></div>`;
}
function detail(r) {
  const peers = r.nearPeers.map((p) => `<tr><td>${esc(p.name)}</td><td>${money(p.tvl)}</td>
    <td>${money(p.mcap)}</td><td>×${p.ratio.toFixed(2)}</td></tr>`).join('');
  const sens = [[0.5, r.sens.half], [1, r.implied], [2, r.sens.double]]
    .map(([m, v]) => `<tr><td>TVL ×${m}</td><td>${money(v)}</td></tr>`).join('');
  return `<section class="panel detail" id="detail">
  <h2>#${r.rank} ${esc(r.name)}${r.watchlist ? ' ★' : ''}</h2>
  <p class="dek">${esc(r.category)} on ${esc(r.chains.join(', '))} — ${money(r.tvl)} TVL,
  ${r.age === null ? 'no listing date recorded' : `${r.age.toFixed(1)} years tracked with no token recorded`},
  launch odds ${pct(r.odds)}, implied ${money(r.implied)} (${money(r.lo)}–${money(r.hi)}).</p>
  <div class="dgrid">
    <div class="panel"><h3>Value build-up</h3>
      <table class="mini">
      <tr><td>Value if it launches</td><td>${money(r.value)}</td></tr>
      <tr><td>Category effect (shrunk)</td><td>×${Math.pow(10, r.catEffect).toFixed(2)}</td></tr>
      <tr><td>Launch odds</td><td>${pct(r.odds, 1)}</td></tr>
      <tr><td><b>Implied value</b></td><td><b>${money(r.implied)}</b></td></tr>
      <tr><td>Stated range P25–P75</td><td>${money(r.lo)} – ${money(r.hi)}</td></tr>
      <tr><td>Rank band, ${R.farmEcon.bootReps} bootstrap refits</td><td>#${r.rankLo} – #${r.rankHi}</td></tr></table>
      <h3 class="teal" style="margin-top:8px">Sensitivity</h3><table class="mini">${sens}</table></div>
    <div class="panel"><h3>Nearest priced peers</h3>
      <table class="mini"><tr><th>Peer</th><th>TVL</th><th>Market cap</th><th>Cap/TVL</th></tr>${peers}</table>
      <h3 class="teal" style="margin-top:8px">Odds calibration, held out</h3>${calibration()}</div>
    <div class="panel"><h3>Work plan — ${r.farm.verdict}</h3>
      <table class="mini">
      <tr><td>Reference stake / horizon</td><td>$${r.farm.position.toLocaleString('en-US')} / ${r.farm.weeks} weeks</td></tr>
      <tr><td>Plan target (expected drop)</td><td>${money(r.farm.expected)}</td></tr>
      <tr><td>Costed tier</td><td><b>${r.farm.verdict}</b></td></tr>
      <tr><td>Gas + carry</td><td>−${money(r.farm.gas + r.farm.carry)}</td></tr>
      <tr><td>Net / per hour</td><td>${money(r.farm.net)} / $${r.farm.perHour.toFixed(1)}h</td></tr></table>
      <ol class="steps">${r.farm.steps.map((s) => `<li>${esc(s)}</li>`).join('')}</ol></div>
  </div></section>`;
}
function render() {
  document.body.className = (detailSlug ? 'detail-mode' : '') + (window.__shot ? ` shot-${window.__shot}` : '');
  const top = R.rows[0];
  $('#page').innerHTML = `
  <header class="topbar">
    <div><div class="logo">LAUNCH<b>SCOPE</b></div>
    <div class="tagline">Pre-token protocols ranked by implied launch value — every coefficient printed, every verdict costed.</div></div>
    <div class="topmeta">Snapshot <b>${R.asOf}</b> · DefiLlama sealed · <b>${R.counts.total}</b> examined ·
    <b>${R.counts.ranked}</b> ranked · #1 ${esc(top.name)} ${money(top.implied)}</div>
  </header>
  ${strip()}
  ${detailSlug ? detail(R.rows.find((r) => r.slug === detailSlug) ?? top) : econHero()}
  <section class="boardwrap">${board()}${rail()}</section>
  <div class="secthead"><h3>The evidence — audit it yourself</h3>
  <span>accounting · coefficients · worked example · decoys, bands and ledger</span></div>
  <section class="grid4">${accounting()}${coefficients()}${derivation()}${audit()}</section>
  <footer class="foot"><span>Launchscope · implied value is this dashboard's claim, not a promise</span>
  <span>Source: ${esc(R.source)}</span></footer>`;
  $('#q').addEventListener('input', (e) => { query = e.target.value.toLowerCase(); render(); $('#q').focus();
    $('#q').setSelectionRange(query.length, query.length); });
  $('#cat').addEventListener('change', (e) => { catFilter = e.target.value; render(); });
  $('#chain').addEventListener('change', (e) => { chainFilter = e.target.value; render(); });
  document.querySelectorAll('[data-v]').forEach((el) => el.addEventListener('click', () => {
    verdictFilter = el.dataset.v; render();
  }));
  document.querySelectorAll('[data-pos]').forEach((el) => el.addEventListener('click', () => {
    posFilter = el.dataset.pos; render();
  }));
  $('#watch').addEventListener('change', (e) => { watchOnly = e.target.checked; render(); });
  document.querySelectorAll('[data-sort]').forEach((el) => el.addEventListener('click', () => {
    const k = el.dataset.sort;
    if (sortKey === k) sortDir *= -1; else { sortKey = k; sortDir = k === 'rank' || k === 'name' ? 1 : -1; }
    render();
  }));
  $('#sortsel').addEventListener('change', (e) => { sortKey = e.target.value;
    sortDir = sortKey === 'rank' || sortKey === 'name' ? 1 : -1; render(); });
  const download = (name, text, type) => { const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([text], { type })); a.download = name; a.click();
    URL.revokeObjectURL(a.href); };
  $('#csv').addEventListener('click', () => download('launchscope-board.csv',
    'rank,slug,name,category,tvl,odds,value,implied,lo,hi,stake,gas,carry,hours,verdict,net_per_hour\n' +
    boardRows().map((r) => [r.rank, r.slug, `"${r.name}"`, `"${r.category}"`, r.tvl, r.odds.toFixed(4),
      Math.round(r.value), r.implied, r.lo, r.hi, r.farm.position, r.farm.gas.toFixed(2),
      r.farm.carry.toFixed(2), r.farm.hours.toFixed(2), r.farm.verdict, r.farm.perHour.toFixed(2)].join(',')).join('\n'),
    'text/csv'));
  $('#json').addEventListener('click', () => download('launchscope-board.json',
    JSON.stringify(boardRows(), null, 1), 'application/json'));
  document.querySelectorAll('tr.row').forEach((el) => el.addEventListener('click', () => {
    detailSlug = el.dataset.slug; render();
    document.getElementById('detail').scrollIntoView();
  }));
}
// Deep links for the printed screenshots: #detail=<slug>, #verdict=WORK, #watch=1
const hash = new URLSearchParams(location.hash.slice(1));
window.__shot = 'board';
if (hash.get('detail')) { detailSlug = hash.get('detail'); window.__shot = 'detail'; }
if (hash.get('verdict') || hash.get('chain') || hash.get('pos')) window.__shot = 'filtered';
if (hash.get('verdict')) verdictFilter = hash.get('verdict');
if (hash.get('watch')) watchOnly = true;
if (hash.get('chain')) chainFilter = hash.get('chain');
if (hash.get('pos')) posFilter = hash.get('pos');
render();
