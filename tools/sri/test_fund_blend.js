// Tests for the blended ESMA risk rating (js/fund_blend.js, Route A). No test framework: run with node.
//
//   node tools/sri/test_fund_blend.js [app dir]      (default: this repo; pass ../QuotationTool-allvest to test that copy)
//
// Loads fund_data.js, fund_risk_data.js and fund_blend.js into one context, as the browser does.
'use strict';
var fs = require('fs'), path = require('path'), vm = require('vm');

var APP = path.resolve(process.argv[2] || path.join(__dirname, '..', '..'));
var ctx = { console: console };
vm.createContext(ctx);
['fund_data.js', 'fund_risk_data.js', 'fund_blend.js'].forEach(function(f) {
  vm.runInContext(fs.readFileSync(path.join(APP, 'js', f), 'utf8'), ctx, { filename: f });
});
var R = ctx.FUND_RISK;

var passed = 0, failed = 0;
function test(name, fn) {
  try { fn(); passed++; console.log('PASS  ' + name); }
  catch (e) { failed++; console.log('FAIL  ' + name + '\n      ' + e.message); }
}
function eq(a, b, msg) { if (a !== b) throw new Error((msg || '') + ' expected ' + JSON.stringify(b) + ', got ' + JSON.stringify(a)); }
function near(a, b, tol, msg) { if (!(Math.abs(a - b) <= tol)) throw new Error((msg || '') + ' expected ' + b + ' +/- ' + tol + ', got ' + a); }
function throws(fn, rx, msg) {
  try { fn(); } catch (e) { if (rx && !rx.test(e.message)) throw new Error((msg || '') + ' wrong error: ' + e.message); return; }
  throw new Error((msg || '') + ' did not throw');
}
function simpleReturns(p) { var r = []; for (var t = 1; t < p.length; t++) r.push(p[t] / p[t - 1] - 1); return r; }

// TEST HELPER ONLY (not in the production path): sigma_p = sqrt(52 * w' cov(r) w), sample covariance (n-1) of the
// simple weekly returns. Used to cross-check Route A.
function covSigma(series, w) {
  var k = series.length, n = series[0].length, mean = series.map(function(r) {
    return r.reduce(function(a, b) { return a + b; }, 0) / n;
  });
  var v = 0;
  for (var i = 0; i < k; i++) for (var j = 0; j < k; j++) {
    var c = 0;
    for (var t = 0; t < n; t++) c += (series[i][t] - mean[i]) * (series[j][t] - mean[j]);
    v += w[i] * w[j] * c / (n - 1);
  }
  return Math.sqrt(52 * v) * 100;
}
// Deterministic pseudo-random weights summing to 1
var seed = 12345;
function rnd() { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; }

console.log('App: ' + APP + '   data to ' + R.asOf + ', ' + R.weeks + ' weeks\n');

// ---- 1. Worked example --------------------------------------------------------------------------------------
test('1 worked example (60/40, 6 weekly returns)', function() {
  var A = simpleReturns([100, 102, 99, 101, 97, 100, 103]);
  var B = simpleReturns([100, 99.6, 100.4, 99.9, 100.9, 100.2, 99.8]);
  var rp = ctx.blendWeeklyReturns([A, B], [0.6, 0.4]);                 // Step 2
  var want = [1.04, -1.44, 1.01, -1.98, 1.58, 1.64];
  eq(rp.length, 6, 'number of returns');
  rp.forEach(function(x, t) { eq(+(x * 100).toFixed(2), want[t], 'week ' + (t + 1) + ' blended return (%)'); });
  var s = ctx.weeklyStdev(rp);                                            // Step 3
  eq(+(s * 100).toFixed(3), 1.594, 'weekly sample stdev (%)');
  var sig = ctx.blendVol(rp);                                             // Step 4
  eq(+sig.toFixed(2), 11.49, 'sigma_p (%)');
  eq(ctx.riskClassFromVol(sig), 5, 'class');                              // Step 5
  eq(ctx.fmtVol(sig), '11.4%', 'display');
});

// ---- 2. Cross-check against the covariance form on real data ----------------------------------------------
test('2 Route A = sqrt(52 w\'cov(r) w) within 1e-10 on real data', function() {
  var ids = R.ids, worst = 0, cases = [];
  ids.forEach(function(a) { ids.forEach(function(b) { if (a < b) cases.push([[a, b], [0.6, 0.4]]); }); });
  cases.push([ids, ids.map(function() { return 1 / ids.length; })]);
  for (var c = 0; c < 200; c++) {
    var pick = ids.filter(function() { return rnd() < 0.5; });
    if (pick.length < 2) continue;
    var w = pick.map(function() { return rnd(); }), tot = w.reduce(function(x, y) { return x + y; }, 0);
    cases.push([pick, w.map(function(x) { return x / tot; })]);
  }
  cases.forEach(function(cs) {
    var res = ctx.portfolioRisk(cs[0].map(function(id, i) { return { id: id, weight: cs[1][i] }; }));
    var ref = covSigma(cs[0].map(function(id) { return R.returns[id]; }), cs[1]);
    worst = Math.max(worst, Math.abs(res.vol - ref) / 100);             // compare as decimals
  });
  if (!(worst <= 1e-10)) throw new Error('max |difference| ' + worst);
  console.log('      ' + cases.length + ' blends, max |Route A - covariance| = ' + worst.toExponential(2));
});

// ---- 3. Class boundaries --------------------------------------------------------------------------------------
test('3 class boundaries (lower bounds inclusive)', function() {
  [[0.4999, 1], [0.5, 2], [1.9999, 2], [2, 3], [4.9999, 3], [5, 4], [9.9999, 4], [10, 5], [14.999, 5], [15.000, 6],
   [24.999, 6], [25, 7], [40, 7]].forEach(function(c) { eq(ctx.riskClassFromVol(c[0]), c[1], c[0] + '%:'); });
});

// ---- 4. Display rounding never changes the class ------------------------------------------------------------
test('4 display rounds down; class from unrounded vol', function() {
  eq(ctx.fmtVol(15.09), '15.0%'); eq(ctx.riskClassFromVol(15.09), 6);
  eq(ctx.fmtVol(14.99), '14.9%'); eq(ctx.riskClassFromVol(14.99), 5);
});

// ---- 5. Single fund at 100% shows its published rating ------------------------------------------------------
test('5 single fund at 100% returns its published rating', function() {
  ctx.FUND_LIST.forEach(function(f) {
    var r = ctx.portfolioRisk([{ id: f.id, weight: 100 }]);
    eq(r.cls, f.esma, f.id + ' class'); eq(r.basis, 'published', f.id + ' basis');
  });
  // etfw measures as a 5 in EUR but is published 6: alone it shows 6
  eq(ctx.riskClassFromVol(ctx.portfolioRisk([{ id: 'etfw', weight: 1 }]).vol), 5, 'etfw measured');
  eq(ctx.portfolioRisk([{ id: 'etfw', weight: 1 }]).cls, 6, 'etfw shown');
  // ARF id resolves to the same fund and still counts as a single fund
  var arf = ctx.FUND_LIST.filter(function(f) { return f.arfId !== f.id; })[0];
  if (arf) eq(ctx.portfolioRisk([{ id: arf.arfId, weight: 1 }]).cls, arf.esma, 'ARF id ' + arf.arfId);
});

// ---- 6. Constant weights in every week ----------------------------------------------------------------------
test('6 the same weights are applied in every week', function() {
  var a = R.returns.etfw, b = R.returns.ss50, n = 0;
  var rp = ctx.blendWeeklyReturns([a, b], [0.6, 0.4]);
  eq(rp.length, R.weeks, 'weeks');
  for (var t = 0; t < rp.length; t++) {
    if (Math.abs(a[t] - b[t]) < 1e-6) continue;
    var implied = (rp[t] - b[t]) / (a[t] - b[t]);                      // weight on etfw that week
    near(implied, 0.6, 1e-9, 'implied weight in week ' + R.dates[t]); n++;
  }
  if (n < R.weeks - 5) throw new Error('only ' + n + ' weeks checked');
  // and portfolioRisk uses exactly that series
  var pr = ctx.portfolioRisk([{ id: 'etfw', weight: 60 }, { id: 'ss50', weight: 40 }]);
  near(pr.vol, ctx.blendVol(rp), 1e-12, 'portfolioRisk vol');
});

// ---- Integrity checks fail loudly ---------------------------------------------------------------------------
test('weights not summing to 1 throw', function() {
  throws(function() { ctx.blendWeeklyReturns([[0.01, 0.02], [0.0, 0.01]], [0.6, 0.5]); }, /sum to/);
  throws(function() { ctx.blendWeeklyReturns([[0.01, 0.02], [0.0, 0.01]], [0.6, 0.4 - 2e-9]); }, /sum to/);
  ctx.blendWeeklyReturns([[0.01, 0.02], [0.0, 0.01]], [0.6, 0.4 + 5e-10]);   // within 1e-9: fine
});
test('series of different lengths throw', function() {
  throws(function() { ctx.blendWeeklyReturns([[0.01, 0.02, 0.03], [0.0, 0.01]], [0.5, 0.5]); }, /length/);
});
test('data file: 260 returns per fund on 260 dates, no covariance matrix shipped', function() {
  eq(R.weeks, 260); eq(R.dates.length, 260, 'dates');
  R.ids.forEach(function(id) {
    eq(R.returns[id].length, 260, id);
    R.returns[id].forEach(function(x) { if (typeof x !== 'number' || !isFinite(x)) throw new Error(id + ' has a non-number return'); });
  });
  eq('cov' in R, false, 'cov present');
  eq(typeof ctx.RISK_BAND_FLOOR, 'undefined', 'RISK_BAND_FLOOR');
  eq(typeof ctx.riskBandFloor, 'undefined', 'riskBandFloor');
});
test('per-fund vol in the data file = Steps 3-4 on its returns', function() {
  R.ids.forEach(function(id) { near(ctx.blendVol(R.returns[id]), R.vol[id], 0.0006, id); });
});

console.log('\n' + passed + ' passed, ' + failed + ' failed');
process.exit(failed ? 1 : 0);
