// Broiler Cycle P&L — app shell: sidebar nav, role switcher, view routing.
// Roles: Owner (everything) / Munshi (no P&L, Suppliers, Settings, Reports).
import React, { useState } from 'react';
import { loadStore, saveStore, fmtPKR, todayISO } from './lib/data.js';
import { Dashboard, Cycles, Sheds, DailyLog, FeedStock, Chicks, Medicine } from './views/ops.jsx';
import { SaleArthi, PnL, Expenses, Labour, Suppliers, Reminders, Reports } from './views/money.jsx';
import { Settings, Roles, Chat } from './views/admin.jsx';

const NAV = [
  { section: 'Operations' },
  { id: 'dashboard', label: 'Dashboard' },
  { id: 'cycles', label: 'Cycles' },
  { id: 'sheds', label: 'Sheds' },
  { id: 'dailylog', label: 'Daily Log' },
  { id: 'feed', label: 'Feed & Stock' },
  { id: 'chicks', label: 'Chicks & Hatchery' },
  { id: 'medicine', label: 'Medicine & Vaccination' },
  { id: 'sale', label: 'Sale & Arthi' },
  { section: 'Money' },
  { id: 'pnl', label: 'Money & P&L' },
  { id: 'expenses', label: 'Expenses' },
  { id: 'labour', label: 'Labour & Attendance' },
  { id: 'suppliers', label: 'Suppliers' },
  { id: 'reminders', label: 'Reminders' },
  { id: 'reports', label: 'Reports' },
  { section: 'Admin' },
  { id: 'settings', label: 'Settings' },
  { id: 'roles', label: 'Roles & Access' },
  { id: 'chat', label: 'Broiler Chat' },
];

// Munshi: NO P&L, NO Suppliers, NO Settings, NO Reports.
const MUNSHI_HIDDEN = new Set(['pnl', 'suppliers', 'settings', 'reports']);

export default function App() {
  const [store, setStore] = useState(() => loadStore());
  const [view, setView] = useState('dashboard');
  const [role, setRole] = useState('owner');

  const save = (next) => { saveStore(next); setStore({ ...next }); };
  const visibleNav = NAV.filter((n) => !n.id || !(role === 'munshi' && MUNSHI_HIDDEN.has(n.id)));
  const activeView = role === 'munshi' && MUNSHI_HIDDEN.has(view) ? 'dashboard' : view;

  const renderView = () => {
    const props = { s: store, save, role, go: setView };
    switch (activeView) {
      case 'dashboard': return <Dashboard {...props} />;
      case 'cycles': return <Cycles {...props} />;
      case 'sheds': return <Sheds {...props} />;
      case 'dailylog': return <DailyLog {...props} />;
      case 'feed': return <FeedStock {...props} />;
      case 'chicks': return <Chicks {...props} />;
      case 'medicine': return <Medicine {...props} />;
      case 'sale': return <SaleArthi {...props} />;
      case 'pnl': return <PnL {...props} />;
      case 'expenses': return <Expenses {...props} />;
      case 'labour': return <Labour {...props} />;
      case 'suppliers': return <Suppliers {...props} />;
      case 'reminders': return <Reminders {...props} />;
      case 'reports': return <Reports {...props} />;
      case 'settings': return <Settings {...props} />;
      case 'roles': return <Roles {...props} />;
      case 'chat': return <Chat {...props} />;
      default: return <Dashboard {...props} />;
    }
  };

  const running = store.cycles.find((c) => c.status === 'Running');

  return (
    <div className="no-print flex min-h-screen flex-col lg:flex-row">
      {/* Sidebar */}
      <aside className="w-full shrink-0 border-b border-[#c8e6c9] bg-[#1b5e20] text-white lg:min-h-screen lg:w-60 lg:border-b-0">
        <div className="px-4 py-4">
          <h1 className="text-lg font-bold leading-tight">Broiler Cycle P&amp;L</h1>
          <p className="text-xs text-[#c8e6c9]">{store.settings.farmName}</p>
          <p className="mt-1 text-[11px] text-[#a5d6a7]">Per-cycle profit · FCR · feed stock · arthi ledger</p>
        </div>
        <nav className="flex gap-1 overflow-x-auto px-2 pb-3 lg:flex-col lg:overflow-visible">
          {visibleNav.map((n) =>
            n.section ? (
              <p key={n.section} className="hidden px-2 pb-1 pt-3 text-[11px] font-bold uppercase tracking-wider text-[#a5d6a7] lg:block">{n.section}</p>
            ) : (
              <button key={n.id} onClick={() => setView(n.id)}
                className={`whitespace-nowrap rounded-lg px-3 py-1.5 text-left text-sm font-semibold ${activeView === n.id ? 'bg-[#2e7d32] text-white' : 'text-[#dcedc8] hover:bg-[#2e7d32]/60'}`}>
                {n.label}
              </button>
            )
          )}
        </nav>
      </aside>

      {/* Main */}
      <main className="min-w-0 flex-1">
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-[#e8dfcf] bg-white px-4 py-3">
          <p className="text-sm text-[#6b5f55]">
            Season: <b className="text-[#2b2320]">Oct – Dec 2026</b> · {store.cycles.length} cycles · {store.sheds.length} sheds · {store.workers.length} workers
            {running && <span> · <b className="text-[#2e7d32]">Cycle {running.id.replace('c', '')} running — day {running.daysLogged} of ~{running.days}</b></span>}
          </p>
          <div className="flex items-center gap-2 text-sm">
            <span className="font-semibold text-[#6b5f55]">Role:</span>
            <select className="rounded-lg border border-[#ddd3c0] px-2 py-1.5 font-semibold" value={role} onChange={(e) => setRole(e.target.value)}>
              <option value="owner">Owner</option>
              <option value="munshi">Munshi</option>
            </select>
          </div>
        </header>
        <div className="mx-auto max-w-6xl p-4">{renderView()}</div>
        <footer className="pb-6 pt-2 text-center text-xs text-[#b6ab9c]">Har cycle ka nafa, pehle se pata.</footer>
      </main>
    </div>
  );
}
