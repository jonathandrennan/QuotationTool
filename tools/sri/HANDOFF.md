# Blended-portfolio ESMA risk rating: handover

Status at 16/11/2026: the data has been gathered and checked, and the design is agreed. **No tool code has been
changed yet.** Paste this file into a new chat to carry on.

## Goal

Replace the weighted average of published fund ratings (`weightedSri()`, [js/quote_common.js](../../js/quote_common.js))
with a proper blended-portfolio rating. It uses the volatility of the mix from fund covariances, so
diversification counts, and maps that volatility onto the same 1–7 scale as the brochure ratings.

## Key findings

- **The brochure "ESMA Risk Rating" is SRRI, not PRIIPs SRI.** SRRI is the old UCITS KIID method: annualised
  volatility of 5 years of weekly returns, with class bands 1–7 of <0.5 / 2 / 5 / 10 / 15 / 25 / ≥25%.
  The KIDs in [docs/kids](../../docs/kids/) show the PRIIPs SRI, which is 1–2 classes lower (every equity fund is a 4
  there). So the tool must never call this figure "SRI" in anything a client or adviser sees, or a tool 5 sitting
  next to a KID 4 will look like an error.
- **11 of the 13 published ratings reproduce exactly in EUR.** HSBC MSCI World and S&P 500 are published as 6. In
  EUR they are 5 (13.5% and 14.4%). They reproduce in **USD**, which is their share-class currency (HMWA LN and HSPA
  LN, both USD accumulating; SRRI uses the share-class currency):

  | 5-year vol, USD | 17/10/2025 | 30/06/2026 | 13/11/2026 |
  |---|---|---|---|
  | MSCI World | 15.42% | 14.88% | 14.86% |
  | S&P 500 | 15.55% | 15.07% | 15.09% |

  MSCI World's USD vol has been below 15% since about August 2026, so under the 4-month migration rule it may
  move to 5 around December 2026. Raise this with whoever owns the brochure ratings.
- Every share class the tool quotes is EUR (Allianz WT, WT2, WT3 and IT), except those two HSBC classes.
- **There is no regulatory rule for blended portfolios.** CESR/10-673 allows short histories to be extended with
  another share class or a suitable proxy, which is the approach used here. Label the result "indicative" and
  check the wording with Compliance.

## Decisions made

| Topic | Decision |
|---|---|
| Method | SRRI vol bands on 5 years of weekly log returns, annualised by √52 |
| Short histories | Extend each fund with an older share class or listing of the same fund (see below) |
| Currency | **Don't convert.** Each fund stays in its share-class currency: USD for HSBC MSCI World and S&P 500 (and their proxies), EUR for everything else. Note the consequence: in blends, those two ETFs' covariance with the EUR funds ignores the EUR/USD movement a euro client actually carries. |
| Single fund at 100% | Show the **published** rating |
| Where it applies | DIY portfolio builder (ARF, IB and PRSA) **and** glidepath strategies (start and at-retirement) |
| Display | The 1–7 class plus the blended volatility % |
| Wording | "ESMA risk rating", never "SRI" |

**Proposed, not yet confirmed by the user:** in blends, raise each fund's volatility to the bottom of its
published band where it falls below (for example, a published 6 goes in at no less than 15%). Under USD this only
lifts MSCI World, from 14.86% to 15%. Confirm before building.

## Data

- **Raw Bloomberg pull (the user's file; never modify it):** `T:\AGL-ACTUARIAL\USERS\Jonny\Fundprices.xlsx`
  - Sheet2 holds the live BDH formulas; Sheet3 is a pasted-values copy so the file still works off Bloomberg.
  - Rows: 1 = fund name, 2 = ISIN or ticker, 3 = the ISIN where row 2 is a ticker, 4 = notes, 5 onward = prices.
  - Daily prices (weekdays only) from 01/01/2016.
- **Tidy script:** [tidy_fund_prices.py](tidy_fund_prices.py).
  - Run with: `python tools/sri/tidy_fund_prices.py "T:\AGL-ACTUARIAL\USERS\Jonny\Fundprices.xlsx" data/sri/fund_prices.xlsx`
  - Uses whichever of Sheet2/Sheet3 has more prices and warns if they differ.
  - Matches columns by ISIN or ticker; where an ISIN appears twice, the first column is used.
  - Reads each formula's `Currency=` override and warns if it doesn't match the intended currency (`CCY` in the
    script).
  - Flags any proxy whose tracking error against its fund exceeds 2% a year.
- **Output:** [data/sri/fund_prices.xlsx](../../data/sri/fund_prices.xlsx), with sheets README, Series (one row per
  series, including currency and pulled_as), Overlap (each proxy against its fund) and Prices.
- **Proxy chain** (code → the series it extends). All proxies track their fund at correlation of at least 0.99 and
  tracking error of at most 1.6% a year.
  - cash_a → cash
  - dm15_wt → dm15
  - dm50_p → dm50_wt → dm50
  - dm75_wt → dm75
  - bsri_wt → bsri
  - etfe_old → etfe
  - etfw_old (HMWO LN) → etfw
  - etfs_old → etfs

  Joined together, every fund has a full 5 years (261 weeks).

### Outstanding on the feed (user to do in Bloomberg)

As of the last save (16/11 17:37) the feed still pulls the two HSBC ETFs in **EUR**, and the script prints 4
warnings. To match the "don't convert" decision, change row 5 of Sheet2 as follows, then paste the values into
Sheet3 and rerun the script:

- **N, O:** remove `"Currency=EUR"` (they are USD share classes).
- **T:** `=BDH(T$2,"TOT_RETURN_INDEX_GROSS_DVDS",$A$2,$A$3,"Dir=V","Dts=H","Days=W","Fill=P","Currency=USD")`
  - HMWO LN is quoted in pence, so it needs the USD override.
  - It also needs the total-return field (it is currently `PX_Last`).
- **U:** change `"Currency=EUR"` to `"Currency=USD"`.
- **Y, Z:** delete (one-off USD test columns).

A clean run shows no WARNING lines and all 9 Overlap rows OK.

## Build plan (next steps)

1. **Build script** (for example `tools/sri/build_risk_data.py`):
   - Read `data/sri/fund_prices.xlsx`.
   - Join each fund's weekly returns to its proxy chain: use the fund's own returns where they exist and fill
     earlier weeks from the proxy.
   - Take the last 5 years (260 weekly returns) and compute vols and the covariance matrix.
   - Write `js/fund_risk_data.js` containing: as-of date, window, the `SRRI_BANDS`, per-fund vol, covariance
     matrix, and the proxy used with its date range per fund (for the audit trail and footnote).
2. **New function in `quote_common.js`:**
   - `portfolioRisk(mix)` returns `{ vol, cls, exact, basis }` and replaces `weightedSri()`.
   - A single fund at 100% returns its published `esma` (and its vol, for display).
   - Otherwise it computes portfolio vol as √(wᵀΣw), applying the band-floor rule if confirmed, and maps it to a
     class.
   - `glidepathSriPath()` uses it in the same way.
3. **Fund ids:**
   - The data uses PRSA ids: cash, afisd, afie, ss30/50/75, dm15/50/75, bsri, etfe, etfw, etfs.
   - ARF uses different ids for 5 funds: afsd = afisd, bsge = bsri, hesc = etfe, hmw = etfw, hsp = etfs.
   - IB uses the same funds (see `ib_data.js`).
4. **Call sites to switch:**
   - Engines:
     - [engine_arf.js:310](../../js/engine_arf.js#L310)
     - [engine_ib.js:355](../../js/engine_ib.js#L355)
     - [engine_prsa.js:297](../../js/engine_prsa.js#L297)
   - Builder UI in [quotation_tool.html](../../quotation_tool.html):
     - ~L2914 (`portfolioState`)
     - L2993–3000 (`ps-risk` display)
     - L3052, L3197, L3502–3512
   - PDF ([quote_pdf.js](../../js/quote_pdf.js)):
     - L191–203
     - L525–535
     - L543–585 (the suitability comparison against `Q.risk.sri`)
   - Text in [quote_text.js](../../js/quote_text.js):
     - L135–136
     - L152 `sosPortfolioRiskNumeric`, which currently says "based on the weighted average…" and needs rewording
       for Compliance.
5. **Display:** show the class and the vol %. Replace the "exact" footnote that shows the decimal weighted average.
6. **Testing:**
   - Node isn't on PATH; use the portable `node.exe` in `Documents/Hedging/MCP`.
   - Syntax-check the JS and the inline `<script>` blocks.
   - Check that a single fund at 100% gives its published rating, that blends are no higher than their riskiest
     fund, and do a few hand checks against a Python covariance calculation.

## Example (EUR data, before the currency change; illustrative only)

| Mix | Old weighted average | Blended vol → class |
|---|---|---|
| 50% Euro Cash / 50% S&P 500 | 3.5 | 6.6% → 4 |
| 60% AFI Short Duration / 40% MSCI World | 3.6 | 5.4% → 4 |
| 50% SS75 / 50% MSCI World | 5.5 | 12.1% → 5 |
| 70% SS30 / 30% Best Styles | 4.3 | 7.5% → 4 |
