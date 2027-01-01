# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Primary users are Philippine professionals and fresh graduates evaluating job offers, benchmarking compensation against peers, and deciding between local corporate employment and foreign remote contractor roles.

## Product Purpose

Magkano Ba? turns 4,010+ community-submitted Philippine salary records into a fast, auditable client-side compensation intelligence tool. Success means a user can evaluate an offer against inflation-adjusted peer percentiles, understand true net take-home pay after 2026 TRAIN and statutory deductions, inspect raw submissions, and negotiate from evidence.

## Positioning

Unlike opaque salary aggregators or static spreadsheets, Magkano Ba? indexes historical community submissions (Liyab First Pay and r/phcareers) to 2026 PSA CPI (2018=100 index: 134.5), computes side-by-side local corporate (TRAIN + SSS/PhilHealth/Pag-IBIG + 13th month + allowance/HMO) vs. foreign remote contractor (8% flat tax / 40% OSD above ₱3M) break-even parity, and pairs quantitative benchmarks with an entirely client-side BYOK Gemini offer auditor grounded strictly in the dataset.

## Operating Context

Users open Magkano Ba? during active job searches, offer reviews, annual appraisals, or career pivots on desktop and mobile browsers. Workflows span:
- Exploring salary curves and negotiation lift by industry, role family, seniority, school tier, and work scope (`/?tab=curves`).
- Comparing canonical university starting pay with n >= 5 confidence thresholds and industry benefits (`/?tab=schools`).
- Simulating local-vs-remote net take-home parity (`/?tab=arbitrage`).
- Auditing a specific job offer or uploaded offer PDF/image with their own Gemini API key stored locally (`/?tab=auditor`).
- Filtering, sorting, inspecting, and CSV-exporting raw community submissions (`/?tab=table`).

## Capabilities and Constraints

- Static community dataset snapshot (`public/data/records.json`, 4,010 normalized records captured October 20, 2026). Not updated live.
- 100% client-side analytics, filtering, URL-synced state, CSV export (with spreadsheet formula neutralization), and BYOK Gemini integration (no backend server stores user offers, documents, or API keys).
- Statutory and tax calculations reflect 2026 PH rules (RA 11199 SSS 5% employee / 15% self-employed on ₱500 MSC brackets up to ₱35k, PhilHealth 2.5%/5% capped at ₱100k, Pag-IBIG ₱200 cap, TRAIN brackets, 8% flat gross receipts tax up to ₱3M / 40% OSD above).
- Undecided: cadence for refreshing future community spreadsheet snapshots.

## Brand Commitments

- Name: **Magkano Ba?** (tagline: Philippine Compensation & Career Ledger).
- Domain: `https://magkano-ba.meinard.dev`.
- Tone: pragmatic, analytical, transparent about data snapshots, sample sizes, and methodology.

## Evidence on Hand

- `public/data/records.json`: 4,010 normalized records from Liyab First Pay and r/phcareers Work & Career Path Information Sheet.
- `scripts/etl/index.ts`: deterministic offline CSV parser, university normalizer, taxonomy classifier, and cohort outlier tagger.
- `lib/config/psa-cpi.ts`: PSA CPI historical multipliers (2005–2026).
- `tests/`: Bun test suite covering Zod schemas, ETL normalization, tax/arbitrage invariants, analytics, chart adapters, and auditor prompt guardrails.
- No live backend, no user accounts, no third-party analytics claims, and no live employer-verified payroll feeds.

## Product Principles

- **Transparency over false precision:** show sample sizes, confidence thresholds (n >= 5), snapshot dates, and raw records alongside aggregated charts.
- **Net parity over headline gross:** compare compensation in real purchasing power (2026 CPI) and net take-home terms, not mismatched gross numbers.
- **Local-first privacy:** keep offer figures, uploaded PDFs, and Gemini API keys in the browser.
- **Grounded assistance:** AI evaluations must cite verified cohort percentiles and peer quotes rather than inventing market numbers.

## Accessibility & Inclusion

- Semantic headings, accessible form labels, keyboard navigation, and visible focus rings across controls.
- `tabular-nums` on monetary and statistical values for scannable vertical comparison.
- Light and dark mode support respecting `prefers-color-scheme`.
