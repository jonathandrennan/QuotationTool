// quote_docs.js — product brochures, fund factsheets and KIDs attached to the quotation pack.
//
// The pack is HTML, so to append these PDFs its pages are rendered to images (see qtRasterSrc in quote_pdf.js)
// and built into one PDF with the factsheets / KIDs after them.
//
// Factsheets are LIVE: QT_DOCS.factsheetUrl holds each fund's link from the Fund Centre page, so the tool always links
// to and attaches whatever factsheet is on the website (no monthly refresh). The AllianzGI links are permalinks: the
// same URL serves each new month's factsheet (the date in the file name is not the report date; the ?hash part is
// required). No copies are held. The HSBC ETF files are yearly and their URL changes each year (..._ETF_2026.pdf):
// re-learn the links with tools/refresh_factsheets.py when a new edition is published.
// Exception, until allianzgloballife.ie sends Access-Control-Allow-Origin on its PDFs: the 3 HSBC factsheets can't be
// fetched from the site, so the copies in docs/factsheets/ (QT_DOCS.factsheetLocal) are attached instead. Replace
// them by hand when a new edition is published. The links shown to advisors stay live.
// Other files live under docs/, named by PRSA fund id (see QT_FUND_ALIAS in quote_content.js for the ARF / IB ids):
//   docs/kids/<fund>_single.pdf       Investment Bond fund KIDs, single contribution
//   docs/kids/<fund>_recurrent.pdf    Investment Bond fund KIDs, recurrent contribution
//   docs/kids/generic_single.pdf, generic_recurrent.pdf
//   docs/Brochures/<file>             customer brochure for each product (QT_DOCS.brochures)
// Downloaded from allianzgloballife.ie (fund centre and Investment Bond pages). KIDs are replaced by hand.
// If a factsheet link stops working, re-learn the links with tools/refresh_factsheets.py (see its notes). KIDs are only held for the Investment Bond; no PRSA / ARF KIDs are held yet.
//
// Requires js/vendor/pdf-lib.min.js (only for qtBuildSupportingPdf).

var QT_DOCS = {
  dir: 'docs/',
  // Fund Centre page, linked from the pack text
  fundCentreUrl: 'https://www.allianzgloballife.ie/products/fund-centre.html',
  // Factsheet link per fund (from the Fund Centre page). Kept in step by tools/refresh_factsheets.py.
  factsheetUrl: {
    cash:  'https://www.allianzglobalinvestors.de/MDBWS/doc/LU2575878199_Factsheets_b2b-voll_en_EU_31102024_Allianz%20Euro%20Cash%20-%20IT%20-%20EUR.pdf?345c133f24d2fb99307d2d5c1c93db012145ade5',
    afisd: 'https://www.allianzglobalinvestors.de/MDBWS/doc/LU1328247389_Factsheets_b2b-voll_en_CH_31102024_Allianz%20Advanced%20Fixed%20Income%20Short%20Duration%20-%20WT%20-%20EUR.pdf?02282e1ec88325462150e6785b5a658478ddd8c4',
    afie:  'https://www.allianzglobalinvestors.de/MDBWS/doc/LU2190101332_Factsheets_b2b-voll_en_EU_31102024_Allianz%20Advanced%20Fixed%20Income%20Euro%20-%20WT%20-%20EUR.pdf?af29c6b5c4cad92713734b019922d5de26dc5e12',
    ss30:  'https://www.allianzglobalinvestors.de/MDBWS/doc/LU1901058732_Factsheets_b2b-voll_en_EU_31102024_Allianz%20Strategy%20Select%2030%20-%20WT2%20-%20EUR.pdf?16bb1613349a85a6f7f935de9ece31ec6716665e',
    dm15:  'https://www.allianzglobalinvestors.de/MDBWS/doc/LU3068734238_Factsheets_b2b-voll_en_EU_31082025_Allianz%20Dynamic%20Multi%20Asset%20Strategy%20SRI%2015%20-%20WT3%20-%20EUR.pdf?003900375d7682dc9de1d64f0326656318f1aa55',
    ss50:  'https://www.allianzglobalinvestors.de/MDBWS/doc/LU1462180164_Factsheets_b2b-voll_en_EU_31102024_Allianz%20Strategy%20Select%2050%20-%20WT2%20-%20EUR.pdf?98f760532cd6156a5821ea4397f88134ba920821',
    ss75:  'https://www.allianzglobalinvestors.de/MDBWS/doc/LU1462191526_Factsheets_b2b-voll_en_EU_31102024_Allianz%20Strategy%20Select%2075%20-%20WT2%20-%20EUR.pdf?f2a3f873c4e6d19c35142bcdbe3f150d9ab6a9a5',
    dm50:  'https://www.allianzglobalinvestors.de/MDBWS/doc/LU3068734667_Factsheets_b2b-voll_en_EU_31082025_Allianz%20Dynamic%20Multi%20Asset%20Strategy%20SRI%2050%20-%20WT3%20-%20EUR.pdf?601fbba33f54a9315b6551a13f00250eed7dc661',
    dm75:  'https://www.allianzglobalinvestors.de/MDBWS/doc/LU3068734824_Factsheets_b2b-voll_en_EU_31082025_Allianz%20Dynamic%20Multi%20Asset%20Strategy%20SRI%2075%20-%20WT3%20-%20EUR.pdf?2a99a326b51380d19d8d238fdc0efc8273e7d000',
    bsri:  'https://www.allianzglobalinvestors.de/MDBWS/doc/LU2437558831_Factsheets_b2b-voll_en_EU_31082025_Allianz%20Best%20Styles%20Global%20Equity%20SRI%20-%20WT3%20-%20EUR.pdf?19c990f80734313cb75b41be103125bcc25298c5',
    etfe:  'https://www.allianzgloballife.ie/content/dam/onemarketing/azgl/allianzgloballife-ie/HSBC_EURO_STOXX_50_UCITS_ETF_2026.pdf',
    etfw:  'https://www.allianzgloballife.ie/content/dam/onemarketing/azgl/allianzgloballife-ie/HSBC_MSCI_WORLD_UCITS_ETF2026.pdf',
    etfs:  'https://www.allianzgloballife.ie/content/dam/onemarketing/azgl/allianzgloballife-ie/HSBC_S_P_500_UCITS_ETF_2026.pdf'
  },
  // Stored copies attached instead of the live link (see the note at the top). Remove an entry once its live link can be fetched.
  factsheetLocal: { etfe: 'docs/factsheets/etfe.pdf', etfw: 'docs/factsheets/etfw.pdf', etfs: 'docs/factsheets/etfs.pdf' },
  kidFunds: ['cash', 'afisd', 'afie', 'ss30', 'ss50', 'ss75', 'dm15', 'dm50', 'dm75', 'bsri', 'etfe', 'etfw', 'etfs'],
  kidProducts: ['ib'],
  // Customer brochure for each product, in docs/Brochures/
  brochures: { prsa: 'PRSA_Customer_Brochure_2026.pdf', arf: 'ARF_Customer_Brochure_2026.pdf', ib: 'Allianz Vantage Investment Bond Customer Brochure.pdf' }
};

function qtDocFundId(id) { return (typeof QT_FUND_ALIAS !== 'undefined' && QT_FUND_ALIAS[id]) || id; }
function qtDocFundName(id) {
  var f = (typeof FUND_BY_ID !== 'undefined' && FUND_BY_ID[id]) || null;
  return f ? f.name : id;
}

// The factsheet for a fund (PRSA, ARF or IB id) as { path, title }, or null if there is none. path is the live link.
function qtFactsheetFor(id) {
  var fid = qtDocFundId(id), url = QT_DOCS.factsheetUrl[fid];
  return url ? { path: url, title: qtDocFundName(fid) + ' factsheet' } : null;
}

// Funds a PRSA glidepath strategy can invest in over the given term (months to retirement)
function qtGlidepathFunds(gpKey, termMonths) {
  var d = typeof GP_DATA !== 'undefined' ? GP_DATA[gpKey] : null, out = [];
  if (!d) return out;
  var last = Math.min(Math.max(0, termMonths || 0), d.weights.length - 1);
  d.funds.forEach(function(id, i) {
    for (var m = 0; m <= last; m++) { if (d.weights[m][i] > 0) { out.push(id); break; } }
  });
  return out;
}

// Which documents apply to this quotation.
//   o.product    'prsa' | 'arf' | 'ib'
//   o.fundIds    ids of the chosen funds (PRSA, ARF or IB ids) — including glidepath funds
//   o.single, o.regular   (IB) which contribution types are in the quote
// Returns { product: [doc], kids: [doc], factsheets: [doc] } where doc = { key, kind, title, path, fund? }
// (factsheets: path is the live link on the website)
function qtSupportingDocs(o) {
  var seen = {}, ids = [];
  (o.fundIds || []).forEach(function(raw) { var id = qtDocFundId(raw); if (!seen[id]) { seen[id] = 1; ids.push(id); } });
  var kids = [], factsheets = [], product = [];
  if (QT_DOCS.brochures[o.product]) product.push({ key: 'brochure_' + o.product, kind: 'brochure', title: 'Customer brochure', path: QT_DOCS.dir + 'Brochures/' + encodeURIComponent(QT_DOCS.brochures[o.product]) });
  if (QT_DOCS.kidProducts.indexOf(o.product) >= 0) {
    var kinds = [];
    if (o.single) kinds.push('single');
    if (o.regular) kinds.push('recurrent');
    kinds.forEach(function(k) {
      var lbl = k === 'single' ? 'single contribution' : 'regular contribution';
      kids.push({ key: 'kid_generic_' + k, kind: 'kid', title: 'Investment Bond KID (' + lbl + ')', path: QT_DOCS.dir + 'kids/generic_' + k + '.pdf' });
      ids.forEach(function(id) {
        if (QT_DOCS.kidFunds.indexOf(id) < 0) return;
        kids.push({ key: 'kid_' + id + '_' + k, kind: 'kid', fund: id, title: qtDocFundName(id) + ' KID (' + lbl + ')', path: QT_DOCS.dir + 'kids/' + id + '_' + k + '.pdf' });
      });
    });
  }
  ids.forEach(function(id) {
    if (!QT_DOCS.factsheetUrl[id]) return;
    factsheets.push({ key: 'fs_' + id, kind: 'factsheet', fund: id, title: qtDocFundName(id) + ' factsheet', path: QT_DOCS.factsheetLocal[id] || QT_DOCS.factsheetUrl[id] });
  });
  return { product: product, kids: kids, factsheets: factsheets };
}

// Fetches the chosen documents and merges them (brochure first, then KIDs, then factsheets) into one PDF, after `pageJpegs`
// (the pack's pages as A4 JPEGs, optional). `include` is { product: bool, kids: bool, factsheets: bool }.
// Resolves to { bytes, count, missing: [title] } where count is the number of documents attached.
function qtBuildSupportingPdf(docs, include, pageJpegs) {
  var list = [].concat(include.product ? docs.product : [], include.kids ? docs.kids : [], include.factsheets ? docs.factsheets : []);
  pageJpegs = pageJpegs || [];
  if (!list.length && !pageJpegs.length) return Promise.reject(new Error('No documents selected.'));
  if (typeof PDFLib === 'undefined') return Promise.reject(new Error('The PDF library could not be loaded.'));
  var missing = [];
  return Promise.all(list.map(function(d) {
    return fetch(d.path).then(function(r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.arrayBuffer(); })
      .then(function(buf) { return { doc: d, buf: buf }; })
      .catch(function() { missing.push(d.title); return null; });
  })).then(function(res) {
    var got = res.filter(Boolean);
    if (!got.length && list.length && !pageJpegs.length) {
      var e = new Error('The documents could not be loaded. The tool needs to be opened from the web server (not as a local file).');
      e.missing = missing; throw e;
    }
    return PDFLib.PDFDocument.create().then(function(out) {
      return pageJpegs.reduce(function(chain, jpg) {
        return chain.then(function() { return out.embedJpg(new Uint8Array(jpg)); }).then(function(img) {
          out.addPage([595.28, 841.89]).drawImage(img, { x: 0, y: 0, width: 595.28, height: 841.89 });
        });
      }, Promise.resolve()).then(function() { return got.reduce(function(chain, g) {
        return chain.then(function() {
          return PDFLib.PDFDocument.load(g.buf, { ignoreEncryption: true })
            .then(function(src) { return out.copyPages(src, src.getPageIndices()); })
            .then(function(pages) { pages.forEach(function(p) { out.addPage(p); }); })
            .catch(function() { missing.push(g.doc.title); });
        });
      }, Promise.resolve()); }).then(function() {
        return out.save().then(function(bytes) { return { bytes: bytes, count: list.length - missing.length, missing: missing }; });
      });
    });
  });
}
