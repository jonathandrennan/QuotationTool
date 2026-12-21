# Fund data, blended ESMA risk rating and the Portfolio Builder

## Where things live

| File | What it holds | Edit by hand? |
|---|---|---|
| [js/fund_data.js](../../js/fund_data.js) | The fund range: ids (PRSA and ARF), name, ISIN, published ESMA rating, FMC, PDC maximum, guarantee charge, growth rate, asset split, colours, category, Standard-PRSA availability | **Yes. This is the only place to change a fund.** |
| [js/prsa_data.js](../../js/prsa_data.js), [js/arf_data.js](../../js/arf_data.js) | `FUNDS` / `ARF_FUNDS`, built from `FUND_LIST` under each engine's field names | No (fund part) |
| [js/fund_risk_data.js](../../js/fund_risk_data.js) | 260 weekly returns per fund (proxies spliced in), vols, proxies used | No: generated |
| [js/fund_blend.js](../../js/fund_blend.js) | `portfolioRisk()` (Route A, Steps 2–5), `blendCharges()`, ESMA labels and colours | Method changes only |
| [js/fund_builder.js](../../js/fund_builder.js) + [css/quote_tool.css](../../css/quote_tool.css) | The fund builder UI (Choose funds → Allocate, info popovers, asset split / charges / SFDR in the glance panel), shared by the Quotation Tool and the Portfolio Builder | Yes: changes show in both |
| [portfolio_builder.html](../../portfolio_builder.html) | Standalone Portfolio Builder: the tool's step 5 on its own, plus its risk tile and fund-charges total (wording in `BUILDER_TEXT`) | Wording, fund list (`BUILDER.funds`) |
| [data/sri/fund_prices.xlsx](../../data/sri/fund_prices.xlsx) | Tidied Bloomberg prices | No: generated |
| [data/sri/risk_report.txt](../../data/sri/risk_report.txt) | Published vs measured class per fund, last 6 month-ends | No: generated |
| Brochure wording per fund (category text, SFDR, opportunities / risks) | [js/quote_content.js](../../js/quote_content.js) | Yes |

The Python tools read ids, ISINs, names and ratings from `fund_data.js` ([fund_master.py](fund_master.py)), so
they never need their own copy. Keep the first line of each fund record in the form
`{ id:'..', arfId:'..', cat:'..', stdPrsa:.., esma:N, isin:'..',`.

## Refreshing the risk data (monthly, or when a fund changes)

1. Open the raw pull, `c:\Github\Fundprices.xlsx`, on a Bloomberg terminal. This is the master copy (the old
   `T:\AGL-ACTUARIAL\USERS\Jonny` copy is no longer used).
   - Let the **BBG live** sheet refresh. It holds the BDH formulas and only shows prices on a terminal.
   - Copy all of BBG live, then on **Values** click A1 and Paste Special > Values, and save. Values is the copy
     that shows on any PC.
   - The file's **Key** sheet has the column-by-column key, the colour key and the layout rules.
2. Run `python tools/sri/refresh_risk_data.py`. It reads `c:\Github\Fundprices.xlsx` by default; pass a path to
   use another copy. It converts the raw pull into the calculator's layout, then runs the risk build. This rebuilds `data/sri/fund_prices.xlsx`, `js/fund_risk_data.js` and `data/sri/risk_report.txt`.
3. Read the report.
   - **A clean run** has no `WARNING` or `ERROR` lines, and every Overlap row shows OK.
   - A **`WARNING ... differ`** line means Values wasn't re-pasted after the refresh. The script uses whichever
     sheet has more prices.
   - **`watch`** means a fund's measured class differs from its published one this month.
   - **`CHECK`** means it has differed at each of the last 4 month-ends (the SRRI migration rule). Raise it with
     whoever owns the brochure ratings.
   - **HSBC MSCI World and S&P 500 show as `expected`.** They are published as 6 in their USD share class and
     measure as 5 in EUR. This is not an error.
4. Commit.

The build stops with an `ERROR` if any of these are true:
- a fund in `fund_data.js` has no price series;
- an ISIN differs between the workbook and `fund_data.js`;
- a fund's prices have stopped updating;
- a fund doesn't have exactly 260 weekly returns, even with its proxies;
- a series skips a week inside the window (weeks are never forward-filled), or the weekly dates aren't
  consecutive Fridays;
- a weekly return is exactly zero (a price carried over by the pull's `Fill=P`).

It prints a `WARNING` (and still builds) for any series it can't confirm is total return: a `PX_LAST` pull is a
price, so it is total return only for an accumulating class. `HMWO LN` (USD Dist, `PX_LAST`) is flagged by name.

Tests: `python tools/sri/test_build_risk_data.py` and `node tools/sri/test_fund_blend.js` (node: see the repo
notes for its location). `node tools/sri/compare_methods.js <old js dir> <new js dir>` compares two builds.

### Adding a fund

1. Add a record to `FUND_LIST` in `fund_data.js`.
2. Add it to `QT_CONTENT.funds` in `quote_content.js` (brochure wording).
3. Add a BDH column for its ISIN to the raw pull (both sheets), with `Currency=EUR`. Fill in its 4 header rows
   (name, Bloomberg ID, ISIN, role `Fund: <id>`) and add a line to the Key sheet.
4. If its history is shorter than 5 years, add an older share class of the same fund to `PROXIES` in
   [refresh_risk_data.py](refresh_risk_data.py), plus a column for it with role `Proxy for <id>`.
   - Columns whose role starts `Reference` are kept for checks only. The script skips them.
5. Refresh as above.

Until the risk data is rebuilt, any mix containing the new fund shows no blended rating. It is never silently
left out of the blend.

## Method (agreed 16/11/2026; all funds in EUR from 01/12/2026; HSBC history settled 02/12/2026; blended return series, no band floor, from 02/12/2026)

- **Basis:** SRRI, the basis of the brochure "ESMA risk rating". That is the annualised volatility of 5 years
  (260) of weekly returns. The steps (numbered the same in the code):
  1. **Weekly fund returns:** Friday close in EUR (the week's last trading day if Friday is a holiday), simple
     returns r(i,t) = P(i,t) / P(i,t−1) − 1, never log returns. Earlier weeks of a short history use its proxy's
     returns (below). Done by `build_risk_data.py`, which writes the 260 returns per fund to `fund_risk_data.js`.
  2. **Blended weekly return:** r(p,t) = Σ w(i) r(i,t), with the same target weights in every week (equivalent
     to weekly rebalancing). Weights must sum to 1 within 1e-9. No separate covariance or correlation step.
  3. **Weekly volatility:** s = sample stdev (n−1) of the 260 blended returns.
  4. **Annualised:** σ_p = s × √52.
  5. **Class** from the unrounded σ_p: <0.5 / 2 / 5 / 10 / 15 / 25 / ≥25% for 1–7, lower bounds inclusive.
  - A fund's own σ is the same calculation with w = 1. This equals √(52 wᵀ cov(r) w) exactly; the test suite
    checks that, but no covariance matrix is used in the tool.
  - This is **not** the PRIIPs SRI in the KIDs, which is 1–2 classes lower. Never call it "SRI" anywhere a
    client or advisor sees it.
- **Currency: EUR for every fund.** That is the client's currency and the basis on which we quote volatility.
  - Every series in the raw pull is priced in EUR. The HSBC ETFs are USD share classes, so they and their older
    classes are pulled with `Currency=EUR`. The script warns if one isn't.
  - Their correlations with the other funds therefore include the EUR/USD movement a euro client actually
    carries.
- **Short histories** are extended with an older share class of the same fund (CESR/10-673 allows this):
  - Allianz funds: the WT, P or A class.
  - HSBC ETFs: the older HSBC class that tracks the same index, in EUR:
    - Euro Stoxx 50: `H50E LN` (IE00B4K6B022);
    - MSCI World: `HMWO LN` (IE00B4X9L533, USD Dist);
    - S&P 500: IE00B5KQNG97 (USD Dist).

    They cover only the first ~30 weeks of the 5 years. `HMWO LN` is pulled as price (`PX_LAST`). The other two are
    pulled as total return.
  - Each proxy is checked against its fund over the weeks both exist (Overlap sheet, flagged above 2% a year
    tracking error). At 02/12/2026:
    - Allianz classes: correlation ≥ 0.9999, tracking error ≤ 0.2%;
    - HSBC classes: correlation 0.993–0.999, tracking error 0.7–1.5%.
  - The raw pull also holds the underlying indices (`MXWO`, `SPX`, `SX5E Index`, in EUR) and USD views of the older
    HSBC classes, as `Reference` columns. The indices were tried as proxies on 02/12/2026 and dropped. They track
    the ETFs less tightly: correlation 0.92–0.95, tracking error 4.5–6% a year.
  - 5y EUR vols to 27/11/2026: Euro Stoxx 50 16.61% (6), MSCI World 13.67% (5), S&P 500 14.60% (5).
- **Single fund at 100%:** shows the published rating.
- **Blends** use Steps 2–5 in `fund_blend.js`. There is **no band floor** (removed 02/12/2026): published
  ratings are used only for a single fund at 100%. So MSCI World / S&P 500 go into blends at their EUR vols
  (13.7% / 14.6%), not at 15%.
- **Display:** the class plus the vol to 1 decimal, rounded *down*, so the figure never crosses into the next
  class. Rounding is for display only.
- **No guarantee adjustment:** the rating is based on fund prices only. The Annual Guarantee is applied within
  the policy at each anniversary, not to fund prices, so it is not reflected.
  - Client wording: `riskGteeNote` in `quote_text.js` (via `qtRiskGteeNote`). It appears only when a guarantee is
    switched on, and names the guaranteed funds: in the PDF footnotes, the SoS rating sentence, the volatility
    popover and the Portfolio Builder's risk note.
  - "Past volatility is not a reliable guide to future risk" is always shown.
- **Indicative only:** there is no regulatory rule for blended portfolios. The wording needs Compliance sign-off.

## Switches and status

- `PORTFOLIO_SRI_ON` in [quote_common.js](../../js/quote_common.js) is **true** (switched on 01/12/2026).
  - The full tool shows the blended rating and its volatility for own-fund portfolios, and glidepaths show their
    start and retirement ratings. It is compared with the client's rating (a higher-risk portfolio needs a recorded
    reason), and it appears in the PDF pack and the Statement of Suitability.
  - **Lite mode never shows it** (`portfolioRiskOn(lite)`). Setting the switch to false hides it everywhere.
  - The wording in `quote_text.js` ("Funds and risk": `fundsIntro*`, `risk*` comparisons, `riskFootnote*`;
    `sosPortfolioRisk*`, `sosRisk*`; `mismatch*`) is **DRAFT**: get Compliance sign-off before client documents go
    out. Terms used: the client's "attitude to risk"; a fund's "ESMA risk rating"; an own fund mix's "indicative risk
    rating"; a glidepath's "strategy's risk profile" (always in full: "risk profile" alone is the risk profiler's result).
- The Portfolio Builder always shows the rating. Its wording (`BUILDER_TEXT` in the page) is **DRAFT**. Get Compliance
  sign-off before publishing.
- The Portfolio Builder is the tool's own builder, not a copy: both pages use `js/fund_builder.js` and
  `css/quote_tool.css`. The page holds only the view skeleton (mirroring step 5 of `quotation_tool.html`, same ids
  and classes) and a small adapter (`FB_HOST`). If step 5's markup changes, mirror it in the page.
- To publish the Portfolio Builder, copy:
  - `portfolio_builder.html` and `allianz-logo.svg`;
  - `css/quote_tool.css`;
  - the JS files it loads (the factsheet links go to the live files on the website, so `docs/` is not needed).
- `QuotationTool-allvest` is a separate copy. When syncing it, include `js/fund_data.js`, `js/fund_blend.js`,
  `js/fund_builder.js` and `css/quote_tool.css`. The tool needs all of them.
