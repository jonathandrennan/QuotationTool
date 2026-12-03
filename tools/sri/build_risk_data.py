"""Build js/fund_risk_data.js (weekly returns + volatilities for the blended ESMA risk rating) and the check report.

Usage: python tools/sri/build_risk_data.py [data/sri/fund_prices.xlsx] [js/fund_risk_data.js]
(refresh_risk_data.py runs this automatically after it rebuilds the workbook.)

Method: SRRI, blended weekly return series ("Route A"; see tools/sri/README.md). The step numbers match
js/fund_blend.js, which does Steps 2-5 for a client's mix in the browser:
  Step 1  weekly simple returns r(i,t) = P(i,t) / P(i,t-1) - 1 (never log returns), Friday close in EUR (the last
          trading day of the week when Friday is a holiday), last 260 weeks. Each fund's own returns are used where
          they exist; earlier weeks come from its proxy chain (Series sheet: proxy_for), so every fund has 260.
  Step 2  r(p,t) = sum_i w(i) * r(i,t), weights constant in every week      (blend_returns)
  Step 3  s = sample stdev (n-1) of the 260 r(p,t)                           (blend_sigma)
  Step 4  sigma_p = s * sqrt(52)                                             (blend_sigma)
  Step 5  class from the unrounded sigma_p                                   (srri_class)
A fund's own vol is Steps 2-4 with w = 1. No covariance matrix is built: the weekly returns themselves are written
to fund_risk_data.js. Data problems stop the build with an ERROR; nothing is forward-filled or patched.

The funds and their published ratings come from js/fund_data.js. The report (printed, and saved as
data/sri/risk_report.txt) compares each fund's measured class with its published rating at each of the last
few month-ends, so a fund that has sat outside its published band for 4 months (the SRRI migration rule) shows up.
"""
import json
import os
import sys
from datetime import date

import numpy as np
import pandas as pd

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from fund_master import ROOT, load_funds  # noqa: E402

WEEKS = 260
BANDS = [0.5, 2, 5, 10, 15, 25]     # SRRI class upper bounds (vol %), classes 1-6; class 7 is >= the last
CURRENCY = 'EUR'
HISTORY_MONTHS = 6                  # month-ends shown in the report
MIGRATION_MONTHS = 4                # SRRI: a class changes after 4 months outside its band
STALE_DAYS = 10                     # a fund whose last real price is older than this (vs the data date) is an error
OLD_DATA_DAYS = 45                  # warn when the price data itself is older than this
# Published rating is for a USD share class, but the tool measures in EUR: the gap is expected. The published rating
# is used only when the fund is held alone at 100%.
USD_RATED = {'etfw', 'etfs'}
WEIGHT_TOL = 1e-9                   # a blend's weights must sum to 1 within this


def srri_class(vol_pct):
    """Step 5: SRRI class from the UNROUNDED annualised vol (%). Lower bounds inclusive: 15.000% -> 6."""
    for i, b in enumerate(BANDS):
        if vol_pct < b:
            return i + 1
    return 7


def weekly_prices(px):
    """Step 1 prices: each series' last real price in each Mon-Fri week ending on a Friday (the Friday close, or the
    last trading day of that week when Friday is a holiday). No forward-filling: a week with no price stays blank
    (check_gaps then stops the build). The last week is dropped if the data ends before its Friday."""
    wk = px.resample('W-FRI').last()           # last non-blank price within each week; never carried across weeks
    return wk[wk.index <= px.index.max()]


def weekly_returns(px):
    """Step 1: weekly simple returns r(i,t) = P(i,t) / P(i,t-1) - 1. Not log returns."""
    wk = weekly_prices(px)
    return (wk / wk.shift(1) - 1).iloc[1:]


def check_gaps(wk, codes, start):
    """No series may skip a week between its first price on or after `start` and its last price. Returns error lines
    listing every gap (nothing is filled in)."""
    errs = []
    for c in codes:
        s = wk.loc[wk.index >= start, c]
        if s.notna().any():
            s = s.loc[s.first_valid_index():s.last_valid_index()]
            gaps = s.index[s.isna()]
            if len(gaps):
                errs.append(f'{c}: no price in {len(gaps)} week(s) ending ' + ', '.join(d.strftime('%Y-%m-%d') for d in gaps)
                            + ' - fix the Bloomberg pull (weeks are never forward-filled)')
    return errs


def check_window(R, weeks=WEEKS):
    """After proxy splicing: every fund has exactly `weeks` returns on the same consecutive weekly (Friday) dates, and
    no exact-zero weekly return (a price carried over by the pull's Fill=P, not a real price). Returns error lines."""
    errs = []
    if len(R) != weeks:
        errs.append(f'the window has {len(R)} weeks, not {weeks}')
    step = R.index.to_series().diff().dropna()
    bad_step = step.index[step != pd.Timedelta(days=7)]
    if len(bad_step) or (R.index.dayofweek != 4).any():
        errs.append('the weekly dates are not consecutive Fridays (breaks before ' + ', '.join(d.strftime('%Y-%m-%d') for d in bad_step) + ')')
    for f in R.columns:
        n = int(R[f].notna().sum())
        if n != weeks:
            miss = R.index[R[f].isna()]
            errs.append(f'{f}: {n} weekly returns after proxy splicing, not {weeks} (missing weeks ending '
                        + ', '.join(d.strftime('%Y-%m-%d') for d in miss[:12]) + (' ...' if len(miss) > 12 else '')
                        + ') - add a proxy with a longer history')
        zero = R.index[R[f] == 0]
        if len(zero):
            errs.append(f'{f}: exact-zero weekly return in week(s) ending ' + ', '.join(d.strftime('%Y-%m-%d') for d in zero)
                        + ' - price probably carried forward by the pull (Fill=P)')
    return errs


def check_weights(w, tol=WEIGHT_TOL):
    """A blend's weights must sum to 1 within tol. Raises ValueError; never rescales."""
    tot = float(sum(w.values()) if isinstance(w, dict) else np.sum(w))
    if abs(tot - 1) > tol:
        raise ValueError(f'blend weights sum to {tot!r}, not 1 (tolerance {tol})')


def blend_returns(R, w):
    """Step 2: r(p,t) = sum_i w(i) * r(i,t). R = weekly returns (weeks x funds), w = {fund: weight}. The same weights
    are used in every week (equivalent to weekly rebalancing); there is no separate correlation adjustment."""
    check_weights(w)
    ids = list(w)
    return pd.Series(R[ids].values @ np.array([w[f] for f in ids], dtype=float), index=R.index)


def blend_sigma(rp):
    """Steps 3-4 on the weekly blended returns. Returns sigma_p in %."""
    s = float(np.std(np.asarray(rp, dtype=float), ddof=1))      # Step 3: s = sample stdev (n-1 denominator)
    return s * np.sqrt(52) * 100                                  # Step 4: sigma_p = s * sqrt(52)


def chains(ser, fund_ids):
    """fund -> [fund series, proxy, proxy of proxy, ...] from the Series sheet's proxy_for column."""
    proxy_of = {r.proxy_for: code for code, r in ser.iterrows() if r.role == 'proxy' and isinstance(r.proxy_for, str) and r.proxy_for}
    out = {}
    for f in fund_ids:
        c = [f]
        while c[-1] in proxy_of:
            c.append(proxy_of[c[-1]])
        out[f] = c
    return out


def splice(lr, chain):
    """The fund's returns, earlier weeks filled from each proxy in turn. Returns (series, segments used)."""
    s = pd.Series(np.nan, index=lr.index)
    for c in chain:
        s = s.fillna(lr[c])
    return s


def segments(lr, chain, window):
    s, seg = pd.Series(np.nan, index=window), []
    for c in chain:
        got = lr[c].reindex(window).where(s.isna()).dropna()
        if len(got):
            seg.append({'series': c, 'from': got.index.min().strftime('%Y-%m-%d'), 'to': got.index.max().strftime('%Y-%m-%d'), 'weeks': int(len(got))})
        s = s.fillna(lr[c].reindex(window))
    return seg


def main(src, dst, report_path=None):
    funds = load_funds()
    ids = [f['id'] for f in funds]
    pub = {f['id']: f['esma'] for f in funds}
    px = pd.read_excel(src, sheet_name='Prices').set_index('date').sort_index()
    px.index = pd.to_datetime(px.index)
    ser = pd.read_excel(src, sheet_name='Series').set_index('code')
    errors, warns = [], []

    # The workbook must hold every fund in fund_data.js, under the same ISIN
    for f in funds:
        if f['id'] not in ser.index or f['id'] not in px.columns:
            errors.append(f"{f['id']}: in fund_data.js but has no price series - add it to refresh_risk_data.py and the Bloomberg pull")
        elif ser.loc[f['id'], 'isin'] != f['isin']:
            errors.append(f"{f['id']}: ISIN {ser.loc[f['id'], 'isin']} in the price workbook but {f['isin']} in fund_data.js")
    if errors:
        sys.exit('\n'.join('ERROR ' + e for e in errors))
    for code, r in ser.iterrows():
        if r.get('pulled_as') not in ('EUR', 'quote ccy', 'not found'):
            warns.append(f'{code}: pulled as {r.pulled_as}, not EUR - set "Currency=EUR" on its BDH formula')

    lr = weekly_returns(px)                    # Step 1: simple returns
    as_of_px = px.index.max()
    for f in ids:
        last = px[f].last_valid_index()
        if (as_of_px - last).days > STALE_DAYS:
            errors.append(f'{f}: last price {last.date()} but the data runs to {as_of_px.date()} - check the Bloomberg pull')
    if (pd.Timestamp(date.today()) - as_of_px).days > OLD_DATA_DAYS:
        warns.append(f'price data ends {as_of_px.date()}, more than {OLD_DATA_DAYS} days ago - refresh the Bloomberg pull')

    ch = chains(ser, ids)
    full = pd.DataFrame({f: splice(lr, ch[f]) for f in ids})
    R = full.iloc[-WEEKS:]
    used = sorted({c for f in ids for c in ch[f]})
    # From the week before the first return, so the price that week's return starts from is checked too
    errors += check_gaps(weekly_prices(px), used, R.index.min() - pd.Timedelta(days=7))
    errors += check_window(R)
    if errors:
        sys.exit('\n'.join('ERROR ' + e for e in errors))
    warns += total_return_warnings(ser, used)

    # A fund's own vol: Steps 2-4 with w = 1 (sample stdev x sqrt(52)); its class is Step 5
    vol = [blend_sigma(blend_returns(R, {f: 1.0})) for f in ids]
    measured = {f: srri_class(v) for f, v in zip(ids, vol)}

    # Class at recent month-ends, for the migration check
    hist_dates, hist = [], {f: [] for f in ids}
    for m in pd.date_range(end=R.index.max(), periods=HISTORY_MONTHS + 1, freq='ME')[-HISTORY_MONTHS:]:
        w = full[full.index <= m].iloc[-WEEKS:]
        if len(w) < WEEKS or w.isna().any().any():
            continue
        hist_dates.append(w.index.max())
        for f in ids:
            hist[f].append(w[f].std() * np.sqrt(52) * 100)

    out = {
        'asOf': R.index.max().strftime('%Y-%m-%d'), 'from': R.index.min().strftime('%Y-%m-%d'), 'weeks': WEEKS,
        'currency': CURRENCY, 'bands': BANDS, 'ids': ids,
        'vol': {f: round(float(v), 3) for f, v in zip(ids, vol)},
        'cls': measured,
        'proxies': {f: segments(lr, ch[f], R.index) for f in ids},
        'dates': [d.strftime('%Y-%m-%d') for d in R.index],
    }
    write_js(dst, out, R[ids])
    report = make_report(out, pub, hist_dates, hist, warns, src)
    print(report)
    report_path = report_path or os.path.join(os.path.dirname(os.path.abspath(src)), 'risk_report.txt')
    with open(report_path, 'w', encoding='utf-8') as fh:
        fh.write(report + '\n')
    print(f'Wrote {dst} and {report_path}')


def total_return_warnings(ser, codes):
    """Flag every series used in the window that is not known to be total return (dividends included), from the BDH
    field the pull asks for (Series sheet: field, written by refresh_risk_data.py). PX_LAST is a price: it is total
    return only for an accumulating share class, which is not confirmed here. Warnings, not errors (agreed 02/12/2026)."""
    out, px_last = [], []
    for c in codes:
        r = ser.loc[c]
        field = str(r['field']).strip().upper() if 'field' in ser.columns and r['field'] == r['field'] else ''
        if field.startswith('TOT_RETURN'):
            continue
        cls = str(r.get('share_class', ''))
        if not field:
            out.append(f'{c}: BDH field not known - cannot confirm it is total return (rebuild with refresh_risk_data.py)')
        elif 'DIST' in cls.upper():
            out.append(f'{c} ({r.get("ticker") or r.get("isin")}, {cls}): pulled as {field}, a PRICE series of a distributing '
                       'class - its returns exclude dividends. Pull TOT_RETURN_INDEX_GROSS_DVDS instead')
        else:
            px_last.append(c)
    if px_last:
        out.append(f'pulled as PX_LAST (price): total return only if the class accumulates, not confirmed: {", ".join(px_last)}')
    return out


def write_js(dst, out, R):
    """R = the 260 Step 1 weekly returns (weeks x funds, in `ids` order). fund_blend.js does Steps 2-5 on them."""
    body = json.dumps(out, indent=1, ensure_ascii=False)
    rows = ',\n'.join(f'  "{f}": [' + ', '.join(f'{x:.12g}' for x in R[f].values) + ']' for f in R.columns)
    body = body[:-2] + ',\n "returns": {\n' + rows + '\n }\n}'
    with open(dst, 'w', encoding='utf-8', newline='\n') as fh:
        fh.write('// GENERATED by tools/sri/build_risk_data.py from data/sri/fund_prices.xlsx. Do not edit by hand.\n')
        fh.write(f'// Weekly EUR simple returns (P_t / P_t-1 - 1), last {out["weeks"]} weeks to {out["asOf"]}, proxies spliced in.\n')
        fh.write('// returns: one list per fund (decimal), in `dates` order (week-ending Fridays). vol: annualised % (sample\n')
        fh.write('// stdev x sqrt 52), cls: measured SRRI class (the tool shows the published rating from fund_data.js for a\n')
        fh.write('// single fund). proxies: which series fills which weeks. Blends: fund_blend.js (Route A).\n')
        fh.write('var FUND_RISK = ' + body + ';\n')


def make_report(out, pub, hist_dates, hist, warns, src):
    L = [f'Blended ESMA risk rating data - built {date.today().isoformat()} from {src}',
         f'Window: {out["weeks"]} weekly {out["currency"]} returns, {out["from"]} to {out["asOf"]}', '']
    head = f'{"fund":<6} {"pub":>3} {"now":>7} {"cls":>3}  ' + '  '.join(d.strftime('%b-%y').rjust(9) for d in hist_dates) + '  status'
    L += [head, '-' * len(head)]
    flags = []
    for f in out['ids']:
        v, c, p = out['vol'][f], out['cls'][f], pub[f]
        cells = '  '.join(f'{x:5.2f}% {srri_class(x)}'.rjust(9) for x in hist[f])
        recent = [srri_class(x) for x in hist[f][-MIGRATION_MONTHS:]]
        if c == p:
            status = 'OK'
        elif f in USD_RATED:
            status = 'expected (rated in USD share class; published rating used when held alone)'
        elif len(recent) == MIGRATION_MONTHS and all(x != p for x in recent):
            status = f'CHECK: outside published band for {MIGRATION_MONTHS}+ month-ends - rating may need to migrate'
            flags.append(f)
        else:
            status = 'watch: outside published band now'
        L.append(f'{f:<6} {p:>3} {v:6.2f}% {c:>3}  {cells}  {status}')
    L += ['', 'pub = published rating (fund_data.js), now = measured 5y vol and class, then the same at recent month-ends.',
          'Proxies used to complete 5 years:']
    for f in out['ids']:
        seg = out['proxies'][f]
        if len(seg) > 1:
            L.append(f'  {f:<6} ' + ' <- '.join(f'{s["series"]} ({s["weeks"]}w from {s["from"]})' for s in seg))
    for w in warns:
        L.append('WARNING ' + w)
    if flags:
        L.append('ACTION: raise ' + ', '.join(flags) + ' with whoever owns the brochure ratings.')
    return '\n'.join(L)


if __name__ == '__main__':
    a = sys.argv[1:]
    main(a[0] if a else os.path.join(ROOT, 'data', 'sri', 'fund_prices.xlsx'),
         a[1] if len(a) > 1 else os.path.join(ROOT, 'js', 'fund_risk_data.js'))
