// fund_builder.js — the fund builder: 1. choose funds (by category, with search, factsheets and fund info)
// → 2. allocate percentages and switch guarantees on, plus the shared parts of the "at a glance" panel (asset split,
// fund charges, SFDR) and the info popovers. Lifted out of quotation_tool.html so the standalone Portfolio Builder
// (portfolio_builder.html) is the same UI: change it here and both pages change. Styles: css/quote_tool.css.
//
// The page supplies the markup (the #pf-view-pick / #pf-view-alloc / #pf-side skeleton, #qt-pop) and a host object:
//   var FB_HOST = {
//     context: function() { return {
//       key,                       // changes when the fund list must be rebuilt (product, PRSA type)
//       o,                         // state: { diySel: {id:true}, diyAllocs: {id:%}, diyGmab: {id:true} }
//       funds,                     // fund records in display order ({ id, name, esma, color, ... })
//       avail(f), charge(f), gteeOk(f), gteeCharge(f),
//       unavailLabel,              // shown on funds that aren't available ('' if all are)
//       gteeNote                   // category note where a fund can take the guarantee
//     }; },
//     changed: function(kind) { ... },   // after a change: 'sel' | 'alloc' | 'gtee' | 'split'. Re-sync and re-render.
//     afterSync: function() { ... }      // optional: extra work after syncDiyFunds()
//   };
// More popover kinds can be added to POP_KINDS (the Quotation Tool adds its strategy and tax-exempt ones).
// Needs fund_data.js, fund_blend.js, quote_common.js, quote_content.js, quote_text.js and quote_docs.js.

function fbEl(id) { return document.getElementById(id); }

var SWATCHES = ['#003781', '#3D6FB5', '#0082be', '#7fb2d9'];   // then each fund's own colour
function sriBadge(n) {
  var r = Math.round(n);
  return '<span class="sri-b" style="background:' + ESMA_COLORS[r] + (r === 4 ? ';color:#2A2100' : '') + '" title="ESMA ' + r + '">' + r + '</span>';
}
function sfdrBadge(a) { return a ? '<span class="sfdr a' + a + '" title="Sustainable Finance Disclosure Regulation (SFDR) Article ' + a + '">Art. ' + a + '</span>' : '<span class="sfdr none">–</span>'; }
function shortFundName(f) { return f.name; }   // always the full fund name, never a short form

// ── Info popovers ──
var popTrigger = null;   // the button whose popover is open
function togglePop(e, kind, id) {
  e.stopPropagation(); e.preventDefault();
  var t = e.currentTarget;
  if (popTrigger === t) { closePop(true); return; }
  openPop(t, (POP_KINDS[kind] || POP_KINDS.gtee)(id));
}
function openPop(trigger, html) {
  closePop(false);
  var pop = fbEl('qt-pop');
  pop.innerHTML = html;
  popTrigger = trigger;
  trigger.setAttribute('aria-expanded', 'true');
  positionPop();
  pop.scrollTop = 0;
  pop.classList.add('open');
  pop.focus({ preventScroll: true });
}
// Below the trigger: info buttons right-align to it, fund names left-align; kept on screen
function positionPop() {
  if (!popTrigger) return;
  var pop = fbEl('qt-pop'), r = popTrigger.getBoundingClientRect(), w = pop.offsetWidth, vw = document.documentElement.clientWidth;
  var host = pop.offsetParent ? pop.offsetParent.getBoundingClientRect() : { left: 0, top: 0 };
  var left = popTrigger.classList.contains('info-btn') ? r.right - w : r.left;
  pop.style.left = (Math.max(8, Math.min(left, vw - w - 8)) - host.left) + 'px';
  pop.style.top = (r.bottom + 6 - host.top) + 'px';
}
function closePop(returnFocus) {
  if (!popTrigger) return;
  var t = popTrigger;
  popTrigger = null;
  fbEl('qt-pop').classList.remove('open');
  t.setAttribute('aria-expanded', 'false');
  if (returnFocus && document.contains(t)) t.focus({ preventScroll: true });
}
function popHead(title, sub) {
  return '<div class="pp-h"><div><h4 id="qt-pop-title">' + escHtml(title) + '</h4>' + (sub ? '<div class="pp-sub">' + escHtml(sub) + '</div>' : '') + '</div>' +
    '<button type="button" class="lnk" onclick="closePop(true)">Close</button></div>';
}
function popTable(rows) {
  return '<table>' + rows.map(function(r) { return '<tr><th scope="row">' + r[0] + '</th><td>' + r[1] + '</td></tr>'; }).join('') + '</table>';
}
function popList(title, items, cls) {
  return '<div class="pp-sec"><div class="pp-sh">' + escHtml(title) + '</div><ul class="' + cls + '">' +
    items.map(function(x) { return '<li>' + escHtml(x) + '</li>'; }).join('') + '</ul></div>';
}
// Protection level for a guarantee-eligible fund (e.g. 0.90), or null. The levels are a product feature
// shared by the PRSA, ARF and Investment Bond ranges (same fund ids).
function gteeLevel(fundId) {
  var L = QT_CONTENT.guarantee.levels[fundId];
  return L ? L.protected : null;
}
function guaranteeLevelsHtml() {
  var L = QT_CONTENT.guarantee.levels, c = FB_HOST.context();
  return '<div class="pp-sec"><div class="pp-sh">Guarantee levels</div><ul class="pp-levels">' + Object.keys(L).map(function(id) {
    var f = c.funds.filter(function(x) { return x.id === id; })[0] || FUND_BY_ID[id];   // the current product's fund, for its guarantee charge
    return '<li><span>' + escHtml(f.name) + '</span><b>' + Math.round(L[id].protected * 100) + '% protected</b><small>+' + pct(c.gteeCharge(f)) + ' a year</small></li>';
  }).join('') + '</ul></div>';
}
// Fund popover: name, category and the brochure description — nothing else.
function fundPopHtml(id) {
  var f = FB_HOST.context().funds.filter(function(x) { return x.id === id; })[0], F = qtFundInfo(id) || {};
  return popHead(f.name, F.category) + (F.desc ? '<p>' + escHtml(F.desc) + '</p>' : '');
}
function gteePopHtml() {
  var G = QT_CONTENT.guarantee;
  return popHead(G.label) + popList('How it works', [G.marketsDown, G.marketsUp], 'pp-plain') +
    guaranteeLevelsHtml();
}

var POP_KINDS = { fund: function(id) { return fundPopHtml(id); }, gtee: function(id) { return gteePopHtml(id); }, vol: function() { return volPopHtml(); } };
// Fund search, and closing the popover on an outside click, on tabbing out of it, on resize (repositions) and,
// unless opts.escape is false (the page handles Escape itself), on Escape.
function fundBuilderEvents(opts) {
  opts = opts || {};
  var s = fbEl('fund-search');
  if (s) s.addEventListener('input', function() { filterFunds(this.value); });
  document.addEventListener('click', function(e) { if (popTrigger && !fbEl('qt-pop').contains(e.target)) closePop(false); });
  if (opts.escape !== false) document.addEventListener('keydown', function(e) { if (e.key === 'Escape' && popTrigger) { e.preventDefault(); closePop(true); } });
  window.addEventListener('resize', function() { if (popTrigger) positionPop(); });
  fbEl('qt-pop').addEventListener('focusout', function(e) {
    var to = e.relatedTarget;   // tabbing out of the popover closes it (but not when moving back to its own trigger)
    if (popTrigger && to && !this.contains(to) && to !== popTrigger) closePop(false);
  });
}

// ── Fund builder: 1. tick the funds to use → 2. allocate %s and switch guarantees ──
// Both lists are built once per product / PRSA type and then updated in place, so transitions run.
var diyBuiltKey = null;
function diySelIds(c) {
  c = c || FB_HOST.context();
  return c.funds.filter(function(f) { return c.o.diySel[f.id] && c.avail(f); }).map(function(f) { return f.id; });
}
// "Factsheet" link for a fund, opening the live PDF in a new tab (empty if there is none)
function fsLink(id) {
  var d = typeof qtFactsheetFor === 'function' ? qtFactsheetFor(id) : null;
  return d ? '<a class="fs-link" href="' + escHtml(d.path) + '" target="_blank" rel="noopener" title="' + escHtml(d.title) + '" onclick="event.stopPropagation()">' + (/allianzglobalinvestors\./i.test(d.path) ? 'Download factsheet ↓' : 'Factsheet ↗') + '</a>' : '';
}
function buildDiyFunds() {
  var c = FB_HOST.context(), key = c.key;
  if (diyBuiltKey === key) return;
  diyBuiltKey = key;
  var pick = '', rows = '', G = QT_CONTENT.guarantee;
  var gInfo = '<button type="button" class="info-btn inl" aria-label="About the ' + escHtml(G.label) + '" aria-haspopup="dialog" aria-expanded="false" aria-controls="qt-pop" onclick="togglePop(event, \'gtee\', \'\')">i</button>';
  FUND_CATEGORIES.forEach(function(cat) {
    var fs = c.funds.filter(function(f) { return FUND_CATEGORY_OF[f.id] === cat.key; });
    if (!fs.length) return;
    var hasG = fs.some(function(f) { return c.avail(f) && c.gteeOk(f); });
    pick += '<div class="fcat" data-cat="' + cat.key + '">' +
      '<button type="button" class="fcat-h" aria-expanded="true" aria-controls="fundcat-' + cat.key + '" onclick="toggleFundCat(\'' + cat.key + '\')">' +
      '<span class="t">' + escHtml(cat.label) + '</span><span class="sub" id="fundcat-sub-' + cat.key + '"></span><span class="chev" aria-hidden="true">▾</span></button>' +
      '<div class="fcat-b" id="fundcat-' + cat.key + '" role="region" aria-label="' + escHtml(cat.label) + '"><div>' +
      (hasG ? '<div class="fcat-note"><span>' + escHtml(c.gteeNote) + '</span>' + gInfo + '</div>' : '');
    fs.forEach(function(f) {
      var info = qtFundInfo(f.id), ok = c.avail(f), gOk = ok && c.gteeOk(f), sf = info && info.sfdr, sub = [];
      if (info && info.volatility) sub.push('Volatility ' + info.volatility);
      else if (info && info.note) sub.push(info.note);
      if (gOk) sub.push('Guarantee available');
      // Step 1 row: tick box; the fund name opens its info popover (where there's brochure content for it)
      var nm = info && info.desc ? '<button type="button" class="fn-name" data-finfo="' + f.id + '" aria-haspopup="dialog" aria-expanded="false" aria-controls="qt-pop" onclick="togglePop(event, \'fund\', \'' + f.id + '\')">' + escHtml(f.name) + '</button>' : escHtml(f.name);
      pick += '<label class="pickrow' + (ok ? '' : ' unavail') + '" data-pick="' + f.id + '" data-sfdr="' + (sf || '') + '" data-name="' + escHtml(f.name.toLowerCase()) + '">' +
        '<input type="checkbox" data-sel="' + f.id + '"' + (ok ? '' : ' disabled') + ' aria-label="Use ' + escHtml(f.name) + (ok ? '' : ' (' + c.unavailLabel + ')') + '">' +
        '<span class="fn"><span class="nm">' + nm + '</span><small>' + escHtml(sub.join(' · ')) + '</small>' + fsLink(f.id) +
        '<span class="na">' + escHtml(c.unavailLabel) + '</span></span>' +
        '<span class="fc">' + pct(c.charge(f)) + '</span><span class="bd">' + sriBadge(f.esma) + '</span><span class="bd">' + sfdrBadge(sf) + '</span></label>';
      if (!ok) return;
      // Step 2 row: allocation and guarantee (shown only while the fund is ticked)
      rows += '<div class="arow" data-row="' + f.id + '" hidden><span class="sw" aria-hidden="true"></span>' +
        '<div class="fn"><span class="nm">' + escHtml(f.name) + '</span><small>' + escHtml(cat.short) + ' · FMC ' + pct(c.charge(f)) + '</small>' + fsLink(f.id) + '</div>' +
        '<span class="bd">' + sriBadge(f.esma) + '</span>' +
        '<div class="pin"><input type="text" inputmode="decimal" maxlength="5" data-fund="' + f.id + '" placeholder="0" aria-label="Allocation % to ' + escHtml(f.name) + '"><span aria-hidden="true">%</span></div>';
      if (gOk) {
        var lvl = gteeLevel(f.id);
        rows += '<div class="gstrip" data-g="' + f.id + '"><label class="tgl grn"><input type="checkbox" role="switch" data-gtee="' + f.id + '" aria-label="' + escHtml(G.label) + ' on ' + escHtml(f.name) + '" aria-describedby="gt-' + f.id + '"></label>' +
          '<div class="gt" id="gt-' + f.id + '"><b>' + escHtml(G.label) + '</b>' + (lvl ? ' · <span class="gl">' + Math.round(lvl * 100) + '% protected</span>' : '') +
          '<small>Reset each policy anniversary · extra charge ' + pct(c.gteeCharge(f)) + ' a year on the money in this fund only</small></div>' +
          '<button type="button" class="info-btn inl" data-ginfo="' + f.id + '" aria-label="About the ' + escHtml(G.label) + '" aria-haspopup="dialog" aria-expanded="false" aria-controls="qt-pop" onclick="togglePop(event, \'gtee\', \'' + f.id + '\')">i</button></div>';
      }
      rows += '</div>';
    });
    pick += '</div></div></div>';
  });
  fbEl('pick-funds').innerHTML = pick;
  fbEl('diy-funds').innerHTML = rows;
  fbEl('fund-search').value = '';
  document.querySelectorAll('#pick-funds [data-sel]').forEach(function(el) {
    el.addEventListener('change', function() {
      var id = el.getAttribute('data-sel');
      if (el.checked) c.o.diySel[id] = true;
      else { delete c.o.diySel[id]; delete c.o.diyAllocs[id]; delete c.o.diyGmab[id]; }
      FB_HOST.changed('sel');
    });
  });
  document.querySelectorAll('#diy-funds [data-fund]').forEach(function(el) {
    el.addEventListener('input', function() {
      // 0–100 with at most one decimal place (a comma is read as the decimal point)
      var id = el.getAttribute('data-fund'), m = el.value.replace(/,/g, '.').replace(/[^\d.]/g, '').match(/^(\d*)(\.?)(\d?)/);
      var shown = m[1].replace(/^0+(?=\d)/, '') + m[2] + m[3], v = parseFloat(shown) || 0;
      if (v > 100) { v = 100; shown = '100'; }
      if (el.value !== shown) el.value = shown;
      if (v > 0) c.o.diyAllocs[id] = v; else delete c.o.diyAllocs[id];
      FB_HOST.changed('alloc');
    });
    el.addEventListener('blur', function() { var v = parseFloat(el.value); el.value = v > 0 ? String(v) : ''; });
  });
  document.querySelectorAll('#diy-funds [data-gtee]').forEach(function(el) {
    el.addEventListener('change', function() { c.o.diyGmab[el.getAttribute('data-gtee')] = el.checked; FB_HOST.changed('gtee'); });
  });
}
function filterFunds(q) {
  q = String(q || '').trim().toLowerCase();
  document.querySelectorAll('#pick-funds .fcat').forEach(function(cat) {
    var any = false;
    cat.querySelectorAll('[data-pick]').forEach(function(r) {
      var hit = !q || r.getAttribute('data-name').indexOf(q) >= 0;
      r.classList.toggle('off', !hit); any = any || hit;
    });
    cat.hidden = !any;
  });
}
// Even split to one decimal place across the ticked funds (any remainder goes to the first ones)
function splitEqually() {
  var c = FB_HOST.context(), ids = diySelIds(c), n = ids.length;
  if (!n) return;
  var base = Math.floor(1000 / n), extra = 1000 - base * n;   // in tenths of a percent
  ids.forEach(function(id, i) { c.o.diyAllocs[id] = (base + (i < extra ? 1 : 0)) / 10; });
  FB_HOST.changed('split');
}
function swatchColor(i, f) { return i < SWATCHES.length ? SWATCHES[i] : f.color; }
// Tick boxes and category counts (step 1); row visibility, swatches, guarantee switches
// and the allocation bar (step 2).
function syncDiyFunds() {
  var c = FB_HOST.context(), o = c.o, catN = {}, catT = {}, total = 0, sel = [];
  c.funds.forEach(function(f) {
    var on = !!(c.avail(f) && o.diySel[f.id]), k = FUND_CATEGORY_OF[f.id];
    if (c.avail(f)) catT[k] = (catT[k] || 0) + 1;
    var pr = document.querySelector('#pick-funds [data-pick="' + f.id + '"]');
    if (pr) {
      pr.classList.toggle('on', on); pr.querySelector('[data-sel]').checked = on;
    }
    if (on) { catN[k] = (catN[k] || 0) + 1; sel.push(f); }
    var row = document.querySelector('#diy-funds [data-row="' + f.id + '"]');
    if (!row) return;
    row.hidden = !on;
    var v = on ? o.diyAllocs[f.id] || 0 : 0, g = !!(on && o.diyGmab[f.id] && c.gteeOk(f));
    var inp = row.querySelector('[data-fund]');
    if (document.activeElement !== inp) inp.value = v ? v : '';
    row.classList.toggle('active', v > 0);
    var sw = row.querySelector('[data-gtee]');
    if (sw) { sw.checked = g; row.querySelector('.gstrip').classList.toggle('on', g); }
    total += v;
  });
  FUND_CATEGORIES.forEach(function(cat) {
    var el = fbEl('fundcat-sub-' + cat.key);
    if (el) el.textContent = catT[cat.key] ? (catN[cat.key] || 0) + ' of ' + catT[cat.key] + ' selected' : c.unavailLabel;
  });
  // Swatches follow the order the funds are listed in; the first visible row has no top border
  var bar = '', first = true;
  total = Math.round(total * 10) / 10;
  sel.forEach(function(f, i) {
    var row = document.querySelector('#diy-funds [data-row="' + f.id + '"]'), col = swatchColor(i, f), v = o.diyAllocs[f.id] || 0;
    if (!row) return;
    row.querySelector('.sw').style.background = col;
    row.classList.toggle('first', first); first = false;
    if (v > 0) bar += '<div style="width:' + (total > 100 ? v / total * 100 : v) + '%; background:' + col + '"></div>';
  });
  renderPickSide(sel);
  fbEl('alloc-split').hidden = sel.length < 2;
  var st = allocStatus(total), rem = Math.round((100 - total) * 10) / 10;
  fbEl('alloc-prog').className = 'card alloc-card ' + st;
  fbEl('alloc-text').innerHTML = '<b>' + total + '%</b> allocated';
  fbEl('alloc-rem').textContent = rem > 0 ? '· ' + rem + '% left to allocate' : rem < 0 ? '· over by ' + (-rem) + '%' : '';
  fbEl('alloc-bar').innerHTML = bar;
  fbEl('alloc-bar').setAttribute('aria-valuenow', String(total));
  fbEl('alloc-err').hidden = st !== 'over';
  fbEl('alloc-err').textContent = st === 'over' ? 'Allocations total more than 100%. Reduce them by ' + (-rem) + '%.' : '';
  if (FB_HOST.afterSync) FB_HOST.afterSync();
}
// Choose funds: the ticked funds beside the list
function renderPickSide(sel) {
  fbEl('pick-list').innerHTML = sel.length ? sel.map(function(f) {
    return '<div class="sf"><span>' + escHtml(shortFundName(f)) + '</span>' + sriBadge(f.esma) + '</div>';
  }).join('') : '<div class="side-note" style="margin:0">No funds selected yet.</div>';
  fbEl('pick-next').innerHTML = 'Allocate' + (sel.length ? ' ' + sel.length + (sel.length === 1 ? ' fund' : ' funds') : '') + ' <span aria-hidden="true">→</span>';
  fbEl('pick-next').disabled = !sel.length;
}
// none (0%) · part (1–99%, amber) · full (100%, green) · over (>100%, red)
// Allocations have at most one decimal place, so "full" means exactly 100 (the epsilon absorbs float sums).
function allocStatus(total) {
  return total <= 0 ? 'none' : Math.abs(total - 100) < 0.001 ? 'full' : total > 100 ? 'over' : 'part';
}
function toggleFundCat(k) {
  var btn = document.querySelector('#pick-funds [data-cat="' + k + '"] .fcat-h'), body = fbEl('fundcat-' + k);
  var open = btn.getAttribute('aria-expanded') !== 'true';
  btn.setAttribute('aria-expanded', open ? 'true' : 'false');
  body.classList.toggle('closed', !open);
  body.inert = !open;
}
// Guaranteed funds in the portfolio, as qtGteeExplain wants them (share of the allocation so far)
function pfGteeRows(pf) {
  var wsum = pf.total / 100 || 1, c = FB_HOST.context();
  return pf.mix.filter(function(m) { return m.gmab; }).map(function(m) {
    return { name: m.fund.name, weight: m.weight / wsum, rate: c.gteeCharge(m.fund) };
  });
}
// ── Policy at a glance ──
// Built once, then updated in place so the bars animate. Sections: Risk (client's attitude to risk, the portfolio's
// indicative risk rating or a glidepath's strategy risk profile, the 1-7 strip), Asset split, Annual charges and
// Sustainability. Sections marked needs-mix are hidden (#ps-full.nomix) until a fund has an allocation.
function buildPfSummary() {
  if (fbEl('pf-summary').getAttribute('data-built')) return;
  var cells = '', cat = '', leg = '';
  for (var i = 1; i <= 7; i++) cells += '<div style="background:' + ESMA_COLORS[i] + '" data-sri="' + i + '" title="ESMA ' + i + '"><span>' + i + '</span></div>';
  ASSET_CLASSES.forEach(function(c) {
    cat += '<div data-asset="' + c.key + '" style="background:' + ASSET_COLORS[c.key] + '"></div>';
    leg += '<span data-assetl="' + c.key + '"><i style="background:' + ASSET_COLORS[c.key] + '"></i>' + escHtml(c.label) + ' <b data-assetp="' + c.key + '">0%</b></span>';
  });
  function line(id, label, cls) {
    return '<div class="crow' + (cls ? ' ' + cls : '') + '" id="' + id + '"><span class="cl-label"><span class="cl-text">' + label + '</span><small class="crow-sub"></small></span><span class="cl-val"></span></div>';
  }
  function rrow(id, key, keyId, val, sub, cls) {
    return '<div class="rrow' + (cls ? ' ' + cls : '') + '" id="' + id + '"><span class="rk"' + (keyId ? ' id="' + keyId + '"' : '') + '>' + escHtml(key) + '</span>' +
      '<span class="rv"><b id="' + val + '"></b><small id="' + sub + '"></small></span></div>';
  }
  fbEl('pf-summary').innerHTML =
    '<div id="ps-empty"><div class="kv lite-x"><span>Client&rsquo;s attitude to risk</span><b id="ps-client0"></b></div><div class="kv lite-x"><span>Sustainability preferences</span><b id="ps-esg0"></b></div>' +
      '<div class="empty">' + (portfolioRiskOn(typeof S !== 'undefined' && S.lite) ? 'The risk rating and charges' : 'The charges') + ' appear here as you build.</div></div>' +
    '<div id="ps-full">' +
      '<div class="gsec first" id="ps-risk-sec"><div class="gsec-h">Risk</div>' +
        rrow('ps-client-row', 'Client’s attitude to risk', '', 'ps-client', 'ps-client-l', 'lite-x') +
        rrow('ps-prof-row', 'Strategy risk profile', '', 'ps-prof', 'ps-prof-l') +
        rrow('ps-risk-row', 'Portfolio (indicative)', 'ps-risk-k', 'ps-risk', 'ps-risk-l') +
        // Volatility sits under the portfolio figure; what it means is only in its info popover (pfSetVol)
        '<div class="rrow" id="ps-vol-row" hidden><span class="rk rk-i">Volatility <button type="button" class="info-btn inl" aria-label="About volatility" aria-haspopup="dialog" aria-expanded="false" aria-controls="qt-pop" onclick="togglePop(event, \'vol\', \'\')">i</button></span>' +
          '<span class="rv"><b id="ps-vol"></b><small>a year</small></span></div>' +
        '<div class="sstrip" id="ps-scale" aria-hidden="true">' + cells + '</div>' +
        '<div class="skey" id="ps-key" aria-hidden="true"><span class="k-cl lite-x">Client</span><span class="k-pf">Portfolio</span></div>' +
        '<div class="apill" id="ps-align" role="status"></div>' +
        '<div class="cnote" id="ps-risk-note" hidden></div></div>' +
      // Asset split: left out while ASSET_SPLIT_ON is false (quote_common.js)
      (ASSET_SPLIT_ON ? '<div class="gsec lite-x needs-mix"><div class="gsec-h">Asset split <small id="ps-cat-note"></small></div><div class="cbar" id="ps-cat">' + cat + '</div><div class="cleg">' + leg + '</div>' +
        '<div class="cnote" id="ps-cat-tm"></div></div>' : '') +
      '<div class="gsec"><div class="gsec-h">Annual charges <small id="ps-chg-note"></small></div>' +
        line('ps-amc', '') + line('ps-fmc', 'Fund Management Charge (blended)') + line('ps-gch', 'Guarantee Charge (blended)') + '<div class="cnote" id="ps-gch-note" hidden></div>' + line('ps-total', 'Total Annual Charge', 'total') +
        '<div class="cnote">' + escHtml(QT_TEXT.fundChargeMixShort) + '</div></div>' +
      '<div class="gsec needs-mix"><div class="gsec-h">Sustainability (SFDR)</div>' +
        line('ps-sfdr8', 'Article 8 funds') + line('ps-sfdr6', 'Article 6 funds') + '<div class="cnote" id="ps-sfdr-note" hidden></div></div>' +
    '</div>';
  fbEl('pf-summary').setAttribute('data-built', '1');
}

// Names of the funds in the portfolio with the Annual Guarantee switched on
function pfGteeNames(pf) {
  return (pf.mix || []).filter(function(m) { return m.gmab; }).map(function(m) { return m.fund.name; });
}
// The volatility row under the portfolio figure: vol as a fraction (e.g. 0.095), or null to hide it.
// asOf ('YYYY-MM-DD') is the date of the price data, quoted in the popover. gteeNames: guaranteed funds, for the
// popover's guarantee note (none: no note).
var pfVolAsOf = '', pfVolGtee = [];
function pfSetVol(vol, asOf, gteeNames) {
  fbEl('ps-vol-row').hidden = vol == null;
  fbEl('ps-vol').textContent = vol == null ? '' : fmtVol(vol);
  pfVolAsOf = asOf || '';
  pfVolGtee = gteeNames || [];
}
function volPopHtml() {
  var V = QT_TEXT.volInfo, d = pfVolAsOf ? pfVolAsOf.split('-').reverse().join('/') : '';
  var paras = V.paras.slice(), g = qtRiskGteeNote(pfVolGtee);
  if (g) paras.splice(paras.length - 1, 0, g);   // before the closing "guide only" line
  return popHead(V.title) + paras.map(function(p) {
    return '<p>' + escHtml(qtFill(p, { asOf: d ? ' to ' + d : '' })) + '</p>';
  }).join('');
}

// What the portfolio risk row says until the allocations total 100% (no rating is shown for a part allocation)
function pfRiskPending(total) {
  return total > 0 ? 'Shown at 100% (' + (+total.toFixed(2)) + '% now)' : 'Shown at 100% allocated';
}
// The 1-7 strip: outline the portfolio's rating (markAt, or the range markRange [from, to]) and mark the client's
// (clientSri; null for none). The key below shows only the markers in use.
function pfMarkScale(markAt, clientSri, markRange) {
  [].forEach.call(fbEl('ps-scale').querySelectorAll('[data-sri]'), function(d) {
    var n = +d.getAttribute('data-sri');
    d.classList.toggle('pf', markRange ? n >= markRange[0] && n <= markRange[1] : n === markAt);
    d.classList.toggle('cl', n === clientSri);
  });
  var key = fbEl('ps-key');
  key.querySelector('.k-pf').hidden = !markAt && !markRange;
  key.querySelector('.k-cl').style.display = clientSri ? '' : 'none';
  key.hidden = !markAt && !markRange && !clientSri;
}

// Asset split, fund charges (FMC, guarantee, total) and SFDR in the glance panel. The host sets the rest (risk
// rows, its own charge line such as the AMC, alignment). pf: { mix, total, fmc, gteeCharge, charge, isGlidepath };
// opts.esgWarn: colour a part-Article-6 portfolio as a warning (the client has sustainability preferences).
function renderGlanceParts(pf, opts) {
  opts = opts || {};
  var hasMix = pf.mix.length > 0;
  function setLine(id, val) { fbEl(id).querySelector('.cl-val').textContent = val; }
  fbEl('ps-full').classList.toggle('nomix', !hasMix);
  // Asset split (indicative: DMAS from rescaled factsheet exposure, Strategy Select at its target mix)
  if (ASSET_SPLIT_ON) {
  var split = assetSplit(pf.mix);
  ASSET_CLASSES.forEach(function(k) {
    var p = hasMix ? split[k.key] * 100 : 0;
    fbEl('ps-cat').querySelector('[data-asset="' + k.key + '"]').style.width = p + '%';
    document.querySelector('#pf-summary [data-assetp="' + k.key + '"]').textContent = Math.round(p) + '%';
    document.querySelector('#pf-summary [data-assetl="' + k.key + '"]').hidden = k.key !== 'eq' && k.key !== 'fi' && !(p > 0);
  });
  fbEl('ps-cat-note').textContent = pf.isGlidepath ? '(indicative, at start)' : '(indicative)';
  fbEl('ps-cat-tm').textContent = qtAssetNote(pf.mix, true);
  fbEl('ps-cat-tm').hidden = !fbEl('ps-cat-tm').textContent;
  }
  setLine('ps-fmc', hasMix ? pct(pf.fmc) : '–');
  fbEl('ps-gch').hidden = !(pf.gteeCharge > 0);
  setLine('ps-gch', pct(pf.gteeCharge || 0));
  // The guaranteed funds' own rate, and how it becomes the smaller whole-policy figure (weighted by allocation)
  var gNote = pf.gteeCharge > 0 ? qtGteeExplain(pfGteeRows(pf), true) : '';
  fbEl('ps-gch-note').textContent = gNote;
  fbEl('ps-gch-note').hidden = !gNote;
  setLine('ps-total', hasMix ? pct(pf.charge) : '–');
  fbEl('ps-chg-note').textContent = '(at starting allocation)';
  // SFDR: share of the portfolio in Article 8 and Article 6 funds. No tick for 100% Article 8: Article 8 does not
  // mean the client's preferences are met. Any Article 6 share is amber when the client has sustainability preferences.
  var sp = qtSfdrSplit(pf.mix), known = hasMix && !(sp.unknown > 0.0001);
  fbEl('ps-sfdr8').hidden = !known;
  fbEl('ps-sfdr6').hidden = !known || !(sp.art6 > 0.0001);
  setLine('ps-sfdr8', known ? Math.round(sp.art8 * 100) + '%' : '');
  setLine('ps-sfdr6', known ? Math.round(sp.art6 * 100) + '%' : '');
  fbEl('ps-sfdr6').classList.toggle('warn', known && !!opts.esgWarn && sp.art6 > 0.0001);
  fbEl('ps-sfdr-note').textContent = hasMix && !known ? 'See the fund details for each fund’s SFDR article.' : '';
  fbEl('ps-sfdr-note').hidden = !(hasMix && !known);
}
