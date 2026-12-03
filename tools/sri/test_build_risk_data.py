"""Tests for the risk build (tools/sri/build_risk_data.py, Route A). Standard library unittest:

    python tools/sri/test_build_risk_data.py

Uses data/sri/fund_prices.xlsx for the real-data cross-check; the rest uses small made-up series.
"""
import os
import sys
import unittest

import numpy as np
import pandas as pd

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import build_risk_data as b  # noqa: E402
from fund_master import ROOT, load_funds  # noqa: E402

WORKBOOK = os.path.join(ROOT, 'data', 'sri', 'fund_prices.xlsx')


def cov_sigma(R, w):
    """TEST HELPER ONLY (not in the build): sigma_p = sqrt(52 * w' cov(r) w), sample covariance (n-1), in %."""
    ids = list(w)
    wv = np.array([w[f] for f in ids])
    return float(np.sqrt(52 * wv @ R[ids].cov().values @ wv) * 100)


def daily(prices, start='2024-01-01'):
    """A daily (weekday) price frame from {code: list of Friday prices}, one price per Friday only."""
    idx = pd.date_range(start, periods=len(next(iter(prices.values()))), freq='W-FRI')
    return pd.DataFrame(prices, index=idx, dtype=float)


class WorkedExample(unittest.TestCase):
    def test_worked_example(self):
        px = daily({'A': [100, 102, 99, 101, 97, 100, 103], 'B': [100, 99.6, 100.4, 99.9, 100.9, 100.2, 99.8]})
        R = b.weekly_returns(px)                                            # Step 1
        rp = b.blend_returns(R, {'A': 0.6, 'B': 0.4})                       # Step 2
        self.assertEqual([round(x * 100, 2) for x in rp], [1.04, -1.44, 1.01, -1.98, 1.58, 1.64])
        self.assertEqual(round(float(np.std(rp, ddof=1)) * 100, 3), 1.594)  # Step 3
        sig = b.blend_sigma(rp)                                             # Step 4
        self.assertEqual(round(sig, 2), 11.49)
        self.assertEqual(b.srri_class(sig), 5)                              # Step 5
        self.assertEqual(np.floor(sig * 10) / 10, 11.4)                     # display, rounded down

    def test_simple_not_log_returns(self):
        R = b.weekly_returns(daily({'A': [100, 110, 99]}))
        self.assertAlmostEqual(R['A'].iloc[0], 0.10, places=15)
        self.assertAlmostEqual(R['A'].iloc[1], -0.10, places=15)


class CrossCheck(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        px = pd.read_excel(WORKBOOK, sheet_name='Prices').set_index('date').sort_index()
        px.index = pd.to_datetime(px.index)
        ser = pd.read_excel(WORKBOOK, sheet_name='Series').set_index('code')
        ids = [f['id'] for f in load_funds()]
        lr = b.weekly_returns(px)
        ch = b.chains(ser, ids)
        cls.R = pd.DataFrame({f: b.splice(lr, ch[f]) for f in ids}).iloc[-b.WEEKS:]
        cls.ids = ids

    def test_window_is_clean(self):
        self.assertEqual(b.check_window(self.R), [])

    def test_route_a_equals_covariance(self):
        rng = np.random.default_rng(1)
        worst = 0
        for _ in range(200):
            k = rng.integers(2, len(self.ids) + 1)
            pick = list(rng.choice(self.ids, size=k, replace=False))
            w = rng.random(k)
            w = dict(zip(pick, w / w.sum()))
            worst = max(worst, abs(b.blend_sigma(b.blend_returns(self.R, w)) - cov_sigma(self.R, w)) / 100)
        self.assertLessEqual(worst, 1e-10)

    def test_constant_weights(self):
        rp = b.blend_returns(self.R, {'etfw': 0.6, 'ss50': 0.4})
        d = self.R['etfw'] - self.R['ss50']
        ok = d.abs() > 1e-6
        implied = (rp - self.R['ss50'])[ok] / d[ok]
        self.assertTrue(np.allclose(implied, 0.6, atol=1e-9, rtol=0))


class Classes(unittest.TestCase):
    def test_boundaries(self):
        for v, c in [(0.4999, 1), (0.5, 2), (14.999, 5), (15.000, 6), (24.999, 6), (25, 7)]:
            self.assertEqual(b.srri_class(v), c, v)

    def test_rounding_is_display_only(self):
        self.assertEqual(b.srri_class(15.09), 6)
        self.assertEqual(b.srri_class(14.99), 5)


class IntegrityChecks(unittest.TestCase):
    def test_weights_must_sum_to_one(self):
        R = pd.DataFrame({'A': [0.01, 0.02], 'B': [0.0, 0.01]})
        with self.assertRaises(ValueError):
            b.blend_returns(R, {'A': 0.6, 'B': 0.5})
        with self.assertRaises(ValueError):
            b.blend_returns(R, {'A': 0.6, 'B': 0.4 - 2e-9})
        b.blend_returns(R, {'A': 0.6, 'B': 0.4 + 5e-10})

    def test_gap_is_an_error_not_filled(self):
        px = daily({'A': [100, 101, 102, 103, 104], 'B': [100, 101, np.nan, 103, 104]})
        wk = b.weekly_prices(px)
        self.assertTrue(np.isnan(wk['B'].iloc[2]), 'a missing week must stay blank')
        errs = b.check_gaps(wk, ['A', 'B'], wk.index.min())
        self.assertEqual(len(errs), 1)
        self.assertIn('B: no price in 1 week(s) ending ' + wk.index[2].strftime('%Y-%m-%d'), errs[0])

    def test_friday_holiday_uses_that_weeks_last_trading_day(self):
        idx = pd.to_datetime(['2024-03-22', '2024-03-28', '2024-04-05'])     # 29/03/2024 Good Friday: Thursday used
        wk = b.weekly_prices(pd.DataFrame({'A': [100.0, 101.0, 102.0]}, index=idx))
        self.assertEqual(list(wk['A']), [100.0, 101.0, 102.0])
        self.assertEqual(wk.index[1], pd.Timestamp('2024-03-29'))

    def test_exactly_260_returns(self):
        idx = pd.date_range('2020-01-03', periods=b.WEEKS, freq='W-FRI')
        rng = np.random.default_rng(0)
        R = pd.DataFrame({'A': rng.normal(0, 0.01, b.WEEKS), 'B': rng.normal(0, 0.01, b.WEEKS)}, index=idx)
        self.assertEqual(b.check_window(R), [])
        R.iloc[:3, 1] = np.nan
        errs = b.check_window(R)
        self.assertTrue(any('B: 257 weekly returns after proxy splicing, not 260' in e for e in errs), errs)
        self.assertTrue(any('the window has 259 weeks' in e for e in b.check_window(R.iloc[1:])))

    def test_zero_return_flagged(self):
        idx = pd.date_range('2020-01-03', periods=b.WEEKS, freq='W-FRI')
        R = pd.DataFrame({'A': np.full(b.WEEKS, 0.001)}, index=idx)
        R.iloc[10, 0] = 0.0
        self.assertTrue(any('exact-zero weekly return' in e for e in b.check_window(R)))

    def test_hmwo_price_series_flagged(self):
        ser = pd.read_excel(WORKBOOK, sheet_name='Series').set_index('code')
        warns = b.total_return_warnings(ser, list(ser.index))
        self.assertTrue(any(w.startswith('etfw_old (HMWO LN Equity, USD Dist): pulled as PX_LAST') for w in warns), warns)
        self.assertFalse(any('etfs_old' in w or 'etfe_old' in w or 'cash_a' in w for w in warns), warns)


if __name__ == '__main__':
    unittest.main(verbosity=2)
