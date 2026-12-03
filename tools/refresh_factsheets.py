#!/usr/bin/env python3
"""Monthly refresh of the fund factsheets in docs/factsheets/ and their "as of" dates in js/quote_docs.js.

The Fund Centre page sits behind a bot check, so save it from a browser first:
  1. Open https://www.allianzgloballife.ie/products/fund-centre.html
  2. Ctrl+S -> "Webpage, HTML only" -> save as fund-centre.html
  3. python tools/refresh_factsheets.py path/to/fund-centre.html
It finds each fund's factsheet link and downloads the PDF. The dates in the link are NOT reliable (a link can carry an
old date but point at the new file), so a PDF replaces the one we hold only if its own creation date is later. The
"as of" date is then the month-end before the PDF was created (31/08/2026 for a PDF created 09/09/2026), or the date
in the link if that is later; HSBC ETF factsheets just get the year. The script prints how each date was worked out:
check them against the front of a factsheet. A fund it can't match or download keeps its old file and date and is
listed at the end as CHECK. Updates QuotationTool, QuotationTool-allvest and QuotationTool-lite when present.
The look-through figures in js/fund_data.js (FUND_FACTSHEET) are NOT updated: they are typed in from the DMAS
factsheets and need a manual update (see the note above FUND_FACTSHEET).
"""
import sys, re, io, os, datetime, calendar, urllib.request
from html.parser import HTMLParser
from urllib.parse import urljoin

BASE = 'https://www.allianzgloballife.ie/products/fund-centre.html'
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), 'sri'))
from fund_master import load_funds  # noqa: E402  (ids and ISINs come from js/fund_data.js)
ISIN = {f['id']: f['isin'] for f in load_funds()}
# fallback when a link carries no ISIN (HSBC ETF files): words that must all appear in the link text / file name
WORDS = {'etfe': ['stoxx'], 'etfw': ['world'], 'etfs': ['s&p']}
YEAR_ONLY = ('etfe', 'etfw', 'etfs')  # HSBC ETF factsheets are yearly: "as of" is just the year
UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124 Safari/537.36'
FOLDERS = ('QuotationTool', 'QuotationTool-allvest', 'QuotationTool-lite')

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

def url_date(url):
    """datetime.date from an 8-digit date in the file name (DDMMYYYY or YYYYMMDD), else None. Not reliable on its own."""
    for m in re.finditer(r'(?<!\d)(\d{8})(?!\d)', url.split('?')[0]):
        n = m.group(1)
        d, mo, y = (n[6:], n[4:6], n[:4]) if n.startswith('20') else (n[:2], n[2:4], n[4:])
        try: return datetime.date(int(y), int(mo), int(d))
        except ValueError: pass
    return None

def created(data):
    """When the PDF was created (its /CreationDate, else the XMP CreateDate) as a datetime.date, or None."""
    m = re.search(rb'/CreationDate\s*\(D:(\d{4})(\d\d)(\d\d)', data) or re.search(rb'<xmp:CreateDate>(\d{4})-(\d\d)-(\d\d)', data)
    try: return datetime.date(int(m.group(1)), int(m.group(2)), int(m.group(3))) if m else None
    except ValueError: return None

def month_end_before(d):
    last = d.replace(day=1) - datetime.timedelta(days=1)
    return last

def fmt(d): return d.strftime('%d/%m/%Y')

def download(url):
    with urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': UA}), timeout=60) as r: data = r.read()
    if not data.startswith(b'%PDF'): raise ValueError('not a PDF')
    return data

def set_dates(path, dates):
    s = io.open(path, encoding='utf-8', newline='').read()
    for fid, d in dates.items():
        s, n = re.subn(r"(\b%s: ')[^']*(')" % fid, r"\g<1>%s\g<2>" % d, s, count=1)
        if n != 1: print('  could not update date for', fid, 'in', path)
    io.open(path, 'w', encoding='utf-8', newline='').write(s)

def main(page):
    p = Links(); p.feed(io.open(page, encoding='utf-8', errors='replace').read())
    cands = [(urljoin(BASE, h.replace('&amp;', '&')), t.strip()) for h, t in p.out if re.search(r'factsheet', h + t, re.I)]
    if not cands: sys.exit('No factsheet links found: was the page saved after it fully loaded?')
    root = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); parent = os.path.dirname(root)
    folders = [os.path.join(parent, f) for f in FOLDERS if os.path.isdir(os.path.join(parent, f, 'docs', 'factsheets'))]
    if not folders: sys.exit('No docs/factsheets folder found next to tools/.')
    dates, problems = {}, []
    for fid, isin in ISIN.items():
        hits = [(u, t) for u, t in cands if isin in u]
        if not hits and fid in WORDS: hits = [(u, t) for u, t in cands if all(w in norm(u + ' ' + t) for w in WORDS[fid])]
        if not hits: problems.append((fid, 'no link found on the page')); continue
        url, text = hits[0]
        try: data = download(url)
        except Exception as e: problems.append((fid, 'download failed: %s' % e)); continue
        new = created(data)
        held_path = os.path.join(folders[0], 'docs', 'factsheets', fid + '.pdf')
        held = created(io.open(held_path, 'rb').read()) if os.path.exists(held_path) else None
        if not new:
            problems.append((fid, 'downloaded PDF has no creation date, so not replaced: check by hand')); continue
        if held and new <= held:
            print('%-6s unchanged   (page PDF created %s, we hold %s)' % (fid, fmt(new), fmt(held))); continue
        if fid in YEAR_ONLY: asof, how = str(new.year), 'year of creation date %s' % fmt(new)
        else:
            d = month_end_before(new); u = url_date(url)
            asof_d = max(d, u) if u and u <= new else d
            asof, how = fmt(asof_d), 'month-end before creation date %s%s' % (fmt(new), ', or link date' if asof_d != d else '')
        for f in folders: io.open(os.path.join(f, 'docs', 'factsheets', fid + '.pdf'), 'wb').write(data)
        dates[fid] = asof
        print('%-6s NEW %-10s (%s)' % (fid, asof, how))
    for f in folders: set_dates(os.path.join(f, 'js', 'quote_docs.js'), dates)
    print('\nReplaced %d of %d factsheets in: %s' % (len(dates), len(ISIN), ', '.join(os.path.basename(f) for f in folders)))
    if dates: print('Check the new "as of" dates against the front of each factsheet.')
    for fid, why in problems: print('CHECK %-6s %s' % (fid, why))

if __name__ == '__main__':
    if len(sys.argv) != 2: sys.exit(__doc__)
    main(sys.argv[1])
