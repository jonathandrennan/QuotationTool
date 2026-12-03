// fund_data.js — the fund range: the ONE place to update a fund's facts. Used by every product (PRSA, ARF,
// Investment Bond), the blended risk rating and the standalone Portfolio Builder. prsa_data.js builds FUNDS and
// arf_data.js builds ARF_FUNDS from this list, so never edit a fund there. tools/sri/*.py and
// tools/refresh_factsheets.py read the ids, ISINs, names and ratings from this file too, so keep each
// record's first line as  { id:'..', arfId:'..', cat:'..', stdPrsa:.., esma:N, isin:'..',
// Brochure wording for each fund (category text, SFDR article, opportunities / risks) is in quote_content.js.
//
// id:        fund id (PRSA ids; also used for documents, risk data and brochure content)
// arfId:     the id the ARF and Investment Bond use for the same fund (same as id for most)
// cat:       builder group (FUND_CATEGORIES, quote_common.js): ma / pg / cbb / idx
// stdPrsa:   available on a Standard PRSA (every fund is available on a Non-Standard PRSA, the ARF and the IB)
// esma:      published ESMA risk rating, SRRI method (Aug 2026 brochure p.31). Shown for a single fund held at
//            100%; blends are calculated from returns only (fund_blend.js). Not the PRIIPs SRI in the KIDs.
// isin:      share class the tool quotes (brochure pp.32–38)
// fmc:       fund management charge quoted in the brochure (p.31): shown everywhere and used in ARF / IB
//            illustrations (their Point of Sale / Point of Issue documents use the current level)
// fmcMax:    PRSA projection charge: the maximum of the range on the PDCs, which state projections use the maximum
// gtee:      yearly charge for the optional rolling guarantee (0 = not available); gteeLevel: share of value protected
// gross:     annual gross growth rate used in projections (before the regulatory cap)
// assets:    nominal equity / fixed income / cash split (PDC "typical equity content", reconciled to the brochure
//            lifecycle tables pp.24–26). Look-through exposure is in FUND_FACTSHEET below.
// targetVol: DMAS funds only; the brochure gives no target range for Strategy Select
// color:     chart colour in the PRSA tool and pack; arfColor: the ARF / IB colour
// shortName: short label (ARF / IB charts and tables)
// Builder groups (brochure pp.19 and 31). label: group heading · short: per-fund tag in the builder and the pack
var FUND_CATEGORIES = [
  { key:'ma',  label:'Multi-Asset Solutions',         short:'Multi-asset' },
  { key:'pg',  label:'Protected Growth',              short:'Protected growth' },
  { key:'cbb', label:'Complementary Building Blocks', short:'Building block' },
  { key:'idx', label:'Index-Tracking',                short:'Index tracker' }
];

var FUND_LIST = [
  { id:'cash',  arfId:'cash', cat:'cbb', stdPrsa:true,  esma:1, isin:'LU2575878199',
    fmc:0.0016, fmcMax:0.0018, gtee:0,      gteeLevel:0,    gross:0.032,    assets:{eq:0, fi:0, cash:1}, color:'#D97706', arfColor:'#6b7280',
    name:'Allianz Euro Cash', shortName:'Euro Cash',
    desc:'Aims for a money market-related return, with security of capital, value stability and liquidity, by investing in assets with ecological or social characteristics under the sustainable and responsible investment (SRI) strategy.' },
  { id:'afisd', arfId:'afsd', cat:'cbb', stdPrsa:true,  esma:2, isin:'LU1328247389',
    fmc:0.0022, fmcMax:0.0024, gtee:0,      gteeLevel:0,    gross:0.0425,   assets:{eq:0, fi:1, cash:0}, color:'#1a9e5c', arfColor:'#1a9e5c',
    name:'Allianz Advanced Fixed Income Short Duration', shortName:'Fixed Income Short Dur.',
    desc:'Invests mainly in interest-bearing securities, aiming for an above-average long-term return compared with the European short duration bond market, and promotes environmental, social and governance criteria. Up to 25% may be held in high-yield bonds and up to 20% in emerging market bonds.' },
  { id:'afie',  arfId:'afie', cat:'cbb', stdPrsa:true,  esma:3, isin:'LU2190101332',
    fmc:0.0027, fmcMax:0.0028, gtee:0,      gteeLevel:0,    gross:0.0425,   assets:{eq:0, fi:1, cash:0}, color:'#2da86a', arfColor:'#059669',
    name:'Allianz Advanced Fixed Income Euro', shortName:'Fixed Income Euro',
    desc:'Invests mainly in interest-bearing securities, aiming for an above-average long-term return measured against the eurozone government bond market, and promotes environmental, social and governance criteria. Up to 20% may be held in high-yield bonds, and emerging market bonds may also be held.' },
  { id:'ss30',  arfId:'ss30', cat:'pg',  stdPrsa:true,  esma:4, isin:'LU1901058732',
    fmc:0.0025, fmcMax:0.0025, gtee:0.0065, gteeLevel:0.93, gross:0.05135,  assets:{eq:0.3, fi:0.7, cash:0}, color:'#003781', arfColor:'#003781',
    name:'Allianz Strategy Select 30', shortName:'Strategy Select 30',
    desc:'Invests to a variable extent in international equities and euro bonds, lowering equity exposure when market volatility is high and raising it when volatility is low. Aims for a return comparable to a mixed portfolio of 30% international stocks and 70% medium-term euro bonds. Optional rolling guarantee available.' },
  { id:'dm15',  arfId:'dm15', cat:'ma',  stdPrsa:false, esma:4, isin:'LU3068734238',
    fmc:0.0049, fmcMax:0.0059, gtee:0,      gteeLevel:0,    gross:0.046925, assets:{eq:0.15, fi:0.85, cash:0}, targetVol:'3–7%', color:'#A78BFA', arfColor:'#c4b5fd',
    name:'Allianz Dynamic Multi Asset Strategy SRI 15', shortName:'Dynamic Multi Asset 15',
    desc:'Invests in a broad range of asset classes, focused on global equities and bonds, under the sustainable and responsible investment (SRI) strategy. Aims for a medium-term return comparable to 15% global stocks and 85% global bonds hedged to euro, with volatility managed within a pre-set range of 3–7% in the medium to long term.' },
  { id:'ss50',  arfId:'ss50', cat:'pg',  stdPrsa:true,  esma:4, isin:'LU1462180164',
    fmc:0.0025, fmcMax:0.0025, gtee:0.0075, gteeLevel:0.9,  gross:0.05725,  assets:{eq:0.5, fi:0.5, cash:0}, color:'#00A0B4', arfColor:'#005ec5',
    name:'Allianz Strategy Select 50', shortName:'Strategy Select 50',
    desc:'Invests to a variable extent in international equities and euro bonds, lowering equity exposure when market volatility is high and raising it when volatility is low. Aims for a return comparable to a mixed portfolio of 50% international stocks and 50% medium-term euro bonds. Optional rolling guarantee available.' },
  { id:'ss75',  arfId:'ss75', cat:'pg',  stdPrsa:true,  esma:5, isin:'LU1462191526',
    fmc:0.0025, fmcMax:0.0025, gtee:0.0085, gteeLevel:0.85, gross:0.064625, assets:{eq:0.75, fi:0.25, cash:0}, color:'#0064B4', arfColor:'#13a0d3',
    name:'Allianz Strategy Select 75', shortName:'Strategy Select 75',
    desc:'Invests to a variable extent in international equities and euro bonds, lowering equity exposure when market volatility is high and raising it when volatility is low. Aims for a return comparable to a mixed portfolio of 75% international stocks and 25% medium-term euro bonds. Optional rolling guarantee available.' },
  { id:'dm50',  arfId:'dm50', cat:'ma',  stdPrsa:false, esma:4, isin:'LU3068734667',
    fmc:0.0059, fmcMax:0.0067, gtee:0,      gteeLevel:0,    gross:0.05725,  assets:{eq:0.5, fi:0.5, cash:0}, targetVol:'6–12%', color:'#8B5CF6', arfColor:'#9d74e5',
    name:'Allianz Dynamic Multi Asset Strategy SRI 50', shortName:'Dynamic Multi Asset 50',
    desc:'Invests in a broad range of asset classes, focused on global equities and bonds, under the sustainable and responsible investment (SRI) strategy. Aims for a medium-term return comparable to 50% global stocks and 50% global bonds hedged to euro, with volatility managed within a pre-set range of 6–12% in the medium to long term.' },
  { id:'dm75',  arfId:'dm75', cat:'ma',  stdPrsa:false, esma:5, isin:'LU3068734824',
    fmc:0.0065, fmcMax:0.0072, gtee:0,      gteeLevel:0,    gross:0.064625, assets:{eq:0.75, fi:0.25, cash:0}, targetVol:'10–16%', color:'#6366F1', arfColor:'#7c3aed',
    name:'Allianz Dynamic Multi Asset Strategy SRI 75', shortName:'Dynamic Multi Asset 75',
    desc:'Invests in a broad range of asset classes, focused on global equities and bonds, under the sustainable and responsible investment (SRI) strategy. Aims for a medium-term return comparable to 75% global stocks and 25% global bonds hedged to euro, with volatility managed within a pre-set range of 10–16% in the medium to long term.' },
  { id:'bsri',  arfId:'bsge', cat:'cbb', stdPrsa:false, esma:5, isin:'LU2437558831',
    fmc:0.0045, fmcMax:0.005,  gtee:0,      gteeLevel:0,    gross:0.072,    assets:{eq:1, fi:0, cash:0}, color:'#10B981', arfColor:'#f59e0b',
    name:'Allianz Best Styles Global Equity SRI', shortName:'Best Styles Equity SRI',
    desc:'An actively managed global equity fund following the sustainable and responsible investment (SRI) strategy. It may use differing investment styles, or combinations of them, depending on management\'s view of the market, and up to 30% may be invested in emerging markets. Aims for capital growth over the long term.' },
  { id:'etfe',  arfId:'hesc', cat:'idx', stdPrsa:true,  esma:6, isin:'IE000MWUQBJ0',
    fmc:0.0005, fmcMax:0.0005, gtee:0,      gteeLevel:0,    gross:0.072,    assets:{eq:1, fi:0, cash:0}, color:'#F5A623', arfColor:'#ef4444',
    name:'HSBC EURO STOXX 50 UCITS ETF', shortName:'HSBC Euro STOXX 50',
    desc:'A passively managed ETF that aims to track the EURO STOXX 50 Index as closely as possible. The index is made up of the 50 largest listed companies in the European Monetary Union.' },
  { id:'etfw',  arfId:'hmw',  cat:'idx', stdPrsa:true,  esma:6, isin:'IE000UQND7H4',
    fmc:0.0015, fmcMax:0.0015, gtee:0,      gteeLevel:0,    gross:0.072,    assets:{eq:1, fi:0, cash:0}, color:'#e03e3e', arfColor:'#f97316',
    name:'HSBC MSCI World UCITS ETF', shortName:'HSBC MSCI World',
    desc:'A passively managed ETF that aims to track the MSCI World Index as closely as possible. The index is made up of large and mid-cap companies of the world\'s developed countries. The fund uses an optimisation technique to minimise the difference in return from the index.' },
  { id:'etfs',  arfId:'hsp',  cat:'idx', stdPrsa:true,  esma:6, isin:'IE000JZ473P7',
    fmc:0.0009, fmcMax:0.0009, gtee:0,      gteeLevel:0,    gross:0.072,    assets:{eq:1, fi:0, cash:0}, color:'#e06030', arfColor:'#ea580c',
    name:'HSBC S&P 500 UCITS ETF', shortName:'HSBC S&P 500',
    desc:'A passively managed ETF that aims to track the S&P 500 Index as closely as possible. The index is made up of large listed companies in the US.' }
];

// ─── FUND LOOK-THROUGH (AllianzGI monthly factsheets, 31/08/2026) ─────────────
// Gross exposure INCLUDING derivatives, as a % of fund NAV — it sums to well over 100% for the
// volatility-managed funds, so it is not a pie-chart split as published. The DMAS rows drive the asset split,
// rescaled to 100% (fundAssets, quote_common.js); the Strategy Select rows are NOT used — their factsheet
// exposures are not reliable at the moment. `assets` in FUND_LIST is the nominal
// (brochure / PDC "typical equity content") split. vol3y/vol5y are realised annualised volatility.
// Strategy Select and DMAS factsheets give no regional breakdown of the whole fund.
var FUND_FACTSHEET = {
  asOf: '31/08/2026',
  ss30: { equity: 53.84, bonds: 96.29,                               vol3y: 5.75,  vol5y: 6.23 },
  ss50: { equity: 78.14, bonds: 70.06,                               vol3y: 8.20,  vol5y: 8.82 },
  ss75: { equity: 108.95, bonds: 38.02,                              vol3y: 11.34, vol5y: 11.83 },
  dm15: { equity: 32.44, bonds: 59.01, commodities: 8.27, alt: 2.55, vol3y: 6.13,  vol5y: 5.99 },
  dm50: { equity: 70.59, bonds: 28.60, commodities: 7.80, alt: 2.35, vol3y: 8.89,  vol5y: 9.04 },
  dm75: { equity: 95.92, bonds: 11.89, commodities: 7.48, alt: 1.61, vol3y: 11.21, vol5y: 11.41 }
};
// Lookups. FUND_BY_ID accepts either id (PRSA or ARF); FUND_ID_ALIAS maps ARF ids to the main id.
var FUND_BY_ID = {}, FUND_ID_ALIAS = {};
FUND_LIST.forEach(function(f) {
  FUND_BY_ID[f.id] = f;
  if (f.arfId !== f.id) { FUND_BY_ID[f.arfId] = f; FUND_ID_ALIAS[f.arfId] = f.id; }
});
// Category of each fund by PRSA and ARF id, and the category records by key
var FUND_CATEGORY_OF = {}, FUND_CATEGORY_MAP = {};
FUND_LIST.forEach(function(f) { FUND_CATEGORY_OF[f.id] = FUND_CATEGORY_OF[f.arfId] = f.cat; });
FUND_CATEGORIES.forEach(function(c) { FUND_CATEGORY_MAP[c.key] = c; });
