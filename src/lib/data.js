// Broiler Cycle P&L — data layer
// Demo farm: Al-Noor Poultry Farm, Khanewal Road, Multan
// Verification targets (must reconcile — see scripts/verify.mjs):
//   Cycle 1 profit Rs 126,600 | Cycle 2 profit Rs 450 | Cycle 3 LOSS Rs 116,100
//   Season (3 closed): revenue 3,833,120 = cost 3,822,170 + profit 10,950
//   Collected 3,142,560 + outstanding 690,560 = revenue 3,833,120
//   FCR 1.70 / 1.85 / 2.05 | mortality 5.0% / 4.0% / 8.0% / 2.5%
//   Break-even 351.68 / 361.84 / 424.11 Rs/kg (brief quotes 424.08 for Cycle 3,
//   but its own cost/kg figures divide to 424.11 — see scripts/verify.mjs)
//   Feed consumed 22,616 kg | on hand 6,000 kg (starter 2,000 / grower 2,750 / finisher 1,250)
//
// GENERATOR RULE: daily-log rows are GENERATED from cycle params (feed plan,
// mortality total, medicine plan). Cycle totals are DERIVED by summing those
// rows (+ the stored per-kg feed rates) — never hard-coded separately.

export const STORE_KEY = 'broiler-cycle-pl-v1';

export const fmtPKR = (n) =>
  'Rs ' + Math.round(n).toLocaleString('en-US');

export const fmtDate = (iso) => {
  if (!iso) return '-';
  const d = new Date(iso + 'T00:00:00');
  return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
};

export const todayISO = () => {
  // Demo "today" is fixed to the season's working date so the dashboard
  // shows the real season state. Change to new Date() in production use.
  return '2026-12-08';
};

export const addDaysISO = (iso, n) => {
  const d = new Date(iso + 'T00:00:00');
  d.setDate(d.getDate() + n);
  return d.toISOString().slice(0, 10);
};

export const uid = (prefix) => prefix + Date.now().toString(36) + Math.floor(Math.random() * 1e4).toString(36);

// ---------------------------------------------------------------- generator
// Integer distribution across N days; remainder lands on the last day.
export function distribute(total, days) {
  if (days <= 0) return [];
  const base = Math.floor(total / days);
  const rows = new Array(days).fill(base);
  rows[days - 1] += total - base * days;
  return rows;
}

// Feed type for a cycle day: 1-10 starter, 11-25 grower, 26+ finisher.
export const feedTypeForDay = (day) => (day <= 10 ? 'starter' : day <= 25 ? 'grower' : 'finisher');

export function generateDailyRows(cycle, settings) {
  const rows = [];
  const nDays = cycle.status === 'Running' ? cycle.daysLogged : cycle.days;
  const ranges = { starter: [1, 10], grower: [11, 25], finisher: [26, nDays] };
  const feedByDay = {};
  for (const type of ['starter', 'grower', 'finisher']) {
    const [from, to] = ranges[type];
    const n = Math.max(0, Math.min(to, nDays) - from + 1);
    if (n <= 0 || !cycle.feedPlan[type]) continue;
    const dist = distribute(cycle.feedPlan[type], n);
    for (let i = 0; i < n; i++) feedByDay[from + i] = { type, kg: dist[i] };
  }
  const mort = distribute(cycle.mortalityTotal, nDays);
  const medByDay = {};
  for (const m of cycle.medicinePlan || []) medByDay[m.day] = { amount: m.amount, note: `${m.vaccine} vaccination` };
  for (const m of cycle.medicineExtra || []) medByDay[m.day] = { amount: m.amount, note: m.note };
  for (let day = 1; day <= nDays; day++) {
    const feed = feedByDay[day] || { type: feedTypeForDay(day), kg: 0 };
    const med = medByDay[day] || { amount: 0, note: '' };
    rows.push({
      id: `dl-${cycle.id}-d${day}`,
      cycleId: cycle.id,
      day,
      date: addDaysISO(cycle.placedDate, day - 1),
      feedType: feed.type,
      feedKg: feed.kg,
      mortality: mort[day - 1],
      medicine: med.amount,
      note: med.note,
    });
  }
  return rows;
}

// ---------------------------------------------------------------- seed data
export function buildSeed() {
  const settings = {
    farmName: 'Al-Noor Poultry Farm',
    phone: '0300-7654321',
    whatsapp: '923007654321',
    address: 'Khanewal Road, Multan',
    fcrGood: 1.7,
    fcrWatch: 1.9,
    mortalityAmber: 3,
    mortalityRed: 5,
    bagWeightKg: 50,
    feedRates: { starter: 160, grower: 150, finisher: 145 },
    saleCommission: 5000,
    vaccSchedule: [
      { day: 7, vaccine: 'ND' },
      { day: 14, vaccine: 'IBD' },
      { day: 21, vaccine: 'ND Booster' },
    ],
    groqApiKey: '',
    lowStockKg: 1500,
  };

  const cycles = [
    {
      id: 'c1', shedId: 'sh1', placedDate: '2026-10-01', days: 35, status: 'Closed',
      docCount: 2000, docRate: 100,
      feedPlan: { starter: 1720, grower: 2580, finisher: 2160 },
      mortalityTotal: 100,
      medicinePlan: [
        { day: 7, amount: 15000, vaccine: 'ND' },
        { day: 14, amount: 15000, vaccine: 'IBD' },
        { day: 21, amount: 15000, vaccine: 'ND Booster' },
      ],
      medicineExtra: [],
      labourCost: 60000,
      avgWeightKg: 2.0, saleRate: 385, saleDate: '2026-11-04', arthiId: 'ar1',
    },
    {
      id: 'c2', shedId: 'sh2', placedDate: '2026-10-15', days: 35, status: 'Closed',
      docCount: 1500, docRate: 100,
      feedPlan: { starter: 1420, grower: 2130, finisher: 1778 },
      mortalityTotal: 60,
      medicinePlan: [
        { day: 7, amount: 10000, vaccine: 'ND' },
        { day: 14, amount: 10000, vaccine: 'IBD' },
        { day: 21, amount: 10000, vaccine: 'ND Booster' },
      ],
      medicineExtra: [],
      labourCost: 45000,
      avgWeightKg: 2.0, saleRate: 362, saleDate: '2026-11-18', arthiId: 'ar2',
    },
    {
      id: 'c3', shedId: 'sh1', placedDate: '2026-11-10', days: 38, status: 'Closed',
      docCount: 2000, docRate: 110,
      feedPlan: { starter: 1860, grower: 2790, finisher: 2328 },
      mortalityTotal: 160,
      medicinePlan: [
        { day: 7, amount: 15000, vaccine: 'ND' },
        { day: 14, amount: 15000, vaccine: 'IBD' },
        { day: 21, amount: 15000, vaccine: 'ND Booster' },
      ],
      medicineExtra: [{ day: 30, amount: 15000, note: 'CRD treatment (disease outbreak)' }],
      labourCost: 60000,
      avgWeightKg: 1.85, saleRate: 390, saleDate: '2026-12-17', arthiId: 'ar1',
    },
    {
      id: 'c4', shedId: 'sh2', placedDate: '2026-11-14', days: 38, daysLogged: 24, status: 'Running',
      docCount: 2500, docRate: 98,
      feedPlan: { starter: 1100, grower: 2750, finisher: 0 },
      mortalityTotal: 62,
      medicinePlan: [
        { day: 7, amount: 6000, vaccine: 'ND' },
        { day: 14, amount: 6000, vaccine: 'IBD' },
        { day: 21, amount: 6000, vaccine: 'ND Booster' },
      ],
      medicineExtra: [],
      labourCost: 0,
      avgWeightKg: 0, saleRate: 0, saleDate: '', arthiId: 'ar1',
      expectedSaleDate: '2026-12-19',
    },
  ];

  const dailyLog = cycles.flatMap((c) => generateDailyRows(c, settings));

  return {
    settings,
    sheds: [
      {
        id: 'sh1', name: 'Shed A', capacity: 2500, litterType: 'Rice husk',
        cleaning: [
          { date: '2026-09-28', note: 'Deep clean + disinfection before Cycle 1' },
          { date: '2026-11-06', note: 'Litter change + wash between Cycle 1 and Cycle 3' },
        ],
      },
      {
        id: 'sh2', name: 'Shed B', capacity: 2000, litterType: 'Wood shavings',
        cleaning: [
          { date: '2026-10-12', note: 'Deep clean + disinfection before Cycle 2' },
        ],
      },
    ],
    cycles,
    dailyLog,
    arthis: [
      { id: 'ar1', name: 'Haji Allah Ditta', mandi: 'Multan Mandi', phone: '0301-1112233' },
      { id: 'ar2', name: 'Ahmed Raza', mandi: 'Khanewal Mandi', phone: '0302-2223344' },
    ],
    sales: [
      { id: 'sa1', cycleId: 'c1', arthiId: 'ar1', date: '2026-11-04', birds: 1900, kg: 3800, rate: 385, amount: 1463000, commission: 5000 },
      { id: 'sa2', cycleId: 'c2', arthiId: 'ar2', date: '2026-11-18', birds: 1440, kg: 2880, rate: 362, amount: 1042560, commission: 5000 },
      { id: 'sa3', cycleId: 'c3', arthiId: 'ar1', date: '2026-12-17', birds: 1840, kg: 3404, rate: 390, amount: 1327560, commission: 5000 },
    ],
    appointments: [
      { id: 'ap1', arthiId: 'ar1', cycleId: 'c4', date: '2026-12-19', time: '10:00', status: 'Booked', note: 'Cycle 4 sale — expected 2,400+ birds' },
      { id: 'ap2', arthiId: 'ar2', cycleId: 'c4', date: '2026-12-20', time: '11:00', status: 'Booked', note: 'Backup buyer for Cycle 4 if Haji Allah Ditta passes' },
    ],
    payments: [
      { id: 'py1', cycleId: 'c1', date: '2026-11-04', amount: 700000, method: 'Cash', note: 'Sale day cash' },
      { id: 'py2', cycleId: 'c1', date: '2026-11-06', amount: 500000, method: 'Bank', note: 'Bank transfer' },
      { id: 'py3', cycleId: 'c2', date: '2026-11-18', amount: 600000, method: 'Cash', note: 'Sale day cash' },
      { id: 'py4', cycleId: 'c2', date: '2026-11-20', amount: 442560, method: 'Bank', note: 'Final settlement' },
      { id: 'py5', cycleId: 'c3', date: '2026-12-17', amount: 500000, method: 'Cash', note: 'Sale day cash' },
      { id: 'py6', cycleId: 'c3', date: '2026-12-17', amount: 400000, method: 'Bank', note: 'Bank transfer' },
    ],
    // Expenses per cycle — rows sum exactly to each cycle's otherCost.
    expenses: [
      { id: 'ex1', cycleId: 'c1', date: '2026-10-05', category: 'Litter', amount: 18000, note: 'Rice husk litter' },
      { id: 'ex2', cycleId: 'c1', date: '2026-11-02', category: 'Electricity', amount: 22000, note: 'October electricity bill' },
      { id: 'ex3', cycleId: 'c1', date: '2026-11-04', category: 'Transport', amount: 11000, note: 'Birds to Multan Mandi' },
      { id: 'ex4', cycleId: 'c1', date: '2026-11-04', category: 'Commission', amount: 5000, note: 'Arthi commission — Haji Allah Ditta' },
      { id: 'ex5', cycleId: 'c2', date: '2026-10-18', category: 'Litter', amount: 4000, note: 'Wood shavings top-up' },
      { id: 'ex6', cycleId: 'c2', date: '2026-11-16', category: 'Electricity', amount: 3600, note: 'October electricity bill' },
      { id: 'ex7', cycleId: 'c2', date: '2026-11-18', category: 'Commission', amount: 5000, note: 'Arthi commission — Ahmed Raza' },
      { id: 'ex8', cycleId: 'c3', date: '2026-11-12', category: 'Litter', amount: 15000, note: 'Rice husk litter' },
      { id: 'ex9', cycleId: 'c3', date: '2026-12-05', category: 'Electricity', amount: 20000, note: 'November electricity bill' },
      { id: 'ex10', cycleId: 'c3', date: '2026-12-17', category: 'Transport', amount: 10000, note: 'Birds to Multan Mandi' },
      { id: 'ex11', cycleId: 'c3', date: '2026-12-17', category: 'Commission', amount: 5000, note: 'Arthi commission — Haji Allah Ditta' },
      { id: 'ex12', cycleId: 'c4', date: '2026-11-16', category: 'Litter', amount: 6000, note: 'Wood shavings litter' },
      { id: 'ex13', cycleId: 'c4', date: '2026-12-01', category: 'Electricity', amount: 8000, note: 'November electricity bill (part)' },
    ],
    workers: [
      { id: 'w1', name: 'Muhammad Aslam', role: 'Shed Worker', dailyWage: 700 },
      { id: 'w2', name: 'Abdul Ghaffar', role: 'Shed Worker', dailyWage: 700 },
      { id: 'w3', name: 'Naveed Ahmed', role: 'Helper', dailyWage: 500 },
      { id: 'w4', name: 'Rana Saleem', role: 'Supervisor', dailyWage: 1000 },
    ],
    // Pay sheet — rows per cycle sum exactly to the cycle's labourCost.
    paySheet: [
      { id: 'ps1', cycleId: 'c1', workerId: 'w1', amount: 18000, note: 'Cycle 1 wages' },
      { id: 'ps2', cycleId: 'c1', workerId: 'w2', amount: 18000, note: 'Cycle 1 wages' },
      { id: 'ps3', cycleId: 'c1', workerId: 'w3', amount: 12000, note: 'Cycle 1 wages' },
      { id: 'ps4', cycleId: 'c1', workerId: 'w4', amount: 12000, note: 'Cycle 1 wages' },
      { id: 'ps5', cycleId: 'c2', workerId: 'w1', amount: 13500, note: 'Cycle 2 wages' },
      { id: 'ps6', cycleId: 'c2', workerId: 'w2', amount: 13500, note: 'Cycle 2 wages' },
      { id: 'ps7', cycleId: 'c2', workerId: 'w3', amount: 9000, note: 'Cycle 2 wages' },
      { id: 'ps8', cycleId: 'c2', workerId: 'w4', amount: 9000, note: 'Cycle 2 wages' },
      { id: 'ps9', cycleId: 'c3', workerId: 'w1', amount: 18000, note: 'Cycle 3 wages' },
      { id: 'ps10', cycleId: 'c3', workerId: 'w2', amount: 18000, note: 'Cycle 3 wages' },
      { id: 'ps11', cycleId: 'c3', workerId: 'w3', amount: 12000, note: 'Cycle 3 wages' },
      { id: 'ps12', cycleId: 'c3', workerId: 'w4', amount: 12000, note: 'Cycle 3 wages' },
    ],
    // Attendance — recent days for the running cycle; today (8 Dec) is unmarked
    // so workers can self-mark at the top of the Labour view.
    attendance: [
      { id: 'at1', workerId: 'w1', date: '2026-12-01', status: 'Present', markedBy: 'self' },
      { id: 'at2', workerId: 'w2', date: '2026-12-01', status: 'Present', markedBy: 'self' },
      { id: 'at3', workerId: 'w3', date: '2026-12-01', status: 'Present', markedBy: 'self' },
      { id: 'at4', workerId: 'w4', date: '2026-12-01', status: 'Present', markedBy: 'self' },
      { id: 'at5', workerId: 'w1', date: '2026-12-02', status: 'Present', markedBy: 'self' },
      { id: 'at6', workerId: 'w2', date: '2026-12-02', status: 'Present', markedBy: 'self' },
      { id: 'at7', workerId: 'w3', date: '2026-12-02', status: 'Present', markedBy: 'self' },
      { id: 'at8', workerId: 'w4', date: '2026-12-02', status: 'Present', markedBy: 'self' },
      { id: 'at9', workerId: 'w1', date: '2026-12-03', status: 'Present', markedBy: 'self' },
      { id: 'at10', workerId: 'w2', date: '2026-12-03', status: 'Present', markedBy: 'self' },
      { id: 'at11', workerId: 'w3', date: '2026-12-03', status: 'Absent', markedBy: 'owner', note: 'Sick leave' },
      { id: 'at12', workerId: 'w4', date: '2026-12-03', status: 'Present', markedBy: 'self' },
      { id: 'at13', workerId: 'w1', date: '2026-12-04', status: 'Present', markedBy: 'self' },
      { id: 'at14', workerId: 'w2', date: '2026-12-04', status: 'Present', markedBy: 'self' },
      { id: 'at15', workerId: 'w3', date: '2026-12-04', status: 'Present', markedBy: 'self' },
      { id: 'at16', workerId: 'w4', date: '2026-12-04', status: 'Present', markedBy: 'self' },
      { id: 'at17', workerId: 'w1', date: '2026-12-05', status: 'Present', markedBy: 'self' },
      { id: 'at18', workerId: 'w2', date: '2026-12-05', status: 'Present', markedBy: 'self' },
      { id: 'at19', workerId: 'w3', date: '2026-12-05', status: 'Present', markedBy: 'self' },
      { id: 'at20', workerId: 'w4', date: '2026-12-05', status: 'Present', markedBy: 'self' },
      { id: 'at21', workerId: 'w1', date: '2026-12-06', status: 'Present', markedBy: 'self' },
      { id: 'at22', workerId: 'w2', date: '2026-12-06', status: 'Present', markedBy: 'self' },
      { id: 'at23', workerId: 'w3', date: '2026-12-06', status: 'Present', markedBy: 'self' },
      { id: 'at24', workerId: 'w4', date: '2026-12-06', status: 'Present', markedBy: 'self' },
      { id: 'at25', workerId: 'w1', date: '2026-12-07', status: 'Present', markedBy: 'self' },
      { id: 'at26', workerId: 'w2', date: '2026-12-07', status: 'Present', markedBy: 'self' },
      { id: 'at27', workerId: 'w3', date: '2026-12-07', status: 'Present', markedBy: 'self' },
      { id: 'at28', workerId: 'w4', date: '2026-12-07', status: 'Present', markedBy: 'self' },
    ],
    feedOpening: { starter: 1100, grower: 2000, finisher: 1516 },
    suppliers: [
      { id: 'sup1', name: 'National Feed Mills', supply: 'Broiler feed (starter / grower / finisher)', phone: '0303-3334455', cnic: '35202-3456789-3', credit: true },
      { id: 'sup2', name: 'Al-Noor Hatchery', supply: 'Day-old chicks (DOC)', phone: '0304-4445566', cnic: '', credit: false },
      { id: 'sup3', name: 'VetCare Pharma', supply: 'Vaccines & medicines', phone: '0305-5556677', cnic: '', credit: false },
    ],
    // Feed purchases — kg per type reconciles feed stock (7,000 / 11,000 / 6,000).
    purchases: [
      { id: 'pu1', supplierId: 'sup1', date: '2026-09-28', item: 'Starter feed 3,500 kg', feedType: 'starter', kg: 3500, bill: 560000, paid: 560000 },
      { id: 'pu2', supplierId: 'sup1', date: '2026-10-10', item: 'Starter feed 3,500 kg', feedType: 'starter', kg: 3500, bill: 560000, paid: 400000 },
      { id: 'pu3', supplierId: 'sup1', date: '2026-10-05', item: 'Grower feed 5,500 kg', feedType: 'grower', kg: 5500, bill: 825000, paid: 825000 },
      { id: 'pu4', supplierId: 'sup1', date: '2026-10-28', item: 'Grower feed 5,500 kg', feedType: 'grower', kg: 5500, bill: 825000, paid: 500000 },
      { id: 'pu5', supplierId: 'sup1', date: '2026-10-20', item: 'Finisher feed 3,000 kg', feedType: 'finisher', kg: 3000, bill: 435000, paid: 435000 },
      { id: 'pu6', supplierId: 'sup1', date: '2026-11-12', item: 'Finisher feed 3,000 kg', feedType: 'finisher', kg: 3000, bill: 435000, paid: 280000 },
      { id: 'pu7', supplierId: 'sup2', date: '2026-10-01', item: 'DOC 2,000 @ Rs 100 (Cycle 1)', feedType: '', kg: 0, bill: 200000, paid: 200000 },
      { id: 'pu8', supplierId: 'sup2', date: '2026-10-15', item: 'DOC 1,500 @ Rs 100 (Cycle 2)', feedType: '', kg: 0, bill: 150000, paid: 150000 },
      { id: 'pu9', supplierId: 'sup2', date: '2026-11-10', item: 'DOC 2,000 @ Rs 110 (Cycle 3)', feedType: '', kg: 0, bill: 220000, paid: 220000 },
      { id: 'pu10', supplierId: 'sup2', date: '2026-11-14', item: 'DOC 2,500 @ Rs 98 (Cycle 4)', feedType: '', kg: 0, bill: 245000, paid: 245000 },
      { id: 'pu11', supplierId: 'sup3', date: '2026-10-05', item: 'Vaccines — Cycle 1 (ND / IBD / ND Booster)', feedType: '', kg: 0, bill: 45000, paid: 45000 },
      { id: 'pu12', supplierId: 'sup3', date: '2026-10-18', item: 'Vaccines — Cycle 2 (ND / IBD / ND Booster)', feedType: '', kg: 0, bill: 30000, paid: 30000 },
      { id: 'pu13', supplierId: 'sup3', date: '2026-11-12', item: 'Vaccines + CRD treatment — Cycle 3', feedType: '', kg: 0, bill: 60000, paid: 30000 },
      { id: 'pu14', supplierId: 'sup3', date: '2026-11-20', item: 'Vaccines — Cycle 4 (ND / IBD / ND Booster)', feedType: '', kg: 0, bill: 18000, paid: 15000 },
    ],
    reminders: [
      { id: 'rm1', type: 'Payment due', cycleId: 'c1', done: false, text: 'Outstanding Rs 263,000 from Haji Allah Ditta (Cycle 1 sale, 4 Nov).' },
      { id: 'rm2', type: 'Payment due', cycleId: 'c3', done: false, text: 'Outstanding Rs 427,560 from Haji Allah Ditta (Cycle 3 sale, 17 Dec).' },
      { id: 'rm3', type: 'Feed order', cycleId: 'c4', done: false, text: 'Finisher feed low — 1,250 kg on hand. Cycle 4 needs finisher from day 26 (9 Dec). Order from National Feed Mills.' },
      { id: 'rm4', type: 'Sale day', cycleId: 'c4', done: false, text: 'Cycle 4 expected sale 19 Dec — appointment booked with Haji Allah Ditta at 10:00.' },
    ],
  };
}

// ---------------------------------------------------------------- persistence
export function loadStore() {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (raw) return JSON.parse(raw);
  } catch { /* corrupted storage -> reseed */ }
  const seed = buildSeed();
  try { localStorage.setItem(STORE_KEY, JSON.stringify(seed)); } catch { /* ignore */ }
  return seed;
}

export function saveStore(store) {
  try { localStorage.setItem(STORE_KEY, JSON.stringify(store)); } catch { /* ignore */ }
}

// ---------------------------------------------------------------- lookups
export const shedById = (s, id) => s.sheds.find((x) => x.id === id);
export const cycleById = (s, id) => s.cycles.find((c) => c.id === id);
export const arthiById = (s, id) => s.arthis.find((a) => a.id === id);
export const workerById = (s, id) => s.workers.find((w) => w.id === id);
export const supplierById = (s, id) => s.suppliers.find((x) => x.id === id);
export const dailyRowsFor = (s, cycleId) =>
  s.dailyLog.filter((r) => r.cycleId === cycleId).sort((a, b) => a.day - b.day);

// ---------------------------------------------------------------- cycle math (all derived from daily rows + rates)
// Feed kg by type for a cycle, summed from its daily-log rows.
export function cycleFeedByType(s, cycle) {
  const out = { starter: 0, grower: 0, finisher: 0 };
  for (const r of dailyRowsFor(s, cycle.id)) out[r.feedType] = (out[r.feedType] || 0) + r.feedKg;
  return out;
}
export const cycleFeedKg = (s, cycle) => {
  const t = cycleFeedByType(s, cycle);
  return t.starter + t.grower + t.finisher;
};
export const cycleFeedCost = (s, cycle) => {
  const t = cycleFeedByType(s, cycle);
  const r = s.settings.feedRates;
  return t.starter * r.starter + t.grower * r.grower + t.finisher * r.finisher;
};
export const cycleMortality = (s, cycle) =>
  dailyRowsFor(s, cycle.id).reduce((a, r) => a + r.mortality, 0);
export const cycleMortalityPct = (s, cycle) =>
  cycle.docCount ? (cycleMortality(s, cycle) / cycle.docCount) * 100 : 0;
export const cycleMedicineCost = (s, cycle) =>
  dailyRowsFor(s, cycle.id).reduce((a, r) => a + r.medicine, 0);
export const cycleDocCost = (cycle) => cycle.docCount * cycle.docRate;
export const cycleOtherCost = (s, cycle) =>
  s.expenses.filter((e) => e.cycleId === cycle.id).reduce((a, e) => a + e.amount, 0);
export const cycleLabourCost = (s, cycle) =>
  s.paySheet.filter((p) => p.cycleId === cycle.id).reduce((a, p) => a + p.amount, 0);
// Labour stored on the cycle is the plan; pay-sheet rows are the record.
// For closed cycles they must agree (verified). Running cycle: pay sheet is empty.
export const cycleTotalCost = (s, cycle) =>
  cycleDocCost(cycle) + cycleFeedCost(s, cycle) + cycleMedicineCost(s, cycle)
  + cycle.labourCost + cycleOtherCost(s, cycle);
export const cycleSoldBirds = (s, cycle) => cycle.docCount - cycleMortality(s, cycle);
export const cycleLiveKg = (s, cycle) => cycleSoldBirds(s, cycle) * (cycle.avgWeightKg || 0);
export const cycleRevenue = (s, cycle) =>
  cycle.status === 'Closed' ? cycleLiveKg(s, cycle) * cycle.saleRate : 0;
export const cycleProfit = (s, cycle) => cycleRevenue(s, cycle) - cycleTotalCost(s, cycle);
export const cycleProfitPerBird = (s, cycle) => {
  const birds = cycleSoldBirds(s, cycle);
  return birds ? cycleProfit(s, cycle) / birds : 0;
};
export const cycleFCR = (s, cycle) => {
  const kg = cycleLiveKg(s, cycle);
  return kg ? cycleFeedKg(s, cycle) / kg : 0;
};
export const cycleBreakEven = (s, cycle) => {
  const kg = cycleLiveKg(s, cycle);
  return kg ? cycleTotalCost(s, cycle) / kg : 0;
};
export const cycleCollected = (s, cycle) =>
  s.payments.filter((p) => p.cycleId === cycle.id).reduce((a, p) => a + p.amount, 0);
export const cycleOutstanding = (s, cycle) => cycleRevenue(s, cycle) - cycleCollected(s, cycle);
export const cycleDayToday = (cycle) => {
  if (cycle.status !== 'Running') return cycle.days;
  const placed = new Date(cycle.placedDate + 'T00:00:00');
  const today = new Date(todayISO() + 'T00:00:00');
  return Math.floor((today - placed) / 86400000) + 1;
};

export function fcrBand(s, fcr) {
  if (!fcr) return { label: '—', tone: 'grey' };
  if (fcr <= s.settings.fcrGood) return { label: 'Good', tone: 'green' };
  if (fcr <= s.settings.fcrWatch) return { label: 'Watch', tone: 'amber' };
  return { label: 'Poor', tone: 'red' };
}

export function mortalityTone(s, pct) {
  if (pct >= s.settings.mortalityRed) return 'red';
  if (pct >= s.settings.mortalityAmber) return 'amber';
  return 'green';
}

export function seasonTotals(s) {
  const closed = s.cycles.filter((c) => c.status === 'Closed');
  let revenue = 0, cost = 0, collected = 0, feedKg = 0, birds = 0, doc = 0, mortality = 0;
  for (const c of closed) {
    revenue += cycleRevenue(s, c);
    cost += cycleTotalCost(s, c);
    collected += cycleCollected(s, c);
    feedKg += cycleFeedKg(s, c);
    birds += cycleSoldBirds(s, c);
    doc += c.docCount;
    mortality += cycleMortality(s, c);
  }
  const outstanding = revenue - collected;
  const profit = revenue - cost;
  const running = s.cycles.find((c) => c.status === 'Running');
  const topOutstanding = [...closed]
    .map((c) => ({ cycle: c, out: cycleOutstanding(s, c) }))
    .sort((a, b) => b.out - a.out)[0];
  const lossCycles = closed.filter((c) => cycleProfit(s, c) < 0);
  const redMortality = closed.filter((c) => cycleMortalityPct(s, c) >= s.settings.mortalityRed);
  return { revenue, cost, collected, outstanding, profit, feedKg, birds, doc, mortality, running, topOutstanding, lossCycles, redMortality, closedCount: closed.length };
}

// ---------------------------------------------------------------- feed stock
export function feedStockByType(s) {
  const out = {};
  for (const type of ['starter', 'grower', 'finisher']) {
    const opening = s.feedOpening[type] || 0;
    const purchased = s.purchases.filter((p) => p.feedType === type).reduce((a, p) => a + (p.kg || 0), 0);
    const consumed = s.dailyLog.filter((r) => r.feedType === type).reduce((a, r) => a + r.feedKg, 0);
    const onHand = opening + purchased - consumed;
    out[type] = { opening, purchased, consumed, onHand, bags: Math.floor(onHand / s.settings.bagWeightKg) };
  }
  const total = Object.values(out).reduce((a, t) => a + t.onHand, 0);
  return { ...out, totalOnHand: total };
}

// ---------------------------------------------------------------- checks
// Shed occupancy: a shed with a Running cycle cannot take a new cycle.
// Returns null when free, otherwise an error message naming the running cycle.
export function checkShedOccupancy(s, shedId, excludeCycleId) {
  const running = s.cycles.find((c) => c.shedId === shedId && c.status === 'Running' && c.id !== excludeCycleId);
  if (!running) return null;
  const shed = shedById(s, shedId);
  return `${shed?.name || shedId} is occupied — Cycle ${running.id.replace('c', '')} (placed ${fmtDate(running.placedDate)}, ${running.docCount} chicks) is still Running there. Close or move that cycle first.`;
}

// Same arthi, same day: a sale or a booked appointment already exists.
// Returns [] when free, otherwise conflict details naming the existing record.
export function checkSaleConflict(s, cand) {
  const out = [];
  for (const sale of s.sales) {
    if (sale.id === cand.id) continue;
    if (sale.arthiId === cand.arthiId && sale.date === cand.date) {
      out.push({ type: 'sale', detail: `${arthiById(s, cand.arthiId)?.name || cand.arthiId} already bought Cycle ${sale.cycleId.replace('c', '')} on ${fmtDate(sale.date)} (${fmtPKR(sale.amount)}) — one sale per arthi per day.` });
    }
  }
  for (const ap of s.appointments) {
    if (ap.id === cand.id) continue;
    if (ap.status === 'Cancelled') continue;
    if (ap.arthiId === cand.arthiId && ap.date === cand.date) {
      out.push({ type: 'appointment', detail: `${arthiById(s, cand.arthiId)?.name || cand.arthiId} already has a booked appointment on ${fmtDate(ap.date)} (${ap.time}) — Cycle ${ap.cycleId.replace('c', '')}. Reschedule or cancel it first.` });
    }
  }
  return out;
}

// ---------------------------------------------------------------- aggregates
export function arthiTotals(s, arthiId) {
  const sales = s.sales.filter((x) => x.arthiId === arthiId);
  let sold = 0, collected = 0;
  for (const sale of sales) {
    sold += sale.amount;
    collected += cycleCollected(s, cycleById(s, sale.cycleId) || { id: sale.cycleId });
  }
  return { sales, sold, collected, outstanding: sold - collected };
}

export function supplierOutstanding(s, supplierId) {
  const bills = s.purchases.filter((p) => p.supplierId === supplierId);
  return {
    billed: bills.reduce((a, p) => a + p.bill, 0),
    paid: bills.reduce((a, p) => a + p.paid, 0),
    outstanding: bills.reduce((a, p) => a + (p.bill - p.paid), 0),
  };
}

export function ageingBucket(s, cycle) {
  const saleDate = cycle.saleDate || cycle.expectedSaleDate || todayISO();
  const days = Math.floor((new Date(todayISO() + 'T00:00:00') - new Date(saleDate + 'T00:00:00')) / 86400000);
  if (days <= 30) return '0–30 days';
  if (days <= 60) return '31–60 days';
  return '60+ days';
}

// Vaccination schedule status per cycle: due date + Done/Pending from daily rows.
export function vaccScheduleFor(s, cycle) {
  return s.settings.vaccSchedule.map((v) => {
    const date = addDaysISO(cycle.placedDate, v.day - 1);
    const row = s.dailyLog.find((r) => r.cycleId === cycle.id && r.day === v.day);
    const done = row && row.medicine > 0;
    const overdue = !done && date < todayISO() && cycle.status === 'Running';
    return { ...v, date, done, overdue, amount: row?.medicine || 0 };
  });
}
