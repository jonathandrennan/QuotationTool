"""Tidy the Bloomberg fund-price pull into a clean workbook for the blended-SRI build.

Usage:  python tidy_fund_prices.py <raw Fundprices.xlsx> <output .xlsx>

Reads the BDH sheet (cached values) of the raw pull, never modifies it, and writes:
  README  - what the file is, how to refresh
  Series  - one row per price series: tool fund id, role (fund / proxy), ISIN, ticker, start, checks
  Prices  - daily prices, one column per series code, blanks where no price
  Overlap - each proxy vs the fund it stands in for, over the weeks both exist

The series are matched to the tool by ISIN (see SERIES below), not by column position,
so columns can be re-ordered or added in the raw pull without breaking anything.
"""
import sys
from datetime import date

import numpy as np
import pandas as pd
from openpyxl import Workbook
from openpyxl.styles import Alignment, Font, PatternFill
from openpyxl.utils import get_column_letter

# code, tool fund id, role, proxy_for, ISIN, Bloomberg ticker (if pulled by ticker), share class, total-return note
SERIES = [
    ('cash',     'cash',  'fund',  None,    'LU2575878199', None,             'Tool class',   ''),
    ('afisd',    'afisd', 'fund',  None,    'LU1328247389', None,             'Tool class',   ''),
    ('afie',     'afie',  'fund',  None,    'LU2190101332', None,             'Tool class',   ''),
    ('ss30',     'ss30',  'fund',  None,    'LU1901058732', None,             'Tool class',   ''),
    ('ss50',     'ss50',  'fund',  None,    'LU1462180164', None,             'Tool class',   ''),
    ('ss75',     'ss75',  'fund',  None,    'LU1462191526', None,             'Tool class',   ''),
    ('dm15',     'dm15',  'fund',  None,    'LU3068734238', None,             'WT3',          ''),
    ('dm50',     'dm50',  'fund',  None,    'LU3068734667', None,             'WT3',          ''),
    ('dm75',     'dm75',  'fund',  None,    'LU3068734824', None,             'WT3',          ''),
    ('bsri',     'bsri',  'fund',  None,    'LU2437558831', None,             'Tool class',   ''),
    ('etfe',     'etfe',  'fund',  None,    'IE000MWUQBJ0', None,             'Tool class',   ''),
    ('etfw',     'etfw',  'fund',  None,    'IE000UQND7H4', None,             'Tool class',   ''),
    ('etfs',     'etfs',  'fund',  None,    'IE000JZ473P7', None,             'Tool class',   ''),
    ('cash_a',   'cash',  'proxy', 'cash',  'LU0585535577', None,             'A',            'Total return incl. dividends'),
    ('dm15_wt',  'dm15',  'proxy', 'dm15',  'LU1327551674', None,             'WT',           ''),
    ('dm50_wt',  'dm50',  'proxy', 'dm50',  'LU2462157400', None,             'WT',           ''),
    ('dm50_p',   'dm50',  'proxy', 'dm50_wt', 'LU1706852701', None,           'P',            'Total return incl. dividends'),
    ('dm75_wt',  'dm75',  'proxy', 'dm75',  'LU2093606593', None,             'WT',           ''),
    ('bsri_wt',  'bsri',  'proxy', 'bsri',  'LU2034156138', None,             'WT',           ''),
    ('etfe_old', 'etfe',  'proxy', 'etfe',  'IE00B4K6B022', 'H50E LN Equity', 'Older listing', 'Total return incl. dividends'),
    ('etfw_old', 'etfw',  'proxy', 'etfw',  'IE00B4X9L533', 'HMWO LN Equity', 'USD Dist',     'Total return incl. dividends'),
    ('etfs_old', 'etfs',  'proxy', 'etfs',  'IE00B5KQNG97', None,             'USD Dist',     'Total return incl. dividends'),
]
# Currency each series is pulled in: the share-class currency of the fund the tool quotes (SRRI convention,
# and the basis of the published ratings). The HSBC MSCI World / S&P 500 classes are USD, so they and their
# proxies stay in USD (the proxies are pulled with "Currency=USD"); everything else is EUR.
CCY = {'etfw': 'USD', 'etfs': 'USD', 'etfw_old': 'USD', 'etfs_old': 'USD'}
TOOL_NAMES = {
    'cash': 'Allianz Euro Cash', 'afisd': 'Allianz Advanced Fixed Income Short Duration',
    'afie': 'Allianz Advanced Fixed Income Euro', 'ss30': 'Allianz Strategy Select 30',
    'ss50': 'Allianz Strategy Select 50', 'ss75': 'Allianz Strategy Select 75',
    'dm15': 'Allianz Dynamic Multi Asset Strategy SRI 15', 'dm50': 'Allianz Dynamic Multi Asset Strategy SRI 50',
    'dm75': 'Allianz Dynamic Multi Asset Strategy SRI 75', 'bsri': 'Allianz Best Styles Global Equity SRI',
    'etfe': 'HSBC Euro Stoxx 50 UCITS ETF', 'etfw': 'HSBC MSCI World UCITS ETF', 'etfs': 'HSBC S&P 500 UCITS ETF',
}
# Published ESMA rating (prsa_data.js, Aug 2026 brochure p.31) - for the 5y-vol sanity check only.
PUBLISHED_ESMA = {'cash': 1, 'afisd': 2, 'afie': 3, 'ss30': 4, 'dm15': 4, 'ss50': 4, 'ss75': 5,
                  'dm50': 4, 'dm75': 5, 'bsri': 5, 'etfe': 6, 'etfw': 6, 'etfs': 6}
SRRI_BANDS = [0.5, 2, 5, 10, 15, 25]          # % annualised vol upper limits for classes 1-6
# A proxy is flagged if, over the overlap, weekly tracking error exceeds this (% a year).
TE_LIMIT = 2.0


def clean_id(v):
    return str(v).replace('\xa0', '').strip() if v is not None and v == v else ''


def srri_class(vol_pct):
    for i, b in enumerate(SRRI_BANDS):
        if vol_pct < b:
            return i + 1
    return 7


def read_raw(path):
    """The raw workbook holds the live BDH sheet plus a pasted-values copy (which keeps working
    off a Bloomberg terminal). Read every price sheet, use the one with the most prices, and warn
    if the copies disagree (i.e. the values copy wasn't re-pasted after a refresh)."""
    found = list(_price_sheets(path))
    if not found:
        raise SystemExit('No price sheet found (looked for the Euro Cash ISIN in row 2).')
    found.sort(key=lambda t: t[1].count().sum(), reverse=True)
    sheet, best = found[0]
    for other, df in found[1:]:
        cols = [c for c in best.columns.intersection(df.columns).unique()
                if not best[c].round(6).equals(df[c].reindex(best.index).round(6))]
        if cols:
            print(f'WARNING: {sheet} and {other} differ for {sorted(set(cols))} - using {sheet} '
                  f'(more prices). Re-paste the values sheet after a Bloomberg refresh.')
    return sheet, best


def _price_sheets(path):
    """Yield (sheet name, prices by date with columns keyed by ISIN and ticker) for each price sheet."""
    xl = pd.ExcelFile(path)
    for sh in xl.sheet_names:
        df = xl.parse(sh, header=None)
        if df.shape[1] < 5 or df.shape[0] < 10:
            continue
        ids = [clean_id(v) for v in df.iloc[1, 2:]]
        if 'LU2575878199' not in ids:
            continue
        alt = [clean_id(v) for v in df.iloc[2, 2:]] if df.shape[0] > 2 else [''] * len(ids)
        data = df.iloc[4:, 1:2 + len(ids)].copy()
        data.columns = ['date'] + list(range(len(ids)))
        data = data[pd.to_datetime(data['date'], errors='coerce').notna()]
        data['date'] = pd.to_datetime(data['date'])
        data = data.set_index('date').apply(pd.to_numeric, errors='coerce')
        # The first column for an ISIN/ticker wins; later repeats (e.g. the same ETF pulled again in
        # USD for a currency check) are ignored, so extra test columns can't replace the EUR series.
        cols, dupes = {}, []
        for j, (i, a) in enumerate(zip(ids, alt)):
            if not i:
                continue
            isin = a if a.startswith(('IE', 'LU')) else i       # ticker columns carry the ISIN in row 3
            if isin in cols or i in cols:
                dupes.append(f'{get_column_letter(j + 3)} ({i})')
                continue
            cols[isin] = data[j]
            cols[i] = data[j]                                   # also reachable by ticker
        if dupes:
            print(f'Note: {sh} repeats an ISIN/ticker in column(s) {", ".join(dupes)} - using the first occurrence.')
        yield sh, pd.DataFrame(cols)


def pulled_currency(path):
    """Currency each BDH column was pulled in, read from its "Currency=XXX" override (None = no override,
    i.e. the security's own quote currency). Keyed by ISIN/ticker like the price columns; first column wins."""
    import openpyxl
    import re
    wb = openpyxl.load_workbook(path, read_only=True)
    for ws in wb.worksheets:
        rows = list(ws.iter_rows(min_row=1, max_row=5, values_only=True))
        if len(rows) < 5:
            continue
        ids = [clean_id(v) for v in rows[1]]
        if 'LU2575878199' not in ids:
            continue
        out = {}
        for j, i in enumerate(ids):
            f = rows[4][j] if j < len(rows[4]) else None
            f = getattr(f, 'text', f)
            if not i or not isinstance(f, str) or 'BDH' not in f.upper():
                continue
            m = re.search(r'Currency=([A-Z]{3})', f, re.I)
            alt = clean_id(rows[2][j]) if j < len(rows[2]) else ''
            for k in (i, alt):
                if k and k not in out:
                    out[k] = m.group(1).upper() if m else None
        if out:
            return out
    return {}


def main(src, out):
    sheet, raw = read_raw(src)
    pulled = pulled_currency(src)
    pulled_as = {}
    for code, _, _, _, isin, ticker, _, _ in SERIES:
        want = CCY.get(code, 'EUR')
        key = ticker if ticker and ticker in pulled else isin
        if key not in pulled:
            pulled_as[code] = 'not found'
            continue
        got = pulled[key]
        pulled_as[code] = got or 'quote ccy'
        # No override is only safe for a series quoted in the wanted currency: the Allianz classes and the
        # tool's ETF classes are; the London-listed proxies (GBp / mixed) are not, so they must carry one.
        if got is None and code.endswith('_old') and want != 'EUR' or got not in (None, want):
            print(f'WARNING: {code} ({key}) is pulled as {got or "its quote currency"} but should be {want} '
                  f'- fix the BDH "Currency=" override.')
    prices = pd.DataFrame(index=raw.index)
    for code, _, _, _, isin, ticker, _, _ in SERIES:
        key = ticker if ticker and ticker in raw else isin
        if key not in raw:
            raise SystemExit(f'Series {code} ({isin}) not found in {src}')
        prices[code] = raw[key]
    prices = prices.dropna(how='all')
    prices = prices[prices.index.dayofweek < 5]
    end = prices.index.max()

    weekly = np.log(prices.resample('W-FRI').last()).diff()
    w5 = weekly[weekly.index > end - pd.DateOffset(years=5)]

    rows = []
    for code, tool_id, role, proxy_for, isin, ticker, cls, tr in SERIES:
        s = prices[code].dropna()
        start = s.index.min()
        stale = int((s.diff() == 0).astype(int).groupby((s.diff() != 0).cumsum()).sum().max())
        gaps = int(prices[code][start:].isna().sum())
        rows.append(dict(code=code, tool_id=tool_id, fund=TOOL_NAMES[tool_id], role=role, proxy_for=proxy_for or '',
                         share_class=cls, currency=CCY.get(code, 'EUR'), pulled_as=pulled_as.get(code, ''), isin=isin, ticker=ticker or '',
                         basis=tr, start=start.date(),
                         end=s.index.max().date(), years=round((end - start).days / 365.25, 1), obs=len(s),
                         gaps=gaps, max_stale_days=stale,
                         vol5y=round(w5[code].std() * np.sqrt(52) * 100, 2) if w5[code].count() > 20 else None))
    series = pd.DataFrame(rows)

    over = []
    for code, _, role, proxy_for, *_ in SERIES:
        if role != 'proxy':
            continue
        x = weekly[[proxy_for, code]].dropna()
        te = (x[proxy_for] - x[code]).std() * np.sqrt(52) * 100
        over.append(dict(proxy=code, stands_in_for=proxy_for, overlap_from=x.index.min().date(), weeks=len(x),
                         corr=round(x.corr().iloc[0, 1], 4),
                         vol_target=round(x[proxy_for].std() * np.sqrt(52) * 100, 2),
                         vol_proxy=round(x[code].std() * np.sqrt(52) * 100, 2),
                         tracking_err=round(te, 2), status='OK' if te <= TE_LIMIT else 'CHECK - currency/basis mismatch?'))
    overlap = pd.DataFrame(over)

    write(out, src, sheet, end, prices, series, overlap)
    print(series.to_string(index=False))
    print()
    print(overlap.to_string(index=False))


HEAD = Font(bold=True, color='FFFFFF')
HEAD_FILL = PatternFill('solid', fgColor='003781')
WARN_FILL = PatternFill('solid', fgColor='FDE2E1')


def put_table(ws, df, widths=None):
    ws.append(list(df.columns))
    for c in ws[1]:
        c.font, c.fill = HEAD, HEAD_FILL
    for r in df.itertuples(index=False):
        ws.append([None if (isinstance(v, float) and np.isnan(v)) else v for v in r])
    ws.freeze_panes = 'B2'
    for i, col in enumerate(df.columns, 1):
        w = (widths or {}).get(col) or min(max(len(str(col)), *(len(str(v)) for v in df[col])) + 2, 48)
        ws.column_dimensions[get_column_letter(i)].width = w


def write(out, src, sheet, end, prices, series, overlap):
    wb = Workbook()
    ws = wb.active
    ws.title = 'README'
    lines = [
        ('Fund prices for the blended-portfolio SRI', True),
        ('', False),
        (f'Source: {src} (sheet {sheet}). The raw file is never modified. It holds the live BDH sheet and a', False),
        ('        pasted-values copy; the script reads both, uses the fuller one and warns if they differ.', False),
        (f'Built: {date.today().isoformat()}   Prices to: {end.date().isoformat()}', False),
        ('', False),
        ('Series - one row per price series. role = fund (the share class the tool quotes) or proxy', False),
        ('         (an older share class/listing used to extend the history back to 5 years).', False),
        ('         proxy_for = the series it extends; dm50_p extends dm50_wt, which extends dm50.', False),
        ('         vol5y = annualised vol of weekly log returns over the last 5 years of that series alone.', False),
        ('         currency = share-class currency of the fund the tool quotes (SRRI convention): USD for the', False),
        ('         HSBC MSCI World / S&P 500 classes and their proxies, EUR for everything else.', False),
        ('         pulled_as = the BDH "Currency=" override actually used (quote ccy = none). The script warns if', False),
        ('         it does not match currency.', False),
        ('Prices - daily prices, weekdays only, blank where Bloomberg had no price (#N/A).', False),
        ('Overlap - proxy vs the series it stands in for, over the weeks both exist. Tracking error above', False),
        (f'          {TE_LIMIT}% a year is flagged: it means the proxy does not move like the fund.', False),
        ('', False),
        ('Refresh: update the BDH pull in the raw workbook, save, then run', False),
        ('  python tools/sri/tidy_fund_prices.py "<raw Fundprices.xlsx>" data/sri/fund_prices.xlsx', False),
        ('New series: add a row to SERIES in the script (matched by ISIN, so column order does not matter).', False),
    ]
    for t, b in lines:
        ws.append([t])
        if b:
            ws.cell(ws.max_row, 1).font = Font(bold=True, size=14)
    ws.column_dimensions['A'].width = 110

    ws = wb.create_sheet('Series')
    put_table(ws, series)
    ws = wb.create_sheet('Overlap')
    put_table(ws, overlap)
    for row in ws.iter_rows(min_row=2):
        if str(row[-1].value).startswith('CHECK'):
            for c in row:
                c.fill = WARN_FILL

    ws = wb.create_sheet('Prices')
    p = prices.reset_index().rename(columns={'index': 'date'})
    p['date'] = p['date'].dt.date
    put_table(ws, p.round(6), widths={c: 10 for c in p.columns} | {'date': 12})
    for c in ws['A'][1:]:
        c.number_format = 'dd/mm/yyyy'
    wb.save(out)
    print(f'Wrote {out}')


if __name__ == '__main__':
    if len(sys.argv) != 3:
        raise SystemExit(__doc__)
    main(sys.argv[1], sys.argv[2])
