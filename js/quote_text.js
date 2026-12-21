// quote_text.js — ALL customer-facing standard wording used by the Quotation Tool.
//
// This file is intended to be reviewed and edited by Compliance without touching any
// calculation code. Rules for editing:
//   • Text is plain; keep the quote marks and commas that separate entries.
//   • {tokens} in curly braces are filled in automatically from the quotation
//     (e.g. {clientName}, {rate}). Do not rename them; you may move or delete them.
//   • [[Double square brackets]] are prompts the advisor replaces in Step 7. Any left
//     unwritten are removed from the pack, and a heading whose section is left empty goes too.
//     The advisor is also told to tailor the Statement of Suitability (see sosNote) and asked
//     to confirm if it is left unedited (see sosUneditedConfirm).
//   • In the cover letter / Statement of Suitability templates, a line starting with
//     "## " is a heading, a line starting with "- " is a bullet point, and a blank line
//     starts a new paragraph.
//
// Wording marked "from SRP" / "from POI" is taken from the existing regulatory documents:
// the PRSA Statement of Reasonable Projection and the ARF Point of Issue disclosure.
// Wording marked "DRAFT" is new and should be reviewed by Compliance before release.

var QT_TEXT = {

  // ─── Company details ─────────────────────────────────────────────────────────
  company: {
    name: 'Allianz Global Life dac',
    addressLines: ['Maple House', 'Temple Road', 'Blackrock', 'Co. Dublin', 'A94 Y9E8'],
    phone: '01 242 2333',
    email: 'customersupport@allianzgloballife.ie',
    web: 'allianzgloballife.ie',
    regulatory: 'Allianz Global Life dac is regulated by the Central Bank of Ireland. Registered in Dublin, Ireland. Company Reg. No.: 458565.',
    directors: 'Directors: Caroline Schwarzer (Chair); Giampaolo Viseri (CEO); Michele Bricchi; Mary Fulton; Robert Scannell; Kai Wallbaum; Rebecca Wysocki.'
  },

  productNames: {
    prsaStandard: 'Allianz Vantage Standard PRSA',
    prsaNonStandard: 'Allianz Vantage Non-Standard PRSA ({version})',
    arf: 'Allianz Vantage ARF ({version})',
    ib: 'Allianz Vantage Investment Bond ({version})'
  },

  // ─── Advisor consent (Step 1) — DRAFT ────────────────────────────────────────
  consent: 'I confirm that I am an authorised intermediary, that I am preparing this quotation for a client I am advising, and that the client has agreed to their personal details being used for this purpose. Client details are not stored by this tool once the page is closed.',

  // ─── Pack section names (Step 7 contents list and the pack) ─────────────────
  sections: {
    cover:     'Cover letter',
    sos:       'Statement of Suitability',
    riskprofile:'Risk profile',
    summary:   'Your quotation at a glance',
    projection:'Projected benefits',
    charges:   'Charges',
    funds:     'Your investment',
    remun:     'Remuneration statement',
    product:   'Customer brochure',
    important: 'Important information',
    glossary:  'Glossary',
    factsheets:'Fund information',
    kids:      'Key Information Documents',
    appform:   'Application form'
  },

  // ─── PRSA projection — from SRP ──────────────────────────────────────────────
  prsaImportantFlat: 'THESE ILLUSTRATIONS ASSUME AN INVESTMENT RETURN BEFORE RETIREMENT OF {rate} PER ANNUM AND INFLATION OF {inflation} PER ANNUM. THESE RATES ARE FOR ILLUSTRATION PURPOSES ONLY AND ARE NOT GUARANTEED.',
  prsaImportantGlidepath: 'THESE ILLUSTRATIONS ASSUME AN INVESTMENT RETURN BEFORE RETIREMENT OF UP TO {rate} PER ANNUM (GLIDEPATH, VARYING OVER TIME) AND INFLATION OF {inflation} PER ANNUM. THESE RATES ARE FOR ILLUSTRATION PURPOSES ONLY AND ARE NOT GUARANTEED.',
  prsaImportant2: 'ACTUAL INVESTMENT GROWTH WILL DEPEND ON THE PERFORMANCE OF THE UNDERLYING FUNDS AND MAY BE MORE OR LESS THAN ILLUSTRATED.',
  prsaAnnuityNote: 'Where the term to retirement is greater than five years, the annuity rate used is a long-term average rate. Where the term to retirement is less than five years, annuity rates available at retirement may differ from this illustration. Different retirement options, including an Approved Retirement Fund, can be chosen at retirement.',
  prsaDisNote: 'The Default Investment Strategy (DIS) is not suitable for contributors who want to generate an income from retirement through purchasing an annuity. If you invest in the DIS you will be exposed to investment risk.',
  prsaAverageNote: 'The assumed investment return is an average rate of return over the term of your plan, taking account of the asset mix over time. In practice investment returns will be more variable over the term of the plan.',

  // ─── ARF projection — from POI ───────────────────────────────────────────────
  arfProjectionIntro: 'The tables below show how your ARF could perform at two different assumed rates of investment growth, allowing for the income you take and all charges. Column E shows the projected value of your ARF after income.',
  arfImportant: 'THESE ILLUSTRATIONS ASSUME A RETURN OF {rate} PER ANNUM. THIS RATE IS FOR ILLUSTRATION PURPOSES ONLY AND IS NOT GUARANTEED. ACTUAL INVESTMENT GROWTH WILL DEPEND ON THE PERFORMANCE OF THE UNDERLYING INVESTMENTS AND MAY BE MORE OR LESS THAN ILLUSTRATED.',
  arfRiy: 'The deductions for charges shown in column C have the same effect as reducing the assumed investment growth from {rate} to {netRate}. The income figures in column D and the policy value figures in column E are shown gross of tax.',
  arfIncomeDefault: 'You have chosen an income level in line with the Revenue deemed distribution rules.',
  arfIncomeDefaultRef: 'See ‘Deemed distribution’ in the Glossary.',   // added only when the pack includes the Glossary
  arfIncomeAmount: 'You have chosen an initial income of {income} per annum, escalating at {esc} per annum. If this income is lower than the Revenue deemed distribution requirements at any point, this illustration assumes the higher amount is taken.',
  arfIncomePct: 'You have chosen an initial income of {incomePct} of the fund per annum. If this income is lower than the Revenue deemed distribution requirements, this illustration assumes the higher amount is taken.',
  arfDeferNote: 'Income is deferred until age {incomeAge}. Revenue deemed distribution rules apply from age 61 regardless of when withdrawals begin.',
  arfEscNote: 'This illustration assumes that the income you receive will escalate by {esc} per annum. There is no obligation on you to take income levels that increase in this way.',
  arfDepletes: 'At {rate} growth, your fund is projected to run out in year {year} (around age {age}), at which point your policy will end.',
  arfLasts: 'At {rate} growth, your fund is not projected to run out within 40 years.',
  arfDepletionWarning: 'Where amounts are withdrawn from your ARF, its value will reduce and could run out, particularly if a high level of income is taken, investment returns are poor or you live a long time.',
  arfSurrenderNote: 'The charges shown in column C for the early years assume that the policy is fully encashed and an Exit Charge is incurred. No Exit Charge applies to partial withdrawals or regular income. If the policy is not fully encashed during the Exit Charge period, no Exit Charge is payable and the charges actually deducted are lower than shown.',

  // ─── Investment Bond projection — DRAFT ──────────────────────────────────────
  ibProjectionIntro: 'The table below shows how your Investment Bond could perform at the assumed rate of investment growth, allowing for any regular withdrawals you take, all charges and tax. Column F shows the projected value of your policy.',
  ibImportant: 'THESE ILLUSTRATIONS ASSUME A RETURN OF {rate} PER ANNUM. THIS RATE IS FOR ILLUSTRATION PURPOSES ONLY AND IS NOT GUARANTEED. ACTUAL INVESTMENT GROWTH WILL DEPEND ON THE PERFORMANCE OF THE UNDERLYING INVESTMENTS AND MAY BE MORE OR LESS THAN ILLUSTRATED.',
  ibRiy: 'The deductions for charges shown in column C have the same effect as reducing the assumed investment growth from {rate} to {netRate}. Column D shows the exit tax that would be due if the policy were fully encashed at that point; no tax is actually deducted unless a chargeable event occurs.',
  // Investment Bond "Tax Exempt" policyholder. Allianz does not say who does or doesn't qualify: the advisor
  // confirms it, and every document states that it is an assumption. DRAFT, for Compliance sign-off.
  // ibExemptInfo: advisor-facing, the pop-up beside the Tax Exempt tick box (Plan step) and the note shown when ticked.
  ibExemptInfo: {
    title: 'Tax Exempt',
    lead: 'Tick this only if the proposed policyholder qualifies for exemption from exit tax. The quotation is then prepared on that assumption and shows no exit tax.',
    check: 'Please ensure that the proposed policyholder qualifies for exemption from exit tax.'
  },
  // Customer-facing warning on "Your quotation at a glance"
  ibExemptWarning: 'This quotation has been prepared on the assumption that the policyholder qualifies for exemption from exit tax, so no exit tax is shown. If the policyholder does not qualify, exit tax will apply and the values shown would be lower.',
  // Investment Bond regular withdrawals. They always start with the policy (no deferred start).
  ibIncomeNone: 'You have not chosen to take regular withdrawals from this policy, so it is left to grow.',
  ibIncomeAmount: 'You have chosen initial regular withdrawals of {income} per annum, escalating at {esc} per annum.',
  ibIncomePct: 'You have chosen regular withdrawals of {incomePct} of the fund per annum ({income}).',
  // ARF and Investment Bond projection pages: the calendar month income is assumed to start (asterisked footnote)
  incomeStartNoteAge: '* Income is assumed to start in {when} (month {month} of the policy), the policy month nearest the date you reach age {age}, and to be paid monthly from then.',
  incomeStartNote: '* Income is assumed to start in {when} (month {month} of the policy) and to be paid monthly from then.',
  ibWithdrawalStartNote: '* Regular withdrawals are assumed to start in {when} (month {month} of the policy) and to be paid monthly from then.',
  ibDepletes: 'At {rate} growth, your fund is projected to run out in year {year} (around age {age}), at which point your policy will end.',
  ibDepletesNoAge: 'At {rate} growth, your fund is projected to run out in year {year}, at which point your policy will end.',
  ibLasts: 'At {rate} growth, your fund is not projected to run out within {years} years.',
  ibTaxNoteExempt: 'This illustration assumes the policyholder qualifies for exemption from exit tax, so no exit tax is shown.',
  ibTaxNote: 'This illustration assumes {ptype} policyholder, with exit tax of {rate} applying to chargeable events, including the Revenue "deemed disposal" rule which taxes the gain on your policy every 8 years whether or not you make a withdrawal.',
  ibDepletionWarning: 'Where amounts are withdrawn from your Investment Bond, its value will reduce and could run out, particularly if high regular withdrawals are taken or investment returns are poor.',
  ibSurrenderNote: 'The charges shown in column C for the early years assume that the policy is fully encashed and an Exit Charge is incurred. No Exit Charge applies to the regular, scheduled withdrawals described in this quotation. If the policy is not fully encashed during the Exit Charge period, no Exit Charge is payable and the charges actually deducted are lower than shown.',

  // ─── Charges ─────────────────────────────────────────────────────────────────
  // ARF / Bond allocation of the single contribution. A manual commission change moves it off 100%
  // (a special deal doesn't); K/L/M Bond versions add 1%. DRAFT: needs Compliance sign-off.
  allocCharge: 'A contribution charge of {pct} ({amount}) applies to your single contribution, because the initial commission agreed with your advisor is above the standard rate for this product.',
  allocExtra: 'An additional allocation of {pct} ({amount}) is added to your single contribution by Allianz Global Life.',
  allocExtraRp: 'An additional allocation of {pct} is added to each regular contribution by Allianz Global Life.',
  // Contribution charges table on the Charges page: when each charge applies
  prsaContribRule: { sp: '{charge} on single contributions below {threshold}', rp: '{charge} on regular contributions below {threshold}', ofv: 'No charge on transfers' },
  prsaRiy: 'For your plan, the total effect of these charges on the projected benefits at retirement is equivalent to a single charge of {riy} per annum. In other words, charges reduce the assumed growth rate from {gross} to {net}.',
  arfRiyCharges: 'At {rate} growth, the total effect of charges is equivalent to reducing the assumed growth rate to {netRate} per annum.',
  arfExitCharges: 'An Exit Charge applies if you fully encash your ARF in the early years, as shown below. No Exit Charge applies to income payments or partial withdrawals.',
  arfNoExitCharges: 'No Exit Charges apply to your ARF.',
  ibGovtLevyNote: 'A government levy of {levy} applies to every contribution you make, including the single contribution and any regular contributions. This is a tax collected by Allianz Global Life on behalf of the State and is deducted at the time each contribution is invested.',
  ibExitCharges: 'An Exit Charge applies if you fully encash your Investment Bond in the early years, as shown below. No Exit Charge applies to the regular, scheduled withdrawals described in this quotation.',
  ibNoExitCharges: 'No Exit Charges apply to your Investment Bond.',
  ibExitTaxNoteExempt: 'No exit tax is shown, as this quotation assumes the policyholder qualifies for exemption from exit tax. If it does not, exit tax will apply to any gains on a chargeable event.',
  // Investment Bond SoS, "Charges, tax and remuneration": {exitTaxSentence}
  sosIbExitTax: 'Exit tax of {exitTaxRate} applies to any gains, which is the rate for {policyholderType} policyholders.',
  sosIbExitTaxExempt: 'This recommendation is made on the assumption that the policyholder qualifies for exemption from exit tax, so no exit tax is shown. If it does not qualify, exit tax will apply to any gains.',
  ibExitTaxNote: 'Exit tax of {rate} applies to this policy, based on {ptype} policyholder. Tax is due on a chargeable event, including full or partial encashment and the Revenue "deemed disposal" rule, which taxes the gain on your policy every 8 years whether or not you make a withdrawal.',
  ibRiyCharges: 'At {rate} growth, the total effect of charges is equivalent to reducing the assumed growth rate to {netRate} per annum. This is separate from the effect of exit tax, which is set out above.',
  // Why the Reduction in Yield (effect of charges) differs from the total annual charge
  riyWhy: 'The Reduction in Yield is higher than the annual charge because it accounts for all fees combined and their compounding effect on your fund over time.',
  guaranteeOnNote: 'Where you have chosen the optional guarantee on a fund, the projections assume the guarantee remains in place throughout. If you switch it off in the future, total charges will be lower than shown.',
  // Fund charge for the portfolio: weighted by the allocation at the start, which is not maintained. DRAFT.
  fundChargeMixNote: 'The Fund Management Charge (FMC) for your policy is the average of each fund\'s charge, weighted by your allocation at the start of your plan. Your plan is not rebalanced back to this allocation, so as the value of each fund rises or falls, the mix of your funds and the overall FMC can change.',
  fundChargeMixNoteGlide: 'The Fund Management Charge (FMC) for your policy is based on the strategy\'s fund mix at the start of your plan. It changes as the strategy moves into lower-risk funds and as fund values rise or fall.',
  fundChargeMixShort: 'Weighted by the starting allocation. The plan is not rebalanced, so the FMC can change as fund values move.',
  chargesFundNote: 'The illustration uses the current level of Fund Management Charges, which may vary in the future. Further details are available in the Schedule of Fees and Charges.',

  // ─── Funds and risk — DRAFT ──────────────────────────────────────────────────
  // One set of terms throughout: the client's "attitude to risk"; a fund's published "ESMA risk rating"; an own fund
  // mix's "indicative risk rating" (never "SRI"); a glidepath's "strategy's risk profile" (always written out in full,
  // as "risk profile" on its own is the risk profiler's result). qtFundsIntro() puts the intro sentences together.
  fundsIntroShort: 'Each fund has a published ESMA risk rating, from 1 (lower risk) to 7 (higher risk). Further details are provided in the ‘Your investment’ section of this quotation.',
  fundsIntro: 'Each fund has a published risk rating from the European Securities and Markets Authority (ESMA), on a scale of 1 (lower risk, typically lower rewards) to 7 (higher risk, typically higher rewards). The rating reflects how much the value of an investment may rise and fall, including the possibility of loss.',
  fundsIntroClient: 'Your attitude to risk is based on the risk profiling completed with your advisor.',
  // Opens the Risk section of the investment page for an own fund selection, before any figure: the policy
  // figure is not a published ESMA rating. DRAFT.
  policyRiskIntro: 'There is no published ESMA rating for a combination of funds, so we calculate an indicative rating for your policy on the same scale.',
  fundsIntroGlide: 'Your strategy\'s fund mix changes over time, so it does not have a single ESMA risk rating. Its risk profile describes the strategy\'s overall level of risk, and each fund it uses has its own ESMA risk rating.',
  // Summary page, glidepath, when the investment page is in the pack. Glidepaths are described, not matched with the
  // client's attitude to risk (decided 2026-12-03). DRAFT.
  fundsIntroGlideShort: 'Your strategy\'s fund mix changes over time, so it does not have a single ESMA risk rating. Further details are provided in the ‘Your investment’ section of this quotation.',
  // How the policy compares with the client. {portfolioSri} / {clientSri} are printed as e.g. "5 – Medium to High".
  riskMatch: 'Your policy\'s indicative risk rating ({portfolioSri}) is in line with your attitude to risk ({clientSri}).',
  riskHigher: 'Your policy\'s indicative risk rating ({portfolioSri}) is higher than your attitude to risk ({clientSri}). Your advisor has recorded why it is recommended: {reason}',
  riskLower: 'Your policy\'s indicative risk rating ({portfolioSri}) is lower than your attitude to risk ({clientSri}).',
  // Footnote wherever an indicative risk rating is printed (summary and investment pages). DRAFT.
  riskFootnote: '* Calculated from how your funds\' prices have moved together over the last 5 years (volatility of {exact} a year).{gtee} Past volatility is not a reliable guide to future risk.',
  // Added after the indicative rating's method wording (footnotes, SoS, volatility popover, Portfolio Builder) only
  // when the Annual Guarantee is chosen on a fund. {funds}: the guaranteed funds' names. DRAFT.
  riskGteeNote: 'This rating does not take account of the Annual Guarantee, which is applied within your policy at each policy anniversary rather than to fund prices, and only to the part of your policy invested in {funds}.',
  // Summary page version, used when the investment page (with the full footnote) is in the pack
  riskFootnoteShort: '* Indicative only, not a published ESMA rating. The basis of calculation is set out in ‘Your investment’.',
  glidepathNote: 'Your investment strategy is a glidepath: the fund mix shown is the allocation at the start of your plan, and it gradually moves into lower-risk funds as you approach your retirement age.',
  // Funds-page guarantee note. {funds} and {level} are built from the guaranteed funds actually in
  // the quotation, so the note reads correctly for one fund or several, at any protected percentage.
  // Wording agreed 16/10/2026.
  guaranteeFundNote: 'The Annual Guarantee applies only to the part of your plan invested in {funds}. At each policy anniversary, we set a guaranteed value equal to {level} of the value of your units in this fund. If, at the next policy anniversary, the value of your units in this fund is below that guaranteed value, we add units to top it back up to the guaranteed value. The guarantee does not apply to any other fund in your plan. Please see the customer brochure for further details.',
  guaranteeFundNoteMixed: 'The Annual Guarantee applies only to the parts of your plan invested in {funds}, each at its own guarantee level. At each policy anniversary, we set a guaranteed value for each of these funds equal to its guarantee level of the value of your units in that fund. If, at the next policy anniversary, the value of your units in one of these funds is below its guaranteed value, we add units to top it back up to the guaranteed value. The guarantee does not apply to any other fund in your plan. Please see the customer brochure for further details.',
  // Guarantee Charge shown across the whole policy (see qtGteeExplain): the fund's own rate, the share of the policy
  // in it, and the whole-policy figure that gives. *One: one guaranteed fund; *Many: {parts} lists each fund.
  gteeWeightedOne: 'The Guarantee Charge of {rate} a year applies only to the {weight} of your policy invested in {fund} with the Annual Guarantee. Your other funds carry no Guarantee Charge, so weighted by your starting allocation it comes to {total} a year ({weight} × {rate}) for your policy as a whole. Your Total Annual Charge includes this {total}.',
  gteeWeightedMany: 'The Guarantee Charge applies only to the funds where you have chosen the Annual Guarantee: {parts}. Your other funds carry no Guarantee Charge, so weighted by your starting allocation it comes to {total} a year for your policy as a whole. Your Total Annual Charge includes this {total}.',
  gteeWeightedPart: '{rate} a year on the {weight} of your policy in {fund}',
  gteeWeightedShortOne: '{rate} a year on the {weight} in {fund} only, so {total} a year weighted by allocation.',
  gteeWeightedShortMany: 'Charged only on the guaranteed funds: {parts}, so {total} a year weighted by allocation.',
  gteeWeightedShortPart: '{rate} on the {weight} in {fund}',
  // Fallback when a guaranteed fund has no known guarantee level
  guaranteeFundNoteGeneric: 'The Annual Guarantee applies only to the part of your plan invested in a guaranteed fund. At each policy anniversary, we set a guaranteed value equal to a percentage of the value of your units in that fund. If, at the next policy anniversary, the value of your units in that fund is below its guaranteed value, we add units to top it back up to the guaranteed value. The guarantee does not apply to any other fund in your plan. Please see the customer brochure for further details.',

  sosPortfolioRiskNumeric: 'This policy has an indicative risk rating of {portfolioSri} ({portfolioSriLabel}) on the European Securities and Markets Authority (ESMA) scale of 1 to 7. There is no published rating for a mix of funds, so this is worked out in the same way, from the past volatility of the funds and how they have moved together.{gtee} Past volatility is not a reliable guide to future risk.',
  // While PORTFOLIO_SRI_ON is false: no weighted figures. DRAFT.
  sosPortfolioRiskFunds: 'Each fund in this policy has its own published European Securities and Markets Authority (ESMA) risk rating, shown in your quotation.',
  sosPortfolioRiskGlidepathNoSri: 'The strategy\'s risk profile is {profile}. As a glidepath, its fund mix moves gradually into lower-risk funds as you approach retirement, so it has no single published European Securities and Markets Authority (ESMA) risk rating.',

  // ─── Portfolio step (card and popover copy lives in quote_content.js) ─────────
  // Mismatch warning (shown when the advisor tries to proceed)
  mismatchPrompt: 'The portfolio\'s indicative risk rating ({risk}) is higher than the client\'s attitude to risk ({client}). Record the reason to continue.',
  mismatchDetailCustom: 'A mix of funds has no published ESMA risk rating, so this is an indicative rating. A guide only.',
  // Info popover on the Volatility row of the glance panel (the only place it is explained). {asOf}: ' to DD/MM/YYYY' or ''. DRAFT.
  volInfo: { title: 'Volatility', paras: [
    'Volatility measures how much the value of this mix of funds has gone up and down in the past, as a yearly figure. The higher it is, the bigger the swings.',
    'A mix of funds has no published ESMA risk rating. We work out its volatility from 5 years of weekly fund prices{asOf}, allowing for how the funds move together, and place it on the same 1 to 7 scale that ESMA uses for a single fund. Where a fund has less than 5 years of prices, an older share class of the same fund is used.',
    'It is a guide only. Past volatility is not a reliable guide to future risk.'
  ] },
  replaceCustomConfirm: 'You have an existing custom fund allocation. Selecting a managed strategy will replace it. Continue?',

  // ─── Remuneration — from SRP/POI, initial vs trail split DRAFT ───────────────
  remunInitial: 'Initial commission is a once-off payment made when your policy starts.',
  remunTrail: 'Trail (ongoing) commission is paid each year as a percentage of your fund value, so the amount depends on future investment returns.',
  prsaClawback: 'Commission clawback applies if you cancel during the cooling-off period, or surrender or transfer to another PRSA provider during the first 5 years.',
  arfClawback: 'Commission clawback applies only if you cancel during the cooling-off period. No clawback applies on surrender.',
  ibClawback: 'Commission clawback applies in full if you cancel during the cooling-off period. An Exit Charge or clawback schedule may also apply on early encashment, as set out in the Charges section.',
  noClawback: 'No initial commission is payable on this policy, so no clawback applies.',
  overrideNote: 'The initial commission rate shown has been agreed between your advisor and Allianz Global Life and differs from the standard rate for this product.',
  // Under the PRSA commission-by-year table when retirement falls part way through a policy year
  remunPartYear: 'The ‘At {nra}’ row covers only the part year from your last policy anniversary to your retirement date, so the amount is smaller.',
  remunTableNote: 'Projected commission figures assume the growth rate(s) shown in this quotation and are not guaranteed.',

  // ─── Important information (the CPC warnings are in packWarnings below) ──────
  importantInfo: [
    'This quotation is based on the details provided by your advisor and the assumptions set out in this document. It does not form part of your contract. The terms and conditions of your policy will be set out in your policy documents.',
    'The figures in this quotation are illustrations only and are not guaranteed. The actual value of your policy will depend on the performance of the underlying funds, the contributions paid, {incomeTaken} and the charges applied.',
    'You will receive the regulatory disclosure documents required for this product (including a {regDoc}) before or when your policy starts. If there is any difference between this quotation and those documents, the regulatory documents apply.',
    'It is recommended that you seek independent financial advice before making any decision about {savingsPhrase}.'
  ],
  regDocPrsa: 'Preliminary Disclosure Certificate and Statement of Reasonable Projection',
  regDocArf: 'Point of Sale and Point of Issue Disclosure',
  regDocIb: 'Point of Sale and Point of Issue Disclosure',
  coolingOff: 'You have the right to cancel your policy within 30 days of being informed that it has started. To cancel, write to us at Operations Department, Allianz Global Life, Maple House, Temple Road, Blackrock, Co. Dublin, A94 Y9E8, or email customersupport@allianzgloballife.ie. Any contributions paid will be refunded, less a deduction for any fall in value between the time the money was invested and the time your instruction to cancel is received.',

  // ─── Glossary — DRAFT ────────────────────────────────────────────────────────
  glossary: [
    ['Annual Guarantee', 'An optional feature on certain funds, for an additional charge. It applies only to the part of your plan invested in the guaranteed fund. At each policy anniversary, a guaranteed value is set at a percentage of the value of your units in that fund; if your units are worth less than this at the next anniversary, we add units to top them back up to the guaranteed value. Please see the customer brochure for further details.'],
    ['Annual Management Charge (AMC)', 'A yearly charge, expressed as a percentage of your fund value, for setting up, managing and servicing your policy. It includes the trail commission paid to your advisor.'],
    ['Annuity', 'A regular income for life bought with your pension fund at retirement.'],
    ['Approved Retirement Fund (ARF)', 'A personal investment fund used to hold pension savings after retirement and draw an income from them.'],
    ['Clawback', 'The return of commission by the advisor to the provider if the policy is cancelled or transferred within a set period.'],
    ['Deemed disposal', 'A Revenue rule that taxes the gain on an Investment Bond every 8 years, whether or not a withdrawal is made.'],
    ['Deemed distribution', 'A Revenue rule that treats a minimum percentage of your ARF as withdrawn each year for tax purposes from age 61.'],
    ['ESMA risk rating', 'A 1-7 scale developed by the European Securities and Markets Authority (ESMA) that shows how much risk is involved in an investment. Risk means the chance of losing money or the value of your investment going up and down.'],
    ['Exit Charge', 'A charge that applies if the policy is fully encashed during the early years.'],
    ['Exit tax', 'The tax deducted from an Investment Bond on a chargeable event, at a rate depending on the policyholder type.'],
    ['Fund Management Charge (FMC)', 'A yearly charge made by the fund manager, reflected in the price of the fund.'],
    ['Glidepath', 'An investment strategy that automatically moves your fund into lower-risk funds as you approach retirement.'],
    ['Government levy', 'A 1% tax on life assurance premiums, including contributions to an Investment Bond, collected by the insurer on behalf of the State.'],
    ['Inflation', 'The general increase in prices over time, which reduces the buying power of money.'],
    ['Initial commission', 'A once-off payment to your advisor when your policy starts.'],
    ['Investment Bond', 'A unit-linked investment product for medium to long term growth, taxed under the gross roll-up basis.'],
    ['Policy Charge', 'A yearly charge, expressed as a percentage of your fund value, for setting up, managing and servicing your policy. It includes the trail commission paid to your advisor.'],
    ['PRSA', 'Personal Retirement Savings Account — a flexible personal pension contract.'],
    ['Reduction in yield', 'A single figure showing the total effect of all charges on your projected investment return.'],
    ['Retirement lump sum', 'The part of your pension fund you can take as a lump sum at retirement, up to Revenue limits.'],
    ['Trail commission', 'An ongoing payment to your advisor, calculated as a percentage of your fund value each year. It is paid out of your {amcName}, not on top of it.'],
    ['Transfer value', 'The value of benefits moved into your policy from another pension arrangement.']
  ],

  // ─── Quotation pack pages ────────────────────────────────────────────────────
  // Short product name: cover title and the letter-spaced brand line in the page footer.
  productBrands: {
    prsa: 'Allianz Vantage PRSA',
    arf:  'Allianz Vantage ARF',
    ib:   'Allianz Vantage Investment Bond'
  },
  packCoverKicker: 'ALLIANZ GLOBAL LIFE',
  // Brochure-style cover: kicker over a two-line headline, then the product name in orange
  packCoverKickers: { prsa: 'YOUR RETIREMENT, YOUR WAY', arf: 'YOUR RETIREMENT, YOUR WAY', ib: 'ALLIANZ GLOBAL LIFE' },
  packCoverLines: ['Your personal', 'quotation for'],
  packCoverFor: 'Prepared for {clientName}',
  // Contents page (after the cover)
  packContents: {
    title: ['In this', 'quotation'],
    intro: 'This quotation sets out the details of the {productBrand} plan discussed with your advisor. Read it together with the customer brochure and the pre-contractual documentation, including policy terms and conditions, provided by your advisor before you make your decision.',
    introKid: 'This quotation sets out the details of the {productBrand} plan discussed with your advisor. Read it together with the customer brochure, the Key Information Document and the pre-contractual documentation, including policy terms and conditions, provided by your advisor before you make your decision.',   // Investment Bond only: no PRSA / ARF KIDs exist
    pageWord: 'PAGE'
  },
  // Back page
  packBack: {
    contactHead: 'Contact',
    contactIntro: 'If you\'d like to get in touch, you can contact Allianz Global Life using the details below:',
    office: 'Registered office address:',
    emailNote: 'For any queries related to your policy',
    warningsHead: 'Warnings',
    notRiskFree: '{productBrand} is not a risk free product.'
  },
  // Lead line under each page title. Projection and remuneration vary by product.
  packLeads: {
    summary:    'A summary of the details this quotation is based on.',
    charges:    'The charges that apply to your plan.',
    fundsLite:  'How your money is invested, your policy\'s indicative risk rating, and an overview of each fund.',
    funds:      'How your money is invested, how its risk compares with your attitude to risk, and an overview of each fund.',
    // While PORTFOLIO_SRI_ON is false (no portfolio risk figure). DRAFT.
    fundsLiteNoSri: 'How your money is invested and an overview of each fund, including its risk rating.',
    fundsNoSri: 'How your money is invested, how each fund\'s risk rating compares with your attitude to risk, and an overview of each fund.',
    // PRSA glidepath strategy (any PORTFOLIO_SRI_ON setting): the strategy, its risk profile and the funds it uses. DRAFT.
    fundsGlideLite: 'Your investment strategy, its risk profile, and an overview of the funds it uses.',
    remun:      'What {company} pays {brokerFirm} for arranging this plan. These payments are included in the charges.',
    important:  'Please read this page carefully before you decide.',
    glossary:   'The terms used in this quotation.'
  },
  packProjectionLead: {
    prsa: 'How your pension fund could grow to age {nra}, based on the assumptions below.',
    arf:  'How your fund could change while you draw an income, based on the assumptions below.',
    ib:   'How your investment could grow, based on the assumptions below.'
  },
  // CPC warnings. Shown boxed beside the figures they relate to, and in full on Important information.
  // DRAFT: wording needs Compliance sign-off against the brochure.
  packWarnings: {
    value:     'Warning: The value of your investment may go down as well as up.',
    lose:      'Warning: If you invest in this product, you may lose some or all of the money you invest.',
    estimates: 'Warning: These figures are estimates only. They are not a reliable guide to the future performance of your investment.',
    past:      'Warning: Past performance is not a reliable guide to future performance.',
    currency:  'Warning: This product may be affected by changes in currency exchange rates.',
    income:    'Warning: The income you get from this investment may go down as well as up.',
    access:    'Warning: If you invest in this product, you will not have access to your money until you retire.'
  },
  // Plain-English charge definitions on the Charges page. DRAFT, based on the brochure.
  chargeDefs: [
    ['Annual Management Charge (AMC)', 'A yearly charge for setting up, managing and servicing your plan. It depends on the product version and the value of your plan. It includes the trail commission paid to your advisor.'],
    ['Fund Management Charge (FMC)', 'The yearly cost of each fund, set by the investment manager and shown on the fund\'s factsheet. It varies by fund.'],
    ['Guarantee Charge', 'Applies only to the part of your plan invested in a fund where you have chosen the Annual Guarantee. It is a percentage of the value of your units in that fund and varies by fund. The figure shown for your policy as a whole is weighted by your allocation, so it is lower than the fund\'s own rate when only part of your plan is guaranteed.']
  ],
  // Important information page. DRAFT: wording, cooling-off and validity periods need Compliance sign-off.
  packImportant: [
    ['This is a quotation, not an offer', 'Figures are based on the details shown in this quotation and current Revenue rules. Your plan starts only when we accept your application.'],
    ['Cooling-off period', 'You can cancel your policy within 30 days of being informed that it has started. Contributions are refunded, less any fall in value. See below for how to cancel.'],
    ['Tax', 'Revenue limits, terms and conditions apply. Tax treatment depends on your individual circumstances and is not guaranteed to continue.'],
    ['Policy conditions', 'This quotation is a summary. If there is any conflict, the policy conditions will prevail.'],
    ['Complaints', 'Contact us first. If you are not satisfied, you can refer your complaint to the Financial Services and Pensions Ombudsman.'],
    ['Not risk free', '{productBrand} is not a risk-free product. Where you choose the Annual Guarantee, it protects only part of the value of your units in the guaranteed fund, not the rest of your plan.']
  ],
  packValidity: 'Quotation produced {date} · valid for 30 days',
  // Last line of the summary page
  summaryQuoteNote: 'Terms may change after the quotation date has expired, and a new quotation may be needed.',
  // Glossary terms that only apply to some products (listed). Everything else appears in every pack.
  glossaryOnly: {
    'Approved Retirement Fund (ARF)': ['arf'], 'Deemed distribution': ['arf'],
    'Investment Bond': ['ib'], 'Deemed disposal': ['ib'], 'Exit tax': ['ib'], 'Government levy': ['ib'],
    'PRSA': ['prsa'], 'Glidepath': ['prsa'], 'Retirement lump sum': ['prsa'],
    'Annual Management Charge (AMC)': ['prsa'], 'Policy Charge': ['arf', 'ib'],   // the ARF / Bond charge is the Policy Charge
    'Exit Charge': ['arf', 'ib'],         // a PRSA cannot carry exit charges
    'Reduction in yield': ['ib']
  },
  packGuaranteeHead: 'Annual Guarantee on {funds}',
  // Investment page sub-headings, in page order.
  packFundsHeads: { split: 'How your money is invested', assets: 'How your money is split', risk: 'Risk', funds: 'About your funds',
                    strategy: 'Your investment strategy', fundsGlide: 'Funds used by this strategy' },
  // Investment page, PRSA glidepath: what the strategy does, for the client (the advisor-facing copy is in
  // quote_content.js). By strategy family; packStrategyGlide follows each one. DRAFT: needs Compliance sign-off.
  packStrategyDesc: {
    dis_standard:    'The Default Investment Strategy follows the Dynamic Lifecycle Strategy, a medium-risk strategy. It invests mainly in Allianz Strategy Select 75 while your retirement age is some way off, and moves gradually into Allianz Strategy Select 30 as it approaches.',
    dis_nonstandard: 'The Default Investment Strategy has two phases. Until 8 years before your retirement age, it follows the medium-risk Lifecycle strategy. For the final 8 years, it follows the medium-risk Autopilot strategy.',
    ap:              'Autopilot strategies hold more in equity while your retirement age is some way off, and move gradually into lower-risk funds as it approaches. The Annual Guarantee applies to the Strategy Select funds, as set out below.',
    lc:              'Life Cycle strategies hold more in equity while your retirement age is some way off, and move gradually into lower-risk funds as it approaches. The strategies are reviewed regularly from a risk and return perspective.'
  },
  packStrategyGlide: 'The strategy moves your money between its funds automatically, so you do not need to take any action.',
  packStrategyFundsNote: 'The strategy invests in the funds below at different times over the term of your plan. The share shown is the strategy\'s allocation at the start of your plan.',
  // Under the asset split when it includes a DMAS or Strategy Select fund (otherwise assetSplitNote): lead, then
  // the sentence for each basis used, then tail. {asOf} is the factsheet date. DRAFT: needs Compliance sign-off.
  packAssetNote: {
    lead:      'Indicative only.',
    factsheet: 'Dynamic Multi Asset Strategy funds are shown using their asset exposure from the fund factsheets ({asOf}). The published figures include derivatives and add up to more than 100%, so they have been rescaled to 100%.',
    target:    'Strategy Select funds are counted at the mix of equity and bonds whose return they aim to match, not at what they hold.',
    tail:      'Actual holdings change over time, for example as the fund manager responds to market volatility.'
  },
  // Short version under the split in the tool's "Policy at a glance" panel.
  assetNoteShort: {
    factsheet: 'Dynamic Multi Asset Strategy: factsheet exposure ({asOf}), rescaled to 100%.',
    target:    'Strategy Select: the stock/bond mix it aims to match.',
    tail:      'Actual holdings vary.'
  },
  packFundsFactsheets: 'For each fund\'s opportunities, risks and full details, please see its latest fund factsheet in the Fund Centre at www.allianzgloballife.ie.',
  packFundsSourceNote: 'Risk ratings are as at 30/06/2026.',
  packKeyYearsNote: 'Key years shown.',
  packChargesAllowed: 'All the charges shown in this quotation are allowed for.',
  // Under the Charges page headings: which charges are yearly and which are one-off
  annualChargesNote: 'These charges are a percentage of your fund value and are taken each year.',
  contribChargesNote: 'Any Contribution Charge is a one-off percentage of each contribution, taken when it is paid. It is not a yearly charge.',
  resultsLead: 'Check the details below, then review the projection, charges and remuneration.',

  // ─── Cover letter template (advisor-editable in Step 7) — DRAFT ──────────────
  // {enclosedList} is built from the sections ticked in Step 7, one "- " bullet per line.
  // {dearName}: 'Mr Murphy', 'Mr Murphy and Ms Byrne' (joint policyholders), or for a corporate client its named contact
  // ('Ms Smith') or 'Sir or Madam'. {signOff}: 'Yours faithfully' after 'Dear Sir or Madam', otherwise 'Yours sincerely'.
  coverLetter: [
    'Dear {dearName},',
    '',
    '{openingLine} Following our recent conversation, I enclose your personal quotation for the {productName}. {sosSentence}',
    '',
    'This pack includes:',
    '{enclosedList}',
    '',
    '## Next steps',
    'Please read the enclosed documents carefully, in particular the projected benefits, the charges and the important information.',
    '',
    'If you would like to go ahead, please let us know and we will help you complete the application. The figures in this quotation are based on the information you gave us. If your circumstances or the amount you plan to invest change, please tell us before you proceed so we can check the recommendation is still right for you.',
    '',
    'If you have any questions, or would like to talk through any part of this quotation, please contact me on {brokerPhone} or at {brokerEmail}.',
    '',
    '{signOff},'
  ].join('\n'),
  coverOpening: {
    prsa: 'Thank you for taking the time to discuss your retirement savings with us.',
    arf:  'Thank you for taking the time to discuss how you would like to invest your retirement fund and take an income from it.',
    ib:   'Thank you for taking the time to discuss your investment plans with us.'
  },
  coverSosSentence: 'Our Statement of Suitability sets out our recommendation and explains why we believe it meets your needs and circumstances.',
  // How each pack item is described in the cover letter's "Enclosed" list. The Allianz quotation's
  // sections (summary to glossary) are one item.
  coverEnclosed: {
    sos:       'Your Statement of Suitability, setting out our recommendation and the reasons for it',
    riskprofile:'A copy of your completed risk profile questionnaire and your risk rating',
    quotation: 'Your Allianz quotation, including a summary, your investment choice and its risk, projected benefits, charges, the remuneration we receive and other important information',
    quotationNoRemun: 'Your Allianz quotation, including a summary, your investment choice and its risk, projected benefits, charges and other important information',
    product:   'The customer brochure',
    kids:      'The Key Information Documents (KIDs) for the product and your funds',
    factsheets:'The factsheet for each of your funds'
  },

  // ─── Statement of Suitability templates (advisor-editable in Step 7) — DRAFT ─
  // {guaranteeNote} is the funds-page Annual Guarantee wording, and is empty unless a guarantee is chosen.
  // {guaranteeClause} adds sosGuaranteeClause when a guarantee is chosen.
  sosNoticeTitle: 'Important notice',
  sosNotice: 'This Statement of Suitability explains the advice we have given you and why we believe the recommended product is suitable for your needs, objectives and circumstances. Please read it carefully and keep it with your policy documents.',
  sosPrsaRisk: 'The value of your PRSA may go down as well as up, and you could get back less than you invest.',
  sosPrsaRiskGuarantee: ' The Annual Guarantee limits falls in the value of guaranteed funds from one policy anniversary to the next, but it does not guarantee your contributions.',
  sosPrsaRiskNoGuarantee: ' Your contributions and investment returns are not guaranteed.',
  sosGuaranteeClause: ', other than the Annual Guarantee described below',

  sosPrsa: [
    '## Your needs and objectives',
    '- You told us that you want to save for your retirement and plan to retire at age {nra}.',
    '- You want to make use of the tax relief available on pension contributions.',
    '- [[Add your client\'s target retirement income, any shortfall in their current provision, and any other objectives]]',
    '',
    '## Your personal and financial circumstances',
    '{circumstancesSentence}',
    '',
    '[[Add your client\'s employment status and any employer contribution, earnings and tax rate, existing pensions, and how you assessed affordability]]',
    '',
    '## Your attitude to risk and capacity for loss',
    'We assessed your attitude to investment risk with you{profilerPhrase}. The result was a risk rating of {clientSri} ({clientSriLabel}) on a scale of 1 (lowest risk) to 7 (highest risk). {profilerSentence}',
    '',
    '## Your sustainability preferences',
    '{esgSentence}',
    '',
    '## Our recommendation',
    'We recommend the {productName}, with {contributionSummary}, invested in {strategyName}.',
    '',
    '{portfolioRiskSentence} {riskSentence}',
    '',
    '## Why we believe this is suitable for you',
    '- It meets your objective of saving for your retirement at age {nra}.',
    '- The investment strategy was chosen with your attitude to risk and capacity for loss in mind.',
    '- Your contributions may qualify for income tax relief, within Revenue\'s age-related and earnings limits.',
    '- [[Add any other reasons specific to your client]]',
    '',
    '## Why we chose this product and provider',
    '[[Explain the basis of your advice (for example, a fair analysis of the market), which other products and providers you considered, and why you are recommending this one]]',
    '',
    '## Charges and remuneration',
    '{riySentence}{remunSentence} Full details are set out in the Charges section{remunRef} in this pack.',
    '',
    '## Risks, guarantees and limitations',
    '- {prsaRiskSentence}',
    '- There is no guarantee that your PRSA will keep pace with inflation or provide any particular level of income in retirement.',
    '- A PRSA is a long-term retirement product. You generally cannot take benefits before age 60, and you must take them by age 75.',
    '- Tax reliefs and the options for taking benefits may change in the future.',
    '',
    '{guaranteeNote}',
    '',
    '## Reviewing your plan',
    'We recommend that we review your PRSA with you at least once a year, or sooner if your circumstances change.',
    '',
    'Please read this statement together with your quotation and the other documents in this pack. If anything in this statement does not match your circumstances, please tell us before you proceed.'
  ].join('\n'),

  sosArf: [
    '## Your needs and objectives',
    '- You told us that you want to keep your retirement savings invested in an Approved Retirement Fund and take an income from it{incomeFrom}.',
    '- [[Add the income your client needs, how they plan to use the fund, and any other objectives]]',
    '',
    '## Your personal and financial circumstances',
    '{circumstancesSentence}',
    '',
    '[[Add your client\'s other income in retirement (for example, State or other pensions), other savings and assets, and tax rate]]',
    '',
    '## Your attitude to risk and capacity for loss',
    'We assessed your attitude to investment risk with you{profilerPhrase}. The result was a risk rating of {clientSri} ({clientSriLabel}) on a scale of 1 (lowest risk) to 7 (highest risk). {profilerSentence}',
    '',
    '## Your sustainability preferences',
    '{esgSentence}',
    '',
    '## Our recommendation',
    'We recommend the {productName}, with a single contribution of {contribution}, invested in {strategyName}.',
    '',
    '{portfolioRiskSentence} {riskSentence}',
    '',
    '## Why we believe this is suitable for you',
    '- It meets your objective of keeping your retirement savings invested while taking an income.',
    '- The investment strategy was chosen with your attitude to risk and capacity for loss in mind.',
    '- You can decide how much income to take and when, subject to Revenue rules.',
    '- On your death, any remaining value in your ARF passes to your estate. Tax may apply.',
    '- [[Add any other reasons specific to your client]]',
    '',
    '## Why we chose this product and provider',
    '[[Explain the basis of your advice (for example, a fair analysis of the market), which other products and providers you considered, and why you are recommending this one]]',
    '',
    '## Charges and remuneration',
    'Allowing for all charges, the assumed growth rate of {rate} is reduced to {netRate} per annum. {remunSentence} Full details are set out in the Charges section{remunRef} in this pack.',
    '',
    '## Risks, guarantees and limitations',
    '- The value of your ARF may go down as well as up. Your investment and its returns are not guaranteed{guaranteeClause}.',
    '- Depending on the income you take and investment returns, your fund could run out during your lifetime.',
    '- Income you take from your ARF is subject to income tax.',
    '- Tax rules, including the rules on minimum annual withdrawals, may change in the future.',
    '',
    '{guaranteeNote}',
    '',
    '## Reviewing your plan',
    'We recommend that we review your ARF with you at least once a year, or sooner if your circumstances change.',
    '',
    'Please read this statement together with your quotation and the other documents in this pack. If anything in this statement does not match your circumstances, please tell us before you proceed.'
  ].join('\n'),

  sosIb: [
    '## Your needs and objectives',
    '- You told us that you want to invest {contributionSummary} for the medium to long term.',
    '- [[Add what your client is investing for, whether they plan to take withdrawals, and any other objectives]]',
    '',
    '## Your personal and financial circumstances',
    '{circumstancesSentence}',
    '',
    '[[Add your client\'s income, other savings and investments, emergency funds, and how you assessed affordability]]',
    '',
    '## Your attitude to risk and capacity for loss',
    'We assessed your attitude to investment risk with you{profilerPhrase}. The result was a risk rating of {clientSri} ({clientSriLabel}) on a scale of 1 (lowest risk) to 7 (highest risk). {profilerSentence}',
    '',
    '## Your sustainability preferences',
    '{esgSentence}',
    '',
    '## Our recommendation',
    'We recommend the {productName}, with {contributionSummary}, invested in {strategyName}.',
    '',
    '{portfolioRiskSentence} {riskSentence}',
    '',
    '## Why we believe this is suitable for you',
    '- It meets your objective of investing for the medium to long term.',
    '- The investment strategy was chosen with your attitude to risk and capacity for loss in mind.',
    '- Your money is invested across a range of funds within a single policy.',
    '- [[Add any other reasons specific to your client]]',
    '',
    '## Why we chose this product and provider',
    '[[Explain the basis of your advice (for example, a fair analysis of the market), which other products and providers you considered, and why you are recommending this one]]',
    '',
    '## Charges, tax and remuneration',
    'Allowing for all charges, the assumed growth rate of {rate} is reduced to {netRate} per annum. {exitTaxSentence} {remunSentence} Full details are set out in the Charges section{remunRef} in this pack.',
    '',
    '## Risks, guarantees and limitations',
    '- The value of your Investment Bond may go down as well as up. Your investment and its returns are not guaranteed{guaranteeClause}.',
    '- If you take withdrawals, depending on the amount you take and investment returns, your fund could run out.',
    '- Tax rules may change in the future.',
    '',
    '{guaranteeNote}',
    '',
    '## Reviewing your plan',
    'We recommend that we review your Investment Bond with you at least once a year, or sooner if your circumstances change.',
    '',
    'Please read this statement together with your quotation and the other documents in this pack. If anything in this statement does not match your circumstances, please tell us before you proceed.'
  ].join('\n'),

  // Risk profiler named in "Your attitude to risk" (from Step 3, optional). DRAFT.
  sosProfilerPhrase: ' ({profiler})',
  // "Your personal and financial circumstances": {circumstancesSentence} is the client's profiler answers and is
  // empty unless the risk profiler has been completed. The wording of the profiler sentences themselves is in
  // risk_profiler_data.js. DRAFT.
  // "Your sustainability preferences" — from the Step 3 answer. With the risk profiler, its sustainability
  // sentences (risk_profiler_data.js) replace sosEsgYes and sosEsgNo. The order follows CPC 3.3.3: preferences
  // are gathered by the advisor, suitability is assessed without them, then the advisor identifies which suitable
  // funds meet them (sosEsgOrder). The advisor must write that in place of sosEsgPrompt: the pack cannot be
  // generated while the prompt is left in. The tool does not say whether the funds meet the preferences (an
  // SFDR Article 8 fund does not necessarily meet them).
  sosEsgNo: 'You told us that you do not have sustainability preferences for this investment, so they were not a factor in our recommendation.',
  sosEsgYes: 'You told us that you have sustainability preferences for this investment.',
  sosEsgOrder: 'We first assessed which funds are suitable for you based on your needs and objectives, personal circumstances, financial situation and attitude to risk. Your sustainability preferences were not part of that assessment. We then considered which of the suitable funds meet your preferences.',
  sosEsgPrompt: '[[Set out your client\'s sustainability preferences, as recorded in your fact-find, and state which of the recommended funds meet them. If none of them do, say so.]]',
  // Step 3 note, and the advisor's confirmation, shown when the client has sustainability preferences.
  esgYesNote: 'Your client has sustainability preferences. Gather and record the details as part of your fact-find. These preferences must not affect the suitability assessment. First choose suitable funds based on the client\'s needs and objectives, personal circumstances, financial situation and attitude to risk. Then identify which of those funds, if any, meet the client\'s preferences. This tool does not assess whether a fund meets a client\'s sustainability preferences. Use each fund\'s own documents to check this.',
  esgConfirm: 'I have recorded the client\'s sustainability preferences. I will set out in the Statement of Suitability which of the recommended funds meet them.',
  esgConfirmMissing: 'Please confirm that you have recorded the client\'s sustainability preferences.',
  // Step 7 message when sosEsgPrompt is still in the Statement of Suitability.
  sosEsgMissing: 'In the Statement of Suitability, set out your client\'s sustainability preferences and state which of the recommended funds, if any, meet them.',

  // Footnotes for fund asset splits and fund charges. DRAFT: wording follows the PDC / Point of Sale
  // disclosures ("may be more or less than illustrated", "may vary in the future"); needs Compliance sign-off.
  assetSplitNote: 'The asset split shown is approximate. It is the typical split for each fund. Actual holdings will vary with market conditions and the fund manager\'s decisions, and may be more or less than shown.',
  fmcNote: 'Fund Management Charges shown are the current charges quoted by the fund manager, which may vary in the future. Projections use the maximum charge for each fund.',

  // PRSA suitability statement: only while the pack shows the effect of charges (QT_SHOW_EFFECT_OF_CHARGES). DRAFT.
  sosRiySentence: 'The total effect of the charges on your plan is equivalent to reducing the assumed growth rate by {riy} per annum. ',
  sosRiskMatch: 'This is in line with your attitude to risk.',
  sosRiskHigher: 'This is higher than your attitude to risk. We have recommended it because: {reason}',
  sosRiskLower: 'This is lower than your attitude to risk.',
  // Note above the Statement of Suitability editor, and the confirmation when it is left unedited. DRAFT.
  sosNote: 'The Statement of Suitability text below is an example only. It must be tailored to suit your clients\' needs. It must include the reasons that the recommended product is considered suitable to your clients\' circumstances, and it should also explain why you are recommending the particular product from the range of products analysed.',
  sosUneditedConfirm: {
    title: 'Continue without editing?',
    body: 'You have not made any changes to the Statement of Suitability. The text is an example only and must be tailored to your client\'s circumstances before it is given to them. Are you sure you want to continue?',
    yes: 'Yes, continue', no: 'Go back and edit'
  },
  sosDeclaration: 'I confirm that this Statement of Suitability reflects the advice given to the client.',
  sosClientAck: 'I confirm that I have read and understood this Statement of Suitability.'
};

// Replaces {token} placeholders from ctx. Unknown tokens are left as-is so they are
// easy to spot when editing this file.
function qtFill(str, ctx) {
  return String(str).replace(/\{(\w+)\}/g, function(m, k) {
    return (ctx && ctx[k] != null) ? String(ctx[k]) : m;
  });
}

// "A", "A and B", "A, B and C"
function qtNameList(a) {
  return a.length < 2 ? (a[0] || '') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];
}
// The indicative rating's Annual Guarantee note (riskGteeNote) for the guaranteed funds' names; '' if there are none.
function qtRiskGteeNote(names) {
  return names && names.length ? qtFill(QT_TEXT.riskGteeNote, { funds: qtNameList(names) }) : '';
}
// The same with a leading space, for the {gtee} slot in a sentence-level string.
function qtRiskGteeSlot(names) { var n = qtRiskGteeNote(names); return n ? ' ' + n : ''; }

// Note under an asset split: the sentence for each basis the mix uses (see assetSplitBasis), or the
// general note when every fund is at its nominal split. short = the tool's panel version.
function qtAssetNote(mix, short) {
  var T = QT_TEXT, b = assetSplitBasis(mix), N = short ? T.assetNoteShort : T.packAssetNote;
  var asOf = typeof FUND_FACTSHEET !== 'undefined' ? FUND_FACTSHEET.asOf : '';
  if (!b.factsheet && !b.target) return short ? '' : T.assetSplitNote;
  return [N.lead, b.factsheet ? qtFill(N.factsheet, { asOf: asOf }) : '', b.target ? N.target : '', N.tail]
    .filter(Boolean).join(' ');
}

// ARF / Bond: allocation of the single (and Bond regular) contributions, as the spreadsheet's point-of-issue
// inputs show it: below 100% is a contribution charge, above 100% an additional allocation.
// Returns { charge, extra, sentences } where charge/extra are the single-contribution rates (0 if none).
function qtAllocation(r) {
  var T = QT_TEXT, sp = r.spAllocRate == null ? 1 : r.spAllocRate, rp = r.rpAllocRate == null ? 1 : r.rpAllocRate;
  var contrib = r.contribution || 0, d = Math.round((sp - 1) * 1e6) / 1e6, out = { charge: 0, extra: 0, sentences: [] };
  if (contrib > 0 && d < 0) { out.charge = -d; out.sentences.push(qtFill(T.allocCharge, { pct: pct(-d), amount: fEUR(-d * contrib) })); }
  if (contrib > 0 && d > 0) { out.extra = d; out.sentences.push(qtFill(T.allocExtra, { pct: pct(d), amount: fEUR(d * contrib) })); }
  if ((r.rp || 0) > 0 && rp > 1 + 1e-9) out.sentences.push(qtFill(T.allocExtraRp, { pct: pct(rp - 1) }));
  return out;
}

// Explains why the Reduction in Yield (effect of charges) differs from the total annual charge.
function qtRiyWhy(product, r) {
  return QT_TEXT.riyWhy;
}
