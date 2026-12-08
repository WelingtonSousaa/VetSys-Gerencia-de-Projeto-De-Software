import React, { useEffect, useState } from 'react';
import {
  Activity,
  Bell,
  CalendarDays,
  FileUp,
  HeartPulse,
  LayoutDashboard,
  Menu,
  Package,
  ShieldCheck,
  Users,
  X,
} from 'lucide-react';
import { api } from './api';
import DashboardView from './components/DashboardView';
import TutoresPetsView from './components/TutoresPetsView';
import AgendaView from './components/AgendaView';
import ProntuarioView from './components/ProntuarioView';
import EstoqueView from './components/EstoqueView';
import LembretesView from './components/LembretesView';
import ImportacaoCR01View from './components/ImportacaoCR01View';

const NAV_ITEMS = [
  { id: 'dashboard', label: 'Dashboard & KPIs', badge: 'Marco 3', icon: LayoutDashboard },
  { id: 'agenda', label: 'Agenda Inteligente', badge: 'US02', icon: CalendarDays },
  { id: 'tutores', label: 'Tutores & Pets', badge: 'US01', icon: Users },
  { id: 'pep', label: 'Prontuário (PEP)', badge: 'US03', icon: HeartPulse },
  { id: 'estoque', label: 'Estoque & Validade', badge: 'US04', icon: Package },
  { id: 'lembretes', label: 'Lembretes 7d/1d', badge: 'US05', icon: Bell },
  { id: 'importacao', label: 'Migração CSV', badge: 'CR-01', icon: FileUp },
];

export default function App() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [health, setHealth] = useState(null);
  const [refreshSeed, setRefreshSeed] = useState(0);

  const notifyDataChanged = () => setRefreshSeed((s) => s + 1);

  useEffect(() => {
    api.health().then(setHealth).catch(() => setHealth({ status: 'degraded' }));
  }, [refreshSeed]);

  const selectTab = (id) => {
    setActiveTab(id);
    setMobileMenuOpen(false);
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col lg:flex-row">
      {/* Topbar Mobile (Mobile First — RNF02) */}
      <header className="lg:hidden sticky top-0 z-30 bg-white border-b border-slate-200 px-4 py-3 flex items-center justify-between shadow-xs">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center font-bold shadow-xs">
            VS
          </div>
          <div>
            <p className="font-bold text-slate-900 leading-tight">VetSys</p>
            <p className="text-xs text-slate-500">TechVet Solutions · SaaS</p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setMobileMenuOpen((v) => !v)}
          className="p-2 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-100"
          aria-label="Abrir menu"
        >
          {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </header>

      {/* Sidebar Desktop / Drawer Mobile */}
      <aside
        className={`${
          mobileMenuOpen ? 'block' : 'hidden'
        } lg:flex lg:flex-col lg:w-72 lg:shrink-0 bg-slate-900 text-slate-100 border-r border-slate-800`}
      >
        <div className="p-6 border-b border-slate-800 hidden lg:flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-500 text-slate-950 flex items-center justify-center font-extrabold text-lg shadow-sm">
            VS
          </div>
          <div>
            <h1 className="font-bold text-lg tracking-tight text-white">VetSys SaaS</h1>
            <p className="text-xs text-slate-400">Gestão de Clínicas Veterinárias</p>
          </div>
        </div>

        <nav className="p-4 space-y-1 flex-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => selectTab(item.id)}
                className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-medium transition ${
                  active
                    ? 'bg-emerald-500 text-slate-950 shadow-sm'
                    : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                }`}
              >
                <span className="flex items-center gap-3">
                  <Icon className="w-4 h-4 shrink-0" />
                  {item.label}
                </span>
                <span
                  className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${
                    active ? 'bg-slate-950/15 text-slate-950' : 'bg-slate-800 text-slate-400'
                  }`}
                >
                  {item.badge}
                </span>
              </button>
            );
          })}
        </nav>

        {/* Status de Saúde e Conformidade ISO/IEC 25010 */}
        <div className="p-4 m-4 rounded-xl bg-slate-800/80 border border-slate-700/80 space-y-2 text-xs">
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-1.5 font-semibold text-slate-200">
              <Activity className="w-3.5 h-3.5 text-emerald-400" />
              API Python + SQLite
            </span>
            <span
              className={`px-2 py-0.5 rounded-full font-semibold ${
                health?.status === 'ok'
                  ? 'bg-emerald-500/20 text-emerald-300'
                  : 'bg-amber-500/20 text-amber-300'
              }`}
            >
              {health?.status === 'ok' ? 'Online 99,9%' : 'Verificando'}
            </span>
          </div>
          <div className="flex items-center gap-1.5 text-slate-400">
            <ShieldCheck className="w-3.5 h-3.5 text-sky-400" />
            <span>ISO/IEC 25010 · LGPD Ativa</span>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
        {activeTab === 'dashboard' && (
          <DashboardView refreshSeed={refreshSeed} onNavigate={selectTab} />
        )}
        {activeTab === 'tutores' && (
          <TutoresPetsView onDataChanged={notifyDataChanged} />
        )}
        {activeTab === 'agenda' && (
          <AgendaView onDataChanged={notifyDataChanged} />
        )}
        {activeTab === 'pep' && (
          <ProntuarioView onDataChanged={notifyDataChanged} />
        )}
        {activeTab === 'estoque' && (
          <EstoqueView onDataChanged={notifyDataChanged} />
        )}
        {activeTab === 'lembretes' && (
          <LembretesView onDataChanged={notifyDataChanged} />
        )}
        {activeTab === 'importacao' && (
          <ImportacaoCR01View onDataChanged={notifyDataChanged} />
        )}
      </main>
    </div>
  );
}
