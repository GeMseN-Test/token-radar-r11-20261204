// Token Radar R11 dashboard. Renders window.RADAR_DATA, recomputes every net
// figure in the browser from the deposit and drop-share selectors.
(function () {
  var D = window.RADAR_DATA;
  var M = D.metrics;
  var rows = D.rows;
  var $ = function (id) { return document.getElementById(id); };
  var fmt$ = function (x) { return '$' + Math.round(x).toLocaleString('en-US'); };
  var fmtM = function (x) { return '$' + (x / 1e6).toFixed(1) + 'M'; };
  var fmtK = function (x) { return x >= 1e6 ? fmtM(x) : '$' + Math.round(x / 1e3) + 'K'; };
  var esc = function (s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); };
  function fnv1a(s) { var h = 0x811c9dc5; for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193); } return ('0000000' + (h >>> 0).toString(16)).slice(-8); }
  function netOf(r, dep, share) {
    var yourShare = Math.min(1, dep / (0.10 * r.tvl_usd));
    return r.implied_value_usd * share * yourShare - r.cost_usd;
  }
  function paysOf(r, dep, share) { return (r.cost_usd * 0.10 * r.tvl_usd) / Math.max(r.implied_value_usd * share, 1); }

  // Cover + status pill.
  var top = M.top1;
  $('cover').innerHTML = '<b>' + fmtM(M.totals.ev_usd) + ' pre-token radar</b> (#1: ' + fmtM(top.ev_usd) + ' EV) — blind miss &times;' + M.miss.loo.toFixed(2) + ' vs starter flat &times;' + M.miss.starter.toFixed(2) + ', walk-forward &times;' + M.miss.wf.toFixed(2);
  $('coversub').textContent = 'Blind miss = median factor error on ' + M.peers + ' priced peers held out (lower is tighter). Starter flat prices every protocol at the peers\u2019 median market cap. Walk-forward trains only on older listings and tests on newer ones.';
  $('statuspill').textContent = M.watchlist + ' pre-token ranked \u00b7 ' + M.set_aside + ' set aside \u00b7 ' + M.live + ' live excluded';
  // Integrity strip: recompute the board hash in this browser.
  var recomputed = fnv1a(JSON.stringify(rows));
  var ok = recomputed === M.board_hash;
  var strip = $('integrity');
  strip.textContent = 'Integrity strip — board hash ' + M.board_hash + ' recomputed in your browser: ' + (ok ? 'MATCH' : 'MISMATCH') + ' \u00b7 ' + rows.length + ' rows \u00b7 total EV ' + fmtM(M.totals.ev_usd) + ' \u00b7 snapshot ' + M.as_of;
  if (!ok) strip.classList.add('bad');
  // KPI cards.
  $('kpis').innerHTML =
    kpi('&times;' + M.miss.loo.toFixed(2), 'Blind miss (LOO)', M.miss.loo_in_3x + '% of peers within 3&times;') +
    kpi('&times;' + M.miss.wf.toFixed(2), 'Walk-forward miss', 'trained on older listings only') +
    kpi('&times;' + M.miss.starter.toFixed(2), 'Starter flat miss', 'median-mcap baseline, same peers') +
    kpi(M.odds.brier.loo.toFixed(3), 'Odds Brier (LOO)', 'constant baseline ' + M.odds.brier.constant.toFixed(3));
  function kpi(v, l, s) { return '<div class="kpi"><div class="v">' + v + '</div><div class="l">' + l + '</div><div class="s">' + s + '</div></div>'; }
  $('curvenote').textContent = 'Curve fitted on ' + M.peers + ' dated peers: log10(mcap) = ' + M.curve.a.toFixed(3) + ' + ' + M.curve.b.toFixed(3) + ' log10(TVL), R\u00b2 ' + M.curve.r2.toFixed(3) + ' (slope \u00b1' + M.curve.se_b.toFixed(3) + ', intercept \u00b1' + M.curve.se_a.toFixed(3) + ', 200 bootstrap refits). Group offsets and a momentum tilt are added per protocol — see Model proof.';

  // Scatter: log-log, peers solid, board rows hollow on the curve.
  (function scatter() {
    var W = 1100, H = 250, P = 46;
    var xs = [], ys = [];
    D.peers.forEach(function (p) { xs.push(Math.log10(p.tvl)); ys.push(Math.log10(p.mcap)); });
    rows.forEach(function (r) { xs.push(Math.log10(r.tvl_usd)); ys.push(Math.log10(r.implied_raw_usd)); });
    var x0 = Math.floor(Math.min.apply(null, xs)), x1 = Math.ceil(Math.max.apply(null, xs));
    var y0 = Math.floor(Math.min.apply(null, ys)), y1 = Math.ceil(Math.max.apply(null, ys));
    function X(v) { return P + ((v - x0) / (x1 - x0)) * (W - 2 * P); }
    function Y(v) { return H - P - ((v - y0) / (y1 - y0)) * (H - 2 * P); }
    var s = '<svg viewBox="0 0 ' + W + ' ' + H + '">';
    for (var gx = x0; gx <= x1; gx++) {
      s += '<line x1="' + X(gx) + '" y1="' + Y(y0) + '" x2="' + X(gx) + '" y2="' + Y(y1) + '" stroke="#1a2434"/>';
      s += '<text x="' + X(gx) + '" y="' + (H - 24) + '" fill="#8fa1b5" font-size="11" text-anchor="middle">10^' + gx + '</text>';
    }
    for (var gy = y0; gy <= y1; gy++) {
      s += '<line x1="' + X(x0) + '" y1="' + Y(gy) + '" x2="' + X(x1) + '" y2="' + Y(gy) + '" stroke="#1a2434"/>';
      s += '<text x="10" y="' + (Y(gy) + 4) + '" fill="#8fa1b5" font-size="11">10^' + gy + '</text>';
    }
    var cx0 = X(x0), cy0 = Y(M.curve.a + M.curve.b * x0), cx1 = X(x1), cy1 = Y(M.curve.a + M.curve.b * x1);
    s += '<line x1="' + cx0 + '" y1="' + cy0 + '" x2="' + cx1 + '" y2="' + cy1 + '" stroke="#4cc38a" stroke-width="2"/>';
    D.peers.forEach(function (p) { s += '<circle cx="' + X(Math.log10(p.tvl)) + '" cy="' + Y(Math.log10(p.mcap)) + '" r="3.2" fill="#e8eef6"/>'; });
    rows.forEach(function (r) { s += '<circle cx="' + X(Math.log10(r.tvl_usd)) + '" cy="' + Y(Math.log10(r.implied_raw_usd)) + '" r="3" fill="none" stroke="#4cc38a" stroke-width="1.4"/>'; });
    s += '<text x="10" y="18" fill="#8fa1b5" font-size="11">Market cap (log)</text>';
    s += '</svg>';
    $('scatter').innerHTML = s;
  })();

  // Board table.
  var state = { dep: 1000, share: 0.035, tier: '', q: '', sort: 'ev' };
  function visible() {
    var list = rows.filter(function (r) {
      if (state.tier && r.tier !== state.tier) return false;
      if (state.q && (r.name + ' ' + r.slug).toLowerCase().indexOf(state.q) < 0) return false;
      return true;
    });
    var key = state.sort;
    list.sort(function (a, b) {
      if (key === 'ev') return b.implied_value_usd - a.implied_value_usd;
      if (key === 'implied') return b.implied_raw_usd - a.implied_raw_usd;
      if (key === 'odds') return b.odds - a.odds;
      if (key === 'net') return netOf(b, state.dep, state.share) / b.hours - netOf(a, state.dep, state.share) / a.hours;
      return b.tvl_usd - a.tvl_usd;
    });
    return list;
  }
  function renderBoard() {
    var tb = $('rows');
    var html = '';
    visible().forEach(function (r) {
      var net = netOf(r, state.dep, state.share);
      var nph = r.hours > 0 ? net / r.hours : 0;
      var age = r.age_days === null ? '—' : (r.age_days / 365).toFixed(1) + 'y';
      var chg = r.change_7d === null ? '—' : (r.change_7d >= 0 ? '+' : '') + r.change_7d.toFixed(1) + '%';
      html += '<tr data-slug="' + esc(r.slug) + '"><td>' + r.rank + '</td><td><b>' + esc(r.name) + '</b><br><span style="color:var(--mut)">' + esc(r.slug) + ' · ' + esc(r.category || 'Other') + '</span></td>' +
        '<td class="num">' + fmtK(r.tvl_usd) + '</td><td class="num">' + chg + '</td><td class="num">' + age + '</td>' +
        '<td class="num">' + fmtK(r.implied_raw_usd) + '</td><td class="num">' + (r.odds * 100).toFixed(1) + '%</td>' +
        '<td class="num"><b>' + fmtK(r.implied_value_usd) + '</b></td>' +
        '<td><span class="tier t-' + r.tier + '">' + r.tier + '</span></td>' +
        '<td class="num ' + (nph >= 0 ? 'pos' : 'neg') + '">' + fmt$(nph) + '</td>' +
        '<td class="num ' + (net >= 0 ? 'pos' : 'neg') + '">' + fmt$(net) + '</td>' +
        '<td class="num">' + fmt$(paysOf(r, state.dep, state.share)) + '</td></tr>';
    });
    tb.innerHTML = html;
    tb.querySelectorAll('tr').forEach(function (tr) {
      tr.addEventListener('click', function () { openDetail(tr.getAttribute('data-slug'), true); });
    });
  }
  function openDetail(slug, scroll) {
    var r = rows.filter(function (x) { return x.slug === slug; })[0];
    if (!r) return;
    var net = netOf(r, state.dep, state.share);
    var gross = r.implied_value_usd * state.share * Math.min(1, state.dep / (0.10 * r.tvl_usd));
    var wf = 'Gross ' + fmt$(gross) + '  (EV ' + fmtM(r.implied_value_usd) + ' x ' + (state.share * 100).toFixed(1) + '% share x ' + (Math.min(1, state.dep / (0.10 * r.tvl_usd)) * 100).toFixed(3) + '% of the farmed pool)\n' +
      'Gas   -' + fmt$(r.cost_usd) + '  (' + r.farm_steps.length + ' steps on ' + (r.chains[0] || 'Ethereum') + ')\n' +
      'Net   ' + fmt$(net) + '  over ' + r.hours + ' hours = ' + fmt$(r.hours > 0 ? net / r.hours : 0) + ' per hour\n' +
      'Pays from a ' + fmt$(paysOf(r, state.dep, state.share)) + ' deposit (net zero at that size).';
    var peers = r.nearest.map(function (n) {
      return '<tr><td>' + esc(n.name) + '</td><td class="num">' + fmtK(n.actual_usd) + '</td><td class="num">' + fmtK(n.pred_usd) + '</td><td class="num">&times;' + n.miss.toFixed(2) + '</td></tr>';
    }).join('');
    var steps = r.farm_steps.map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('');
    $('detail').innerHTML = '<h3>#' + r.rank + ' — ' + esc(r.name) + ' <span class="tier t-' + r.tier + '">' + r.tier + '</span></h3>' +
      '<p class="note">TVL ' + fmtK(r.tvl_usd) + ' · 7d ' + (r.change_7d === null ? '—' : r.change_7d.toFixed(1) + '%') + ' · age ' + (r.age_days === null ? '—' : (r.age_days / 365).toFixed(1) + 'y') + ' · ' + esc(r.chains.join(', ') || '—') + ' · implied ' + fmtM(r.implied_raw_usd) + ' &times; odds ' + (r.odds * 100).toFixed(1) + '% = EV ' + fmtM(r.implied_value_usd) + '.</p>' +
      '<div class="grid"><div><h4>Nearest priced peers, held out</h4><p class="note">Each peer below was priced by a curve fitted without it — the miss is honest, not in-sample.</p><table><thead><tr><th>Peer</th><th>Actual mcap</th><th>Predicted</th><th>Miss</th></tr></thead><tbody>' + peers + '</tbody></table>' +
      '<h4>Net waterfall — deposit ' + fmt$(state.dep) + ', drop share ' + (state.share * 100).toFixed(1) + '%</h4><div class="wf">' + wf + '</div></div>' +
      '<div><h4>Farm plan — ' + r.farm_steps.length + ' steps, ' + fmt$(r.cost_usd) + ' gas, ' + r.hours + ' hours</h4><ol>' + steps + '</ol></div></div>';
    try { history.replaceState(null, '', '#detail=' + slug); } catch (e) { /* file view */ }
  }
  // Model proof.
  (function proof() {
    function t(rowsHtml) { return '<table><tbody>' + rowsHtml + '</tbody></table>'; }
    function tr(a, b) { return '<tr><td>' + a + '</td><td class="num"><b>' + b + '</b></td></tr>'; }
    var ab = M.ablation.map(function (a) {
      return '<tr><td>' + a.label + '</td><td class="num">&times;' + a.loo.toFixed(2) + '</td><td class="num">&times;' + a.cv5.toFixed(2) + '</td><td class="num">&times;' + a.wf.toFixed(2) + '</td><td class="num">&times;' + a.cat.toFixed(2) + '</td></tr>';
    }).join('');
    $('proof').innerHTML = '<div class="proofgrid"><div><h4>Held-out value error (median factor miss)</h4>' + t(
      tr('Leave-one-out', '&times;' + M.miss.loo.toFixed(2) + ' (' + M.miss.loo_in_3x + '% within 3&times;)') +
      tr('5-fold', '&times;' + M.miss.cv5.toFixed(2)) +
      tr('Walk-forward', '&times;' + M.miss.wf.toFixed(2)) +
      tr('Category-blind', '&times;' + M.miss.cat.toFixed(2)) +
      tr('Starter flat (median mcap)', '&times;' + M.miss.starter.toFixed(2)) +
      tr('P25–P75 band holds', M.coverage.p25_75 + '% of peers') +
      tr('P10–P90 band holds', M.coverage.p10_90 + '% of peers') +
      tr('Nested CV (inner picks the terms)', '&times;' + M.nested.outer.toFixed(2) + ' vs fixed &times;' + M.nested.fixed.toFixed(2))) +
      '<h4>Launch odds (logistic, ' + M.peers + ' dated peers + dated pre-token)</h4>' + t(
      tr('Base rate (has token)', (M.odds.base_rate * 100).toFixed(1) + '%') +
      tr('Brier LOO / 10-fold / walk-forward', M.odds.brier.loo.toFixed(3) + ' / ' + M.odds.brier.cv10.toFixed(3) + ' / ' + M.odds.brier.wf.toFixed(3)) +
      tr('Accuracy LOO / 10-fold / walk-forward', M.odds.accuracy.loo.toFixed(1) + '% / ' + M.odds.accuracy.cv10.toFixed(1) + '% / ' + M.odds.accuracy.wf.toFixed(1) + '%') +
      tr('Kinship beta (standardised)', M.odds.beta.kinship.toFixed(2)) +
      tr('Age / chains / group betas', M.odds.beta.age.toFixed(2) + ' / ' + M.odds.beta.chains.toFixed(2) + ' / ' + M.odds.beta.group.toFixed(2))) +
      '</div><div><h4>Ablation — each variant, each split (median miss)</h4><table><thead><tr><th>Variant</th><th>LOO</th><th>5-fold</th><th>Walk-fwd</th><th>Cat-blind</th></tr></thead><tbody>' + ab + '</tbody></table>' +
      '<p class="note">Terms are kept on the combined LOO + walk-forward score; the table shows every variant so the choice can be checked. Nested CV lets the inner folds pick the terms; the outer score (&times;' + M.nested.outer.toFixed(2) + ') is barely worse than the fixed full model (&times;' + M.nested.fixed.toFixed(2) + '), so the terms are not overfit. Inner picks: ' + Object.keys(M.nested.picked).map(function (k) { return k + ' &times;' + M.nested.picked[k]; }).join(', ') + '.</p>' +
      '<h4>Farm tiers</h4>' + t(tr('ROBUST (odds ≥ 60%, EV ≥ $3M)', M.tiers.ROBUST) + tr('FARM (odds ≥ 40%, EV ≥ $800K)', M.tiers.FARM) + tr('THIN (EV ≥ $500K)', M.tiers.THIN) + tr('SKIP (the rest)', M.tiers.SKIP)) +
      '</div></div>';
  })();
  // Allocator.
  function renderAlloc() {
    var tb = $('allocrows');
    var html = '';
    var totNet = 0, totGross = 0;
    M.alloc_1k.rows.forEach(function (a) {
      var r = rows.filter(function (x) { return x.slug === a.slug; })[0];
      var fm = (function () { var ys = Math.min(1, (state.dep * (a.alloc_usd / 1000)) / (0.10 * r.tvl_usd)); return r.implied_value_usd * state.share * ys; })();
      var alloc = state.dep * (a.alloc_usd / 1000);
      var net = fm - r.cost_usd;
      totNet += net; totGross += fm;
      html += '<tr><td>' + esc(a.name) + '</td><td><span class="tier t-' + r.tier + '">' + r.tier + '</span></td><td class="num">' + fmt$(alloc) + '</td><td class="num">' + fmt$(fm) + '</td><td class="num">' + fmt$(r.cost_usd) + '</td><td class="num ' + (net >= 0 ? 'pos' : 'neg') + '">' + fmt$(net) + '</td></tr>';
    });
    tb.innerHTML = html;
    $('alloctotal').textContent = 'Portfolio at ' + fmt$(state.dep) + ' and ' + (state.share * 100).toFixed(1) + '% drop share: gross ' + fmt$(totGross) + ', net ' + fmt$(totNet) + ' over ' + M.alloc_1k.hours + ' hours (' + fmt$(M.alloc_1k.hours > 0 ? totNet / M.alloc_1k.hours : 0) + ' per hour).';
    $('tbill').textContent = 'Risk-free check: the same ' + fmt$(state.dep) + ' in T-bills at ' + (M.tbill.rate * 100).toFixed(2) + '% earns ' + fmt$(state.dep * M.tbill.rate) + ' in a year. Farming only wins if its net beats that — the table above shows whether it does, at the deposit and share you picked.';
  }
  // Set-aside table.
  $('asiderows').innerHTML = D.set_aside.map(function (r) {
    return '<tr><td>' + esc(r.name) + '</td><td class="num">' + fmtK(r.tvl_usd) + '</td><td class="num">' + fmtK(r.implied_raw_usd) + '</td><td class="num">' + (r.odds * 100).toFixed(1) + '%</td><td class="num">' + fmtK(r.ev_usd) + '</td><td>' + esc(r.reason) + '</td></tr>';
  }).join('');
  // Methods.
  $('methods').textContent = 'Value: log10(market cap) = ' + M.curve.a.toFixed(3) + ' + ' + M.curve.b.toFixed(3) + ' log10(TVL) on ' + M.peers + ' dated priced peers, plus a shrunk per-category offset and a momentum tilt from the 7-day TVL change. Odds: logistic on age, chain count, smoothed group token-rate and kinship (a sibling protocol already has a token). Ranking: expected value = implied x odds. Farm plans: 9–10 steps per protocol, costed per transaction on its cheapest chain, day / cost / time / tx on every step.';
  // Controls.
  $('deposit').addEventListener('change', function (e) { state.dep = +e.target.value; renderBoard(); renderAlloc(); });
  $('share').addEventListener('change', function (e) { state.share = +e.target.value; renderBoard(); renderAlloc(); });
  $('tier').addEventListener('change', function (e) { state.tier = e.target.value; renderBoard(); });
  $('q').addEventListener('input', function (e) { state.q = e.target.value.toLowerCase(); renderBoard(); });
  $('sort').addEventListener('change', function (e) { state.sort = e.target.value; renderBoard(); });
  // Deep links: #detail=<slug> opens that protocol; #filter=<tier> filters.
  var hash = (location.hash || '').replace(/^#/, '');
  var hm = {};
  hash.split('&').forEach(function (kv) { var p = kv.split('='); if (p[0]) hm[p[0]] = decodeURIComponent(p[1] || ''); });
  if (hm.filter && ['ROBUST', 'FARM', 'THIN', 'SKIP'].indexOf(hm.filter) >= 0) { state.tier = hm.filter; $('tier').value = hm.filter; }
  renderBoard();
  renderAlloc();
  if (hm.detail) {
    openDetail(hm.detail, false);
    // Headless screenshots do not repaint after a scroll, so the detail panel
    // is moved up under the controls instead of scrolling to it.
    var det = $('detail');
    var ctrls = document.querySelector('.controls');
    if (det && ctrls) ctrls.parentNode.insertBefore(det, ctrls.nextSibling);
  } else { openDetail(rows[0].slug, false); try { history.replaceState(null, '', '#'); } catch (e) { /* file view */ } }
  if (hm.filter && !hm.detail) {
    // Same reason: hide the KPI + scatter panels so the filtered board sits
    // in the viewport without scrolling.
    var scp = document.getElementById('scatter');
    if (scp) scp.parentNode.style.display = 'none';
    var kps = document.getElementById('kpis');
    if (kps) kps.style.display = 'none';
  }
})();
