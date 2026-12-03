// quote_common.js — shared helpers, fund categories and risk mapping for the Quotation Tool.
// Depends on prsa_data.js and arf_data.js being loaded first.

// ─── Formatters ───────────────────────────────────────────────────────────────
function fEUR(n) { return '€' + Math.round(n || 0).toLocaleString('en-IE'); }
function fNum(n) { return Math.round(n || 0).toLocaleString('en-IE'); }
function pct(n)  { return ((n || 0) * 100).toFixed(2) + '%'; }
function parseNum(s) {
  var v = parseFloat(String(s == null ? '' : s).replace(/[€,\s]/g, ''));
  return isNaN(v) ? 0 : v;
}
function escHtml(s) {
  return String(s == null ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
function fmtDate(d) {
  if (!(d instanceof Date)) d = new Date(d);
  return d.toLocaleDateString('en-IE', { day:'2-digit', month:'2-digit', year:'numeric' });
}
function fmtDateLong(d) {
  if (!(d instanceof Date)) d = new Date(d);
  return d.toLocaleDateString('en-IE', { day:'numeric', month:'long', year:'numeric' });
}
function ageBetween(dobStr, atStr) {
  return (new Date(atStr) - new Date(dobStr)) / (365.25 * 24 * 3600 * 1000);
}

// ─── Regular contribution frequency ('monthly' | 'quarterly' | 'halfyearly' | 'annual') ───
var FREQS = [
  { id: 'monthly',    label: 'Monthly',     per: 'a month',         perYear: 12, short: '/m' },
  { id: 'quarterly',  label: 'Quarterly',   per: 'a quarter',       perYear: 4,  short: '/q' },
  { id: 'halfyearly', label: 'Half-yearly', per: 'every six months', perYear: 2, short: '/6m' },
  { id: 'annual',     label: 'Annual',      per: 'a year',          perYear: 1,  short: '/yr' }
];
function freqInfo(f) { return FREQS.filter(function(x) { return x.id === f; })[0] || FREQS[0]; }
function freqPer(f) { return freqInfo(f).per; }

// ─── Client names ─────────────────────────────────────────────────────────────
// c is the client as the tool hands it over: { type: 'individual' | 'corporate', joint, company, salutation,
// first, last, dobStr, salutation2, first2, last2, dobStr2, address, contactSalutation, contactFirst, contactLast,
// contactRole }. A corporate client or a second policyholder is only possible on the Investment Bond; for other
// products the tool passes type 'individual' and joint false. contact*: optional named contact at a corporate client.
function qtIsCorp(c) { return !!c && c.type === 'corporate'; }
// Named contact at a corporate client ('Ms Jane Smith, Finance Director'), or '' if none was entered
function qtCorpContact(c, withRole) {
  if (!qtIsCorp(c)) return '';
  var name = [c.contactFirst, c.contactLast].map(function(x) { return String(x || '').trim(); }).filter(Boolean).join(' ');
  if (!name) return '';
  var role = withRole ? String(c.contactRole || '').trim() : '';
  return [c.contactSalutation, name].join(' ').trim() + (role ? ', ' + role : '');
}
function qtIsJoint(c) { return !!c && !qtIsCorp(c) && !!c.joint; }
// Each policyholder's name, with or without the title. A corporate client is its company name.
function qtClientNames(c, withTitle) {
  if (qtIsCorp(c)) return [String(c.company || '').trim()];
  function one(sal, first, last) {
    return [withTitle ? sal : '', first, last].map(function(x) { return String(x || '').trim(); }).filter(Boolean).join(' ');
  }
  var out = [one(c.salutation, c.first, c.last)];
  if (qtIsJoint(c)) out.push(one(c.salutation2, c.first2, c.last2));
  return out;
}
function qtClientName(c, withTitle) { return qtClientNames(c, withTitle).join(' and '); }
// Letter greeting after "Dear". A corporate client: its named contact, else 'Sir or Madam'.
function qtClientDear(c) {
  if (qtIsCorp(c)) {
    var last = String(c.contactLast || '').trim();
    return last ? [c.contactSalutation, last].join(' ').trim() : 'Sir or Madam';
  }
  var out = [[c.salutation, c.last].join(' ').trim()];
  if (qtIsJoint(c)) out.push([c.salutation2, c.last2].join(' ').trim());
  return out.join(' and ');
}
// Letter close: 'Yours faithfully' when the letter opens 'Dear Sir or Madam', 'Yours sincerely' to a named person
function qtClientSignOff(c) { return qtClientDear(c) === 'Sir or Madam' ? 'Yours faithfully' : 'Yours sincerely'; }

// ─── Guarantee Charge, explained ──────────────────────────────────────────────
// The Guarantee Charge is a yearly percentage taken only from the funds with the Annual Guarantee switched on.
// Summaries show it across the whole policy (fund rate x share of the policy in that fund), which on its own
// looks smaller than the published rate. These sentences show both figures and how one gives the other.
// rows: [{ name, weight (share of the policy, 0-1), rate (that fund's yearly Guarantee Charge) }], guaranteed funds only.
// short: the one-line form for the tool's panels. Returns '' if no fund has the guarantee.
function qtGteeExplain(rows, short) {
  rows = (rows || []).filter(function(x) { return x.rate > 0 && x.weight > 0; });
  if (!rows.length) return '';
  var T = QT_TEXT, total = 0;
  function w(x) { return (+(x * 100).toFixed(1)) + '%'; }
  var parts = rows.map(function(x) {
    total += x.weight * x.rate;
    return qtFill(short ? T.gteeWeightedShortPart : T.gteeWeightedPart, { rate: pct(x.rate), weight: w(x.weight), fund: x.name });
  });
  var one = rows.length === 1, tpl = short ? (one ? T.gteeWeightedShortOne : T.gteeWeightedShortMany) : (one ? T.gteeWeightedOne : T.gteeWeightedMany);
  return qtFill(tpl, { rate: pct(rows[0].rate), weight: w(rows[0].weight), fund: rows[0].name, total: pct(total),
                       parts: parts.slice(0, -1).join(', ') + (parts.length > 1 ? ' and ' : '') + parts[parts.length - 1] });
}

// Dates of birth of the policyholders who have one ([] for a corporate client)
function qtClientDobs(c) {
  if (qtIsCorp(c)) return [];
  return (qtIsJoint(c) ? [c.dobStr, c.dobStr2] : [c.dobStr]).filter(Boolean);
}

// ─── SRI display (ESMA / PRIIPs ESMA risk rating 1–7) ───────────────────
// ESMA_COLORS / ESMA_LABELS: fund_blend.js

// Formats an indicative risk class: whole number (decimals only if asked).
function fmtRisk(v, decimals) { return decimals ? (+v).toFixed(1) : String(Math.round(v)); }

// Fund categories: FUND_CATEGORIES / FUND_CATEGORY_OF / FUND_CATEGORY_MAP in fund_data.js

// ─── Asset split (indicative) ─────────────────────────────────────────────────
// DMAS funds: look-through exposure from the factsheets (FUND_FACTSHEET, fund_data.js). The published
// figures include derivatives and total over 100%, so each class is rescaled to its share of the total.
// Every other fund: its nominal split (`assets` in the fund data). For Strategy Select that is the
// stock/bond mix whose RETURN the fund aims to match (brochure pp.33–34), not what it holds — its
// factsheet exposures are not reliable at the moment, so they are not used. Either way the split is
// always shown as indicative.
var ASSET_CLASSES = [
  { key:'eq',   label:'Equity' },
  { key:'fi',   label:'Fixed income' },
  { key:'cash', label:'Cash' },
  { key:'com',  label:'Commodities' },
  { key:'alt',  label:'Alternatives' }
];
var ASSET_COLORS = { eq:'#003781', fi:'#0082be', cash:'#7fb2d9', com:'#c99a3a', alt:'#8a96a3' };   // bar / legend colour per asset class
var ASSET_FROM_FACTSHEET = ['dm15', 'dm50', 'dm75'];
// A fund's asset split as fractions summing to 1: { eq, fi, cash, com, alt }.
function fundAssets(f) {
  var fs = ASSET_FROM_FACTSHEET.indexOf(f.id) >= 0 && typeof FUND_FACTSHEET !== 'undefined' ? FUND_FACTSHEET[f.id] : null;
  if (fs) {
    var g = { eq: fs.equity || 0, fi: fs.bonds || 0, cash: 0, com: fs.commodities || 0, alt: fs.alt || 0 };
    var t = g.eq + g.fi + g.com + g.alt;
    if (t > 0) { for (var k in g) g[k] /= t; return g; }
  }
  var a = f.assets || {};
  return { eq: a.eq || 0, fi: a.fi || 0, cash: a.cash || 0, com: 0, alt: 0 };
}
// Share of a fund mix ([{ fund, weight }]) by asset class, as fractions of the mix.
function assetSplit(mix) {
  var out = {}, tot = 0;
  ASSET_CLASSES.forEach(function(c) { out[c.key] = 0; });
  (mix || []).forEach(function(m) { tot += m.weight; });
  (mix || []).forEach(function(m) {
    var a = fundAssets(m.fund), w = tot ? m.weight / tot : 0;
    ASSET_CLASSES.forEach(function(c) { out[c.key] += w * a[c.key]; });
  });
  return out;
}
// Which split bases a mix uses, for the note under the split: { factsheet, target } (DMAS, Strategy Select).
function assetSplitBasis(mix) {
  var b = { factsheet: false, target: false };
  (mix || []).forEach(function(m) {
    if (ASSET_FROM_FACTSHEET.indexOf(m.fund.id) >= 0) b.factsheet = true;
    else if (FUND_CATEGORY_OF[m.fund.id] === 'pg') b.target = true;
  });
  return b;
}

// ─── Managed strategies and the client's risk rating ───────────────────────────
// Glidepath strategies (DIS/Autopilot/Life Cycle) are described only: they are not matched or compared with the
// client's attitude to risk, and need no recorded reason (decided 2026-12-03; the earlier STRATEGY_SUITABLE mapping
// was removed). Whether a strategy suits the client is the advisor's judgement. Own fund selections still compare
// their indicative rating with the client's (portfolioState in quotation_tool.html).
// Strategy family plus profile, e.g. 'Autopilot Dynamic' or 'Life Cycle Balanced'; null for DIY.
function strategyFullName(strat) {
  if (!strat || !strat.gpKey) return null;
  var prof = strategyProfile(strat);
  return prof ? strat.label + ' ' + prof : strat.label;
}
// The strategy's risk profile as published, e.g. 'Medium' or 'Lower–Medium' (QT_CONTENT.strategies); null if unknown.
// Not the same as strategyProfile(), which is the option name (Balanced / Dynamic / Opportunity).
function strategyRiskProfile(strat) {
  var c = strat && typeof QT_CONTENT !== 'undefined' && QT_CONTENT.strategies[strat.id];
  return c && c.riskProfile ? c.riskProfile : null;
}
function strategyProfile(strat) {
  if (!strat || !strat.sub) return null;
  if (/Balanced/.test(strat.sub)) return 'Balanced';
  if (/Dynamic/.test(strat.sub)) return 'Dynamic';
  if (/Opportunity/.test(strat.sub)) return 'Opportunity';
  return null;
}

// Portfolio risk switch. When false (or in lite mode), neither the tool nor the pack shows a portfolio-level risk figure
// or compares one with the client's rating. Individual fund ratings and glidepath risk profiles are not affected.
var PORTFOLIO_SRI_ON = true;
// Asset split switch (pack investment page, glance panel). Off until reliable factsheet data is available (2026-12-01).
var ASSET_SPLIT_ON = false;
// Whether the portfolio rating is shown: on everywhere except lite mode (no client rating to compare with, and the
// lite quote stays simple). Pass the page's lite flag (S.lite in the tool, Q.lite in the pack).
function portfolioRiskOn(lite) { return PORTFOLIO_SRI_ON && !lite; }

// Blended portfolio ESMA risk rating and fund charges: portfolioRisk / blendCharges in fund_blend.js.
// Blended risk of an engine/builder mix: [{ fund, weight }]
function mixRisk(mix) {
  return portfolioRisk(mix.map(function(x) { return { id: x.fund.id, weight: x.weight }; }));
}


