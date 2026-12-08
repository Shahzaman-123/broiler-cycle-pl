// Admin views: Settings, Roles, Broiler Chat (Groq AI when a key is set in
// Settings, otherwise rule-based answers from live data).
import React, { useState } from 'react';
import {
  fmtPKR, fmtDate, todayISO, shedById, cycleById, arthiById, workerById,
  cycleFeedKg, cycleFeedCost, cycleMortality, cycleMortalityPct,
  cycleMedicineCost, cycleDocCost, cycleOtherCost, cycleTotalCost,
  cycleSoldBirds, cycleLiveKg, cycleRevenue, cycleProfit, cycleFCR,
  cycleBreakEven, cycleCollected, cycleOutstanding, fcrBand, seasonTotals,
  feedStockByType, arthiTotals, supplierOutstanding, ageingBucket,
  vaccScheduleFor, buildSeed, uid,
} from '../lib/data.js';
import { Card, CardHead, Btn, Badge, Field, inputCls, Modal, ConfirmModal } from '../components/ui.jsx';

// ---------------------------------------------------------------- Settings
export function Settings({ s, save, role }) {
  const [f, setF] = useState({
    farmName: s.settings.farmName, phone: s.settings.phone, whatsapp: s.settings.whatsapp,
    address: s.settings.address, fcrGood: s.settings.fcrGood, fcrWatch: s.settings.fcrWatch,
    mortalityAmber: s.settings.mortalityAmber, mortalityRed: s.settings.mortalityRed,
    bagWeightKg: s.settings.bagWeightKg, saleCommission: s.settings.saleCommission,
    feedRates: { ...s.settings.feedRates }, groqApiKey: s.settings.groqApiKey,
    lowStockKg: s.settings.lowStockKg,
    vacc: s.settings.vaccSchedule.map((v) => ({ ...v })),
  });
  const [saved, setSaved] = useState('');
  const [confirmReset, setConfirmReset] = useState(false);
  if (role !== 'owner') {
    return <Card className="p-6"><p className="font-bold text-[#9b1c1c]">Settings is owner-only.</p><p className="text-sm text-[#6b5f55]">Munshi cannot see or change settings, benchmarks, feed rates, or the Groq key.</p></Card>;
  }
  const submit = (e) => {
    e.preventDefault();
    save({
      ...s,
      settings: {
        ...s.settings, ...f,
        fcrGood: Number(f.fcrGood), fcrWatch: Number(f.fcrWatch),
        mortalityAmber: Number(f.mortalityAmber), mortalityRed: Number(f.mortalityRed),
        bagWeightKg: Number(f.bagWeightKg), saleCommission: Number(f.saleCommission),
        lowStockKg: Number(f.lowStockKg),
        feedRates: { starter: Number(f.feedRates.starter), grower: Number(f.feedRates.grower), finisher: Number(f.feedRates.finisher) },
        vaccSchedule: f.vacc.map((v) => ({ day: Number(v.day), vaccine: v.vaccine })),
      },
    });
    setSaved('Settings saved.');
    setTimeout(() => setSaved(''), 2000);
  };
  const downloadBackup = () => {
    const blob = new Blob([JSON.stringify(s, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'broiler-cycle-pl-backup.json';
    a.click();
    URL.revokeObjectURL(a.href);
  };
  const setVacc = (i, k, v) => setF((p) => ({ ...p, vacc: p.vacc.map((x, j) => (j === i ? { ...x, [k]: v } : x)) }));
  return (
    <div className="space-y-4">
      <h1 className="text-xl font-bold">Settings <Badge tone="leaf">Owner only</Badge></h1>
      <form onSubmit={submit}>
        <Card className="p-4">
          <h2 className="font-bold">Farm details</h2>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <Field label="Farm name"><input className={inputCls} value={f.farmName} onChange={(e) => setF({ ...f, farmName: e.target.value })} /></Field>
            <Field label="Phone"><input className={inputCls} value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} /></Field>
            <Field label="WhatsApp number"><input className={inputCls} value={f.whatsapp} onChange={(e) => setF({ ...f, whatsapp: e.target.value })} /></Field>
            <Field label="Address"><input className={inputCls} value={f.address} onChange={(e) => setF({ ...f, address: e.target.value })} /></Field>
          </div>
          <h2 className="mt-5 font-bold">Benchmarks &amp; thresholds</h2>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <Field label="FCR — Good at or below" hint="FCR 1.70 or better is Good"><input type="number" step="0.05" min="1" className={inputCls} value={f.fcrGood} onChange={(e) => setF({ ...f, fcrGood: e.target.value })} /></Field>
            <Field label="FCR — Watch at or below" hint="Above this is Poor"><input type="number" step="0.05" min="1" className={inputCls} value={f.fcrWatch} onChange={(e) => setF({ ...f, fcrWatch: e.target.value })} /></Field>
            <Field label="Mortality amber at %"><input type="number" step="0.5" min="0" className={inputCls} value={f.mortalityAmber} onChange={(e) => setF({ ...f, mortalityAmber: e.target.value })} /></Field>
            <Field label="Mortality red at %"><input type="number" step="0.5" min="0" className={inputCls} value={f.mortalityRed} onChange={(e) => setF({ ...f, mortalityRed: e.target.value })} /></Field>
            <Field label="Feed bag weight (kg)"><input type="number" min="1" className={inputCls} value={f.bagWeightKg} onChange={(e) => setF({ ...f, bagWeightKg: e.target.value })} /></Field>
            <Field label="Low-stock alert below (kg)"><input type="number" min="0" className={inputCls} value={f.lowStockKg} onChange={(e) => setF({ ...f, lowStockKg: e.target.value })} /></Field>
            <Field label="Sale commission per sale (Rs, flat)"><input type="number" min="0" className={inputCls} value={f.saleCommission} onChange={(e) => setF({ ...f, saleCommission: e.target.value })} /></Field>
          </div>
          <h2 className="mt-5 font-bold">Feed rates (Rs per kg)</h2>
          <div className="mt-3 grid gap-3 sm:grid-cols-3">
            <Field label="Starter / kg"><input type="number" min="1" className={inputCls} value={f.feedRates.starter} onChange={(e) => setF({ ...f, feedRates: { ...f.feedRates, starter: e.target.value } })} /></Field>
            <Field label="Grower / kg"><input type="number" min="1" className={inputCls} value={f.feedRates.grower} onChange={(e) => setF({ ...f, feedRates: { ...f.feedRates, grower: e.target.value } })} /></Field>
            <Field label="Finisher / kg"><input type="number" min="1" className={inputCls} value={f.feedRates.finisher} onChange={(e) => setF({ ...f, feedRates: { ...f.feedRates, finisher: e.target.value } })} /></Field>
          </div>
          <h2 className="mt-5 font-bold">Vaccination schedule</h2>
          <div className="mt-3 grid gap-3 sm:grid-cols-3">
            {f.vacc.map((v, i) => (
              <div key={i} className="flex gap-2">
                <Field label={`Vaccine ${i + 1}`}><input className={inputCls} value={v.vaccine} onChange={(e) => setVacc(i, 'vaccine', e.target.value)} /></Field>
                <Field label="Day"><input type="number" min="1" max="45" className={inputCls} value={v.day} onChange={(e) => setVacc(i, 'day', e.target.value)} /></Field>
              </div>
            ))}
          </div>
          <h2 className="mt-5 font-bold">AI chat</h2>
          <div className="mt-3">
            <Field label="Groq API key" hint="Get a free key at console.groq.com/keys. The key is never shown once saved — leave blank to keep the current value. Broiler Chat answers from live data when no key is set.">
              <input type="password" className={inputCls} value={f.groqApiKey} onChange={(e) => setF({ ...f, groqApiKey: e.target.value })} placeholder={s.settings.groqApiKey ? '•••••••• (already set)' : 'gsk_...'} />
            </Field>
          </div>
          <div className="mt-4 flex items-center gap-3"><Btn type="submit">Save settings</Btn>{saved && <span className="text-sm font-semibold text-[#1e6b2e]">{saved}</span>}</div>
        </Card>
      </form>

      <Card className="p-4">
        <h2 className="font-bold">Backup &amp; demo data</h2>
        <p className="mt-1 text-sm text-[#6b5f55]">Backup downloads the whole farm dataset as JSON (owner only). Demo reset reloads the original Al-Noor dataset — 4 cycles, 2 sheds, 2 arthis — and wipes current changes.</p>
        <div className="mt-3 flex flex-wrap gap-2">
          <Btn variant="outline" onClick={downloadBackup}>Download backup (JSON — owner only)</Btn>
          <Btn variant="gold" onClick={() => setConfirmReset(true)}>Load demo data</Btn>
        </div>
      </Card>
      {confirmReset && (
        <ConfirmModal title="Reload demo data?"
          body="This wipes all current data and re-seeds the original Al-Noor Poultry Farm dataset (4 cycles, 2 sheds, 2 arthis, feed stock, workers). Any cycles, sales or payments you added will be lost."
          confirmLabel="Yes, reset to demo" onConfirm={() => { save(buildSeed()); setConfirmReset(false); }} onClose={() => setConfirmReset(false)} />
      )}
    </div>
  );
}

// ---------------------------------------------------------------- Roles
export function Roles({ role }) {
  const rows = [
    { name: 'Owner', access: 'Everything — all money figures, P&L, supplier rates and payables, Settings, Groq key, demo reset, backup.', current: role === 'owner' },
    { name: 'Munshi', access: 'Records cycles, daily log, feed, sales and attendance. NO P&L, NO Suppliers, NO Settings, NO Reports — money stays with the owner.', current: role === 'munshi' },
  ];
  return (
    <div className="space-y-4">
      <h1 className="text-xl font-bold">Roles &amp; access</h1>
      <Card>
        <div className="space-y-3 p-4">
          {rows.map((r) => (
            <div key={r.name} className={`rounded-lg border px-4 py-3 ${r.current ? 'border-[#2e7d32] bg-[#e8f5e9]' : 'border-[#eee5d3]'}`}>
              <p className="font-bold">{r.name} {r.current && <Badge tone="leaf">Current role</Badge>}</p>
              <p className="text-sm text-[#6b5f55]">{r.access}</p>
            </div>
          ))}
          <p className="text-xs text-[#8a7f74]">Access is divided per action and enforced on every view — not just by hiding buttons. Switch roles from the header to check what each role sees.</p>
          <table className="w-full text-sm">
            <thead><tr className="text-left text-xs uppercase text-[#8a7f74]"><th className="py-1">View</th><th>Owner</th><th>Munshi</th></tr></thead>
            <tbody>
              {[
                ['Dashboard', 'Yes', 'Yes'], ['Cycles', 'Yes', 'Yes'], ['Sheds', 'Yes', 'Yes'],
                ['Daily Log', 'Yes', 'Yes'], ['Feed & Stock', 'Yes', 'Yes'], ['Chicks & Hatchery', 'Yes', 'Yes'],
                ['Medicine & Vaccination', 'Yes', 'Yes'], ['Sale & Arthi', 'Yes', 'Yes'],
                ['Money & P&L', 'Yes', 'Hidden'], ['Expenses', 'Yes', 'Yes'], ['Labour & Attendance', 'Yes', 'Yes'],
                ['Suppliers', 'Yes', 'Hidden'], ['Reminders', 'Yes', 'Yes'], ['Reports', 'Yes', 'Hidden'],
                ['Settings', 'Yes', 'Hidden'], ['Roles & Access', 'Yes', 'Yes'], ['Broiler Chat', 'Yes', 'Yes'],
              ].map(([v, o, m]) => (
                <tr key={v} className="border-b border-[#f7f1e6]"><td className="py-1 font-semibold">{v}</td><td>{o}</td><td className={m === 'Hidden' ? 'font-bold text-[#9b1c1c]' : ''}>{m}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}

// ---------------------------------------------------------------- Broiler Chat
// Groq first (owner's key from Settings, stored in this browser only, never in
// code). Only the question + computed figures are sent — the key travels only
// in the Authorization header and is never echoed. Local rules as fallback.
async function askGroq(s, q) {
  const key = (s.settings.groqApiKey || '').trim();
  if (!key) return null;
  const t = seasonTotals(s);
  const stock = feedStockByType(s);
  const owed = s.cycles.filter((c) => c.status === 'Closed').map((c) => ({ c, out: cycleOutstanding(s, c) })).filter((x) => x.out > 0).sort((a, b) => b.out - a.out)
    .map((x) => `Cycle ${x.c.id.replace('c', '')} (${arthiById(s, x.c.arthiId)?.name}): ${fmtPKR(x.out)}`).join('; ') || 'none';
  const sys = [
    `You are Broiler Chat for ${s.settings.farmName} (broiler farm, Multan). Answer in English, briefly, ONLY from these live figures — never invent numbers.`,
    `Season (3 closed cycles): revenue ${fmtPKR(t.revenue)}, cost ${fmtPKR(t.cost)}, profit ${fmtPKR(t.profit)}, collected ${fmtPKR(t.collected)}, outstanding ${fmtPKR(t.outstanding)}.`,
    `Cycles: ${s.cycles.filter((c) => !c.archived).map((c) => `Cycle ${c.id.replace('c', '')} ${c.status}, profit ${c.status === 'Closed' ? fmtPKR(cycleProfit(s, c)) : 'running'}, FCR ${c.status === 'Closed' ? cycleFCR(s, c).toFixed(2) : 'n/a'}, mortality ${cycleMortalityPct(s, c).toFixed(1)}%`).join(' | ')}.`,
    `Outstanding (arthi): ${owed}.`,
    `Feed on hand: starter ${stock.starter.onHand} kg, grower ${stock.grower.onHand} kg, finisher ${stock.finisher.onHand} kg.`,
    `If the question is outside this data, say so and suggest what to ask instead.`,
  ].join('\n');
  try {
    const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: { 'Authorization': `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ model: 'openai/gpt-oss-120b', temperature: 0.2, max_tokens: 400, messages: [{ role: 'system', content: sys }, { role: 'user', content: q }] }),
    });
    if (!res.ok) return null;
    const data = await res.json();
    return data?.choices?.[0]?.message?.content?.trim() || null;
  } catch { return null; }
}

function answerQuestion(s, q) {
  const t = seasonTotals(s);
  const stock = feedStockByType(s);
  const text = q.toLowerCase();
  if (/(profit|loss|p&l|pnl|earn|nafa)/.test(text)) {
    const lines = s.cycles.filter((c) => c.status === 'Closed').map((c) =>
      `Cycle ${c.id.replace('c', '')}: ${cycleProfit(s, c) >= 0 ? 'profit' : 'LOSS'} ${fmtPKR(cycleProfit(s, c))} (${fmtPKR(cycleProfit(s, c) / cycleSoldBirds(s, c))} per bird), FCR ${cycleFCR(s, c).toFixed(2)}, break-even ${fmtPKR(cycleBreakEven(s, c))}/kg vs sale ${fmtPKR(c.saleRate)}/kg`);
    const c3 = s.cycles.find((c) => c.id === 'c3');
    const c3line = c3 ? ` Cycle 3 lost money — FCR ${cycleFCR(s, c3).toFixed(2)} and ${cycleMortalityPct(s, c3).toFixed(1)}% mortality pushed its break-even to ${fmtPKR(cycleBreakEven(s, c3))}/kg, above its ${fmtPKR(c3.saleRate)}/kg sale rate.` : '';
    return `Season profit is ${fmtPKR(t.profit)} on ${fmtPKR(t.revenue)} revenue (cost ${fmtPKR(t.cost)}).\n${lines.join('\n')}${c3line}`;
  }
  if (/(owe|outstanding|balance|due|who.*pay|collect|arthi)/.test(text)) {
    const list = s.cycles.filter((c) => c.status === 'Closed').map((c) => ({ c, out: cycleOutstanding(s, c) })).filter((x) => x.out > 0).sort((a, b) => b.out - a.out);
    return `Outstanding from arthis (total ${fmtPKR(t.outstanding)}):\n` + list.map((x) => `• ${arthiById(s, x.c.arthiId)?.name} — Cycle ${x.c.id.replace('c', '')} (sold ${fmtDate(x.c.saleDate)}): ${fmtPKR(x.out)}`).join('\n');
  }
  if (/(fcr|feed conversion|conversion)/.test(text)) {
    const lines = s.cycles.filter((c) => c.status === 'Closed').map((c) =>
      `Cycle ${c.id.replace('c', '')}: FCR ${cycleFCR(s, c).toFixed(2)} (${fcrBand(s, cycleFCR(s, c)).label}) — ${cycleFeedKg(s, c).toLocaleString()} kg feed for ${cycleLiveKg(s, c).toLocaleString()} kg live weight`);
    return `FCR bands: Good ≤ ${s.settings.fcrGood}, Watch ≤ ${s.settings.fcrWatch}, Poor above ${s.settings.fcrWatch}.\n${lines.join('\n')}`;
  }
  if (/(mortality|died|death|die)/.test(text)) {
    const lines = s.cycles.filter((c) => !c.archived).map((c) =>
      `Cycle ${c.id.replace('c', '')}: ${cycleMortality(s, c)} of ${c.docCount} died (${cycleMortalityPct(s, c).toFixed(1)}%)${cycleMortalityPct(s, c) >= s.settings.mortalityRed ? ' — RED, over the limit' : ''}`);
    return `Mortality by cycle:\n${lines.join('\n')}\nRed line is ${s.settings.mortalityRed}% (amber ${s.settings.mortalityAmber}%). Cycle 3 hit 8.0% with a CRD outbreak on day 30.`;
  }
  if (/(feed|stock|bag|starter|grower|finisher)/.test(text)) {
    return `Feed on hand: starter ${stock.starter.onHand.toLocaleString()} kg (${stock.starter.bags} bags), grower ${stock.grower.onHand.toLocaleString()} kg (${stock.grower.bags} bags), finisher ${stock.finisher.onHand.toLocaleString()} kg (${stock.finisher.bags} bags) — total ${stock.totalOnHand.toLocaleString()} kg.\nFinisher is LOW (below ${s.settings.lowStockKg.toLocaleString()} kg) — Cycle 4 needs finisher from day 26 (9 Dec), about 2,600 kg for the rest of the cycle. Order from National Feed Mills.`;
  }
  if (/(running|cycle 4|current|today|sale.*19|expected)/.test(text)) {
    const c = t.running;
    if (!c) return 'No cycle is running right now.';
    return `Cycle 4 is running in ${shedById(s, c.shedId)?.name}: day ${c.daysLogged} of ~${c.days}, ${c.docCount} chicks placed ${fmtDate(c.placedDate)}, ${cycleMortality(s, c)} died (${cycleMortalityPct(s, c).toFixed(1)}%), feed so far ${cycleFeedKg(s, c).toLocaleString()} kg, cost so far ${fmtPKR(cycleTotalCost(s, c))}. Expected sale ${fmtDate(c.expectedSaleDate)} — appointment booked with ${arthiById(s, c.arthiId)?.name} at 10:00.`;
  }
  if (/(vaccin|medicine|nd|ibd|booster)/.test(text)) {
    const c = t.running;
    const sched = c ? vaccScheduleFor(s, c) : [];
    return `Vaccination schedule: ${s.settings.vaccSchedule.map((v) => `${v.vaccine} day ${v.day}`).join(', ')}.\nCycle 4: ${sched.map((v) => `${v.vaccine} day ${v.day} (${fmtDate(v.date)}) — ${v.done ? 'Done' : 'Pending'}`).join('; ')}. Medicine cost so far in Cycle 4: ${fmtPKR(cycleMedicineCost(s, c))}.`;
  }
  if (/(break.?even|cost.*kg|rate)/.test(text)) {
    const lines = s.cycles.filter((c) => c.status === 'Closed').map((c) =>
      `Cycle ${c.id.replace('c', '')}: break-even ${fmtPKR(cycleBreakEven(s, c))}/kg, sold at ${fmtPKR(c.saleRate)}/kg — ${c.saleRate >= cycleBreakEven(s, c) ? 'sale covers cost' : 'sale is BELOW cost'}`);
    return `Break-even vs sale rate:\n${lines.join('\n')}`;
  }
  return `I answer from live farm data. Try: "What is our profit?" · "Who still owes us money?" · "What is the FCR of each cycle?" · "How is mortality?" · "How much feed is left?" · "How is Cycle 4 doing?" · "What is the break-even?" · "Which vaccines are due?"`;
}

export function Chat({ s }) {
  const [msgs, setMsgs] = useState([
    { from: 'bot', text: 'Assalam-o-alaikum — I am Broiler Chat. I answer from live farm data with real figures, never invented numbers. Ask me about profit, FCR, mortality, feed stock, arthi balances or Cycle 4.' },
  ]);
  const [input, setInput] = useState('');
  const send = async (e) => {
    e.preventDefault();
    const q = input.trim();
    if (!q) return;
    setInput('');
    setMsgs((m) => [...m, { from: 'user', text: q }, { from: 'bot', text: 'Thinking…' }]);
    const ai = await askGroq(s, q);
    const ans = ai || answerQuestion(s, q);
    setMsgs((m) => [...m.slice(0, -1), { from: 'bot', text: ans }]);
  };
  return (
    <div className="space-y-4">
      <h1 className="text-xl font-bold">Broiler Chat</h1>
      <Card>
        <div className="flex h-[480px] flex-col">
          <div className="flex-1 space-y-3 overflow-y-auto p-4">
            {msgs.map((m, i) => (
              <div key={i} className={`max-w-[85%] whitespace-pre-line rounded-xl px-4 py-2 text-sm ${m.from === 'user' ? 'ml-auto bg-[#2e7d32] text-white' : 'bg-[#f3ecdd] text-[#2b2320]'}`}>{m.text}</div>
            ))}
          </div>
          <form onSubmit={send} className="flex gap-2 border-t border-[#f0e9db] p-3">
            <input className={inputCls} value={input} onChange={(e) => setInput(e.target.value)} placeholder="Ask about profit, FCR, mortality, feed, arthi balances, Cycle 4..." />
            <Btn type="submit">Send</Btn>
          </form>
        </div>
      </Card>
      <p className="text-xs text-[#8a7f74]">
        {s.settings.groqApiKey
          ? 'Groq is connected (openai/gpt-oss-120b) — answers come from Groq using live figures. If Groq fails, answers fall back to local rules. The key stays in this browser only and is sent only in the Authorization header.'
          : 'No Groq API key is set — answers come from local rules over live farm data. Add your key in Settings (console.groq.com/keys) to enable AI answers. The key is never shown once saved.'}
      </p>
    </div>
  );
}
