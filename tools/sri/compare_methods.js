// Before/after comparison of the blended ESMA risk rating: runs the same fund mixes through two builds of the
// engine (each = fund_data.js + fund_risk_data.js + fund_blend.js from <dir>/js) and prints one row per mix.
//
//   node tools/sri/compare_methods.js <old app dir> <new app dir> [out.csv]
//
// Mixes: every two-fund pair at 25/75, 50/50 and 75/25, the equal-weight mix of all funds, and a few multi-fund
// mixes. Glidepaths are not included (no rating or volatility is quoted for them). "floor binding" = the old run
// raised at least one fund in the mix to the bottom of its published band (measured vol below it).
'use strict';
var fs = require('fs'), path = require('path'), vm = require('vm');

function load(dir) {
  var ctx = { console: { warn: function() {}, log: console.log } };
  vm.createContext(ctx);
  ['fund_data.js', 'fund_risk_data.js', 'fund_blend.js'].forEach(function(f) {
    vm.runInContext(fs.readFileSync(path.join(dir, 'js', f), 'utf8'), ctx, { filename: path.join(dir, 'js', f) });
  });
  return ctx;
}
var a = process.argv.slice(2);
if (a.length < 2) { console.log('usage: node compare_methods.js <old app dir> <new app dir> [out.csv]'); process.exit(2); }
var OLD = load(path.resolve(a[0])), NEW = load(path.resolve(a[1]));
var ids = NEW.FUND_RISK.ids;

var mixes = [];
ids.forEach(function(x, i) { ids.forEach(function(y, j) {
  if (j <= i) return;
  [[0.25, 0.75], [0.5, 0.5], [0.75, 0.25]].forEach(function(w) { mixes.push([[x, w[0]], [y, w[1]]]); });
}); });
mixes.push(ids.map(function(id) { return [id, 1 / ids.length]; }));
mixes.push([['etfw', 1 / 3], ['etfs', 1 / 3], ['etfe', 1 / 3]]);
mixes.push([['etfw', 0.4], ['etfs', 0.3], ['afisd', 0.3]]);
mixes.push([['dm50', 0.4], ['etfw', 0.3], ['etfs', 0.3]]);
mixes.push([['ss50', 0.5], ['etfw', 0.25], ['bsri', 0.25]]);
mixes.push([['cash', 0.2], ['afie', 0.2], ['dm75', 0.3], ['etfw', 0.3]]);

function binding(ctx, mix) {
  // old method only: a fund whose measured vol is below the bottom of its published band
  var R = ctx.FUND_RISK;
  return mix.filter(function(m) {
    var f = ctx.FUND_BY_ID[m[0]], lo = f.esma > 1 ? R.bands[f.esma - 2] : 0;
    return R.vol[f.id] > 0 && R.vol[f.id] < lo;
  }).map(function(m) { return m[0]; });
}
function run(ctx, mix) { return ctx.portfolioRisk(mix.map(function(m) { return { id: m[0], weight: m[1] }; })); }
function name(mix) { return mix.map(function(m) { return Math.round(m[1] * 1000) / 10 + '% ' + m[0]; }).join(' + '); }

var rows = mixes.map(function(mix) {
  var o = run(OLD, mix), n = run(NEW, mix), fl = typeof OLD.RISK_BAND_FLOOR !== 'undefined' && OLD.RISK_BAND_FLOOR ? binding(OLD, mix) : [];
  return { blend: name(mix), oldVol: o.vol, newVol: n.vol, oldCls: o.cls, newCls: n.cls, floor: fl };
});

var pad = function(s, k) { s = String(s); return s.length >= k ? s : s + ' '.repeat(k - s.length); };
var lpad = function(s, k) { s = String(s); return s.length >= k ? s : ' '.repeat(k - s.length) + s; };
console.log('old: ' + path.resolve(a[0]) + ' (data to ' + OLD.FUND_RISK.asOf + ')');
console.log('new: ' + path.resolve(a[1]) + ' (data to ' + NEW.FUND_RISK.asOf + ')\n');
var H = pad('blend', 44) + lpad('old σp', 9) + lpad('new σp', 9) + lpad('old', 5) + lpad('new', 5) + '  floor binding (old)';
console.log(H); console.log('-'.repeat(H.length + 6));
rows.forEach(function(r) {
  console.log(pad(r.blend, 44) + lpad(r.oldVol.toFixed(3) + '%', 9) + lpad(r.newVol.toFixed(3) + '%', 9) + lpad(r.oldCls, 5)
    + lpad(r.newCls, 5) + '  ' + (r.floor.length ? 'yes: ' + r.floor.join(', ') : 'no') + (r.oldCls !== r.newCls ? '   << CLASS CHANGE' : ''));
});
var ch = rows.filter(function(r) { return r.oldCls !== r.newCls; });
var fb = rows.filter(function(r) { return r.floor.length; });
var maxNoFloor = Math.max.apply(null, rows.filter(function(r) { return !r.floor.length; }).map(function(r) { return Math.abs(r.newVol - r.oldVol); }));
console.log('\n' + rows.length + ' blends; floor binding in ' + fb.length + '; class changed in ' + ch.length
  + ' (all floor-binding: ' + ch.every(function(r) { return r.floor.length; }) + '). Max |new - old| σp where the floor was not binding: '
  + maxNoFloor.toExponential(2) + ' pp.');
if (a[2]) {
  fs.writeFileSync(a[2], 'blend,old_sigma_p_pct,new_sigma_p_pct,old_class,new_class,floor_binding_old,floor_funds\n' + rows.map(function(r) {
    return ['"' + r.blend + '"', r.oldVol.toFixed(6), r.newVol.toFixed(6), r.oldCls, r.newCls, r.floor.length ? 'yes' : 'no', r.floor.join(' ')].join(',');
  }).join('\n') + '\n');
  console.log('Wrote ' + a[2]);
}
