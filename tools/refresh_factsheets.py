#!/usr/bin/env python3
"""Checks the live factsheet links in js/quote_docs.js (QT_DOCS.factsheetUrl). No monthly refresh is needed: the tool
links to and attaches the factsheets straight from the website.

  python tools/refresh_factsheets.py
downloads each linked factsheet and reports its report date (needs `pip install pypdf`; run python with -E -P, not
-I, if pypdf is in the user site-packages). Any link that fails is listed as CHECK. It also prints the 3Y/5Y
volatility for FUND_FACTSHEET in js/fund_data.js. The only local copies are the HSBC factsheets in
QT_DOCS.factsheetLocal (docs/factsheets/), attached because the website blocks fetching them: each is compared with
the live file and listed as CHECK if it differs (replace it with the live file).

When a link stops working (new fund, new share class, new yearly HSBC file): the Fund Centre page
(https://www.allianzgloballife.ie/products/fund-centre.html) sits behind a bot check, so save it from a browser
(Ctrl+S -> "Webpage, HTML only") and run
  python tools/refresh_factsheets.py path/to/fund-centre.html
to re-learn the links from the page and write them into js/quote_docs.js.
Updates QuotationTool, QuotationTool-allvest and QuotationTool-lite when present.
The equity / bond weights in FUND_FACTSHEET are a picture in the PDF (no text): read them off page 2 by hand.
"""
import sys, re, io, os, datetime, urllib.request
from html.parser import HTMLParser
from urllib.parse import urljoin

BASE = 'https://www.allianzgloballife.ie/products/fund-centre.html'
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, 'sri'))
from fund_master import load_funds  # noqa: E402  (ids and ISINs come from js/fund_data.js)
ISIN = {f['id']: f['isin'] for f in load_funds()}
# fallback when a link carries no ISIN (HSBC ETF files): words that must all appear in the link text / file name
WORDS = {'etfe': ['stoxx'], 'etfw': ['world'], 'etfs': ['s&p']}
LOOK_THROUGH = ('ss30', 'ss50', 'ss75', 'dm15', 'dm50', 'dm75')  # funds in FUND_FACTSHEET
UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124 Safari/537.36'
FOLDERS = ('QuotationTool', 'QuotationTool-allvest', 'QuotationTool-lite')
try:
    import pypdf
except ImportError:
    pypdf = None

class Links(HTMLParser):
    def __init__(self):
        super().__init__(); self.out = []; self.cur = None
    def handle_starttag(self, tag, attrs):
        if tag == 'a': self.cur = [dict(attrs).get('href') or '', '']
    def handle_data(self, d):
        if self.cur: self.cur[1] += d
    def handle_endtag(self, tag):
        if tag == 'a' and self.cur: self.out.append(tuple(self.cur)); self.cur = None

def norm(s): return re.sub(r'[\s_\-]+|%20', ' ', s.lower().replace('&amp;', '&').replace('%26', '&'))
def fmt(d): return d.strftime('%d/%m/%Y') if d else '?'

def block(s, name):
    """The text between the braces of `name: { ... }` in quote_docs.js."""
    m = re.search(r'\b%s:\s*\{(.*?)\}' % name, s, re.S)
    if not m: sys.exit('QT_DOCS.%s not found in js/quote_docs.js' % name)
    return m

def read_docs(path):
    s = io.open(path, encoding='utf-8', newline='').read()
    urls = dict(re.findall(r"(\w+):\s*'([^']+)'", block(s, 'factsheetUrl').group(1)))
    m = re.search(r'\bfactsheetLocal:\s*\{(.*?)\}', s, re.S)
    local = dict(re.findall(r"(\w+):\s*'([^']+)'", m.group(1))) if m else {}
    return s, urls, local

def write_urls(path, urls):
    s = io.open(path, encoding='utf-8', newline='').read()
    m = block(s, 'factsheetUrl'); body = m.group(1)
    for fid, u in urls.items():
        body, n = re.subn(r"(\b%s:\s*')[^']*(')" % fid, lambda x: x.group(1) + u + x.group(2), body, count=1)
        if n != 1: print('  %s has no entry in factsheetUrl in %s: add it by hand' % (fid, path))
    io.open(path, 'w', encoding='utf-8', newline='').write(s[:m.start(1)] + body + s[m.end(1):])

def pdf_text(data, pages=2):
    if not pypdf: return ''
    try: return '\n'.join((p.extract_text() or '') for p in pypdf.PdfReader(io.BytesIO(data)).pages[:pages])
    except Exception: return ''

def report_date(text):
    m = re.search(r'(\d\d)/(\d\d)/(\d{4})\s*\|\s*MONTHLY REPORT', text, re.I)
    try: return datetime.date(int(m.group(3)), int(m.group(2)), int(m.group(1))) if m else None
    except ValueError: return None

def volatility(text):
    """(3Y, 5Y) from the 'Key figures' table: 'Volatility (%) 10 8.43 9.06' (10 is a footnote number)."""
    m = re.search(r'Volatility \(%\)\s*(?:\d{1,2}\s+)?(-?\d+\.\d+)\s+(-?\d+\.\d+)', text)
    return (float(m.group(1)), float(m.group(2))) if m else None

def download(url):
    with urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': UA}), timeout=60) as r: data = r.read()
    if not data.startswith(b'%PDF'): raise ValueError('not a PDF')
    return data

def learn_links(page, urls):
    p = Links(); p.feed(io.open(page, encoding='utf-8', errors='replace').read())
    cands = [(urljoin(BASE, h.replace('&amp;', '&')), t.strip()) for h, t in p.out if re.search(r'factsheet|\.pdf', h + t, re.I)]
    if not cands: sys.exit('No factsheet links found: was the page saved after it fully loaded?')
    new, missing = {}, []
    for fid, isin in ISIN.items():
        hits = [u for u, t in cands if isin in u]
        if not hits and fid in WORDS: hits = [u for u, t in cands if all(w in norm(u + ' ' + t) for w in WORDS[fid])]
        if not hits: missing.append(fid); continue
        if urls.get(fid) != hits[0]: print('%-6s link changed' % fid); new[fid] = hits[0]
    return new, missing

def main(page=None):
    parent = os.path.dirname(os.path.dirname(HERE))
    folders = [os.path.join(parent, f) for f in FOLDERS if os.path.isfile(os.path.join(parent, f, 'js', 'quote_docs.js'))]
    _, urls, local = read_docs(os.path.join(folders[0], 'js', 'quote_docs.js'))
    problems = []
    if page:
        new, missing = learn_links(page, urls)
        problems += [(fid, 'no link on the saved page') for fid in missing]
        if new:
            for f in folders: write_urls(os.path.join(f, 'js', 'quote_docs.js'), new)
            urls.update(new); print('Wrote %d changed link(s) into js/quote_docs.js\n' % len(new))
    if not pypdf: print('pypdf not installed: report dates and volatility are not read (pip install pypdf)\n')
    vols = {}
    for fid in ISIN:
        url = urls.get(fid)
        if not url: problems.append((fid, 'no link in QT_DOCS.factsheetUrl')); continue
        try: data = download(url)
        except Exception as e: problems.append((fid, 'link failed: %s (re-learn the links from the saved page)' % e)); continue
        if fid in local:
            lp = os.path.join(folders[0], *local[fid].split('/'))
            if not os.path.isfile(lp): problems.append((fid, 'stored copy %s is missing' % local[fid]))
            elif open(lp, 'rb').read() != data: problems.append((fid, 'stored copy %s differs from the live file: replace it (in every copy of the tool)' % local[fid]))
        text = pdf_text(data); rep = report_date(text)
        if fid in LOOK_THROUGH: vols[fid] = (rep, volatility(text))
        print('%-6s OK  %s' % (fid, fmt(rep) if rep else '(no report date: HSBC yearly edition)' if fid in WORDS else '?'))
    if vols:
        print('\nFUND_FACTSHEET volatility on the factsheets (equity / bond weights: read off page 2 by hand):')
        for fid, (rep, v) in vols.items():
            print('  %-5s %-10s vol3y: %s, vol5y: %s' % (fid, fmt(rep), *(v if v else ('?', '?'))))
    for fid, why in problems: print('CHECK %-6s %s' % (fid, why))

if __name__ == '__main__':
    if len(sys.argv) > 2 or (len(sys.argv) == 2 and sys.argv[1] in ('-h', '--help')): sys.exit(__doc__)
    main(sys.argv[1] if len(sys.argv) == 2 else None)
