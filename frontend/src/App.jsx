import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Bell,
  CalendarDays,
  CheckCircle2,
  FileSpreadsheet,
  HeartPulse,
  Home,
  Menu,
  Package,
  PawPrint,
  Plus,
  Search,
  Users,
  X,
  AlertCircle,
} from 'lucide-react';
import { api } from './api';
import DashboardView from './components/DashboardView';
import TutoresPetsView from './components/TutoresPetsView';
import AgendaView from './components/AgendaView';
import ProntuarioView from './components/ProntuarioView';
import EstoqueView from './components/EstoqueView';
import LembretesView from './components/LembretesView';
import ImportacaoCR01View from './components/ImportacaoCR01View';

const NAV_GROUPS = [
  {
    label: 'Atendimento',
    items: [
      { id: 'dashboard', label: 'Início', icon: Home },
      { id: 'agenda', label: 'Agenda', icon: CalendarDays },
      { id: 'tutores', label: 'Clientes e Pets', icon: Users },
      { id: 'pep', label: 'Prontuário', icon: HeartPulse },
    ],
  },
  {
    label: 'Operação',
    items: [
      { id: 'estoque', label: 'Farmácia e Estoque', icon: Package },
      { id: 'lembretes', label: 'Lembretes', icon: Bell },
      { id: 'importacao', label: 'Importar Planilha', icon: FileSpreadsheet },
    ],
  },
];

export default function App() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [health, setHealth] = useState(null);
  const [refreshSeed, setRefreshSeed] = useState(0);

  // Estado compartilhado para fluxo clínico conectado entre telas
  const [selectedPetId, setSelectedPetId] = useState(null);
  const [activeAppointment, setActiveAppointment] = useState(null);
  const [quickSchedulePetId, setQuickSchedulePetId] = useState(null);
  const [openNewScheduleSignal, setOpenNewScheduleSignal] = useState(0);

  // Busca global instantânea
  const [globalQuery, setGlobalQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [searchOpen, setSearchOpen] = useState(false);
  const searchBoxRef = useRef(null);

  // Toasts discretos
  const [toasts, setToasts] = useState([]);

  const pushToast = (text, type = 'success') => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev.slice(-2), { id, text, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4200);
  };

  const notifyDataChanged = () => setRefreshSeed((s) => s + 1);

  useEffect(() => {
    api.health().then(setHealth).catch(() => setHealth({ status: 'degraded' }));
  }, [refreshSeed]);

  useEffect(() => {
    const q = globalQuery.trim();
    if (!q) {
      setSearchResults([]);
      return;
    }
    const timer = setTimeout(() => {
      api
        .tutores(q)
        .then(setSearchResults)
        .catch(() => setSearchResults([]));
    }, 180);
    return () => clearTimeout(timer);
  }, [globalQuery]);

  useEffect(() => {
    const onDocClick = (e) => {
      if (searchBoxRef.current && !searchBoxRef.current.contains(e.target)) {
        setSearchOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  const flatPetResults = useMemo(() => {
    const items = [];
    for (const tutor of searchResults) {
      if (tutor.pets.length === 0) {
        items.push({ key: `t-${tutor.id}`, tutor, pet: null });
      } else {
        for (const pet of tutor.pets) {
          items.push({ key: `p-${pet.id}`, tutor, pet });
        }
      }
    }
    return items.slice(0, 8);
  }, [searchResults]);

  const selectTab = (id) => {
    setActiveTab(id);
    setMobileMenuOpen(false);
  };

  // Ações de navegação conectada
  const openPetRecord = (petId, appointment = null) => {
    setSelectedPetId(petId);
    setActiveAppointment(appointment);
    setActiveTab('pep');
    setSearchOpen(false);
    setGlobalQuery('');
  };

  const openScheduleForPet = (petId = null) => {
    setQuickSchedulePetId(petId);
    setOpenNewScheduleSignal((n) => n + 1);
    setActiveTab('agenda');
    setSearchOpen(false);
    setGlobalQuery('');
  };

  const handleStartAttendance = async (appointment) => {
    try {
      if (appointment.status === 'agendado') {
        await api.updateAgendamento(appointment.id, { status: 'em_atendimento' });
        notifyDataChanged();
      }
      pushToast(`Atendimento de ${appointment.pet_nome} iniciado.`, 'success');
      openPetRecord(appointment.pet_id, { ...appointment, status: 'em_atendimento' });
    } catch (err) {
      pushToast(err.message, 'error');
    }
  };

  const currentTitle = useMemo(() => {
    for (const g of NAV_GROUPS) {
      const found = g.items.find((i) => i.id === activeTab);
      if (found) return found.label;
    }
    return 'VetSys';
  }, [activeTab]);

  return (
    <div className="min-h-screen bg-[#F7F5F0] text-[#1F2933] flex flex-col lg:flex-row">
      {/* Sidebar Editorial Clara (Desktop) + Drawer (Mobile) */}
      <aside
        className={`${
          mobileMenuOpen ? 'fixed inset-y-0 left-0 z-40 w-72 shadow-2xl' : 'hidden'
        } lg:static lg:flex lg:flex-col lg:w-64 lg:shrink-0 bg-[#FAF8F4] border-r border-[#E4DFD5]`}
      >
        <div className="h-16 px-5 border-b border-[#E4DFD5] flex items-center justify-between">
          <button
            type="button"
            onClick={() => selectTab('dashboard')}
            className="flex items-center gap-2.5 text-left"
          >
            <div className="w-9 h-9 rounded-lg bg-[#0F4C5C] text-white flex items-center justify-center shadow-xs relative">
              <PawPrint className="w-5 h-5" />
              <span className="w-2.5 h-2.5 rounded-full bg-[#C86D3B] border-2 border-[#FAF8F4] absolute -top-0.5 -right-0.5" />
            </div>
            <div>
              <span className="font-bold text-[17px] tracking-tight text-[#0F4C5C] block leading-none">
                VetSys
              </span>
              <span className="text-[11px] text-[#616E7C] block mt-0.5">Clínica VetCare</span>
            </div>
          </button>
          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            className="lg:hidden p-1.5 rounded-lg text-[#616E7C] hover:bg-[#EFECE6]"
            aria-label="Fechar menu"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <nav className="p-3.5 flex-1 space-y-5 overflow-y-auto">
          {NAV_GROUPS.map((group) => (
            <div key={group.label}>
              <p className="px-3 mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#7B8794]">
                {group.label}
              </p>
              <div className="space-y-0.5">
                {group.items.map((item) => {
                  const Icon = item.icon;
                  const active = activeTab === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => selectTab(item.id)}
                      className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition ${
                        active
                          ? 'bg-[#0F4C5C] text-white shadow-xs'
                          : 'text-[#3E4C59] hover:bg-[#EFECE6] hover:text-[#1F2933]'
                      }`}
                    >
                      <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-[#E6F1F3]' : 'text-[#616E7C]'}`} />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        {/* Rodapé discreto da clínica / status do servidor */}
        <div className="p-4 border-t border-[#E4DFD5] bg-[#F3EFE8]/60">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-full bg-[#E6F1F3] text-[#0F4C5C] font-bold text-xs flex items-center justify-center shrink-0">
              MC
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold text-[#1F2933] truncate">Dra. Mariana Costa</p>
              <p className="text-[11px] text-[#616E7C] flex items-center gap-1.5">
                <span
                  className={`w-2 h-2 rounded-full ${
                    health?.status === 'ok' ? 'bg-[#2D6A4F]' : 'bg-[#C86D3B]'
                  }`}
                />
                {health?.status === 'ok'
                  ? `Sistema online (${health.latency_ms} ms)`
                  : 'Conectando servidor...'}
              </p>
            </div>
          </div>
        </div>
      </aside>

      {/* Backdrop mobile */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-30 bg-black/30 lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      {/* Coluna Principal */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Topbar Funcional com Busca Global e Atalho de Agendamento */}
        <header className="sticky top-0 z-20 h-16 bg-white/95 backdrop-blur-xs border-b border-[#E4DFD5] px-4 sm:px-6 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 rounded-lg border border-[#E4DFD5] text-[#3E4C59] hover:bg-[#F7F5F0]"
              aria-label="Abrir navegação"
            >
              <Menu className="w-5 h-5" />
            </button>
            <h1 className="font-bold text-base sm:text-lg text-[#1F2933] truncate">{currentTitle}</h1>
          </div>

          {/* Busca Global Instantânea (Tutor ou Pet) */}
          <div ref={searchBoxRef} className="relative flex-1 max-w-md hidden sm:block">
            <Search className="w-4 h-4 text-[#7B8794] absolute left-3 top-2.5" />
            <input
              value={globalQuery}
              onFocus={() => setSearchOpen(true)}
              onChange={(e) => {
                setGlobalQuery(e.target.value);
                setSearchOpen(true);
              }}
              placeholder="Buscar pet, tutor ou telefone..."
              className="w-full pl-9 pr-3 py-2 rounded-lg bg-[#F7F5F0] border border-[#E4DFD5] text-sm text-[#1F2933] placeholder:text-[#7B8794] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0F4C5C]/25 focus:border-[#0F4C5C]"
            />

            {searchOpen && globalQuery.trim() && (
              <div className="absolute left-0 right-0 mt-1.5 bg-white rounded-xl border border-[#E4DFD5] shadow-lg overflow-hidden z-40">
                {flatPetResults.length === 0 ? (
                  <p className="p-3.5 text-xs text-[#616E7C]">
                    Nenhum cliente ou pet encontrado para "{globalQuery}".
                  </p>
                ) : (
                  <div className="divide-y divide-[#EFECE6]">
                    {flatPetResults.map(({ key, tutor, pet }) => (
                      <div
                        key={key}
                        className="px-3.5 py-2.5 hover:bg-[#FAF8F4] flex items-center justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-[#1F2933] truncate">
                            {pet ? `${pet.nome} (${pet.especie})` : tutor.nome}
                          </p>
                          <p className="text-xs text-[#616E7C] truncate">
                            {pet ? `Tutor: ${tutor.nome} · ${tutor.telefone}` : tutor.telefone}
                          </p>
                        </div>
                        {pet ? (
                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => openPetRecord(pet.id)}
                              className="px-2.5 py-1 rounded-md text-xs font-medium bg-[#E6F1F3] text-[#0F4C5C] hover:bg-[#d5e8ec]"
                            >
                              Prontuário
                            </button>
                            <button
                              type="button"
                              onClick={() => openScheduleForPet(pet.id)}
                              className="px-2.5 py-1 rounded-md text-xs font-medium bg-[#FBF0E9] text-[#A9572A] hover:bg-[#f6e3d7]"
                            >
                              Agendar
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              selectTab('tutores');
                              setSearchOpen(false);
                            }}
                            className="px-2.5 py-1 rounded-md text-xs font-medium bg-[#EFECE6] text-[#3E4C59]"
                          >
                            Ver cliente
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => openScheduleForPet(null)}
            className="px-3.5 py-2 rounded-lg bg-[#C86D3B] hover:bg-[#A9572A] text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 shadow-xs transition shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span className="hidden xs:inline">Novo agendamento</span>
            <span className="xs:hidden">Agendar</span>
          </button>
        </header>

        {/* Área de Conteúdo */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {activeTab === 'dashboard' && (
            <DashboardView
              refreshSeed={refreshSeed}
              onNavigate={selectTab}
              onStartAttendance={handleStartAttendance}
              onOpenNewSchedule={() => openScheduleForPet(null)}
              onToast={pushToast}
            />
          )}
          {activeTab === 'tutores' && (
            <TutoresPetsView
              onDataChanged={notifyDataChanged}
              onOpenPetRecord={(petId) => openPetRecord(petId)}
              onSchedulePet={(petId) => openScheduleForPet(petId)}
              onToast={pushToast}
            />
          )}
          {activeTab === 'agenda' && (
            <AgendaView
              onDataChanged={notifyDataChanged}
              onStartAttendance={handleStartAttendance}
              onOpenPetRecord={(petId) => openPetRecord(petId)}
              preselectedPetId={quickSchedulePetId}
              openModalSignal={openNewScheduleSignal}
              onToast={pushToast}
            />
          )}
          {activeTab === 'pep' && (
            <ProntuarioView
              selectedPetId={selectedPetId}
              onSelectPet={setSelectedPetId}
              activeAppointment={activeAppointment}
              onClearAppointment={() => setActiveAppointment(null)}
              onDataChanged={notifyDataChanged}
              onToast={pushToast}
            />
          )}
          {activeTab === 'estoque' && (
            <EstoqueView onDataChanged={notifyDataChanged} onToast={pushToast} />
          )}
          {activeTab === 'lembretes' && (
            <LembretesView onDataChanged={notifyDataChanged} onToast={pushToast} />
          )}
          {activeTab === 'importacao' && (
            <ImportacaoCR01View onDataChanged={notifyDataChanged} onToast={pushToast} />
          )}
        </main>
      </div>

      {/* Container de Toasts Discretos */}
      <div className="fixed bottom-4 right-4 z-50 space-y-2 max-w-sm w-[calc(100%-2rem)] sm:w-auto pointer-events-none">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`pointer-events-auto flex items-center gap-2.5 px-4 py-3 rounded-xl border shadow-lg text-sm font-medium ${
              t.type === 'error'
                ? 'bg-[#FCEAEA] border-[#F2C6C6] text-[#9B2C2C]'
                : 'bg-white border-[#D6E6DD] text-[#1F2933]'
            }`}
          >
            {t.type === 'error' ? (
              <AlertCircle className="w-4 h-4 text-[#9B2C2C] shrink-0" />
            ) : (
              <CheckCircle2 className="w-4 h-4 text-[#2D6A4F] shrink-0" />
            )}
            <span>{t.text}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
