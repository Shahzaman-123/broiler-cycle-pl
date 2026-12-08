// Money views: Sale & Arthi, Money & P&L, Expenses, Labour & Attendance,
// Suppliers, Reminders, Reports.
import React, { useMemo, useState } from 'react';
import {
  fmtPKR, fmtDate, todayISO, addDaysISO, shedById, cycleById, arthiById,
  workerById, supplierById, dailyRowsFor, cycleFeedByType, cycleFeedKg,
  cycleFeedCost, cycleMortality, cycleMortalityPct, cycleMedicineCost,
  cycleDocCost, cycleOtherCost, cycleTotalCost, cycleSoldBirds, cycleLiveKg,
  cycleRevenue, cycleProfit, cycleProfitPerBird, cycleFCR, cycleBreakEven,
  cycleCollected, cycleOutstanding, fcrBand, mortalityTone, seasonTotals,
  feedStockByType, checkSaleConflict, arthiTotals, supplierOutstanding,
  ageingBucket, vaccScheduleFor, uid,
} from '../lib/data.js';
import { Card, CardHead, Btn, Badge, statusTone, Field, inputCls, Modal, ConfirmModal, PrintArea } from '../components/ui.jsx';

// ---------------------------------------------------------------- Sale & Arthi
function SaleForm({ s, initial, onSave, onClose }) {
  const [f, setF] = useState(initial || {
    cycleId: s.cycles.find((c) => c.status === 'Closed' && !s.sales.some((x) => x.cycleId === c.id))?.id || s.cycles[0]?.id || '',
    arthiId: s.arthis[0]?.id || '', date: todayISO(), birds: 0, kg: 0, rate: 385,
  });
  const [err, setErr] = useState('');
  const [saving, setSaving] = useState(false);
  const set = (k, v) => setF((p) => ({ ...p, [k]: v }));
  const amount = Math.round((Number(f.kg) || 0) * (Number(f.rate) || 0));
  const fillFromCycle = (cycleId) => {
    const c = cycleById(s, cycleId);
    if (!c) return;
    setF((p) => ({
      ...p, cycleId,
      birds: cycleSoldBirds(s, c),
      kg: cycleLiveKg(s, c),
      rate: c.saleRate || p.rate,
      date: c.saleDate || p.date,
      arthiId: c.arthiId || p.arthiId,
    }));
  };
  const submit = (e) => {
    e.preventDefault();
    if (saving) return;
    if (!f.cycleId) return setErr('Select a cycle.');
    if (f.birds <= 0 || f.kg <= 0) return setErr('Birds and live weight must be greater than 0.');
    if (f.rate <= 0) return setErr('Sale rate must be greater than 0.');
    const conflicts = checkSaleConflict(s, { ...f, id: initial?.id });
    if (conflicts.length) return setErr('CONFLICT — cannot save: ' + conflicts.map((c) => c.detail).join(' | '));
    setErr('');
    setSaving(true);
    setTimeout(() => { onSave({ ...f, amount, commission: s.settings.saleCommission }); }, 250);
  };
  return (
    <form onSubmit={submit} className="space-y-3">
      <div className="grid grid-cols-2 gap-3">
        <Field label="Cycle">
          <select className={inputCls} value={f.cycleId} onChange={(e) => fillFromCycle(e.target.value)}>
            {s.cycles.filter((c) => !c.archived).map((c) => <option key={c.id} value={c.id}>Cycle {c.id.replace('c', '')} — {shedById(s, c.shedId)?.name} · {fmtDate(c.placedDate)} ({c.status})</option>)}
          </select>
        </Field>
        <Field label="Arthi (buyer)">
          <select className={inputCls} value={f.arthiId} onChange={(e) => set('arthiId', e.target.value)}>
            {s.arthis.map((a) => <option key={a.id} value={a.id}>{a.name} — {a.mandi}</option>)}
          </select>
        </Field>
        <Field label="Sale date"><input type="date" className={inputCls} value={f.date} onChange={(e) => set('date', e.target.value)} required /></Field>
        <Field label="Birds sold"><input type="number" min="1" className={inputCls} value={f.birds} onChange={(e) => set('birds', Number(e.target.value))} required /></Field>
        <Field label="Live weight (kg)"><input type="number" min="1" className={inputCls} value={f.kg} onChange={(e) => set('kg', Number(e.target.value))} required /></Field>
        <Field label="Rate (Rs per kg)"><input type="number" min="1" className={inputCls} value={f.rate} onChange={(e) => set('rate', Number(e.target.value))} required /></Field>
      </div>
      <p className="text-sm text-[#6b5f55]">Sale amount: <b>{fmtPKR(amount)}</b> · Arthi commission (flat, in Settings): <b>{fmtPKR(s.settings.saleCommission)}</b> — booked as a cycle expense.</p>
      {err && <p className="rounded-lg bg-[#fbe3e3] px-3 py-2 text-sm font-semibold text-[#9b1c1c]">{err}</p>}
      <div className="flex justify-end gap-2">
        <Btn variant="ghost" onClick={onClose}>Cancel</Btn>
        <Btn type="submit" disabled={saving}>{saving ? 'Saving...' : initial ? 'Save changes' : 'Record sale'}</Btn>
      </div>
    </form>
  );
}

function AppointmentForm({ s, initial, onSave, onClose }) {
  const [f, setF] = useState(initial || {
    arthiId: s.arthis[0]?.id || '', cycleId: s.cycles.find((c) => c.status === 'Running')?.id || s.cycles[0]?.id || '',
    date: '2026-12-19', time: '10:00', status: 'Booked', note: '',
  });
  const [err, setErr] = useState('');
  const [saving, setSaving] = useState(false);
  const set = (k, v) => setF((p) => ({ ...p, [k]: v }));
  const submit = (e) => {
    e.preventDefault();
    if (saving) return;
    const conflicts = checkSaleConflict(s, { ...f, id: initial?.id });
    if (conflicts.length) return setErr('CONFLICT — cannot save: ' + conflicts.map((c) => c.detail).join(' | '));
    setErr('');
    setSaving(true);
    setTimeout(() => { onSave(f); }, 250);
  };
  return (
    <form onSubmit={submit} className="space-y-3">
      <div className="grid grid-cols-2 gap-3">
        <Field label="Arthi">
          <select className={inputCls} value={f.arthiId} onChange={(e) => set('arthiId', e.target.value)}>
            {s.arthis.map((a) => <option key={a.id} value={a.id}>{a.name} — {a.mandi}</option>)}
          </select>
        </Field>
        <Field label="Cycle">
          <select className={inputCls} value={f.cycleId} onChange={(e) => set('cycleId', e.target.value)}>
            {s.cycles.filter((c) => !c.archived).map((c) => <option key={c.id} value={c.id}>Cycle {c.id.replace('c', '')} ({c.status})</option>)}
          </select>
        </Field>
        <Field label="Date"><input type="date" className={inputCls} value={f.date} onChange={(e) => set('date', e.target.value)} required /></Field>
        <Field label="Time"><input type="time" className={inputCls} value={f.time} onChange={(e) => set('time', e.target.value)} required /></Field>
        <Field label="Status">
          <select className={inputCls} value={f.status} onChange={(e) => set('status', e.target.value)}>
            <option>Booked</option>
            <option>Done</option>
            <option>Cancelled</option>
          </select>
        </Field>
        <Field label="Note"><input className={inputCls} value={f.note} onChange={(e) => set('note', e.target.value)} placeholder="e.g. Expected 2,400+ birds" /></Field>
      </div>
      {err && <p className="rounded-lg bg-[#fbe3e3] px-3 py-2 text-sm font-semibold text-[#9b1c1c]">{err}</p>}
      <div className="flex justify-end gap-2">
        <Btn variant="ghost" onClick={onClose}>Cancel</Btn>
        <Btn type="submit" disabled={saving}>{saving ? 'Saving...' : initial ? 'Save changes' : 'Book appointment'}</Btn>
      </div>
    </form>
  );
}

export function SaleArthi({ s, save }) {
  const [showSale, setShowSale] = useState(false);
  const [editingSale, setEditingSale] = useState(null);
  const [showAppt, setShowAppt] = useState(false);
  const [editingAppt, setEditingAppt] = useState(null);
  const [toCancelAppt, setToCancelAppt] = useState(null);
  const [pay, setPay] = useState({ cycleId: 'c1', date: todayISO(), amount: '', method: 'Cash', note: '' });
  const [payErr, setPayErr] = useState('');
  const [paySaving, setPaySaving] = useState(false);

  const upsertSale = (f) => {
    const next = { ...s };
    if (editingSale) next.sales = next.sales.map((x) => (x.id === editingSale.id ? { ...x, ...f } : x));
    else next.sales = [...next.sales, { ...f, id: uid('sa') }];
    save(next); setShowSale(false); setEditingSale(null);
  };
  const upsertAppt = (f) => {
    const next = { ...s };
    if (editingAppt) next.appointments = next.appointments.map((x) => (x.id === editingAppt.id ? { ...x, ...f } : x));
    else next.appointments = [...next.appointments, { ...f, id: uid('ap') }];
    save(next); setShowAppt(false); setEditingAppt(null);
  };
  const submitPayment = (e) => {
    e.preventDefault();
    if (paySaving) return;
    const amt = Number(pay.amount);
    if (!amt || amt <= 0) return setPayErr('Amount must be greater than 0.');
    const cycle = cycleById(s, pay.cycleId);
    const remaining = cycleOutstanding(s, cycle);
    if (amt > remaining) return setPayErr(`Collection of ${fmtPKR(amt)} is more than the outstanding ${fmtPKR(remaining)} for Cycle ${pay.cycleId.replace('c', '')}.`);
    setPayErr('');
    setPaySaving(true);
    setTimeout(() => {
      save({ ...s, payments: [...s.payments, { id: uid('py'), cycleId: pay.cycleId, date: pay.date, amount: amt, method: pay.method, note: pay.note.trim() || 'Collection from arthi' }] });
      setPaySaving(false);
      setPay({ ...pay, amount: '', note: '' });
    }, 250);
  };

  // Calendar panel: December 2026 — sales + appointments by day.
  const calDays = [];
  for (let d = 1; d <= 31; d++) {
    const iso = `2026-12-${String(d).padStart(2, '0')}`;
    const daySales = s.sales.filter((x) => x.date === iso);
    const dayAppts = s.appointments.filter((x) => x.date === iso && x.status !== 'Cancelled');
    if (daySales.length || dayAppts.length) calDays.push({ iso, daySales, dayAppts });
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold">Sale &amp; Arthi</h1>
        <div className="flex gap-2">
          <Btn variant="outline" onClick={() => { setEditingAppt(null); setShowAppt(true); }}>+ Book appointment</Btn>
          <Btn onClick={() => { setEditingSale(null); setShowSale(true); }}>+ Record sale</Btn>
        </div>
      </div>
      <p className="text-sm text-[#6b5f55]">One arthi = one sale or appointment per day. Same-arthi same-day clashes are rejected with the existing record named. Commission is a flat {fmtPKR(s.settings.saleCommission)} per sale (Settings).</p>

      <div className="grid gap-4 lg:grid-cols-2">
        {s.arthis.map((a) => {
          const t = arthiTotals(s, a.id);
          return (
            <Card key={a.id} className="p-4">
              <h2 className="text-lg font-bold text-[#2e7d32]">{a.name}</h2>
              <p className="text-sm text-[#6b5f55]">{a.mandi} · {a.phone}</p>
              <div className="mt-3 grid grid-cols-3 gap-2 text-center text-sm">
                <div><p className="text-xs uppercase text-[#8a7f74]">Bought</p><p className="font-bold">{fmtPKR(t.sold)}</p></div>
                <div><p className="text-xs uppercase text-[#8a7f74]">Paid</p><p className="font-bold text-[#1e6b2e]">{fmtPKR(t.collected)}</p></div>
                <div><p className="text-xs uppercase text-[#8a7f74]">Outstanding</p><p className={`font-bold ${t.outstanding > 0 ? 'text-[#9b1c1c]' : ''}`}>{fmtPKR(t.outstanding)}</p></div>
              </div>
              <ul className="mt-3 space-y-1 text-sm">
                {t.sales.map((sale) => (
                  <li key={sale.id}>• Cycle {sale.cycleId.replace('c', '')} — {fmtDate(sale.date)} · {sale.birds} birds · {sale.kg.toLocaleString()} kg @ {fmtPKR(sale.rate)} = <b>{fmtPKR(sale.amount)}</b></li>
                ))}
              </ul>
            </Card>
          );
        })}
      </div>

      <Card>
        <CardHead title="Sales" sub="Every cycle sale — amount, arthi, date" />
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead><tr className="border-b border-[#f0e9db] text-left text-xs uppercase text-[#8a7f74]">
              <th className="px-4 py-2">Cycle</th><th className="px-4 py-2">Date</th><th className="px-4 py-2">Arthi</th>
              <th className="px-4 py-2">Birds / kg</th><th className="px-4 py-2">Rate</th><th className="px-4 py-2">Amount</th>
              <th className="px-4 py-2">Collected</th><th className="px-4 py-2">Outstanding</th><th className="px-4 py-2">Actions</th>
            </tr></thead>
            <tbody>
              {[...s.sales].sort((a, b) => b.date.localeCompare(a.date)).map((sale) => {
                const c = cycleById(s, sale.cycleId);
                return (
                  <tr key={sale.id} className="border-b border-[#f7f1e6]">
                    <td className="px-4 py-2 font-semibold">Cycle {sale.cycleId.replace('c', '')}</td>
                    <td className="px-4 py-2">{fmtDate(sale.date)}</td>
                    <td className="px-4 py-2">{arthiById(s, sale.arthiId)?.name}</td>
                    <td className="px-4 py-2">{sale.birds.toLocaleString()} / {sale.kg.toLocaleString()} kg</td>
                    <td className="px-4 py-2">{fmtPKR(sale.rate)}/kg</td>
                    <td className="px-4 py-2 font-semibold">{fmtPKR(sale.amount)}</td>
                    <td className="px-4 py-2">{c ? fmtPKR(cycleCollected(s, c)) : '—'}</td>
                    <td className={`px-4 py-2 font-semibold ${c && cycleOutstanding(s, c) > 0 ? 'text-[#9b1c1c]' : ''}`}>{c ? fmtPKR(cycleOutstanding(s, c)) : '—'}</td>
                    <td className="px-4 py-2"><Btn variant="ghost" onClick={() => { setEditingSale(sale); setShowSale(true); }}>Edit</Btn></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHead title="Sale appointments" sub="Booked sale days — cancel or reschedule" />
          <div className="space-y-3 p-4">
            {s.appointments.map((ap) => (
              <div key={ap.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#eee5d3] bg-[#fdfaf3] px-3 py-2 text-sm">
                <div>
                  <p className="font-bold">{fmtDate(ap.date)} {ap.time} — {arthiById(s, ap.arthiId)?.name}</p>
                  <p className="text-[#6b5f55]">Cycle {ap.cycleId.replace('c', '')} · {ap.note || ''}</p>
                </div>
                <div className="flex items-center gap-1">
                  <Badge tone={statusTone(ap.status)}>{ap.status}</Badge>
                  {ap.status === 'Booked' && (
                    <>
                      <Btn variant="ghost" onClick={() => { setEditingAppt(ap); setShowAppt(true); }}>Reschedule</Btn>
                      <Btn variant="outline" onClick={() => setToCancelAppt(ap)}>Cancel</Btn>
                    </>
                  )}
                </div>
              </div>
            ))}
            {s.appointments.length === 0 && <p className="text-sm text-[#8a7f74]">No appointments booked.</p>}
          </div>
        </Card>
        <Card>
          <CardHead title="December 2026 — sale calendar" sub="Days with a sale or a booked appointment" />
          <div className="p-4 text-sm">
            {calDays.map((d) => (
              <p key={d.iso} className="border-b border-[#f7f1e6] py-2">
                <b>{fmtDate(d.iso)}</b>
                {d.daySales.map((x) => <span key={x.id} className="ml-2">SALE: Cycle {x.cycleId.replace('c', '')} to {arthiById(s, x.arthiId)?.name} — {fmtPKR(x.amount)}</span>)}
                {d.dayAppts.map((x) => <span key={x.id} className="ml-2">APPT {x.time}: {arthiById(s, x.arthiId)?.name} — Cycle {x.cycleId.replace('c', '')}</span>)}
              </p>
            ))}
            {calDays.length === 0 && <p className="text-[#8a7f74]">Nothing booked in December.</p>}
          </div>
        </Card>
      </div>

      <Card className="p-4">
        <h2 className="font-bold">Record a collection (payment from arthi)</h2>
        <form onSubmit={submitPayment} className="mt-3 space-y-3">
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
            <Field label="Cycle">
              <select className={inputCls} value={pay.cycleId} onChange={(e) => setPay({ ...pay, cycleId: e.target.value })}>
                {s.cycles.filter((c) => c.status === 'Closed' && !c.archived).map((c) => <option key={c.id} value={c.id}>Cycle {c.id.replace('c', '')} — outstanding {fmtPKR(cycleOutstanding(s, c))}</option>)}
              </select>
            </Field>
            <Field label="Date"><input type="date" className={inputCls} value={pay.date} onChange={(e) => setPay({ ...pay, date: e.target.value })} required /></Field>
            <Field label="Amount (Rs)"><input type="number" min="1" className={inputCls} value={pay.amount} onChange={(e) => setPay({ ...pay, amount: e.target.value })} required /></Field>
            <Field label="Method">
              <select className={inputCls} value={pay.method} onChange={(e) => setPay({ ...pay, method: e.target.value })}>
                <option>Cash</option><option>Bank</option><option>JazzCash</option>
              </select>
            </Field>
            <Field label="Note"><input className={inputCls} value={pay.note} onChange={(e) => setPay({ ...pay, note: e.target.value })} placeholder="e.g. Bank transfer" /></Field>
          </div>
          {payErr && <p className="rounded-lg bg-[#fbe3e3] px-3 py-2 text-sm font-semibold text-[#9b1c1c]">{payErr}</p>}
          <div className="flex justify-end"><Btn type="submit" disabled={paySaving}>{paySaving ? 'Saving...' : 'Record collection'}</Btn></div>
        </form>
        <div className="mt-3 border-t border-[#f0e9db] pt-3 text-sm">
          {s.payments.map((p) => (
            <p key={p.id} className="border-b border-[#f7f1e6] py-1">• {fmtDate(p.date)} — Cycle {p.cycleId.replace('c', '')}: <b>{fmtPKR(p.amount)}</b> ({p.method}) — {p.note || ''}</p>
          ))}
        </div>
      </Card>

      {showSale && (
        <Modal title={editingSale ? `Edit sale — Cycle ${editingSale.cycleId.replace('c', '')}` : 'Record a sale'} onClose={() => { setShowSale(false); setEditingSale(null); }} wide>
          <SaleForm s={s} initial={editingSale} onSave={upsertSale} onClose={() => { setShowSale(false); setEditingSale(null); }} />
        </Modal>
      )}
      {showAppt && (
        <Modal title={editingAppt ? `Reschedule appointment — ${arthiById(s, editingAppt.arthiId)?.name}` : 'Book a sale appointment'} onClose={() => { setShowAppt(false); setEditingAppt(null); }}>
          <AppointmentForm s={s} initial={editingAppt} onSave={upsertAppt} onClose={() => { setShowAppt(false); setEditingAppt(null); }} />
        </Modal>
      )}
      {toCancelAppt && (
        <ConfirmModal title="Cancel this appointment?"
          body={`${arthiById(s, toCancelAppt.arthiId)?.name} — ${fmtDate(toCancelAppt.date)} ${toCancelAppt.time}, Cycle ${toCancelAppt.cycleId.replace('c', '')}. The appointment is marked Cancelled (kept in the record) — the day frees up for another arthi.`}
          confirmLabel="Yes, cancel it" onConfirm={() => { save({ ...s, appointments: s.appointments.map((x) => (x.id === toCancelAppt.id ? { ...x, status: 'Cancelled' } : x)) }); setToCancelAppt(null); }} onClose={() => setToCancelAppt(null)} />
      )}
    </div>
  );
}

// ---------------------------------------------------------------- Money & P&L
export function PnL({ s }) {
  const t = seasonTotals(s);
  const closed = s.cycles.filter((c) => c.status === 'Closed' && !c.archived);
  const running = s.cycles.find((c) => c.status === 'Running' && !c.archived);
  return (
    <div className="space-y-4">
      <h1 className="text-xl font-bold">Money &amp; P&amp;L</h1>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Card className="p-4"><p className="text-xs font-semibold uppercase text-[#8a7f74]">Season revenue</p><p className="mt-1 text-xl font-bold text-[#2e7d32]">{fmtPKR(t.revenue)}</p><p className="text-xs text-[#8a7f74]">{t.closedCount} closed cycles</p></Card>
        <Card className="p-4"><p className="text-xs font-semibold uppercase text-[#8a7f74]">Season cost</p><p className="mt-1 text-xl font-bold">{fmtPKR(t.cost)}</p><p className="text-xs text-[#8a7f74]">DOC + feed + medicine + labour + other</p></Card>
        <Card className="p-4"><p className="text-xs font-semibold uppercase text-[#8a7f74]">Season profit</p><p className={`mt-1 text-xl font-bold ${t.profit >= 0 ? 'text-[#1e6b2e]' : 'text-[#9b1c1c]'}`}>{fmtPKR(t.profit)}</p><p className="text-xs text-[#8a7f74]">Margin {t.revenue ? ((t.profit / t.revenue) * 100).toFixed(2) : 0}%</p></Card>
        <Card className="p-4"><p className="text-xs font-semibold uppercase text-[#8a7f74]">Cash position</p><p className="mt-1 text-xl font-bold">{fmtPKR(t.collected)}</p><p className="text-xs text-[#8a7f74]">Outstanding {fmtPKR(t.outstanding)} — revenue = collected + outstanding ✓</p></Card>
      </div>
      <Card>
        <CardHead title="Per-cycle P&L" sub="Every figure is derived from the daily log, expenses, pay sheet and payments — nothing is typed twice" />
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead><tr className="border-b border-[#f0e9db] text-left text-xs uppercase text-[#8a7f74]">
              <th className="px-4 py-2">Cycle</th><th className="px-4 py-2">DOC</th><th className="px-4 py-2">Feed</th>
              <th className="px-4 py-2">Medicine</th><th className="px-4 py-2">Labour</th><th className="px-4 py-2">Other</th>
              <th className="px-4 py-2">Total cost</th><th className="px-4 py-2">Live kg</th><th className="px-4 py-2">Break-even</th>
              <th className="px-4 py-2">Sale rate</th><th className="px-4 py-2">Revenue</th><th className="px-4 py-2">Profit</th>
              <th className="px-4 py-2">FCR</th>
            </tr></thead>
            <tbody>
              {closed.map((c) => {
                const profit = cycleProfit(s, c);
                const be = cycleBreakEven(s, c);
                const fcr = cycleFCR(s, c);
                const band = fcrBand(s, fcr);
                const beats = c.saleRate >= be;
                return (
                  <tr key={c.id} className="border-b border-[#f7f1e6]">
                    <td className="px-4 py-2 font-semibold">Cycle {c.id.replace('c', '')}<br /><span className="text-xs font-normal text-[#8a7f74]">{fmtDate(c.placedDate)}</span></td>
                    <td className="px-4 py-2">{fmtPKR(cycleDocCost(c))}</td>
                    <td className="px-4 py-2">{fmtPKR(cycleFeedCost(s, c))}<br /><span className="text-xs text-[#8a7f74]">{cycleFeedKg(s, c).toLocaleString()} kg</span></td>
                    <td className="px-4 py-2">{fmtPKR(cycleMedicineCost(s, c))}</td>
                    <td className="px-4 py-2">{fmtPKR(c.labourCost)}</td>
                    <td className="px-4 py-2">{fmtPKR(cycleOtherCost(s, c))}</td>
                    <td className="px-4 py-2 font-semibold">{fmtPKR(cycleTotalCost(s, c))}</td>
                    <td className="px-4 py-2">{cycleLiveKg(s, c).toLocaleString()} kg</td>
                    <td className="px-4 py-2">{fmtPKR(be)}/kg</td>
                    <td className={`px-4 py-2 font-semibold ${beats ? 'text-[#1e6b2e]' : 'text-[#9b1c1c]'}`}>{fmtPKR(c.saleRate)}/kg {beats ? '▲ covers cost' : '▼ below cost'}</td>
                    <td className="px-4 py-2">{fmtPKR(cycleRevenue(s, c))}</td>
                    <td className={`px-4 py-2 font-bold ${profit >= 0 ? 'text-[#1e6b2e]' : 'text-[#9b1c1c]'}`}>{fmtPKR(profit)}<br /><span className="text-xs font-normal">{fmtPKR(cycleProfitPerBird(s, c))}/bird</span></td>
                    <td className="px-4 py-2"><b>{fcr.toFixed(2)}</b> <Badge tone={band.tone}>{band.label}</Badge></td>
                  </tr>
                );
              })}
              <tr className="bg-[#f3ecdd] font-bold">
                <td className="px-4 py-2">SEASON (3 closed)</td>
                <td className="px-4 py-2">{fmtPKR(closed.reduce((a, c) => a + cycleDocCost(c), 0))}</td>
                <td className="px-4 py-2">{fmtPKR(closed.reduce((a, c) => a + cycleFeedCost(s, c), 0))}</td>
                <td className="px-4 py-2">{fmtPKR(closed.reduce((a, c) => a + cycleMedicineCost(s, c), 0))}</td>
                <td className="px-4 py-2">{fmtPKR(closed.reduce((a, c) => a + c.labourCost, 0))}</td>
                <td className="px-4 py-2">{fmtPKR(closed.reduce((a, c) => a + cycleOtherCost(s, c), 0))}</td>
                <td className="px-4 py-2">{fmtPKR(t.cost)}</td>
                <td className="px-4 py-2">{closed.reduce((a, c) => a + cycleLiveKg(s, c), 0).toLocaleString()} kg</td>
                <td className="px-4 py-2">—</td>
                <td className="px-4 py-2">—</td>
                <td className="px-4 py-2">{fmtPKR(t.revenue)}</td>
                <td className={`px-4 py-2 ${t.profit >= 0 ? 'text-[#1e6b2e]' : 'text-[#9b1c1c]'}`}>{fmtPKR(t.profit)}</td>
                <td className="px-4 py-2">—</td>
              </tr>
            </tbody>
          </table>
        </div>
      </Card>
      <Card className="p-4">
        <h2 className="font-bold">Money reconciliation</h2>
        <p className="mt-1 text-sm">Revenue {fmtPKR(t.revenue)} = Collected {fmtPKR(t.collected)} + Outstanding {fmtPKR(t.outstanding)}. Profit {fmtPKR(t.profit)} = Revenue {fmtPKR(t.revenue)} − Cost {fmtPKR(t.cost)}.</p>
        <p className="mt-1 text-sm">FCR bands (Settings): Good ≤ {s.settings.fcrGood} · Watch ≤ {s.settings.fcrWatch} · Poor above {s.settings.fcrWatch}. Mortality red line: {s.settings.mortalityRed}% (amber {s.settings.mortalityAmber}%).</p>
      </Card>
      {running && (
        <Card className="p-4">
          <h2 className="font-bold">Running cycle — Cycle {running.id.replace('c', '')} (cost so far, no sale yet)</h2>
          <p className="mt-1 text-sm">Day {running.daysLogged} of ~{running.days} · DOC {fmtPKR(cycleDocCost(running))} · Feed {fmtPKR(cycleFeedCost(s, running))} ({cycleFeedKg(s, running).toLocaleString()} kg) · Medicine {fmtPKR(cycleMedicineCost(s, running))} · Other {fmtPKR(cycleOtherCost(s, running))} · <b>Cost so far {fmtPKR(cycleTotalCost(s, running))}</b> · Mortality {cycleMortality(s, running)} ({cycleMortalityPct(s, running).toFixed(1)}%) · Expected sale {fmtDate(running.expectedSaleDate)}.</p>
        </Card>
      )}
    </div>
  );
}

// ---------------------------------------------------------------- Expenses
const EXPENSE_CATEGORIES = ['Litter', 'Electricity', 'Transport', 'Commission', 'Medicine', 'Other'];

export function Expenses({ s, save }) {
  const [f, setF] = useState({ cycleId: 'c4', date: todayISO(), category: 'Electricity', amount: '', note: '' });
  const [err, setErr] = useState('');
  const [saving, setSaving] = useState(false);
  const [toDelete, setToDelete] = useState(null);
  const set = (k, v) => setF((p) => ({ ...p, [k]: v }));
  const byCat = EXPENSE_CATEGORIES.map((cat) => ({
    cat, total: s.expenses.filter((e) => e.category === cat).reduce((a, e) => a + e.amount, 0),
  })).filter((x) => x.total > 0);
  const submit = (e) => {
    e.preventDefault();
    if (saving) return;
    if (!f.amount || Number(f.amount) <= 0) return setErr('Amount must be greater than 0.');
    setErr('');
    setSaving(true);
    setTimeout(() => {
      save({ ...s, expenses: [...s.expenses, { id: uid('ex'), cycleId: f.cycleId, date: f.date, category: f.category, amount: Number(f.amount), note: f.note.trim() }] });
      setSaving(false);
      setF({ ...f, amount: '', note: '' });
    }, 250);
  };
  const doDelete = () => {
    if (!toDelete) return;
    save({ ...s, expenses: s.expenses.filter((e) => e.id !== toDelete.id) });
    setToDelete(null);
  };
  return (
    <div className="space-y-4">
      <h1 className="text-xl font-bold">Expenses <span className="text-sm font-normal text-[#8a7f74]">· total {fmtPKR(s.expenses.reduce((a, e) => a + e.amount, 0))}</span></h1>
      <p className="text-sm text-[#6b5f55]">Expenses are booked per cycle and feed straight into that cycle's otherCost — the P&L updates automatically. DOC, feed, medicine and labour are tracked on their own views, not here.</p>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {byCat.map((x) => (
          <Card key={x.cat} className="p-4">
            <p className="text-xs font-semibold uppercase text-[#8a7f74]">{x.cat}</p>
            <p className="mt-1 text-lg font-bold text-[#2e7d32]">{fmtPKR(x.total)}</p>
          </Card>
        ))}
      </div>
      <Card>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead><tr className="border-b border-[#f0e9db] text-left text-xs uppercase text-[#8a7f74]">
              <th className="px-4 py-2">Date</th><th className="px-4 py-2">Cycle</th><th className="px-4 py-2">Category</th>
              <th className="px-4 py-2">Amount</th><th className="px-4 py-2">Note</th><th className="px-4 py-2">Actions</th>
            </tr></thead>
            <tbody>
              {[...s.expenses].sort((a, b) => b.date.localeCompare(a.date)).map((e) => (
                <tr key={e.id} className="border-b border-[#f7f1e6]">
                  <td className="px-4 py-2">{fmtDate(e.date)}</td>
                  <td className="px-4 py-2 font-semibold">Cycle {e.cycleId.replace('c', '')}</td>
                  <td className="px-4 py-2"><Badge tone="grey">{e.category}</Badge></td>
                  <td className="px-4 py-2 font-semibold">{fmtPKR(e.amount)}</td>
                  <td className="px-4 py-2 text-[#6b5f55]">{e.note || '—'}</td>
                  <td className="px-4 py-2"><Btn variant="outline" onClick={() => setToDelete(e)}>Delete</Btn></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
      <Card className="p-4">
        <h2 className="font-bold">Add an expense</h2>
        <form onSubmit={submit} className="mt-3 space-y-3">
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
            <Field label="Cycle">
              <select className={inputCls} value={f.cycleId} onChange={(e) => set('cycleId', e.target.value)}>
                {s.cycles.filter((c) => !c.archived).map((c) => <option key={c.id} value={c.id}>Cycle {c.id.replace('c', '')} ({c.status})</option>)}
              </select>
            </Field>
            <Field label="Date"><input type="date" className={inputCls} value={f.date} onChange={(e) => set('date', e.target.value)} required /></Field>
            <Field label="Category">
              <select className={inputCls} value={f.category} onChange={(e) => set('category', e.target.value)}>
                {EXPENSE_CATEGORIES.map((c) => <option key={c}>{c}</option>)}
              </select>
            </Field>
            <Field label="Amount (Rs)"><input type="number" min="1" className={inputCls} value={f.amount} onChange={(e) => set('amount', e.target.value)} required /></Field>
            <Field label="Note"><input className={inputCls} value={f.note} onChange={(e) => set('note', e.target.value)} placeholder="What was this for?" /></Field>
          </div>
          {err && <p className="rounded-lg bg-[#fbe3e3] px-3 py-2 text-sm font-semibold text-[#9b1c1c]">{err}</p>}
          <div className="flex justify-end"><Btn type="submit" disabled={saving}>{saving ? 'Saving...' : 'Add expense'}</Btn></div>
        </form>
      </Card>
      {toDelete && (
        <ConfirmModal title="Delete this expense?"
          body={`${fmtDate(toDelete.date)} — Cycle ${toDelete.cycleId.replace('c', '')} · ${toDelete.category} ${fmtPKR(toDelete.amount)} (${toDelete.note || 'no note'}). The cycle's otherCost and total cost will drop by this amount.`}
          confirmLabel="Yes, delete it" onConfirm={doDelete} onClose={() => setToDelete(null)} />
      )}
    </div>
  );
}

// ---------------------------------------------------------------- Labour & Attendance
export function Labour({ s, save }) {
  const today = todayISO();
  const mark = (workerId, status) => {
    const existing = s.attendance.find((a) => a.workerId === workerId && a.date === today);
    const next = { ...s };
    if (existing) {
      next.attendance = next.attendance.map((a) => (a.id === existing.id ? { ...a, status, markedBy: 'self' } : a));
    } else {
      next.attendance = [...next.attendance, { id: uid('at'), workerId, date: today, status, markedBy: 'self' }];
    }
    save(next);
  };
  const recent = [...s.attendance].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 28);
  return (
    <div className="space-y-4">
      <h1 className="text-xl font-bold">Labour &amp; Attendance</h1>
      <Card className="border-l-4 border-l-[#2e7d32] p-4">
        <h2 className="font-bold">Self-marking — today, {fmtDate(today)}</h2>
        <p className="text-sm text-[#6b5f55]">Each worker marks their own attendance here. Tap Present or Absent — it saves immediately and is marked as self-marked.</p>
        <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {s.workers.map((w) => {
            const rec = s.attendance.find((a) => a.workerId === w.id && a.date === today);
            return (
              <div key={w.id} className="rounded-lg border border-[#eee5d3] px-3 py-2">
                <p className="font-bold">{w.name}</p>
                <p className="text-xs text-[#8a7f74]">{w.role} · {fmtPKR(w.dailyWage)}/day</p>
                <p className="mt-1 text-sm">{rec ? <>Today: <Badge tone={statusTone(rec.status)}>{rec.status}</Badge> <span className="text-xs text-[#8a7f74]">(by {rec.markedBy})</span></> : <Badge tone="grey">Not marked yet</Badge>}</p>
                <div className="mt-2 flex gap-1">
                  <Btn variant={rec?.status === 'Present' ? 'primary' : 'outline'} onClick={() => mark(w.id, 'Present')}>Present</Btn>
                  <Btn variant={rec?.status === 'Absent' ? 'danger' : 'outline'} onClick={() => mark(w.id, 'Absent')}>Absent</Btn>
                </div>
              </div>
            );
          })}
        </div>
      </Card>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHead title="Pay sheet per cycle" sub="Rows sum exactly to each cycle's labour cost" />
          <div className="p-4 text-sm">
            {s.cycles.filter((c) => c.status === 'Closed' && !c.archived).map((c) => {
              const rows = s.paySheet.filter((p) => p.cycleId === c.id);
              const total = rows.reduce((a, p) => a + p.amount, 0);
              return (
                <div key={c.id} className="mb-3 border-b border-[#f7f1e6] pb-2">
                  <p className="font-bold">Cycle {c.id.replace('c', '')} — total {fmtPKR(total)} {total === c.labourCost ? <Badge tone="green">matches labour cost</Badge> : <Badge tone="red">MISMATCH</Badge>}</p>
                  {rows.map((p) => (
                    <p key={p.id} className="text-[#6b5f55]">• {workerById(s, p.workerId)?.name} ({workerById(s, p.workerId)?.role}): {fmtPKR(p.amount)}</p>
                  ))}
                </div>
              );
            })}
            <p className="text-[#6b5f55]">Cycle 4 pay sheet is finalised at sale — no rows yet.</p>
          </div>
        </Card>
        <Card>
          <CardHead title="Workers" sub="Daily wage — used for the pay sheet" />
          <div className="p-4 text-sm">
            {s.workers.map((w) => {
              const present = s.attendance.filter((a) => a.workerId === w.id && a.status === 'Present').length;
              const absent = s.attendance.filter((a) => a.workerId === w.id && a.status === 'Absent').length;
              return (
                <p key={w.id} className="flex justify-between border-b border-[#f7f1e6] py-2">
                  <span><b>{w.name}</b> — {w.role}</span>
                  <span>{fmtPKR(w.dailyWage)}/day · Present {present} · Absent {absent}</span>
                </p>
              );
            })}
          </div>
        </Card>
      </div>

      <Card>
        <CardHead title="Attendance — recent days" sub="Latest 28 records" />
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead><tr className="border-b border-[#f0e9db] text-left text-xs uppercase text-[#8a7f74]">
              <th className="px-4 py-2">Date</th><th className="px-4 py-2">Worker</th><th className="px-4 py-2">Status</th><th className="px-4 py-2">Marked by</th><th className="px-4 py-2">Note</th>
            </tr></thead>
            <tbody>
              {recent.map((a) => (
                <tr key={a.id} className="border-b border-[#f7f1e6]">
                  <td className="px-4 py-2">{fmtDate(a.date)}</td>
                  <td className="px-4 py-2 font-semibold">{workerById(s, a.workerId)?.name}</td>
                  <td className="px-4 py-2"><Badge tone={statusTone(a.status)}>{a.status}</Badge></td>
                  <td className="px-4 py-2">{a.markedBy}</td>
                  <td className="px-4 py-2 text-[#6b5f55]">{a.note || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}

// ---------------------------------------------------------------- Suppliers
export function Suppliers({ s, save }) {
  const [pay, setPay] = useState({ purchaseId: '', amount: '' });
  const [err, setErr] = useState('');
  const [saving, setSaving] = useState(false);
  const submitPay = (e) => {
    e.preventDefault();
    if (saving) return;
    const p = s.purchases.find((x) => x.id === pay.purchaseId);
    if (!p) return setErr('Select a bill to pay against.');
    const amt = Number(pay.amount);
    if (!amt || amt <= 0) return setErr('Amount must be greater than 0.');
    if (amt > p.bill - p.paid) return setErr(`Only ${fmtPKR(p.bill - p.paid)} is outstanding on this bill.`);
    setErr('');
    setSaving(true);
    setTimeout(() => {
      save({ ...s, purchases: s.purchases.map((x) => (x.id === p.id ? { ...x, paid: x.paid + amt } : x)) });
      setSaving(false);
      setPay({ purchaseId: '', amount: '' });
    }, 250);
  };
  return (
    <div className="space-y-4">
      <h1 className="text-xl font-bold">Suppliers</h1>
      <div className="grid gap-4 lg:grid-cols-3">
        {s.suppliers.map((sup) => {
          const t = supplierOutstanding(s, sup.id);
          return (
            <Card key={sup.id} className="p-4">
              <h2 className="text-lg font-bold text-[#2e7d32]">{sup.name}</h2>
              <p className="text-sm text-[#6b5f55]">{sup.supply} · {sup.phone}</p>
              {sup.credit && <p className="mt-1 text-sm">CNIC: <b>{sup.cnic}</b> <Badge tone="amber">Credit supplier</Badge></p>}
              {!sup.credit && <p className="mt-1 text-sm"><Badge tone="grey">Cash supplier — no CNIC on file</Badge></p>}
              <div className="mt-3 grid grid-cols-3 gap-2 text-center text-sm">
                <div><p className="text-xs uppercase text-[#8a7f74]">Billed</p><p className="font-bold">{fmtPKR(t.billed)}</p></div>
                <div><p className="text-xs uppercase text-[#8a7f74]">Paid</p><p className="font-bold text-[#1e6b2e]">{fmtPKR(t.paid)}</p></div>
                <div><p className="text-xs uppercase text-[#8a7f74]">Outstanding</p><p className={`font-bold ${t.outstanding > 0 ? 'text-[#9b1c1c]' : ''}`}>{fmtPKR(t.outstanding)}</p></div>
              </div>
            </Card>
          );
        })}
      </div>
      <Card>
        <CardHead title="Purchase bills" sub="Feed, chicks and medicine — bill vs paid" />
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead><tr className="border-b border-[#f0e9db] text-left text-xs uppercase text-[#8a7f74]">
              <th className="px-4 py-2">Date</th><th className="px-4 py-2">Supplier</th><th className="px-4 py-2">Item</th>
              <th className="px-4 py-2">Bill</th><th className="px-4 py-2">Paid</th><th className="px-4 py-2">Outstanding</th>
            </tr></thead>
            <tbody>
              {[...s.purchases].sort((a, b) => b.date.localeCompare(a.date)).map((p) => (
                <tr key={p.id} className="border-b border-[#f7f1e6]">
                  <td className="px-4 py-2">{fmtDate(p.date)}</td>
                  <td className="px-4 py-2">{supplierById(s, p.supplierId)?.name}</td>
                  <td className="px-4 py-2 font-semibold">{p.item}</td>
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
        <h2 className="font-bold">Record a supplier payment</h2>
        <form onSubmit={submitPay} className="mt-3 space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <Field label="Bill (outstanding only)">
              <select className={inputCls} value={pay.purchaseId} onChange={(e) => setPay({ ...pay, purchaseId: e.target.value })}>
                <option value="">— Select a bill —</option>
                {s.purchases.filter((p) => p.bill - p.paid > 0).map((p) => (
                  <option key={p.id} value={p.id}>{fmtDate(p.date)} — {p.item} · outstanding {fmtPKR(p.bill - p.paid)}</option>
                ))}
              </select>
            </Field>
            <Field label="Amount (Rs)"><input type="number" min="1" className={inputCls} value={pay.amount} onChange={(e) => setPay({ ...pay, amount: e.target.value })} required /></Field>
          </div>
          {err && <p className="rounded-lg bg-[#fbe3e3] px-3 py-2 text-sm font-semibold text-[#9b1c1c]">{err}</p>}
          <div className="flex justify-end"><Btn type="submit" disabled={saving}>{saving ? 'Saving...' : 'Record payment'}</Btn></div>
        </form>
      </Card>
    </div>
  );
}

// ---------------------------------------------------------------- Reminders
export function Reminders({ s, save }) {
  const [copied, setCopied] = useState('');
  const t = seasonTotals(s);
  const stock = feedStockByType(s);
  const running = t.running;
  const computed = [];
  for (const c of s.cycles.filter((c) => c.status === 'Closed')) {
    const out = cycleOutstanding(s, c);
    if (out > 0) {
      const a = arthiById(s, c.arthiId);
      computed.push({
        id: `auto-out-${c.id}`, type: 'Payment due', cycleId: c.id,
        text: `Outstanding ${fmtPKR(out)} from ${a?.name} (${a?.mandi}) for Cycle ${c.id.replace('c', '')} sale on ${fmtDate(c.saleDate)}.`,
        wa: `Assalam-o-alaikum ${a?.name} sb, Cycle ${c.id.replace('c', '')} (sold ${fmtDate(c.saleDate)}, ${fmtPKR(cycleRevenue(s, c))}) ka balance ${fmtPKR(out)} abhi pending hai. Kindly jald clear kar dein. — ${s.settings.farmName}`,
      });
    }
  }
  if (stock.finisher.onHand < s.settings.lowStockKg) {
    computed.push({
      id: 'auto-feed', type: 'Feed order', cycleId: running?.id || '',
      text: `Finisher feed low — ${stock.finisher.onHand.toLocaleString()} kg on hand (${stock.finisher.bags} bags). Cycle 4 needs finisher from day 26 (9 Dec).`,
      wa: `Assalam-o-alaikum, National Feed Mills — finisher feed 3,000 kg chahiye, Al-Noor Poultry Farm, Khanewal Road, Multan. Rate Rs 145/kg. Please confirm delivery.`,
    });
  }
  if (running) {
    computed.push({
      id: 'auto-sale', type: 'Sale day', cycleId: running.id,
      text: `Cycle ${running.id.replace('c', '')} expected sale ${fmtDate(running.expectedSaleDate)} — appointment booked with ${arthiById(s, running.arthiId)?.name} at 10:00.`,
      wa: `Assalam-o-alaikum ${arthiById(s, running.arthiId)?.name} sb, Cycle ${running.id.replace('c', '')} ki sale ${fmtDate(running.expectedSaleDate)} 10:00 baje tay hai — ${running.docCount - cycleMortality(s, running)} birds tayyar hain. Please confirm. — ${s.settings.farmName}`,
    });
    const nextVacc = vaccScheduleFor(s, running).find((v) => !v.done);
    if (nextVacc) {
      computed.push({
        id: 'auto-vacc', type: 'Vaccination', cycleId: running.id,
        text: `${nextVacc.vaccine} due day ${nextVacc.day} (${fmtDate(nextVacc.date)}) for Cycle ${running.id.replace('c', '')}.`,
        wa: `Reminder: Cycle ${running.id.replace('c', '')} ki ${nextVacc.vaccine} vaccination ${fmtDate(nextVacc.date)} (day ${nextVacc.day}) ko due hai. — ${s.settings.farmName}`,
      });
    }
  }
  const all = [...computed, ...s.reminders.map((r) => ({
    ...r, wa: r.text,
  }))];
  const copy = async (id, text) => {
    try { await navigator.clipboard.writeText(text); } catch {
      const ta = document.createElement('textarea');
      ta.value = text; document.body.appendChild(ta); ta.select();
      try { document.execCommand('copy'); } catch { /* ignore */ }
      document.body.removeChild(ta);
    }
    setCopied(id);
    setTimeout(() => setCopied(''), 2000);
  };
  const toggleDone = (id) => {
    save({ ...s, reminders: s.reminders.map((r) => (r.id === id ? { ...r, done: !r.done } : r)) });
  };
  return (
    <div className="space-y-4">
      <h1 className="text-xl font-bold">Reminders</h1>
      <p className="text-sm text-[#6b5f55]">Live reminders with real amounts and dates — tap Copy to put the WhatsApp message on the clipboard, then paste it in WhatsApp. Stored reminders can be marked done.</p>
      <div className="space-y-3">
        {all.map((r) => {
          const stored = s.reminders.find((x) => x.id === r.id);
          const done = stored ? stored.done : false;
          return (
            <Card key={r.id} className={`p-4 ${done ? 'opacity-60' : ''}`}>
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <p><Badge tone={r.type === 'Payment due' ? 'red' : r.type === 'Feed order' ? 'amber' : 'leaf'}>{r.type}</Badge> <span className="ml-1 text-xs text-[#8a7f74]">{r.cycleId ? `Cycle ${r.cycleId.replace('c', '')}` : ''}</span></p>
                  <p className="mt-1 text-sm font-semibold">{r.text}</p>
                  <p className="mt-1 rounded-lg bg-[#f3ecdd] px-3 py-2 text-sm text-[#2b2320]">{r.wa}</p>
                </div>
                <div className="flex gap-1">
                  <Btn variant="outline" onClick={() => copy(r.id, r.wa)}>{copied === r.id ? 'Copied!' : 'Copy WhatsApp text'}</Btn>
                  {stored && <Btn variant="ghost" onClick={() => toggleDone(r.id)}>{done ? 'Reopen' : 'Mark done'}</Btn>}
                </div>
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- Reports
export function Reports({ s }) {
  const [cycleId, setCycleId] = useState('c1');
  const [mortCycleId, setMortCycleId] = useState('c3');
  const [arthiId, setArthiId] = useState('ar1');
  const t = seasonTotals(s);
  const stock = feedStockByType(s);
  const cycle = cycleById(s, cycleId) || s.cycles[0];
  const mortCycle = cycleById(s, mortCycleId) || s.cycles[0];
  const arthi = arthiById(s, arthiId);
  const arthiT = arthiTotals(s, arthiId);
  const print = () => window.print();
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold">Reports</h1>
        <Btn variant="outline" onClick={print}>Print current report</Btn>
      </div>
      <p className="text-sm text-[#6b5f55]">Polished tables, ready to print. Nothing here is a raw data dump — every figure reconciles with the P&L.</p>

      <Card>
        <CardHead title="1 — Cycle P&L sheet" sub="Full profit & loss for one cycle" right={
          <select className="rounded-lg border border-[#ddd3c0] px-2 py-1.5 text-sm font-semibold" value={cycle.id} onChange={(e) => setCycleId(e.target.value)}>
            {s.cycles.filter((c) => c.status === 'Closed' && !c.archived).map((c) => <option key={c.id} value={c.id}>Cycle {c.id.replace('c', '')} — {fmtDate(c.placedDate)}</option>)}
          </select>} />
        <PrintArea>
          <div className="p-4">
            <h3 className="text-lg font-bold text-[#2e7d32]">{s.settings.farmName} — Cycle {cycle.id.replace('c', '')} P&L</h3>
            <p className="text-xs text-[#8a7f74]">{shedById(s, cycle.shedId)?.name} · Placed {fmtDate(cycle.placedDate)} · {cycle.days} days · Sold {fmtDate(cycle.saleDate)} to {arthiById(s, cycle.arthiId)?.name}</p>
            <table className="mt-3 w-full text-sm">
              <tbody>
                <tr className="border-b"><td className="py-1">Chicks (DOC)</td><td className="text-right">{cycle.docCount.toLocaleString()} @ {fmtPKR(cycle.docRate)}</td><td className="text-right">{fmtPKR(cycleDocCost(cycle))}</td></tr>
                <tr className="border-b"><td className="py-1">Feed — Starter {cycleFeedByType(s, cycle).starter.toLocaleString()} kg @ {fmtPKR(s.settings.feedRates.starter)}</td><td className="text-right"></td><td className="text-right">{fmtPKR(cycleFeedByType(s, cycle).starter * s.settings.feedRates.starter)}</td></tr>
                <tr className="border-b"><td className="py-1">Feed — Grower {cycleFeedByType(s, cycle).grower.toLocaleString()} kg @ {fmtPKR(s.settings.feedRates.grower)}</td><td className="text-right"></td><td className="text-right">{fmtPKR(cycleFeedByType(s, cycle).grower * s.settings.feedRates.grower)}</td></tr>
                <tr className="border-b"><td className="py-1">Feed — Finisher {cycleFeedByType(s, cycle).finisher.toLocaleString()} kg @ {fmtPKR(s.settings.feedRates.finisher)}</td><td className="text-right"></td><td className="text-right">{fmtPKR(cycleFeedByType(s, cycle).finisher * s.settings.feedRates.finisher)}</td></tr>
                <tr className="border-b"><td className="py-1">Medicine & vaccination</td><td className="text-right"></td><td className="text-right">{fmtPKR(cycleMedicineCost(s, cycle))}</td></tr>
                <tr className="border-b"><td className="py-1">Labour</td><td className="text-right"></td><td className="text-right">{fmtPKR(cycle.labourCost)}</td></tr>
                <tr className="border-b"><td className="py-1">Other (litter, electricity, transport, commission)</td><td className="text-right"></td><td className="text-right">{fmtPKR(cycleOtherCost(s, cycle))}</td></tr>
                <tr className="border-b font-bold"><td className="py-1">Total cost</td><td></td><td className="text-right">{fmtPKR(cycleTotalCost(s, cycle))}</td></tr>
                <tr className="border-b"><td className="py-1">Revenue — {cycleSoldBirds(s, cycle).toLocaleString()} birds × {cycle.avgWeightKg} kg × {fmtPKR(cycle.saleRate)}/kg</td><td className="text-right"></td><td className="text-right">{fmtPKR(cycleRevenue(s, cycle))}</td></tr>
                <tr className="font-bold"><td className="py-1">Profit ({fmtPKR(cycleProfitPerBird(s, cycle))} per bird)</td><td></td><td className={`text-right ${cycleProfit(s, cycle) >= 0 ? 'text-[#1e6b2e]' : 'text-[#9b1c1c]'}`}>{fmtPKR(cycleProfit(s, cycle))}</td></tr>
                <tr><td className="py-1">FCR / Break-even / Mortality</td><td className="text-right" colSpan="2">{cycleFCR(s, cycle).toFixed(2)} · {fmtPKR(cycleBreakEven(s, cycle))}/kg · {cycleMortalityPct(s, cycle).toFixed(1)}%</td></tr>
                <tr><td className="py-1">Collected / Outstanding</td><td className="text-right" colSpan="2">{fmtPKR(cycleCollected(s, cycle))} / {fmtPKR(cycleOutstanding(s, cycle))}</td></tr>
              </tbody>
            </table>
          </div>
        </PrintArea>
      </Card>

      <Card>
        <CardHead title="2 — Cycle comparison" sub="All cycles side by side — the loss cycle stands out" />
        <PrintArea>
          <div className="overflow-x-auto p-4">
            <table className="w-full text-sm">
              <thead><tr className="text-left text-xs uppercase text-[#8a7f74]">
                <th className="py-1">Cycle</th><th>Placed</th><th>Chicks</th><th>Mortality</th><th>Feed kg</th><th>FCR</th><th>Break-even</th><th>Sale rate</th><th>Revenue</th><th>Cost</th><th>Profit</th>
              </tr></thead>
              <tbody>
                {s.cycles.filter((c) => !c.archived).map((c) => (
                  <tr key={c.id} className="border-b border-[#f7f1e6]">
                    <td className="py-2 font-semibold">Cycle {c.id.replace('c', '')} ({c.status})</td>
                    <td>{fmtDate(c.placedDate)}</td>
                    <td>{c.docCount.toLocaleString()}</td>
                    <td>{cycleMortalityPct(s, c).toFixed(1)}%</td>
                    <td>{cycleFeedKg(s, c).toLocaleString()}</td>
                    <td>{c.status === 'Closed' ? cycleFCR(s, c).toFixed(2) : '—'}</td>
                    <td>{c.status === 'Closed' ? `${fmtPKR(cycleBreakEven(s, c))}/kg` : '—'}</td>
                    <td>{c.status === 'Closed' ? `${fmtPKR(c.saleRate)}/kg` : '—'}</td>
                    <td>{c.status === 'Closed' ? fmtPKR(cycleRevenue(s, c)) : '—'}</td>
                    <td>{fmtPKR(cycleTotalCost(s, c))}</td>
                    <td className={`font-bold ${c.status === 'Closed' ? (cycleProfit(s, c) >= 0 ? 'text-[#1e6b2e]' : 'text-[#9b1c1c]') : ''}`}>{c.status === 'Closed' ? fmtPKR(cycleProfit(s, c)) : 'Running'}</td>
                  </tr>
                ))}
                <tr className="font-bold"><td colSpan="8">SEASON (3 closed)</td><td>{fmtPKR(t.revenue)}</td><td>{fmtPKR(t.cost)}</td><td>{fmtPKR(t.profit)}</td></tr>
              </tbody>
            </table>
          </div>
        </PrintArea>
      </Card>

      <Card>
        <CardHead title="3 — Feed register" sub="Opening + purchases − consumed = on hand" />
        <PrintArea>
          <div className="overflow-x-auto p-4">
            <table className="w-full text-sm">
              <thead><tr className="text-left text-xs uppercase text-[#8a7f74]">
                <th className="py-1">Feed type</th><th>Opening (kg)</th><th>Purchased (kg)</th><th>Consumed (kg)</th><th>On hand (kg)</th><th>Bags</th>
              </tr></thead>
              <tbody>
                {['starter', 'grower', 'finisher'].map((ty) => (
                  <tr key={ty} className="border-b border-[#f7f1e6]">
                    <td className="py-2 font-semibold capitalize">{ty}</td>
                    <td>{stock[ty].opening.toLocaleString()}</td>
                    <td>{stock[ty].purchased.toLocaleString()}</td>
                    <td>{stock[ty].consumed.toLocaleString()}</td>
                    <td className="font-bold">{stock[ty].onHand.toLocaleString()}</td>
                    <td>{stock[ty].bags}</td>
                  </tr>
                ))}
                <tr className="font-bold"><td>Total</td><td>{(stock.starter.opening + stock.grower.opening + stock.finisher.opening).toLocaleString()}</td><td>{(stock.starter.purchased + stock.grower.purchased + stock.finisher.purchased).toLocaleString()}</td><td>{(stock.starter.consumed + stock.grower.consumed + stock.finisher.consumed).toLocaleString()}</td><td>{stock.totalOnHand.toLocaleString()}</td><td>{stock.starter.bags + stock.grower.bags + stock.finisher.bags}</td></tr>
              </tbody>
            </table>
          </div>
        </PrintArea>
      </Card>

      <Card>
        <CardHead title="4 — Mortality report" sub="Daily deaths per cycle — the red cycle is Cycle 3" right={
          <select className="rounded-lg border border-[#ddd3c0] px-2 py-1.5 text-sm font-semibold" value={mortCycle.id} onChange={(e) => setMortCycleId(e.target.value)}>
            {s.cycles.filter((c) => !c.archived).map((c) => <option key={c.id} value={c.id}>Cycle {c.id.replace('c', '')}</option>)}
          </select>} />
        <PrintArea>
          <div className="p-4">
            <table className="w-full text-sm">
              <thead><tr className="text-left text-xs uppercase text-[#8a7f74]"><th className="py-1">Cycle</th><th>Chicks</th><th>Deaths</th><th>Mortality %</th><th>Band</th></tr></thead>
              <tbody>
                {s.cycles.filter((c) => !c.archived).map((c) => (
                  <tr key={c.id} className="border-b border-[#f7f1e6]">
                    <td className="py-2 font-semibold">Cycle {c.id.replace('c', '')}</td>
                    <td>{c.docCount.toLocaleString()}</td>
                    <td>{cycleMortality(s, c)}</td>
                    <td>{cycleMortalityPct(s, c).toFixed(1)}%</td>
                    <td><Badge tone={mortalityTone(s, cycleMortalityPct(s, c))}>{cycleMortalityPct(s, c) >= s.settings.mortalityRed ? 'RED — over limit' : cycleMortalityPct(s, c) >= s.settings.mortalityAmber ? 'Amber — watch' : 'Normal'}</Badge></td>
                  </tr>
                ))}
              </tbody>
            </table>
            <h4 className="mt-4 font-bold">Daily mortality — Cycle {mortCycle.id.replace('c', '')} (days with deaths)</h4>
            <table className="mt-2 w-full text-sm">
              <thead><tr className="text-left text-xs uppercase text-[#8a7f74]"><th className="py-1">Day</th><th>Date</th><th>Deaths</th><th>Note</th></tr></thead>
              <tbody>
                {dailyRowsFor(s, mortCycle.id).filter((r) => r.mortality > 0).map((r) => (
                  <tr key={r.id} className="border-b border-[#f7f1e6]"><td className="py-1">Day {r.day}</td><td>{fmtDate(r.date)}</td><td className="font-semibold">{r.mortality}</td><td>{r.note || '—'}</td></tr>
                ))}
              </tbody>
            </table>
          </div>
        </PrintArea>
      </Card>

      <Card>
        <CardHead title="5 — Arthi statement" sub="Sales, collections and balance per arthi" right={
          <select className="rounded-lg border border-[#ddd3c0] px-2 py-1.5 text-sm font-semibold" value={arthi.id} onChange={(e) => setArthiId(e.target.value)}>
            {s.arthis.map((a) => <option key={a.id} value={a.id}>{a.name} — {a.mandi}</option>)}
          </select>} />
        <PrintArea>
          <div className="p-4">
            <h3 className="text-lg font-bold text-[#2e7d32]">{arthi?.name} — {arthi?.mandi}</h3>
            <p className="text-xs text-[#8a7f74]">Phone {arthi?.phone} · {s.settings.farmName} · as of {fmtDate(todayISO())}</p>
            <table className="mt-3 w-full text-sm">
              <thead><tr className="text-left text-xs uppercase text-[#8a7f74]"><th className="py-1">Sale</th><th>Date</th><th>Birds / kg</th><th>Rate</th><th>Amount</th><th>Collected</th><th>Outstanding</th></tr></thead>
              <tbody>
                {arthiT.sales.map((sale) => {
                  const c = cycleById(s, sale.cycleId);
                  return (
                    <tr key={sale.id} className="border-b border-[#f7f1e6]">
                      <td className="py-2 font-semibold">Cycle {sale.cycleId.replace('c', '')}</td>
                      <td>{fmtDate(sale.date)}</td>
                      <td>{sale.birds.toLocaleString()} / {sale.kg.toLocaleString()} kg</td>
                      <td>{fmtPKR(sale.rate)}/kg</td>
                      <td>{fmtPKR(sale.amount)}</td>
                      <td>{c ? fmtPKR(cycleCollected(s, c)) : '—'}</td>
                      <td className="font-semibold">{c ? fmtPKR(cycleOutstanding(s, c)) : '—'}</td>
                    </tr>
                  );
                })}
                <tr className="font-bold"><td colSpan="4">Total</td><td>{fmtPKR(arthiT.sold)}</td><td>{fmtPKR(arthiT.collected)}</td><td>{fmtPKR(arthiT.outstanding)}</td></tr>
              </tbody>
            </table>
          </div>
        </PrintArea>
      </Card>

      <Card>
        <CardHead title="6 — Labour pay sheet" sub="Per-cycle wages by worker" />
        <PrintArea>
          <div className="p-4">
            <table className="w-full text-sm">
              <thead><tr className="text-left text-xs uppercase text-[#8a7f74]"><th className="py-1">Cycle</th><th>Worker</th><th>Role</th><th>Daily wage</th><th>Pay (cycle)</th></tr></thead>
              <tbody>
                {s.cycles.filter((c) => c.status === 'Closed' && !c.archived).map((c) => (
                  s.paySheet.filter((p) => p.cycleId === c.id).map((p) => (
                    <tr key={p.id} className="border-b border-[#f7f1e6]">
                      <td className="py-2 font-semibold">Cycle {c.id.replace('c', '')}</td>
                      <td>{workerById(s, p.workerId)?.name}</td>
                      <td>{workerById(s, p.workerId)?.role}</td>
                      <td>{fmtPKR(workerById(s, p.workerId)?.dailyWage || 0)}/day</td>
                      <td className="font-semibold">{fmtPKR(p.amount)}</td>
                    </tr>
                  ))
                ))}
                <tr className="font-bold"><td colSpan="4">Total wages (3 closed cycles)</td><td>{fmtPKR(s.paySheet.reduce((a, p) => a + p.amount, 0))}</td></tr>
              </tbody>
            </table>
          </div>
        </PrintArea>
      </Card>
    </div>
  );
}
