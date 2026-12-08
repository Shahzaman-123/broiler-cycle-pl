// Operations views: Dashboard, Cycles, Sheds, Daily Log, Feed & Stock,
// Chicks & Hatchery, Medicine & Vaccination.
import React, { useMemo, useState } from 'react';
import {
  fmtPKR, fmtDate, todayISO, addDaysISO, shedById, cycleById, arthiById,
  workerById, supplierById, dailyRowsFor, cycleFeedByType, cycleFeedKg,
  cycleFeedCost, cycleMortality, cycleMortalityPct, cycleMedicineCost,
  cycleDocCost, cycleOtherCost, cycleLabourCost, cycleTotalCost,
  cycleSoldBirds, cycleLiveKg, cycleRevenue, cycleProfit, cycleProfitPerBird,
  cycleFCR, cycleBreakEven, cycleCollected, cycleOutstanding, cycleDayToday,
  fcrBand, mortalityTone, seasonTotals, feedStockByType, checkShedOccupancy,
  checkSaleConflict, arthiTotals, supplierOutstanding, ageingBucket,
  vaccScheduleFor, generateDailyRows, feedTypeForDay, uid,
} from '../lib/data.js';
import { Card, CardHead, Btn, Badge, statusTone, Field, inputCls, Modal, ConfirmModal, PrintArea } from '../components/ui.jsx';

const FEED_TYPES = ['starter', 'grower', 'finisher'];
const feedLabel = (t) => t.charAt(0).toUpperCase() + t.slice(1);

// ---------------------------------------------------------------- Dashboard
export function Dashboard({ s, go }) {
  const t = seasonTotals(s);
  const stock = feedStockByType(s);
  const lowStock = FEED_TYPES.filter((ty) => stock[ty].onHand < s.settings.lowStockKg);
  const running = t.running;
  const runCost = running ? cycleTotalCost(s, running) : 0;
  const runFeed = running ? cycleFeedKg(s, running) : 0;
  const stats = [
    { label: 'Season revenue (3 closed)', value: fmtPKR(t.revenue), sub: `${t.closedCount} closed cycles · ${t.birds.toLocaleString()} birds sold` },
    { label: 'Season profit', value: fmtPKR(t.profit), sub: `Cost ${fmtPKR(t.cost)} · margin ${t.revenue ? ((t.profit / t.revenue) * 100).toFixed(1) : 0}%` },
    { label: 'Collected', value: fmtPKR(t.collected), sub: 'Cash + bank across all sales' },
    { label: 'Outstanding (arthi)', value: fmtPKR(t.outstanding), sub: t.topOutstanding ? `Top: Cycle ${t.topOutstanding.cycle.id.replace('c', '')} — ${fmtPKR(t.topOutstanding.out)}` : '' },
    { label: 'Feed consumed (season)', value: `${t.feedKg.toLocaleString()} kg`, sub: `On hand now: ${stock.totalOnHand.toLocaleString()} kg` },
    { label: 'Running cycle', value: running ? `Cycle ${running.id.replace('c', '')} — day ${running.daysLogged} of ~${running.days}` : 'None', sub: running ? `Cost so far ${fmtPKR(runCost)} · feed ${runFeed.toLocaleString()} kg · mortality ${cycleMortalityPct(s, running).toFixed(1)}%` : '' },
    { label: 'Low feed alerts', value: String(lowStock.length), sub: lowStock.map((ty) => `${feedLabel(ty)} ${stock[ty].onHand.toLocaleString()} kg`).join(', ') || 'All feed above threshold' },
    { label: 'Mortality red flags', value: String(t.redMortality.length), sub: t.redMortality.map((c) => `Cycle ${c.id.replace('c', '')} ${cycleMortalityPct(s, c).toFixed(1)}%`).join(', ') || 'No cycle over the red line' },
  ];
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {stats.map((st) => (
          <Card key={st.label} className="p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-[#8a7f74]">{st.label}</p>
            <p className="mt-1 text-xl font-bold text-[#2e7d32]">{st.value}</p>
            <p className="mt-0.5 text-xs text-[#8a7f74]">{st.sub}</p>
          </Card>
        ))}
      </div>

      {t.lossCycles.length > 0 && (
        <Card className="border-l-4 border-l-[#9b1c1c] p-4">
          <p className="font-bold text-[#9b1c1c]">Loss-making cycles — review before the next placement</p>
          <ul className="mt-2 space-y-1 text-sm">
            {t.lossCycles.map((c) => (
              <li key={c.id}>• Cycle {c.id.replace('c', '')} ({shedById(s, c.shedId)?.name}, placed {fmtDate(c.placedDate)}): loss <b>{fmtPKR(cycleProfit(s, c))}</b> — FCR {cycleFCR(s, c).toFixed(2)} (Poor), mortality {cycleMortalityPct(s, c).toFixed(1)}%, break-even {fmtPKR(cycleBreakEven(s, c))}/kg vs sale {fmtPKR(c.saleRate)}/kg</li>
            ))}
          </ul>
        </Card>
      )}

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHead title="Cycle P&L at a glance" sub="Closed cycles — profit per bird and FCR" right={<Btn variant="ghost" onClick={() => go('pnl')}>Open P&L</Btn>} />
          <div className="p-4 text-sm">
            {s.cycles.filter((c) => !c.archived).map((c) => {
              const p = cycleProfit(s, c);
              const fcr = cycleFCR(s, c);
              const band = fcrBand(s, fcr);
              return (
                <p key={c.id} className="flex flex-wrap justify-between gap-2 border-b border-[#f7f1e6] py-2">
                  <span><b>Cycle {c.id.replace('c', '')}</b> — {shedById(s, c.shedId)?.name} · {fmtDate(c.placedDate)} · {c.docCount} chicks</span>
                  <span>
                    {c.status === 'Closed' ? (
                      <><span className={`font-bold ${p >= 0 ? 'text-[#1e6b2e]' : 'text-[#9b1c1c]'}`}>{fmtPKR(p)}</span> · FCR {fcr.toFixed(2)} <Badge tone={band.tone}>{band.label}</Badge></>
                    ) : (
                      <><Badge tone="amber">Running</Badge> <span className="text-[#8a7f74]">cost so far {fmtPKR(runCost)}</span></>
                    )}
                  </span>
                </p>
              );
            })}
          </div>
        </Card>
        <Card>
          <CardHead title="Feed stock now" sub={`Bag weight ${s.settings.bagWeightKg} kg · low-stock line ${s.settings.lowStockKg.toLocaleString()} kg`} right={<Btn variant="ghost" onClick={() => go('feed')}>Feed & Stock</Btn>} />
          <div className="p-4 text-sm">
            {FEED_TYPES.map((ty) => (
              <p key={ty} className="flex justify-between border-b border-[#f7f1e6] py-2">
                <span><b>{feedLabel(ty)}</b> — on hand {stock[ty].onHand.toLocaleString()} kg ({stock[ty].bags} bags)</span>
                {stock[ty].onHand < s.settings.lowStockKg
                  ? <Badge tone="red">LOW — order now</Badge>
                  : <Badge tone="green">OK</Badge>}
              </p>
            ))}
            <p className="pt-2 text-[#6b5f55]">Next: Cycle 4 needs finisher feed from day 26 (9 Dec) — about 2,600 kg for the rest of the cycle. Finisher on hand covers only half of it.</p>
          </div>
        </Card>
      </div>

      <Card>
        <CardHead title="Outstanding from arthis" sub="Sale amount minus collections — ageing shown" />
        <div className="p-4 text-sm">
          {s.cycles.filter((c) => c.status === 'Closed' && cycleOutstanding(s, c) > 0).map((c) => (
            <p key={c.id} className="border-b border-[#f7f1e6] py-2">
              <b>Cycle {c.id.replace('c', '')}</b> — {arthiById(s, c.arthiId)?.name} ({arthiById(s, c.arthiId)?.mandi}): sale {fmtPKR(cycleRevenue(s, c))} · collected {fmtPKR(cycleCollected(s, c))} · <span className="font-bold text-[#9b1c1c]">outstanding {fmtPKR(cycleOutstanding(s, c))}</span> · {ageingBucket(s, c)}
            </p>
          ))}
          {s.cycles.filter((c) => c.status === 'Closed' && cycleOutstanding(s, c) > 0).length === 0 && <p className="text-[#8a7f74]">No outstanding balances.</p>}
        </div>
      </Card>
    </div>
  );
}

// ---------------------------------------------------------------- Cycles
function CycleForm({ s, initial, onSave, onClose }) {
  const isNew = !initial;
  const [f, setF] = useState(initial ? {
    shedId: initial.shedId, placedDate: initial.placedDate, docCount: initial.docCount,
    docRate: initial.docRate, days: initial.days, status: initial.status,
    avgWeightKg: initial.avgWeightKg || '', saleRate: initial.saleRate || '',
    saleDate: initial.saleDate || '', arthiId: initial.arthiId || s.arthis[0]?.id || '',
    feedPlan: { ...initial.feedPlan },
  } : {
    shedId: s.sheds[0]?.id || '', placedDate: todayISO(), docCount: 2000, docRate: 100,
    days: 38, status: 'Running', avgWeightKg: '', saleRate: '', saleDate: '',
    arthiId: s.arthis[0]?.id || '', feedPlan: { starter: 1700, grower: 2600, finisher: 2200 },
  });
  const [err, setErr] = useState('');
  const [saving, setSaving] = useState(false);
  const set = (k, v) => setF((p) => ({ ...p, [k]: v }));
  const setFeed = (k, v) => setF((p) => ({ ...p, feedPlan: { ...p.feedPlan, [k]: Number(v) } }));
  const submit = (e) => {
    e.preventDefault();
    if (saving) return;
    if (f.docCount <= 0) return setErr('Chick count must be greater than 0.');
    const shed = shedById(s, f.shedId);
    if (shed && f.docCount > shed.capacity) return setErr(`${shed.name} holds ${shed.capacity} chicks — ${f.docCount} is over capacity.`);
    if (isNew || initial?.status === 'Running') {
      const occ = checkShedOccupancy(s, f.shedId, initial?.id);
      if (occ) return setErr('SHED OCCUPIED — cannot place: ' + occ);
    }
    if (f.status === 'Closed') {
      if (!f.avgWeightKg || Number(f.avgWeightKg) <= 0) return setErr('Average weight per bird is required to close a cycle.');
      if (!f.saleRate || Number(f.saleRate) <= 0) return setErr('Sale rate per kg is required to close a cycle.');
      if (!f.saleDate) return setErr('Sale date is required to close a cycle.');
    }
    setErr('');
    setSaving(true);
    setTimeout(() => { onSave(f); }, 250);
  };
  return (
    <form onSubmit={submit} className="space-y-3">
      <div className="grid grid-cols-2 gap-3">
        <Field label="Shed">
          <select className={inputCls} value={f.shedId} onChange={(e) => set('shedId', e.target.value)}>
            {s.sheds.map((sh) => <option key={sh.id} value={sh.id}>{sh.name} — capacity {sh.capacity}</option>)}
          </select>
        </Field>
        <Field label="Placement date"><input type="date" className={inputCls} value={f.placedDate} onChange={(e) => set('placedDate', e.target.value)} required /></Field>
        <Field label="Chicks placed (DOC)"><input type="number" min="1" className={inputCls} value={f.docCount} onChange={(e) => set('docCount', Number(e.target.value))} required /></Field>
        <Field label="DOC rate (Rs per chick)"><input type="number" min="1" className={inputCls} value={f.docRate} onChange={(e) => set('docRate', Number(e.target.value))} required /></Field>
        <Field label="Target cycle length (days)"><input type="number" min="1" max="60" className={inputCls} value={f.days} onChange={(e) => set('days', Number(e.target.value))} required /></Field>
        <Field label="Status">
          <select className={inputCls} value={f.status} onChange={(e) => set('status', e.target.value)}>
            <option>Running</option>
            <option>Closed</option>
          </select>
        </Field>
        <Field label="Feed plan — Starter kg (days 1–10)"><input type="number" min="0" className={inputCls} value={f.feedPlan.starter} onChange={(e) => setFeed('starter', e.target.value)} /></Field>
        <Field label="Feed plan — Grower kg (days 11–25)"><input type="number" min="0" className={inputCls} value={f.feedPlan.grower} onChange={(e) => setFeed('grower', e.target.value)} /></Field>
        <Field label="Feed plan — Finisher kg (day 26+)"><input type="number" min="0" className={inputCls} value={f.feedPlan.finisher} onChange={(e) => setFeed('finisher', e.target.value)} /></Field>
        <Field label="Average weight per bird (kg) — needed to close" hint="Closed cycles only"><input type="number" step="0.01" min="0" className={inputCls} value={f.avgWeightKg} onChange={(e) => set('avgWeightKg', e.target.value)} /></Field>
        <Field label="Sale rate (Rs per kg) — needed to close"><input type="number" min="0" className={inputCls} value={f.saleRate} onChange={(e) => set('saleRate', e.target.value)} /></Field>
        <Field label="Sale date"><input type="date" className={inputCls} value={f.saleDate} onChange={(e) => set('saleDate', e.target.value)} /></Field>
        <Field label="Arthi (buyer)">
          <select className={inputCls} value={f.arthiId} onChange={(e) => set('arthiId', e.target.value)}>
            {s.arthis.map((a) => <option key={a.id} value={a.id}>{a.name} — {a.mandi}</option>)}
          </select>
        </Field>
      </div>
      {err && <p className="rounded-lg bg-[#fbe3e3] px-3 py-2 text-sm font-semibold text-[#9b1c1c]">{err}</p>}
      <div className="flex justify-end gap-2">
        <Btn variant="ghost" onClick={onClose}>Cancel</Btn>
        <Btn type="submit" disabled={saving}>{saving ? 'Saving...' : initial ? 'Save changes' : 'Place cycle'}</Btn>
      </div>
    </form>
  );
}

export function Cycles({ s, save, role }) {
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState(null);
  const [toArchive, setToArchive] = useState(null);
  const [statement, setStatement] = useState(null);
  const active = useMemo(() => [...s.cycles.filter((c) => !c.archived)].sort((a, b) => b.placedDate.localeCompare(a.placedDate)), [s.cycles]);
  const archived = s.cycles.filter((c) => c.archived);

  const upsert = (f) => {
    const next = { ...s };
    if (editing) {
      const prev = editing;
      next.cycles = next.cycles.map((c) => (c.id === prev.id ? {
        ...c, ...f, feedPlan: { ...f.feedPlan },
        avgWeightKg: Number(f.avgWeightKg) || 0, saleRate: Number(f.saleRate) || 0,
        daysLogged: c.status === 'Running' && f.status === 'Running' ? c.daysLogged : c.daysLogged,
      } : c));
      // Keep the sale record in step with a closed cycle.
      if (f.status === 'Closed') {
        const c = next.cycles.find((x) => x.id === prev.id);
        const birds = cycleSoldBirds(next, c);
        const kg = birds * Number(f.avgWeightKg);
        const amount = Math.round(kg * Number(f.saleRate));
        const existing = next.sales.find((x) => x.cycleId === prev.id);
        if (existing) {
          next.sales = next.sales.map((x) => (x.cycleId === prev.id ? { ...x, arthiId: f.arthiId, date: f.saleDate, birds, kg, rate: Number(f.saleRate), amount } : x));
        } else {
          next.sales = [...next.sales, { id: uid('sa'), cycleId: prev.id, arthiId: f.arthiId, date: f.saleDate, birds, kg, rate: Number(f.saleRate), amount, commission: s.settings.saleCommission }];
        }
      }
    } else {
      next.cycles = [...next.cycles, {
        ...f, id: uid('c'), daysLogged: 0, mortalityTotal: 0, medicinePlan: [], medicineExtra: [],
        labourCost: 0, avgWeightKg: 0, saleRate: 0, saleDate: '', expectedSaleDate: addDaysISO(f.placedDate, f.days - 1),
      }];
    }
    save(next); setShowForm(false); setEditing(null);
  };

  const doArchive = () => {
    if (!toArchive) return;
    save({ ...s, cycles: s.cycles.map((c) => (c.id === toArchive.id ? { ...c, archived: true } : c)) });
    setToArchive(null);
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold">Cycles <span className="text-sm font-normal text-[#8a7f74]">{active.length} active · {s.cycles.filter((c) => c.status === 'Closed').length} closed</span></h1>
        <Btn onClick={() => { setEditing(null); setShowForm(true); }}>+ New Cycle</Btn>
      </div>
      <p className="text-sm text-[#6b5f55]">One shed holds one running cycle. Placing a cycle in an occupied shed is rejected and names the running cycle. Feed, mortality and medicine totals are derived from the daily log — never typed twice.</p>
      <Card>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead><tr className="border-b border-[#f0e9db] text-left text-xs uppercase text-[#8a7f74]">
              <th className="px-4 py-2">Cycle</th><th className="px-4 py-2">Shed / Placed</th><th className="px-4 py-2">Chicks</th>
              <th className="px-4 py-2">Mortality</th><th className="px-4 py-2">Feed kg</th><th className="px-4 py-2">FCR</th>
              <th className="px-4 py-2">Break-even</th><th className="px-4 py-2">Sale</th><th className="px-4 py-2">Profit</th>
              <th className="px-4 py-2">Status</th><th className="px-4 py-2">Actions</th>
            </tr></thead>
            <tbody>
              {active.map((c) => {
                const mort = cycleMortalityPct(s, c);
                const fcr = cycleFCR(s, c);
                const band = fcrBand(s, fcr);
                const profit = cycleProfit(s, c);
                return (
                  <tr key={c.id} className="border-b border-[#f7f1e6] hover:bg-[#fdfaf3]">
                    <td className="px-4 py-2 font-semibold">Cycle {c.id.replace('c', '')}<br /><span className="text-xs font-normal text-[#8a7f74]">{c.days} days target</span></td>
                    <td className="px-4 py-2">{shedById(s, c.shedId)?.name}<br /><span className="text-xs text-[#8a7f74]">{fmtDate(c.placedDate)}</span></td>
                    <td className="px-4 py-2">{c.docCount.toLocaleString()}<br /><span className="text-xs text-[#8a7f74]">@ {fmtPKR(c.docRate)}</span></td>
                    <td className="px-4 py-2"><Badge tone={mortalityTone(s, mort)}>{cycleMortality(s, c)} ({mort.toFixed(1)}%)</Badge></td>
                    <td className="px-4 py-2">{cycleFeedKg(s, c).toLocaleString()} kg</td>
                    <td className="px-4 py-2">{c.status === 'Closed' ? <><b>{fcr.toFixed(2)}</b> <Badge tone={band.tone}>{band.label}</Badge></> : '—'}</td>
                    <td className="px-4 py-2">{c.status === 'Closed' ? `${fmtPKR(cycleBreakEven(s, c))}/kg` : '—'}</td>
                    <td className="px-4 py-2">{c.status === 'Closed' ? `${fmtPKR(c.saleRate)}/kg` : `Expected ${fmtDate(c.expectedSaleDate)}`}</td>
                    <td className={`px-4 py-2 font-bold ${c.status === 'Closed' ? (profit >= 0 ? 'text-[#1e6b2e]' : 'text-[#9b1c1c]') : ''}`}>{c.status === 'Closed' ? fmtPKR(profit) : `Cost so far ${fmtPKR(cycleTotalCost(s, c))}`}</td>
                    <td className="px-4 py-2"><Badge tone={statusTone(c.status)}>{c.status}</Badge></td>
                    <td className="px-4 py-2">
                      <div className="flex flex-wrap gap-1">
                        <Btn variant="ghost" onClick={() => { setEditing(c); setShowForm(true); }}>{c.status === 'Running' ? 'Close / Edit' : 'Edit'}</Btn>
                        <Btn variant="ghost" onClick={() => setStatement(c)}>Statement</Btn>
                        <Btn variant="outline" onClick={() => setToArchive(c)}>Delete</Btn>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>

      {archived.length > 0 && (
        <Card>
          <CardHead title="Archived statements" sub="Deleted cycles — the statement is kept, the live figures are untouched" />
          <div className="p-4 text-sm">
            {archived.map((c) => (
              <p key={c.id} className="flex flex-wrap justify-between gap-2 border-b border-[#f7f1e6] py-2">
                <span><b>Cycle {c.id.replace('c', '')}</b> — {shedById(s, c.shedId)?.name} · placed {fmtDate(c.placedDate)} · revenue {fmtPKR(cycleRevenue(s, c))} · cost {fmtPKR(cycleTotalCost(s, c))} · profit <b className={cycleProfit(s, c) >= 0 ? 'text-[#1e6b2e]' : 'text-[#9b1c1c]'}>{fmtPKR(cycleProfit(s, c))}</b></span>
                <Btn variant="ghost" onClick={() => save({ ...s, cycles: s.cycles.map((x) => (x.id === c.id ? { ...x, archived: false } : x)) })}>Restore</Btn>
              </p>
            ))}
          </div>
        </Card>
      )}

      {showForm && (
        <Modal title={editing ? `Edit Cycle ${editing.id.replace('c', '')} — ${shedById(s, editing.shedId)?.name}` : 'New cycle — place chicks'} onClose={() => { setShowForm(false); setEditing(null); }} wide>
          <CycleForm s={s} initial={editing} onSave={upsert} onClose={() => { setShowForm(false); setEditing(null); }} />
        </Modal>
      )}
      {toArchive && (
        <ConfirmModal title={`Delete Cycle ${toArchive.id.replace('c', '')}?`}
          body={`Cycle ${toArchive.id.replace('c', '')} (${shedById(s, toArchive.shedId)?.name}, placed ${fmtDate(toArchive.placedDate)}) will be moved to Archived statements. Its statement — revenue ${fmtPKR(cycleRevenue(s, toArchive))}, cost ${fmtPKR(cycleTotalCost(s, toArchive))}, profit ${fmtPKR(cycleProfit(s, toArchive))} — is kept. Nothing is wiped.`}
          confirmLabel="Yes, archive it" onConfirm={doArchive} onClose={() => setToArchive(null)} />
      )}
      {statement && (
        <Modal title={`Cycle ${statement.id.replace('c', '')} statement`} onClose={() => setStatement(null)}>
          <PrintArea>
            <div className="rounded-lg border border-[#ddd3c0] p-5 text-sm">
              <h3 className="text-lg font-bold text-[#2e7d32]">{s.settings.farmName}</h3>
              <p className="text-xs text-[#8a7f74]">{s.settings.address} · {s.settings.phone}</p>
              <hr className="my-3" />
              <p><b>Cycle {statement.id.replace('c', '')}</b> — {shedById(s, statement.shedId)?.name} · placed {fmtDate(statement.placedDate)} · {statement.days} days · {statement.status}</p>
              <hr className="my-3" />
              <table className="w-full">
                <tbody>
                  <tr><td>Chicks placed</td><td className="text-right">{statement.docCount.toLocaleString()} @ {fmtPKR(statement.docRate)} = {fmtPKR(cycleDocCost(statement))}</td></tr>
                  <tr><td>Mortality</td><td className="text-right">{cycleMortality(s, statement)} birds ({cycleMortalityPct(s, statement).toFixed(1)}%)</td></tr>
                  <tr><td>Birds sold</td><td className="text-right">{cycleSoldBirds(s, statement).toLocaleString()} × {statement.avgWeightKg} kg = {cycleLiveKg(s, statement).toLocaleString()} kg</td></tr>
                  <tr><td>Feed consumed</td><td className="text-right">{cycleFeedKg(s, statement).toLocaleString()} kg — {fmtPKR(cycleFeedCost(s, statement))}</td></tr>
                  <tr><td>Medicine</td><td className="text-right">{fmtPKR(cycleMedicineCost(s, statement))}</td></tr>
                  <tr><td>Labour</td><td className="text-right">{fmtPKR(statement.labourCost)}</td></tr>
                  <tr><td>Other expenses</td><td className="text-right">{fmtPKR(cycleOtherCost(s, statement))}</td></tr>
                  <tr><td><b>Total cost</b></td><td className="text-right font-bold">{fmtPKR(cycleTotalCost(s, statement))}</td></tr>
                  <tr><td>Revenue ({fmtPKR(statement.saleRate)}/kg)</td><td className="text-right font-semibold">{fmtPKR(cycleRevenue(s, statement))}</td></tr>
                  <tr><td><b>Profit</b></td><td className={`text-right font-bold ${cycleProfit(s, statement) >= 0 ? 'text-[#1e6b2e]' : 'text-[#9b1c1c]'}`}>{fmtPKR(cycleProfit(s, statement))} ({fmtPKR(cycleProfitPerBird(s, statement))}/bird)</td></tr>
                  <tr><td>Collected / Outstanding</td><td className="text-right">{fmtPKR(cycleCollected(s, statement))} / {fmtPKR(cycleOutstanding(s, statement))}</td></tr>
                  <tr><td>FCR / Break-even</td><td className="text-right">{cycleFCR(s, statement).toFixed(2)} · {fmtPKR(cycleBreakEven(s, statement))}/kg</td></tr>
                </tbody>
              </table>
            </div>
          </PrintArea>
          <div className="no-print mt-3 flex justify-end gap-2">
            <Btn variant="outline" onClick={() => window.print()}>Print statement</Btn>
            <Btn variant="ghost" onClick={() => setStatement(null)}>Close</Btn>
          </div>
        </Modal>
      )}
    </div>
  );
}

// ---------------------------------------------------------------- Sheds
export function Sheds({ s, save, role }) {
  const [clean, setClean] = useState({ shedId: s.sheds[0]?.id || '', date: todayISO(), note: '' });
  const addCleaning = (e) => {
    e.preventDefault();
    if (!clean.note.trim()) return;
    save({ ...s, sheds: s.sheds.map((sh) => (sh.id === clean.shedId ? { ...sh, cleaning: [...(sh.cleaning || []), { date: clean.date, note: clean.note.trim() }] } : sh)) });
    setClean({ ...clean, note: '' });
  };
  return (
    <div className="space-y-4">
      <h1 className="text-xl font-bold">Sheds</h1>
      <div className="grid gap-4 lg:grid-cols-2">
        {s.sheds.map((sh) => {
          const running = s.cycles.find((c) => c.shedId === sh.id && c.status === 'Running' && !c.archived);
          const history = s.cycles.filter((c) => c.shedId === sh.id && !c.archived).sort((a, b) => b.placedDate.localeCompare(a.placedDate));
          return (
            <Card key={sh.id} className="p-4">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-bold text-[#2e7d32]">{sh.name}</h2>
                {running ? <Badge tone="amber">Occupied — Cycle {running.id.replace('c', '')} running</Badge> : <Badge tone="green">Free</Badge>}
              </div>
              <p className="mt-1 text-sm text-[#6b5f55]">Capacity: <b>{sh.capacity.toLocaleString()} chicks</b> · Litter: <b>{sh.litterType}</b></p>
              <h3 className="mt-3 text-sm font-bold">Cycle history</h3>
              <ul className="mt-1 space-y-1 text-sm">
                {history.map((c) => (
                  <li key={c.id}>• Cycle {c.id.replace('c', '')} — placed {fmtDate(c.placedDate)} · {c.docCount} chicks · {c.status === 'Closed' ? `profit ${fmtPKR(cycleProfit(s, c))}` : `day ${c.daysLogged} of ~${c.days}`} <Badge tone={statusTone(c.status)}>{c.status}</Badge></li>
                ))}
              </ul>
              <h3 className="mt-3 text-sm font-bold">Cleaning records (between cycles)</h3>
              <ul className="mt-1 space-y-1 text-sm">
                {(sh.cleaning || []).map((cl, i) => (
                  <li key={i}>• {fmtDate(cl.date)} — {cl.note}</li>
                ))}
                {(sh.cleaning || []).length === 0 && <li className="text-[#8a7f74]">No cleaning records yet.</li>}
              </ul>
            </Card>
          );
        })}
      </div>
      <Card className="p-4">
        <h2 className="font-bold">Add cleaning record</h2>
        <form onSubmit={addCleaning} className="mt-3 flex flex-wrap items-end gap-3">
          <Field label="Shed">
            <select className={inputCls} value={clean.shedId} onChange={(e) => setClean({ ...clean, shedId: e.target.value })}>
              {s.sheds.map((sh) => <option key={sh.id} value={sh.id}>{sh.name}</option>)}
            </select>
          </Field>
          <Field label="Date"><input type="date" className={inputCls} value={clean.date} onChange={(e) => setClean({ ...clean, date: e.target.value })} /></Field>
          <Field label="Note"><input className={inputCls} style={{ width: 280 }} value={clean.note} onChange={(e) => setClean({ ...clean, note: e.target.value })} placeholder="Deep clean + disinfection" /></Field>
          <Btn type="submit">Add record</Btn>
        </form>
      </Card>
    </div>
  );
}

// ---------------------------------------------------------------- Daily Log
export function DailyLog({ s, save }) {
  const [cycleId, setCycleId] = useState('c4');
  const cycle = cycleById(s, cycleId) || s.cycles[0];
  const rows = dailyRowsFor(s, cycle.id);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState(null);
  const [toDelete, setToDelete] = useState(null);
  const [f, setF] = useState({ day: rows.length + 1, feedType: 'grower', feedKg: 0, mortality: 0, medicine: 0, note: '' });
  const [err, setErr] = useState('');
  const [saving, setSaving] = useState(false);
  const stock = feedStockByType(s);

  const openNew = () => {
    const nextDay = rows.length ? Math.max(...rows.map((r) => r.day)) + 1 : 1;
    setEditing(null);
    setF({ day: nextDay, feedType: feedTypeForDay(nextDay), feedKg: 0, mortality: 0, medicine: 0, note: '' });
    setErr(''); setShowForm(true);
  };
  const openEdit = (r) => {
    setEditing(r);
    setF({ day: r.day, feedType: r.feedType, feedKg: r.feedKg, mortality: r.mortality, medicine: r.medicine, note: r.note || '' });
    setErr(''); setShowForm(true);
  };
  const submit = (e) => {
    e.preventDefault();
    if (saving) return;
    if (f.day < 1) return setErr('Day must be 1 or later.');
    if (f.feedKg < 0 || f.mortality < 0 || f.medicine < 0) return setErr('Feed, mortality and medicine cannot be negative.');
    if (!editing && rows.some((r) => r.day === f.day)) return setErr(`Day ${f.day} already has a row — edit it instead of adding a second one.`);
    // Stock block: logging feed beyond on-hand stock is rejected.
    // Editing returns the old row's kg to stock first (same type only).
    const returnedKg = editing && editing.feedType === f.feedType ? editing.feedKg : 0;
    const available = stock[f.feedType].onHand + returnedKg;
    if (f.feedKg > available) {
      return setErr(`STOCK BLOCK — only ${available.toLocaleString()} kg of ${feedLabel(f.feedType)} feed on hand. Logged ${f.feedKg} kg would take stock below zero. Buy feed first (Feed & Stock).`);
    }
    setErr('');
    setSaving(true);
    setTimeout(() => {
      const row = {
        id: editing ? editing.id : uid('dl'),
        cycleId: cycle.id, day: Number(f.day),
        date: addDaysISO(cycle.placedDate, Number(f.day) - 1),
        feedType: f.feedType, feedKg: Number(f.feedKg), mortality: Number(f.mortality),
        medicine: Number(f.medicine), note: f.note.trim(),
      };
      const next = { ...s };
      if (editing) next.dailyLog = next.dailyLog.map((r) => (r.id === editing.id ? row : r));
      else next.dailyLog = [...next.dailyLog, row];
      // Keep the running cycle's logged-day count in step.
      if (cycle.status === 'Running') {
        const maxDay = Math.max(...next.dailyLog.filter((r) => r.cycleId === cycle.id).map((r) => r.day), 0);
        next.cycles = next.cycles.map((c) => (c.id === cycle.id ? { ...c, daysLogged: Math.max(c.daysLogged || 0, maxDay) } : c));
      }
      save(next); setSaving(false); setShowForm(false); setEditing(null);
    }, 250);
  };
  const generatePlanned = () => {
    const planned = generateDailyRows(cycle, s.settings);
    const existing = new Set(rows.map((r) => r.day));
    const missing = planned.filter((r) => !existing.has(r.day));
    if (missing.length === 0) return setErr('No missing days — every planned day already has a row.');
    save({ ...s, dailyLog: [...s.dailyLog, ...missing] });
    setErr('');
  };
  const doDelete = () => {
    if (!toDelete) return;
    save({ ...s, dailyLog: s.dailyLog.filter((r) => r.id !== toDelete.id) });
    setToDelete(null);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-xl font-bold">Daily Log</h1>
        <div className="flex flex-wrap gap-2">
          <select className="rounded-lg border border-[#ddd3c0] px-2 py-1.5 text-sm font-semibold" value={cycle.id} onChange={(e) => setCycleId(e.target.value)}>
            {s.cycles.filter((c) => !c.archived).map((c) => <option key={c.id} value={c.id}>Cycle {c.id.replace('c', '')} — {shedById(s, c.shedId)?.name} · {fmtDate(c.placedDate)} ({c.status})</option>)}
          </select>
          <Btn variant="outline" onClick={generatePlanned}>Generate planned rows</Btn>
          <Btn onClick={openNew}>+ Log a day</Btn>
        </div>
      </div>
      <p className="text-sm text-[#6b5f55]">
        Cycle {cycle.id.replace('c', '')}: feed {cycleFeedKg(s, cycle).toLocaleString()} kg so far ({Object.entries(cycleFeedByType(s, cycle)).map(([t, kg]) => `${feedLabel(t)} ${kg.toLocaleString()}`).join(' · ')}) · mortality {cycleMortality(s, cycle)} ({cycleMortalityPct(s, cycle).toFixed(1)}%) · medicine {fmtPKR(cycleMedicineCost(s, cycle))} · feed cost {fmtPKR(cycleFeedCost(s, cycle))}.
        Feed on hand: {FEED_TYPES.map((t) => `${feedLabel(t)} ${stock[t].onHand.toLocaleString()} kg`).join(' · ')} — logging more than on hand is blocked.
      </p>
      {err && <p className="rounded-lg bg-[#fbe3e3] px-3 py-2 text-sm font-semibold text-[#9b1c1c]">{err}</p>}
      <Card>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead><tr className="border-b border-[#f0e9db] text-left text-xs uppercase text-[#8a7f74]">
              <th className="px-4 py-2">Day</th><th className="px-4 py-2">Date</th><th className="px-4 py-2">Feed</th>
              <th className="px-4 py-2">Mortality</th><th className="px-4 py-2">Medicine (Rs)</th><th className="px-4 py-2">Note</th><th className="px-4 py-2">Actions</th>
            </tr></thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id} className="border-b border-[#f7f1e6] hover:bg-[#fdfaf3]">
                  <td className="px-4 py-2 font-semibold">Day {r.day}</td>
                  <td className="px-4 py-2">{fmtDate(r.date)}</td>
                  <td className="px-4 py-2">{feedLabel(r.feedType)} — {r.feedKg.toLocaleString()} kg</td>
                  <td className="px-4 py-2">{r.mortality}</td>
                  <td className="px-4 py-2">{r.medicine ? fmtPKR(r.medicine) : '—'}</td>
                  <td className="px-4 py-2 text-[#6b5f55]">{r.note || '—'}</td>
                  <td className="px-4 py-2">
                    <Btn variant="ghost" onClick={() => openEdit(r)}>Edit</Btn>{' '}
                    <Btn variant="outline" onClick={() => setToDelete(r)}>Delete</Btn>
                  </td>
                </tr>
              ))}
              {rows.length === 0 && <tr><td colSpan="7" className="px-4 py-4 text-[#8a7f74]">No daily rows yet for this cycle. Log day 1 or generate planned rows from the feed plan.</td></tr>}
            </tbody>
          </table>
        </div>
      </Card>
      {showForm && (
        <Modal title={editing ? `Edit day ${editing.day} — Cycle ${cycle.id.replace('c', '')}` : `Log a day — Cycle ${cycle.id.replace('c', '')}`} onClose={() => setShowForm(false)}>
          <form onSubmit={submit} className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <Field label="Day number"><input type="number" min="1" className={inputCls} value={f.day} onChange={(e) => setF({ ...f, day: Number(e.target.value), feedType: feedTypeForDay(Number(e.target.value) || 1) })} disabled={!!editing} /></Field>
              <Field label="Date (from placement date)"><input className={inputCls} value={addDaysISO(cycle.placedDate, (Number(f.day) || 1) - 1)} disabled /></Field>
              <Field label="Feed type">
                <select className={inputCls} value={f.feedType} onChange={(e) => setF({ ...f, feedType: e.target.value })}>
                  {FEED_TYPES.map((t) => <option key={t} value={t}>{feedLabel(t)} — {stock[t].onHand.toLocaleString()} kg on hand</option>)}
                </select>
              </Field>
              <Field label="Feed kg"><input type="number" min="0" className={inputCls} value={f.feedKg} onChange={(e) => setF({ ...f, feedKg: Number(e.target.value) })} required /></Field>
              <Field label="Mortality (birds died)"><input type="number" min="0" className={inputCls} value={f.mortality} onChange={(e) => setF({ ...f, mortality: Number(e.target.value) })} required /></Field>
              <Field label="Medicine cost (Rs)"><input type="number" min="0" className={inputCls} value={f.medicine} onChange={(e) => setF({ ...f, medicine: Number(e.target.value) })} /></Field>
            </div>
            <Field label="Note (e.g. ND vaccination)"><input className={inputCls} value={f.note} onChange={(e) => setF({ ...f, note: e.target.value })} placeholder="Vaccination / treatment / observation" /></Field>
            {err && <p className="rounded-lg bg-[#fbe3e3] px-3 py-2 text-sm font-semibold text-[#9b1c1c]">{err}</p>}
            <div className="flex justify-end gap-2">
              <Btn variant="ghost" onClick={() => setShowForm(false)}>Cancel</Btn>
              <Btn type="submit" disabled={saving}>{saving ? 'Saving...' : editing ? 'Save changes' : 'Log day'}</Btn>
            </div>
          </form>
        </Modal>
      )}
      {toDelete && (
        <ConfirmModal title={`Delete day ${toDelete.day} row?`}
          body={`Day ${toDelete.day} (${fmtDate(toDelete.date)}) — ${feedLabel(toDelete.feedType)} ${toDelete.feedKg} kg, mortality ${toDelete.mortality}, medicine ${fmtPKR(toDelete.medicine)}. Cycle totals are derived from these rows, so feed, mortality and cost figures will change.`}
          confirmLabel="Yes, delete row" onConfirm={doDelete} onClose={() => setToDelete(null)} />
      )}
    </div>
  );
}

// ---------------------------------------------------------------- Feed & Stock
export function FeedStock({ s, save }) {
  const stock = feedStockByType(s);
  const [f, setF] = useState({ supplierId: 'sup1', date: todayISO(), feedType: 'finisher', kg: 3000, rate: 145, paid: 0 });
  const [err, setErr] = useState('');
  const [saving, setSaving] = useState(false);
  const set = (k, v) => setF((p) => ({ ...p, [k]: v }));
  const bill = (Number(f.kg) || 0) * (Number(f.rate) || 0);
  const submit = (e) => {
    e.preventDefault();
    if (saving) return;
    if (!f.kg || f.kg <= 0) return setErr('Feed quantity must be greater than 0.');
    if (Number(f.paid) > bill) return setErr('Paid cannot be more than the bill.');
    setErr('');
    setSaving(true);
    setTimeout(() => {
      save({
        ...s,
        purchases: [...s.purchases, {
          id: uid('pu'), supplierId: f.supplierId, date: f.date,
          item: `${feedLabel(f.feedType)} feed ${Number(f.kg).toLocaleString()} kg`,
          feedType: f.feedType, kg: Number(f.kg), bill, paid: Number(f.paid) || 0,
        }],
      });
      setSaving(false);
      setF({ ...f, kg: 3000, paid: 0 });
    }, 250);
  };
  return (
    <div className="space-y-4">
      <h1 className="text-xl font-bold">Feed &amp; Stock <span className="text-sm font-normal text-[#8a7f74]">· bag {s.settings.bagWeightKg} kg · rates starter {fmtPKR(s.settings.feedRates.starter)}/kg · grower {fmtPKR(s.settings.feedRates.grower)}/kg · finisher {fmtPKR(s.settings.feedRates.finisher)}/kg</span></h1>
      <div className="grid gap-4 lg:grid-cols-3">
        {FEED_TYPES.map((ty) => {
          const st = stock[ty];
          const low = st.onHand < s.settings.lowStockKg;
          return (
            <Card key={ty} className={`p-4 ${low ? 'border-l-4 border-l-[#9b1c1c]' : ''}`}>
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-bold text-[#2e7d32]">{feedLabel(ty)} feed</h2>
                {low ? <Badge tone="red">LOW — order now</Badge> : <Badge tone="green">OK</Badge>}
              </div>
              <p className="mt-2 text-2xl font-bold">{st.onHand.toLocaleString()} kg <span className="text-sm font-normal text-[#8a7f74]">on hand ({st.bags} bags)</span></p>
              <p className="mt-1 text-sm text-[#6b5f55]">Opening {st.opening.toLocaleString()} kg · Purchased {st.purchased.toLocaleString()} kg · Consumed {st.consumed.toLocaleString()} kg</p>
              <p className="mt-1 text-xs text-[#8a7f74]">Consumed is summed from daily-log rows — it always matches the cycles.</p>
            </Card>
          );
        })}
      </div>
      <Card>
        <CardHead title="Feed purchases" sub="Bills from National Feed Mills — kg per type feeds the stock above" />
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead><tr className="border-b border-[#f0e9db] text-left text-xs uppercase text-[#8a7f74]">
              <th className="px-4 py-2">Date</th><th className="px-4 py-2">Item</th><th className="px-4 py-2">Supplier</th>
              <th className="px-4 py-2">Bill</th><th className="px-4 py-2">Paid</th><th className="px-4 py-2">Balance</th>
            </tr></thead>
            <tbody>
              {s.purchases.filter((p) => p.feedType).map((p) => (
                <tr key={p.id} className="border-b border-[#f7f1e6]">
                  <td className="px-4 py-2">{fmtDate(p.date)}</td>
                  <td className="px-4 py-2 font-semibold">{p.item}</td>
                  <td className="px-4 py-2">{supplierById(s, p.supplierId)?.name}</td>
                  <td className="px-4 py-2">{fmtPKR(p.bill)}</td>
                  <td className="px-4 py-2">{fmtPKR(p.paid)}</td>
                  <td className={`px-4 py-2 font-semibold ${p.bill - p.paid > 0 ? 'text-[#9b1c1c]' : ''}`}>{fmtPKR(p.bill - p.paid)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
      <Card className="p-4">
        <h2 className="font-bold">Record a feed purchase</h2>
        <form onSubmit={submit} className="mt-3 space-y-3">
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
            <Field label="Supplier">
              <select className={inputCls} value={f.supplierId} onChange={(e) => set('supplierId', e.target.value)}>
                {s.suppliers.map((sup) => <option key={sup.id} value={sup.id}>{sup.name}</option>)}
              </select>
            </Field>
            <Field label="Date"><input type="date" className={inputCls} value={f.date} onChange={(e) => set('date', e.target.value)} required /></Field>
            <Field label="Feed type">
              <select className={inputCls} value={f.feedType} onChange={(e) => { set('feedType', e.target.value); set('rate', s.settings.feedRates[e.target.value]); }}>
                {FEED_TYPES.map((t) => <option key={t} value={t}>{feedLabel(t)}</option>)}
              </select>
            </Field>
            <Field label="Quantity (kg)"><input type="number" min="1" className={inputCls} value={f.kg} onChange={(e) => set('kg', Number(e.target.value))} required /></Field>
            <Field label="Rate (Rs per kg)"><input type="number" min="1" className={inputCls} value={f.rate} onChange={(e) => set('rate', Number(e.target.value))} required /></Field>
            <Field label="Paid now (Rs)"><input type="number" min="0" className={inputCls} value={f.paid} onChange={(e) => set('paid', Number(e.target.value))} /></Field>
          </div>
          <p className="text-sm text-[#6b5f55]">Bill: <b>{fmtPKR(bill)}</b> ({Number(f.kg || 0).toLocaleString()} kg × {fmtPKR(Number(f.rate) || 0)}/kg) · Balance after this payment: <b>{fmtPKR(bill - (Number(f.paid) || 0))}</b></p>
          {err && <p className="rounded-lg bg-[#fbe3e3] px-3 py-2 text-sm font-semibold text-[#9b1c1c]">{err}</p>}
          <div className="flex justify-end"><Btn type="submit" disabled={saving}>{saving ? 'Saving...' : 'Record purchase'}</Btn></div>
        </form>
      </Card>
    </div>
  );
}

// ---------------------------------------------------------------- Chicks & Hatchery
export function Chicks({ s }) {
  const hatchery = s.suppliers.find((x) => x.id === 'sup2');
  const hatchBills = s.purchases.filter((p) => p.supplierId === 'sup2');
  const totalDoc = s.cycles.reduce((a, c) => a + cycleDocCost(c), 0);
  return (
    <div className="space-y-4">
      <h1 className="text-xl font-bold">Chicks &amp; Hatchery <span className="text-sm font-normal text-[#8a7f74]">· total DOC cost {fmtPKR(totalDoc)}</span></h1>
      <Card>
        <CardHead title="Placement history" sub="Every cycle's day-old chicks — cost, mortality, birds sold" />
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead><tr className="border-b border-[#f0e9db] text-left text-xs uppercase text-[#8a7f74]">
              <th className="px-4 py-2">Cycle</th><th className="px-4 py-2">Placed</th><th className="px-4 py-2">Shed</th>
              <th className="px-4 py-2">Chicks</th><th className="px-4 py-2">Rate</th><th className="px-4 py-2">DOC cost</th>
              <th className="px-4 py-2">Mortality</th><th className="px-4 py-2">Birds sold</th><th className="px-4 py-2">Status</th>
            </tr></thead>
            <tbody>
              {[...s.cycles.filter((c) => !c.archived)].sort((a, b) => b.placedDate.localeCompare(a.placedDate)).map((c) => (
                <tr key={c.id} className="border-b border-[#f7f1e6]">
                  <td className="px-4 py-2 font-semibold">Cycle {c.id.replace('c', '')}</td>
                  <td className="px-4 py-2">{fmtDate(c.placedDate)}</td>
                  <td className="px-4 py-2">{shedById(s, c.shedId)?.name}</td>
                  <td className="px-4 py-2">{c.docCount.toLocaleString()}</td>
                  <td className="px-4 py-2">{fmtPKR(c.docRate)}</td>
                  <td className="px-4 py-2 font-semibold">{fmtPKR(cycleDocCost(c))}</td>
                  <td className="px-4 py-2"><Badge tone={mortalityTone(s, cycleMortalityPct(s, c))}>{cycleMortality(s, c)} ({cycleMortalityPct(s, c).toFixed(1)}%)</Badge></td>
                  <td className="px-4 py-2">{c.status === 'Closed' ? cycleSoldBirds(s, c).toLocaleString() : `${cycleSoldBirds(s, c).toLocaleString()} alive so far`}</td>
                  <td className="px-4 py-2"><Badge tone={statusTone(c.status)}>{c.status}</Badge></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="p-4">
          <h2 className="font-bold">Hatchery — {hatchery?.name}</h2>
          <p className="mt-1 text-sm text-[#6b5f55]">{hatchery?.supply} · Phone {hatchery?.phone}</p>
          <p className="mt-2 text-sm">All DOC bills are fully paid. Chicks are collected from the hatchery on placement day — no credit, no outstanding.</p>
        </Card>
        <Card>
          <CardHead title="Hatchery bills" sub="DOC purchase per cycle" />
          <div className="p-4 text-sm">
            {hatchBills.map((p) => (
              <p key={p.id} className="flex justify-between border-b border-[#f7f1e6] py-2">
                <span>{fmtDate(p.date)} — {p.item}</span><span><b>{fmtPKR(p.bill)}</b> · paid {fmtPKR(p.paid)}</span>
              </p>
            ))}
            <p className="pt-2 font-bold">Total DOC: {fmtPKR(hatchBills.reduce((a, p) => a + p.bill, 0))}</p>
          </div>
        </Card>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- Medicine & Vaccination
export function Medicine({ s }) {
  return (
    <div className="space-y-4">
      <h1 className="text-xl font-bold">Medicine &amp; Vaccination</h1>
      <p className="text-sm text-[#6b5f55]">Schedule (Settings): {s.settings.vaccSchedule.map((v) => `${v.vaccine} day ${v.day}`).join(' · ')}. A vaccine counts as done when its cost is logged on that day in the Daily Log.</p>
      {s.cycles.filter((c) => !c.archived).map((c) => {
        const sched = vaccScheduleFor(s, c);
        const medRows = dailyRowsFor(s, c.id).filter((r) => r.medicine > 0 || r.note);
        return (
          <Card key={c.id}>
            <CardHead title={`Cycle ${c.id.replace('c', '')} — ${shedById(s, c.shedId)?.name}`} sub={`Placed ${fmtDate(c.placedDate)} · medicine total ${fmtPKR(cycleMedicineCost(s, c))}`} right={<Badge tone={statusTone(c.status)}>{c.status}</Badge>} />
            <div className="p-4">
              <div className="grid gap-3 sm:grid-cols-3">
                {sched.map((v) => (
                  <div key={v.day} className={`rounded-lg border px-3 py-2 ${v.done ? 'border-[#c8e6c9] bg-[#e8f5e9]' : v.overdue ? 'border-[#f5c6c6] bg-[#fbe3e3]' : 'border-[#eee5d3] bg-[#fdfaf3]'}`}>
                    <p className="font-bold">{v.vaccine} — Day {v.day}</p>
                    <p className="text-sm text-[#6b5f55]">Due {fmtDate(v.date)}</p>
                    <p className="text-sm">{v.done ? <><Badge tone="green">Done</Badge> <span className="ml-1">{fmtPKR(v.amount)}</span></> : v.overdue ? <Badge tone="red">Overdue</Badge> : <Badge tone="amber">Pending</Badge>}</p>
                  </div>
                ))}
              </div>
              {medRows.length > 0 && (
                <table className="mt-4 w-full text-sm">
                  <thead><tr className="text-left text-xs uppercase text-[#8a7f74]"><th className="py-1">Day</th><th>Date</th><th>Note</th><th>Cost</th></tr></thead>
                  <tbody>
                    {medRows.map((r) => (
                      <tr key={r.id} className="border-b border-[#f7f1e6]">
                        <td className="py-1">Day {r.day}</td><td>{fmtDate(r.date)}</td><td>{r.note || '—'}</td><td>{r.medicine ? fmtPKR(r.medicine) : '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
              {c.id === 'c3' && (
                <p className="mt-3 rounded-lg bg-[#fbe3e3] px-3 py-2 text-sm font-semibold text-[#9b1c1c]">
                  Disease outbreak in Cycle 3: CRD treatment Rs 15,000 on day 30 (7 Dec) — this plus 8.0% mortality is why Cycle 3 lost money. Watch for the same signs in Cycle 4.
                </p>
              )}
            </div>
          </Card>
        );
      })}
    </div>
  );
}
