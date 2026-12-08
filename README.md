# Broiler Cycle P&L — Al-Noor Poultry Farm

A complete working web app for a small broiler farm: per-cycle profit & loss,
FCR, feed stock, mortality, arthi ledger and vaccination tracking. Built
locally with React + Vite + Tailwind. Data persists in localStorage — no
backend needed.

## Run it

```bash
npm install
npm run dev      # dev server
npm run build    # production build -> dist/
npm run preview  # serve the production build
```

Deploy the built app to Cloudflare Workers (static assets) with
`deploy-cloudflare.py` — worker name `broiler-cycle-pl`.

## What is inside (16 modules + Dashboard)

Dashboard · Cycles (full CRUD, shed-occupancy block, archived-statement
delete, + New Cycle) · Sheds (capacity, litter, cleaning records) · Daily Log
(per-cycle day rows, CRUD, double-submit protection, stock block on
over-logging) · Feed & Stock (low-stock alerts, purchases) · Chicks &
Hatchery (placement history, hatchery bills) · Medicine & Vaccination
(ND day 7 / IBD day 14 / ND Booster day 21 schedule with due dates) · Sale &
Arthi (sale CRUD, appointments create/cancel/reschedule, same-arthi
same-day conflict, December calendar) · Money & P&L (per-cycle + season,
break-even vs sale rate, FCR benchmark bands, money reconciles) · Expenses ·
Labour & Attendance (self-marking at the top, pay sheet per cycle) ·
Suppliers (CNIC on credit suppliers, payables) · Reminders (WhatsApp
templates with real amounts/dates, one-tap copy) · Reports (6 polished
HTML-table exports, never raw JSON) · Settings (owner-only: benchmarks,
thresholds, bag weight, feed rates, vaccination schedule, Groq key field,
backup, demo reset) · Roles (Owner / Munshi) · Broiler Chat (answers from
live farm data; Groq key optional, never stored in code).

## Demo data — verification targets (all reconcile)

Al-Noor Poultry Farm, Khanewal Road, Multan. 4 cycles, 2 sheds, 2 arthis,
4 workers.

- Cycle 1: profit **Rs 126,600** (66.63/bird) · FCR 1.70 · mortality 5.0% · break-even 351.68/kg · sale 385/kg
- Cycle 2: profit **Rs 450** (0.31/bird) · FCR 1.85 · mortality 4.0% · break-even 361.84/kg · sale 362/kg
- Cycle 3: LOSS **Rs 116,100** (−63.10/bird) · FCR 2.05 · mortality 8.0% (CRD outbreak) · break-even 424.11/kg · sale 390/kg
- Cycle 4: RUNNING — day 24 of ~38, 2,500 chicks, mortality 62 (2.5%), feed 3,850 kg so far, expected sale 19 Dec 2026
- Season (3 closed): revenue **Rs 3,833,120** = cost **Rs 3,822,170** + profit **Rs 10,950**
- Collected **Rs 3,142,560** + outstanding **Rs 690,560** = revenue
- Feed: purchased 24,000 kg + opening 4,616 kg − consumed 22,616 kg = **6,000 kg on hand** (starter 2,000 / grower 2,750 / finisher 1,250)
- Top outstanding: Haji Allah Ditta — Cycle 3 **Rs 427,560**; Cycle 1 **Rs 263,000**

## Generator rule

Daily-log rows are GENERATED from cycle params (feed plan per type,
mortality total, medicine plan). Cycle totals — feed kg, feed cost,
mortality, medicine — are DERIVED by summing those rows plus the stored
per-kg feed rates, never hard-coded. Expense rows sum exactly to each
cycle's otherCost; payment rows sum to collected; pay-sheet rows sum to
labour cost. `node scripts/verify.mjs` proves all of it.

## Verification

```bash
node scripts/verify.mjs   # ~140 logic checks — totals, FCR, mortality, stock, conflict rules, no secrets
```

## Notes on the brief's figures

Two quoted figures in the build brief do not divide out from its own
numbers, so the app shows the derived values and the verify script
documents them:

- Cycle 3 break-even is quoted as 424.08, but 1,443,660 ÷ 3,404 kg =
  **424.11**. The app uses 424.11.
- Cycle 4 mortality is quoted as 2.5%; exactly it is 62 ÷ 2,500 = 2.48%,
  which displays as 2.5% at one decimal.
- Cycle 3's calendar: placed 10 Nov, 38 days, Closed — its sale date falls
  17 Dec 2026, after the demo "today" of 8 Dec 2026. The data is kept as
  specified; the sale and its payments are dated 17 Dec.
- Cycle 2 (Shed B, ends 18 Nov) and Cycle 4 (Shed B, placed 14 Nov) overlap
  by 4 days in the brief's dates. The shed-occupancy rule blocks only a
  *Running* cycle in a shed, so Cycle 4 stands as specified.

## Design

Cream background + farm green (#2e7d32 / #1b5e20). English-only UI. One
small light-grey Roman Urdu footer line: "Har cycle ka nafa, pehle se
pata." No emojis in the UI. Mobile-responsive.
