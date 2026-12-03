r"""Tidy the Bloomberg fund-price pull into a clean workbook, then rebuild the blended-risk data from it.

Usage:  python tools/sri/refresh_risk_data.py [raw Fundprices.xlsx] [output .xlsx]
        (defaults: c:\Github\Fundprices.xlsx and data/sri/fund_prices.xlsx). It then runs build_risk_data.py, which
        writes js/fund_risk_data.js and data/sri/risk_report.txt. Add --no-build to stop after the workbook.

Reads the raw pull (its 'BBG live' and 'Values' sheets; layout and refresh steps on its 'Key' sheet), never
modifies it, and writes:
  README  - what the file is, how to refresh
  Series  - one row per price series: tool fund id, role (fund / proxy), ISIN, ticker, start, checks
  Prices  - daily prices, one column per series code, blanks where no price
  Overlap - each proxy vs the fund it stands in for, over the weeks both exist

The series are matched to the tool by ISIN (see SERIES below), not by column position,
so columns can be re-ordered or added in the raw pull without breaking anything.
"""
import os
import sys
from datetime import date

import numpy as np
import pandas as pd
from openpyxl import Workbook
from openpyxl.styles import Alignment, Font, PatternFill
from openpyxl.utils import column_index_from_string, get_column_letter

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from fund_master import ROOT, load_funds  # noqa: E402
import build_risk_data  # noqa: E402

RAW_DEFAULT = r'c:\Github\Fundprices.xlsx'
OUT_DEFAULT = os.path.join(ROOT, 'data', 'sri', 'fund_prices.xlsx')

# The funds themselves (ids, ISINs, names) come from js/fund_data.js. Only the proxies are listed here: older share
# classes or listings that extend a fund's history back to 5 years.
# code, tool fund id, role, proxy_for, ISIN, Bloomberg ticker (if pulled by ticker), share class, total-return note
PROXIES = [
    ('cash_a',   'cash',  'proxy', 'cash',  'LU0585535577', None,             'A',            'Total return incl. dividends'),
    ('dm15_wt',  'dm15',  'proxy', 'dm15',  'LU1327551674', None,             'WT',           ''),
    ('dm50_wt',  'dm50',  'proxy', 'dm50',  'LU2462157400', None,             'WT',           ''),
    ('dm50_p',   'dm50',  'proxy', 'dm50_wt', 'LU1706852701', None,           'P',            'Total return incl. dividends'),
    ('dm75_wt',  'dm75',  'proxy', 'dm75',  'LU2093606593', None,             'WT',           ''),
    ('bsri_wt',  'bsri',  'proxy', 'bsri',  'LU2034156138', None,             'WT',           ''),
    # HSBC ETFs: an older share class of the same index fund, pulled in EUR.
    ('etfe_old', 'etfe',  'proxy', 'etfe',  'IE00B4K6B022', 'H50E LN Equity', 'Older class',  'Total return incl. dividends'),
    ('etfw_old', 'etfw',  'proxy', 'etfw',  'IE00B4X9L533', 'HMWO LN Equity', 'USD Dist',     'Price (PX_LAST)'),
    ('etfs_old', 'etfs',  'proxy', 'etfs',  'IE00B5KQNG97', None,             'USD Dist',     'Total return incl. dividends'),
]
FUNDS = load_funds()
SERIES = [(f['id'], f['id'], 'fund', None, f['isin'], None, 'Tool class', '') for f in FUNDS] + PROXIES
TOOL_NAMES = {f['id']: f['name'] for f in FUNDS}
# Everything is measured in EUR, the client's currency. The HSBC series (USD share classes and London listings) must
# be pulled with "Currency=EUR" on their BDH formula; the script warns if one isn't, or if any series is pulled in
# another currency.
CURRENCY = 'EUR'
NEEDS_EUR_OVERRIDE = {'etfe', 'etfw', 'etfs', 'etfe_old', 'etfw_old', 'etfs_old'}
# A proxy is flagged if, over the overlap, weekly tracking error exceeds this (% a year).
TE_LIMIT = 2.0


def clean_id(v):
    return str(v).replace('\xa0', '').strip() if v is not None and v == v else ''


def read_raw(path):
    """The raw workbook holds the live BDH sheet ('BBG live') plus a pasted-values copy ('Values', which keeps
    working off a Bloomberg terminal). Sheets are found by content, not name. Read every price sheet, use the one
    with the most prices, and warn if the copies disagree (i.e. Values wasn't re-pasted after a refresh)."""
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


def _to_date(v):
    """A date cell, either a real date or an Excel serial number (what a pasted cell without date format holds)."""
    if isinstance(v, (int, float)) and not isinstance(v, bool) and 20000 < v < 80000:
        return pd.Timestamp('1899-12-30') + pd.Timedelta(days=int(v))
    t = pd.to_datetime(v, errors='coerce') if not isinstance(v, (int, float)) else pd.NaT
    return None if pd.isna(t) else t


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
        alt = [clean_id(v) for v in df.iloc[2, 2:]]
        role = [str(v) if v == v else '' for v in df.iloc[3, 2:]]
        data = df.iloc[4:, 1:2 + len(ids)].copy()
        data.columns = ['date'] + list(range(len(ids)))
        data['date'] = data['date'].map(_to_date)                # pasted rows can lose the date format (serials)
        data = data[data['date'].notna()]
        data['date'] = pd.to_datetime(data['date'])
        data = data.set_index('date').apply(pd.to_numeric, errors='coerce')
        # Columns marked "Reference" in row 4 (kept in the pull for checks) are skipped. Otherwise the first column
        # for an ISIN/ticker wins, so an extra test column can't replace the EUR series.
        cols, dupes = {}, []
        for j, (i, a, r) in enumerate(zip(ids, alt, role)):
            if not i or r.strip().lower().startswith('reference'):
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
    i.e. the security's own quote currency), and the BDH field it asks for (PX_LAST = price,
    TOT_RETURN_INDEX_GROSS_DVDS = total return). Returns (currency, field) dicts keyed by ISIN/ticker like the price
    columns; first column wins."""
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
        out, fields = {}, {}
        for f in rows[4]:
            f = getattr(f, 'text', f)
            if not isinstance(f, str) or 'BDH' not in f.upper():
                continue
            # The formula names its security cell (row 2). Use that column, not the formula's own: a formula with
            # "Dts=S" sits in the date column B and spills its prices into C.
            ref = re.search(r'BDH\(\s*\$?([A-Z]{1,3})\$?2\b', f, re.I)
            if not ref:
                continue
            j = column_index_from_string(ref.group(1).upper()) - 1
            i = ids[j] if j < len(ids) else ''
            if not i:
                continue
            m = re.search(r'Currency=([A-Z]{3})', f, re.I)
            fld = re.search(r'BDH\([^,]*,\s*"([^"]+)"', f, re.I)
            alt = clean_id(rows[2][j]) if j < len(rows[2]) else ''
            for k in (i, alt):
                if k and k not in out:
                    out[k] = m.group(1).upper() if m else None
                    fields[k] = fld.group(1).upper() if fld else ''
        if out:
            return out, fields
    return {}, {}


def main(src, out):
    sheet, raw = read_raw(src)
    pulled, pulled_field = pulled_currency(src)
    pulled_as, field_of = {}, {}
    for code, _, _, _, isin, ticker, _, _ in SERIES:
        key = ticker if ticker and ticker in pulled else isin
        if key not in pulled:
            pulled_as[code] = 'not found'
            continue
        got = pulled[key]
        field_of[code] = pulled_field.get(key, '')
        pulled_as[code] = got or 'quote ccy'
        # No override is only safe for a series quoted in EUR (the Allianz classes, the Euro Stoxx ETF).
        if got not in (None, CURRENCY) or (got is None and code in NEEDS_EUR_OVERRIDE):
            print(f'WARNING: {code} ({key}) is pulled as {got or "its quote currency"} but should be {CURRENCY} '
                  f'- set "Currency={CURRENCY}" on its BDH formula.')
    prices = pd.DataFrame(index=raw.index)
    for code, _, _, _, isin, ticker, _, _ in SERIES:
        key = ticker if ticker and ticker in raw else isin
        if key not in raw:
            raise SystemExit(f'Series {code} ({isin}) not found in {src}')
        prices[code] = raw[key]
    prices = prices.dropna(how='all')
    prices = prices[prices.index.dayofweek < 5]
    end = prices.index.max()

    weekly = build_risk_data.weekly_returns(prices)
    w5 = weekly[weekly.index > end - pd.DateOffset(years=5)]

    rows = []
    for code, tool_id, role, proxy_for, isin, ticker, cls, tr in SERIES:
        s = prices[code].dropna()
        start = s.index.min()
        stale = int((s.diff() == 0).astype(int).groupby((s.diff() != 0).cumsum()).sum().max())
        gaps = int(prices[code][start:].isna().sum())
        rows.append(dict(code=code, tool_id=tool_id, fund=TOOL_NAMES[tool_id], role=role, proxy_for=proxy_for or '',
                         share_class=cls, currency=CURRENCY, pulled_as=pulled_as.get(code, ''), field=field_of.get(code, ''), isin=isin, ticker=ticker or '',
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
        ('Fund prices for the blended-portfolio ESMA risk rating', True),
        ('', False),
        (f'Source: {src} (sheet {sheet}). The raw file is never modified. It holds the live BDH sheet and a', False),
        ('        pasted-values copy; the script reads both, uses the fuller one and warns if they differ.', False),
        (f'Built: {date.today().isoformat()}   Prices to: {end.date().isoformat()}', False),
        ('', False),
        ('Series - one row per price series. role = fund (the share class the tool quotes) or proxy', False),
        ('         (an older share class of the same fund, used to extend the history back to 5 years).', False),
        ('         proxy_for = the series it extends; dm50_p extends dm50_wt, which extends dm50.', False),
        ('         vol5y = annualised vol of weekly simple returns over the last 5 years of that series alone.', False),
        ('         currency = EUR for every series (the client\'s currency). The HSBC series are pulled with', False),
        ('         "Currency=EUR".', False),
        ('         pulled_as = the BDH "Currency=" override actually used (quote ccy = none). The script warns if', False),
        ('         it does not match currency.', False),
        ('         field = the BDH field pulled (PX_LAST = price; TOT_RETURN_INDEX_GROSS_DVDS = total return). The', False),
        ('         risk build warns about any series it cannot confirm is total return.', False),
        ('Prices - daily prices, weekdays only, blank where Bloomberg had no price (#N/A).', False),
        ('Overlap - proxy vs the series it stands in for, over the weeks both exist. Tracking error above', False),
        (f'          {TE_LIMIT}% a year is flagged: the proxy does not move like the fund.', False),
        ('', False),
        ('Refresh: update the BDH pull in the raw workbook, save, then run', False),
        ('  python tools/sri/refresh_risk_data.py', False),
        ('  (rebuilds this file, js/fund_risk_data.js and risk_report.txt; see tools/sri/README.md).', False),
        ('New fund: add it to js/fund_data.js and a BDH column for its ISIN. New proxy: add a row to PROXIES.', False),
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
    args = [a for a in sys.argv[1:] if not a.startswith('--')]
    if len(args) > 2 or any(a in ('-h', '--help') for a in sys.argv[1:]):
        raise SystemExit(__doc__)
    src = args[0] if args else RAW_DEFAULT
    out = args[1] if len(args) > 1 else OUT_DEFAULT
    if not os.path.exists(src):
        raise SystemExit(f'Raw price file not found: {src} (is the T: drive mapped?)')
    main(src, out)
    if '--no-build' not in sys.argv:
        print()
        build_risk_data.main(out, os.path.join(ROOT, 'js', 'fund_risk_data.js'))
