// Verification script for Broiler Cycle P&L data layer.
// Run: node scripts/verify.mjs
// Every target below must reconcile — the script exits non-zero on any failure.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  buildSeed, seasonTotals, cycleFeedByType, cycleFeedKg, cycleFeedCost,
  cycleMortality, cycleMortalityPct, cycleMedicineCost, cycleDocCost,
  cycleOtherCost, cycleTotalCost, cycleSoldBirds, cycleLiveKg, cycleRevenue,
  cycleProfit, cycleProfitPerBird, cycleFCR, cycleBreakEven, cycleCollected,
  cycleOutstanding, feedStockByType, checkShedOccupancy, checkSaleConflict,
  arthiTotals, supplierOutstanding, dailyRowsFor, vaccScheduleFor,
} from '../src/lib/data.js';

const s = buildSeed();
let fail = 0;
const check = (name, got, want) => {
  const ok = got === want;
  if (!ok) fail++;
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}: got ${got}, want ${want}`);
};
const checkNum = (name, got, want) => check(name, Number(got.toFixed(2)), want);

const c1 = s.cycles.find((c) => c.id === 'c1');
const c2 = s.cycles.find((c) => c.id === 'c2');
const c3 = s.cycles.find((c) => c.id === 'c3');
const c4 = s.cycles.find((c) => c.id === 'c4');

// ---- Daily rows are generated and sum exactly to the cycle params ----
check('c1 daily rows', dailyRowsFor(s, 'c1').length, 35);
check('c2 daily rows', dailyRowsFor(s, 'c2').length, 35);
check('c3 daily rows', dailyRowsFor(s, 'c3').length, 38);
check('c4 daily rows (logged so far)', dailyRowsFor(s, 'c4').length, 24);
for (const c of [c1, c2, c3, c4]) {
  const byType = cycleFeedByType(s, c);
  check(`${c.id} starter kg from rows`, byType.starter, c.feedPlan.starter);
  check(`${c.id} grower kg from rows`, byType.grower, c.feedPlan.grower);
  check(`${c.id} finisher kg from rows`, byType.finisher, c.feedPlan.finisher);
  check(`${c.id} mortality from rows`, cycleMortality(s, c), c.mortalityTotal);
}
check('c1 feed kg total', cycleFeedKg(s, c1), 6460);
check('c2 feed kg total', cycleFeedKg(s, c2), 5328);
check('c3 feed kg total', cycleFeedKg(s, c3), 6978);
check('c4 feed kg so far', cycleFeedKg(s, c4), 3850);
check('c1 feed cost (rows x rates)', cycleFeedCost(s, c1), 975400);
check('c2 feed cost (rows x rates)', cycleFeedCost(s, c2), 804510);
check('c3 feed cost (rows x rates)', cycleFeedCost(s, c3), 1053660);
check('c4 feed cost so far', cycleFeedCost(s, c4), 588500);
check('c1 medicine from rows', cycleMedicineCost(s, c1), 45000);
check('c2 medicine from rows', cycleMedicineCost(s, c2), 30000);
check('c3 medicine from rows (incl. CRD lump)', cycleMedicineCost(s, c3), 60000);
check('c4 medicine so far', cycleMedicineCost(s, c4), 18000);

// ---- Per-cycle money ----
check('c1 DOC cost', cycleDocCost(c1), 200000);
check('c2 DOC cost', cycleDocCost(c2), 150000);
check('c3 DOC cost', cycleDocCost(c3), 220000);
check('c4 DOC cost', cycleDocCost(c4), 245000);
check('c1 other cost (expense rows)', cycleOtherCost(s, c1), 56000);
check('c2 other cost (expense rows)', cycleOtherCost(s, c2), 12600);
check('c3 other cost (expense rows)', cycleOtherCost(s, c3), 50000);
check('c4 other cost so far', cycleOtherCost(s, c4), 14000);
for (const [c, want] of [[c1, 60000], [c2, 45000], [c3, 60000]]) {
  const ps = s.paySheet.filter((p) => p.cycleId === c.id).reduce((a, p) => a + p.amount, 0);
  check(`${c.id} pay sheet sums to labour cost`, ps, want);
}
check('c1 total cost', cycleTotalCost(s, c1), 1336400);
check('c2 total cost', cycleTotalCost(s, c2), 1042110);
check('c3 total cost', cycleTotalCost(s, c3), 1443660);
check('c1 sold birds', cycleSoldBirds(s, c1), 1900);
check('c2 sold birds', cycleSoldBirds(s, c2), 1440);
check('c3 sold birds', cycleSoldBirds(s, c3), 1840);
check('c4 live birds so far', cycleSoldBirds(s, c4), 2438);
check('c1 live kg', cycleLiveKg(s, c1), 3800);
check('c2 live kg', cycleLiveKg(s, c2), 2880);
check('c3 live kg', cycleLiveKg(s, c3), 3404);
check('c1 revenue', cycleRevenue(s, c1), 1463000);
check('c2 revenue', cycleRevenue(s, c2), 1042560);
check('c3 revenue', cycleRevenue(s, c3), 1327560);
check('c1 profit', cycleProfit(s, c1), 126600);
check('c2 profit', cycleProfit(s, c2), 450);
check('c3 profit (LOSS)', cycleProfit(s, c3), -116100);
checkNum('c1 profit per bird', cycleProfitPerBird(s, c1), 66.63);
checkNum('c2 profit per bird', cycleProfitPerBird(s, c2), 0.31);
checkNum('c3 profit per bird', cycleProfitPerBird(s, c3), -63.10);
checkNum('c1 FCR', cycleFCR(s, c1), 1.7);
checkNum('c2 FCR', cycleFCR(s, c2), 1.85);
checkNum('c3 FCR', cycleFCR(s, c3), 2.05);
checkNum('c1 mortality %', cycleMortalityPct(s, c1), 5.0);
checkNum('c2 mortality %', cycleMortalityPct(s, c2), 4.0);
checkNum('c3 mortality %', cycleMortalityPct(s, c3), 8.0);
// c4: 62/2500 = 2.48% exactly; the brief quotes it rounded to 1 decimal (2.5%).
check('c4 mortality % (1dp)', Number(cycleMortalityPct(s, c4).toFixed(1)), 2.5);
checkNum('c1 break-even Rs/kg', cycleBreakEven(s, c1), 351.68);
checkNum('c2 break-even Rs/kg', cycleBreakEven(s, c2), 361.84);
// NOTE: the brief quotes c3 break-even as 424.08, but its own numbers give
// 1,443,660 / 3,404 kg = 424.11 — the derived value is what the app shows.
checkNum('c3 break-even Rs/kg', cycleBreakEven(s, c3), 424.11);

// ---- Collections reconcile ----
check('c1 collected (payment rows)', cycleCollected(s, c1), 1200000);
check('c2 collected (payment rows)', cycleCollected(s, c2), 1042560);
check('c3 collected (payment rows)', cycleCollected(s, c3), 900000);
check('c1 outstanding', cycleOutstanding(s, c1), 263000);
check('c2 outstanding', cycleOutstanding(s, c2), 0);
check('c3 outstanding', cycleOutstanding(s, c3), 427560);
for (const c of [c1, c2, c3]) {
  check(`${c.id} revenue = collected + outstanding`, cycleCollected(s, c) + cycleOutstanding(s, c), cycleRevenue(s, c));
}

// ---- Season (3 closed cycles) ----
const t = seasonTotals(s);
check('season revenue', t.revenue, 3833120);
check('season cost', t.cost, 3822170);
check('season profit', t.profit, 10950);
check('season profit = revenue - cost', t.revenue - t.cost, t.profit);
check('season collected', t.collected, 3142560);
check('season outstanding', t.outstanding, 690560);
check('season revenue = collected + outstanding', t.collected + t.outstanding, t.revenue);
check('season feed kg', t.feedKg, 6460 + 5328 + 6978);
check('season birds sold', t.birds, 1900 + 1440 + 1840);
check('loss cycles count', t.lossCycles.length, 1);
check('loss cycle is c3', t.lossCycles[0]?.id, 'c3');
// Red line is 5%: Cycle 1 sits exactly on it (5.0%) and Cycle 3 is over it (8.0%).
check('red mortality cycles count', t.redMortality.length, 2);
check('top outstanding cycle', t.topOutstanding.cycle.id, 'c3');
check('top outstanding amount', t.topOutstanding.out, 427560);

// ---- Feed stock reconciles ----
const stock = feedStockByType(s);
check('starter purchased kg', stock.starter.purchased, 7000);
check('grower purchased kg', stock.grower.purchased, 11000);
check('finisher purchased kg', stock.finisher.purchased, 6000);
check('starter opening kg', stock.starter.opening, 1100);
check('grower opening kg', stock.grower.opening, 2000);
check('finisher opening kg', stock.finisher.opening, 1516);
check('starter consumed kg', stock.starter.consumed, 6100);
check('grower consumed kg', stock.grower.consumed, 10250);
check('finisher consumed kg', stock.finisher.consumed, 6266);
check('total feed consumed kg', stock.starter.consumed + stock.grower.consumed + stock.finisher.consumed, 22616);
check('starter on hand kg', stock.starter.onHand, 2000);
check('grower on hand kg', stock.grower.onHand, 2750);
check('finisher on hand kg', stock.finisher.onHand, 1250);
check('total on-hand kg', stock.totalOnHand, 6000);
check('starter bags (50 kg)', stock.starter.bags, 40);
check('grower bags (50 kg)', stock.grower.bags, 55);
check('finisher bags (50 kg)', stock.finisher.bags, 25);

// ---- Shed occupancy rule ----
const occSh2 = checkShedOccupancy(s, 'sh2');
console.log(`${occSh2 && occSh2.includes('Cycle 4') ? 'PASS' : 'FAIL'}  placing in Shed B rejected, names the running cycle: ${occSh2 || 'NOT REJECTED'}`);
if (!occSh2 || !occSh2.includes('Cycle 4')) fail++;
check('placing in Shed A is free (no running cycle)', checkShedOccupancy(s, 'sh1'), null);
check('editing the running cycle itself does not self-block', checkShedOccupancy(s, 'sh2', 'c4'), null);

// ---- Same-arthi same-day sale conflict rule ----
const clashAppt = checkSaleConflict(s, { arthiId: 'ar1', date: '2026-12-19' });
console.log(`${clashAppt.length > 0 ? 'PASS' : 'FAIL'}  arthi ar1 on 19 Dec conflicts with booked appointment: ${clashAppt.map((c) => c.detail).join(' | ') || 'NONE'}`);
if (clashAppt.length === 0) fail++;
const clashSale = checkSaleConflict(s, { arthiId: 'ar1', date: '2026-11-04' });
console.log(`${clashSale.length > 0 ? 'PASS' : 'FAIL'}  arthi ar1 on 4 Nov conflicts with Cycle 1 sale: ${clashSale.map((c) => c.detail).join(' | ') || 'NONE'}`);
if (clashSale.length === 0) fail++;
check('different arthi same day is free', checkSaleConflict(s, { arthiId: 'ar2', date: '2026-12-19' }).length, 0);
check('same arthi different day is free', checkSaleConflict(s, { arthiId: 'ar1', date: '2026-12-21' }).length, 0);

// ---- Arthi totals ----
const a1 = arthiTotals(s, 'ar1');
check('arthi ar1 total sold', a1.sold, 2790560);
check('arthi ar1 collected', a1.collected, 2100000);
check('arthi ar1 outstanding', a1.outstanding, 690560);
const a2 = arthiTotals(s, 'ar2');
check('arthi ar2 total sold', a2.sold, 1042560);
check('arthi ar2 outstanding', a2.outstanding, 0);

// ---- Supplier payables ----
check('National Feed Mills outstanding', supplierOutstanding(s, 'sup1').outstanding, 640000);
check('National Feed Mills billed', supplierOutstanding(s, 'sup1').billed, 3640000);
check('Al-Noor Hatchery outstanding', supplierOutstanding(s, 'sup2').outstanding, 0);
check('VetCare Pharma outstanding', supplierOutstanding(s, 'sup3').outstanding, 33000);

// ---- Vaccination schedule ----
const c4vacc = vaccScheduleFor(s, c4);
check('c4 ND day 7 done', c4vacc.find((v) => v.day === 7)?.done, true);
check('c4 IBD day 14 done', c4vacc.find((v) => v.day === 14)?.done, true);
check('c4 ND Booster day 21 done', c4vacc.find((v) => v.day === 21)?.done, true);
check('c4 ND cost', c4vacc.find((v) => v.day === 7)?.amount, 6000);

// ---- No secrets in code ----
const here = path.dirname(fileURLToPath(import.meta.url));
const srcDir = path.join(here, '..', 'src');
const srcFiles = [];
(function walk(dir) {
  for (const f of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, f.name);
    if (f.isDirectory()) walk(p);
    else if (/\.(js|jsx)$/.test(f.name)) srcFiles.push(p);
  }
})(srcDir);
let secretHits = [];
for (const f of srcFiles) {
  const text = fs.readFileSync(f, 'utf8');
  for (const pat of [/gsk_[A-Za-z0-9]/, /sk-[A-Za-z0-9]{10,}/, /sk-ant-[A-Za-z0-9]/, /Bearer\s+gsk_/, /api[_-]?key\s*[:=]\s*['"][^'"]+['"]/i]) {
    if (pat.test(text)) secretHits.push(`${path.relative(here, f)} matches ${pat}`);
  }
}
console.log(`${secretHits.length === 0 ? 'PASS' : 'FAIL'}  no API-key / secret literals in src/: ${secretHits.join(' | ') || 'clean'}`);
if (secretHits.length) fail++;
check('seed Groq key is empty', s.settings.groqApiKey, '');

console.log(fail === 0 ? '\nALL CHECKS PASSED' : `\n${fail} CHECK(S) FAILED`);
process.exit(fail === 0 ? 0 : 1);
