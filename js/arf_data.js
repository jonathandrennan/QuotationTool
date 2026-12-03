// arf_data.js — Allianz Vantage ARF data: product codes, funds and regulatory constants. The Investment Bond
// uses the same fund range (see ib_data.js).

// ── Regulatory constants ──────────────────────────────────────────────────────
var ARF_MAX_RATE   = 0.06;   // regulatory cap on gross growth rate
var ARF_RATE_2     = 0.032;  // lower scenario (Allianz Euro Cash rate) — adjust here if needed
var ARF_INCOME_ESC = 0.02;   // income escalation assumption pa

// Revenue deemed distribution rates
var ARF_DEEMED = { age61: 0.04, age71: 0.05, over2m: 0.06 };

// ── Product codes ─────────────────────────────────────────────────────────────
// admin:    annual admin charge
// spUp:     SP upfront commission rate
// ongoing:  fund-based ongoing commission rate pa
// surrender: rates by year [yr1, yr2, yr3, yr4, yr5, yr6, yr7, yr8]
var ARF_CODES = {
  'A1': { version:'A', admin:0.011,  spUp:0,    ongoing:0.0075, surrender:[0,    0,    0,    0,    0, 0, 0, 0] },
  'A2': { version:'A', admin:0.011,  spUp:0.01, ongoing:0.006,  surrender:[0.02, 0.01, 0.01, 0,    0, 0, 0, 0] },
  'A3': { version:'A', admin:0.011,  spUp:0.02, ongoing:0.005,  surrender:[0.03, 0.03, 0.02, 0.02, 0.01, 0, 0, 0] },
  'A4': { version:'A', admin:0.011,  spUp:0.03, ongoing:0.0035, surrender:[0.04, 0.03, 0.03, 0.02, 0.01, 0, 0, 0] },
  'A5': { version:'A', admin:0.011,  spUp:0.04, ongoing:0.0025, surrender:[0.05, 0.04, 0.03, 0.02, 0.01, 0, 0, 0] },
  'B1': { version:'B', admin:0.0085, spUp:0,    ongoing:0.005,  surrender:[0,    0,    0,    0,    0, 0, 0, 0] },
  'B2': { version:'B', admin:0.0085, spUp:0.01, ongoing:0.0035, surrender:[0.02, 0.01, 0.01, 0,    0, 0, 0, 0] },
  'B3': { version:'B', admin:0.0085, spUp:0.02, ongoing:0.0025, surrender:[0.03, 0.03, 0.02, 0.02, 0.01, 0, 0, 0] },
  'B4': { version:'B', admin:0.0085, spUp:0.03, ongoing:0.001,  surrender:[0.04, 0.03, 0.03, 0.02, 0.01, 0, 0, 0] },
  'B5': { version:'B', admin:0.0085, spUp:0.04, ongoing:0,      surrender:[0.05, 0.04, 0.03, 0.02, 0.01, 0, 0, 0] },
  'C1': { version:'C', admin:0.006,  spUp:0,    ongoing:0.0025, surrender:[0,    0,    0,    0,    0, 0, 0, 0] },
  'C2': { version:'C', admin:0.006,  spUp:0.01, ongoing:0.0012, surrender:[0.02, 0.01, 0.01, 0,    0, 0, 0, 0] },
  'C3': { version:'C', admin:0.006,  spUp:0.02, ongoing:0,      surrender:[0.03, 0.03, 0.02, 0.02, 0.01, 0, 0, 0] },
  'D1': { version:'D', admin:0.0035, spUp:0,    ongoing:0,      surrender:[0,    0,    0,    0,    0, 0, 0, 0] },
  'F1': { version:'F', admin:0.0135, spUp:0,    ongoing:0.01,   surrender:[0,    0,    0,    0,    0, 0, 0, 0] },
  'F2': { version:'F', admin:0.0135, spUp:0.01, ongoing:0.0085, surrender:[0.02, 0.01, 0.01, 0,    0, 0, 0, 0] },
  'F3': { version:'F', admin:0.0135, spUp:0.02, ongoing:0.0075, surrender:[0.03, 0.03, 0.02, 0.02, 0.01, 0, 0, 0] },
  'F4': { version:'F', admin:0.0135, spUp:0.03, ongoing:0.006,  surrender:[0.04, 0.03, 0.03, 0.02, 0.01, 0, 0, 0] },
  'F5': { version:'F', admin:0.0135, spUp:0.04, ongoing:0.005,  surrender:[0.05, 0.04, 0.03, 0.02, 0.01, 0, 0, 0] }
};

// ── Initial commission limits ─────────────────────────────────────────────────
// How far the advisor may move the initial commission on each code: [min, max]. From the
// "Init Comm Range" column of the product spec. Moving commission away from the standard rate
// moves the allocation the other way (see arfAllocationRate). A special deal is added on top
// of both ends (see arfSpCommLimits in engine_arf.js).
var ARF_SPECIAL_DEAL = 0.01;   // a special deal is either off or exactly this much extra initial commission
var ARF_COMM_STEP = 0.0025;    // the advisor's +/- buttons move the initial commission by this much
var ARF_SP_COMM_RANGE = {
  'A1': [0, 0.05], 'A2': [0, 0.05], 'A3': [0, 0.05], 'A4': [0, 0.05], 'A5': [0, 0.05],

  'B1': [0, 0.05], 'B2': [0, 0.05], 'B3': [0, 0.05], 'B4': [0, 0.05], 'B5': [0, 0.05],

  'C1': [0, 0.05], 'C2': [0, 0.05], 'C3': [0, 0.05],

  'D1': [0, 0.05],

  'F1': [0, 0.05], 'F2': [0, 0.05], 'F3': [0, 0.05], 'F4': [0, 0.05], 'F5': [0, 0.05]
};

// ── Funds ─────────────────────────────────────────────────────────────────────
// Built from FUND_LIST (fund_data.js), which is where fund figures are edited. Field names here are the ARF / IB
// engines': grossRate (= gross), extFund (= fmc, the currently quoted fund charge, not the PDC maximum used for
// the PRSA: the ARF Point of Sale and IB Point of Issue documents illustrate at the current level), gteeCharge
// (= gtee), gmab (true if the fund offers the optional rolling guarantee), shortName, color (= arfColor),
// esma, isin, assets, targetVol, desc. ids are the ARF ids (arfId).
var ARF_FUNDS = FUND_LIST.map(function(f) {
  var o = { id: f.arfId, color: f.arfColor, name: f.name, shortName: f.shortName, grossRate: f.gross, extFund: f.fmc,
            gteeCharge: f.gtee, gmab: f.gtee > 0, esma: f.esma, isin: f.isin, assets: f.assets };
  if (f.targetVol) o.targetVol = f.targetVol;
  o.desc = f.desc;
  return o;
});

var ARF_FUNDS_MAP = {};
ARF_FUNDS.forEach(function(f){ ARF_FUNDS_MAP[f.id] = f; });
