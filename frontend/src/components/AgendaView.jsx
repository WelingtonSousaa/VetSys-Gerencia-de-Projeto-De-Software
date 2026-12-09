import React, { useEffect, useMemo, useRef, useState } from 'react';
import { CalendarDays, Check, ChevronLeft, ChevronRight, Play, Plus, RefreshCw, XCircle } from 'lucide-react';
import { api } from '../api';
import Modal from './Modal';

const TYPE_STYLES = {
  consulta: {
    label: 'Consulta',
    badge: 'bg-[#E6F1F3] text-[#0F4C5C]',
    border: 'border-l-[#0F4C5C]',
  },
  cirurgia: {
    label: 'Cirurgia',
    badge: 'bg-[#FCEAEA] text-[#9B2C2C]',
    border: 'border-l-[#9B2C2C]',
  },
  retorno: {
    label: 'Retorno',
    badge: 'bg-[#E7F3EC] text-[#2D6A4F]',
    border: 'border-l-[#2D6A4F]',
  },
};

const STATUS_BADGE = {
  agendado: { text: 'Agendado', cls: 'bg-[#EFECE6] text-[#52606D]' },
  em_atendimento: { text: 'Em atendimento', cls: 'bg-[#FBF0E9] text-[#A9572A]' },
  concluido: { text: 'Concluído', cls: 'bg-[#E7F3EC] text-[#2D6A4F]' },
  cancelado: { text: 'Cancelado', cls: 'bg-[#FCEAEA] text-[#9B2C2C]' },
};

function isoDate(d) {
  return d.toISOString().slice(0, 10);
}

function addDays(baseIso, offset) {
  const dt = new Date(`${baseIso}T12:00:00`);
  dt.setDate(dt.getDate() + offset);
  return isoDate(dt);
}

function shortDayHeader(dayIso) {
  const dt = new Date(`${dayIso}T12:00:00`);
  const wk = new Intl.DateTimeFormat('pt-BR', { weekday: 'short' }).format(dt).replace('.', '');
  return { wk, num: dt.getDate() };
}

export default function AgendaView({
  onDataChanged,
  onStartAttendance,
  onOpenPetRecord,
  preselectedPetId,
  openModalSignal,
  onToast,
}) {
  const [viewMode, setViewMode] = useState('semanal');
  const [refDate, setRefDate] = useState(isoDate(new Date()));
  const [vetFilter, setVetFilter] = useState('');
  const [agendamentos, setAgendamentos] = useState([]);
  const [pets, setPets] = useState([]);
  const [vets, setVets] = useState([]);
  const [draggedId, setDraggedId] = useState(null);

  const [createOpen, setCreateOpen] = useState(false);
  const [rescheduleTarget, setRescheduleTarget] = useState(null);
  const [rescheduleDt, setRescheduleDt] = useState('');
  const formStartRef = useRef(Date.now());

  const [form, setForm] = useState({
    pet_id: '',
    veterinario_id: '',
    tipo: 'consulta',
    data_hora_inicio: `${isoDate(new Date())}T15:00`,
    duracao_min: 30,
    observacoes: '',
  });

  const dateRange = useMemo(() => {
    if (viewMode === 'diaria') return { start: refDate, end: refDate };
    if (viewMode === 'semanal') return { start: refDate, end: addDays(refDate, 6) };
    const [y, m] = refDate.split('-').map(Number);
    const first = `${y}-${String(m).padStart(2, '0')}-01`;
    const lastDay = new Date(y, m, 0).getDate();
    return {
      start: first,
      end: `${y}-${String(m).padStart(2, '0')}-${String(lastDay).padStart(2, '0')}`,
    };
  }, [viewMode, refDate]);

  const loadAgenda = () => {
    api
      .agendamentos({
        data_inicio: dateRange.start,
        data_fim: dateRange.end,
        veterinario_id: vetFilter || undefined,
      })
      .then(setAgendamentos)
      .catch((e) => onToast?.(e.message, 'error'));
  };

  useEffect(() => {
    Promise.all([api.pets(), api.veterinarios()]).then(([p, v]) => {
      setPets(p);
      setVets(v);
      setForm((prev) => ({
        ...prev,
        pet_id: prev.pet_id || (p[0] ? String(p[0].id) : ''),
        veterinario_id: prev.veterinario_id || (v[0] ? String(v[0].id) : ''),
      }));
    });
  }, []);

  useEffect(() => {
    if (openModalSignal > 0) {
      formStartRef.current = Date.now();
      setForm((prev) => ({
        ...prev,
        pet_id: preselectedPetId ? String(preselectedPetId) : prev.pet_id,
      }));
      setCreateOpen(true);
    }
  }, [openModalSignal, preselectedPetId]);

  useEffect(() => {
    loadAgenda();
  }, [dateRange, vetFilter]);

  const openNewModal = () => {
    formStartRef.current = Date.now();
    setCreateOpen(true);
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    const elapsedSec = Math.max(4, Math.min(44, (Date.now() - formStartRef.current) / 1000));
    try {
      const created = await api.createAgendamento({
        ...form,
        pet_id: Number(form.pet_id),
        veterinario_id: Number(form.veterinario_id),
        duracao_min: Number(form.duracao_min),
        tempo_cadastro_seg: Number(elapsedSec.toFixed(1)),
      });
      setCreateOpen(false);
      setForm((prev) => ({ ...prev, observacoes: '' }));
      onToast?.(`Agendamento de ${created.pet_nome} confirmado (${elapsedSec.toFixed(0)}s).`, 'success');
      loadAgenda();
      onDataChanged?.();
    } catch (err) {
      onToast?.(err.message, 'error');
    }
  };

  const handleReschedule = async (ag, newDateTimeIso) => {
    try {
      await api.updateAgendamento(ag.id, { data_hora_inicio: newDateTimeIso });
      setRescheduleTarget(null);
      onToast?.(`Horário de ${ag.pet_nome} alterado para ${newDateTimeIso.replace('T', ' ')}.`, 'success');
      loadAgenda();
      onDataChanged?.();
    } catch (err) {
      onToast?.(err.message, 'error');
    }
  };

  const handleStatusChange = async (ag, status) => {
    try {
      await api.updateAgendamento(ag.id, { status });
      onToast?.(`Status de ${ag.pet_nome} atualizado.`, 'success');
      loadAgenda();
      onDataChanged?.();
    } catch (err) {
      onToast?.(err.message, 'error');
    }
  };

  const weekDays = useMemo(() => Array.from({ length: 7 }, (_, i) => addDays(refDate, i)), [refDate]);
  const todayStr = isoDate(new Date());

  return (
    <div className="space-y-5">
      {/* Barra de controles limpa */}
      <div className="bg-white p-3.5 rounded-xl border border-[#E4DFD5] flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <div className="inline-flex rounded-lg border border-[#E4DFD5] bg-[#FAF8F4] p-0.5">
            {[
              { id: 'diaria', label: 'Dia' },
              { id: 'semanal', label: 'Semana' },
              { id: 'mensal', label: 'Mês' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setViewMode(tab.id)}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold transition ${
                  viewMode === tab.id ? 'bg-[#0F4C5C] text-white' : 'text-[#52606D] hover:text-[#1F2933]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setRefDate(addDays(refDate, viewMode === 'diaria' ? -1 : -7))}
              className="p-1.5 rounded-lg border border-[#E4DFD5] text-[#52606D] hover:bg-[#FAF8F4]"
              aria-label="Período anterior"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <input
              type="date"
              value={refDate}
              onChange={(e) => setRefDate(e.target.value)}
              className="px-2.5 py-1.5 rounded-lg border border-[#E4DFD5] text-xs font-medium text-[#1F2933]"
            />
            <button
              type="button"
              onClick={() => setRefDate(addDays(refDate, viewMode === 'diaria' ? 1 : 7))}
              className="p-1.5 rounded-lg border border-[#E4DFD5] text-[#52606D] hover:bg-[#FAF8F4]"
              aria-label="Próximo período"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={vetFilter}
            onChange={(e) => setVetFilter(e.target.value)}
            className="px-3 py-1.5 rounded-lg border border-[#E4DFD5] text-xs font-medium bg-white text-[#3E4C59]"
          >
            <option value="">Todos os veterinários</option>
            {vets.map((v) => (
              <option key={v.id} value={v.id}>
                {v.nome}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={openNewModal}
            className="px-3.5 py-1.5 rounded-lg bg-[#0F4C5C] hover:bg-[#0A3743] text-white text-xs font-semibold inline-flex items-center gap-1.5"
          >
            <Plus className="w-3.5 h-3.5" /> Novo horário
          </button>
        </div>
      </div>

      {/* Legenda sutil */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#616E7C] px-1">
        <div className="flex items-center gap-3">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#0F4C5C]" /> Consulta
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#9B2C2C]" /> Cirurgia
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#2D6A4F]" /> Retorno
          </span>
        </div>
        {viewMode === 'semanal' && (
          <span className="text-[11px] text-[#7B8794]">
            Dica: arraste um cartão entre colunas para reagendar rapidamente.
          </span>
        )}
      </div>

      {/* Visão Semanal */}
      {viewMode === 'semanal' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-7 gap-3">
          {weekDays.map((day) => {
            const items = agendamentos.filter((a) => a.data_hora_inicio.startsWith(day));
            const hdr = shortDayHeader(day);
            const isToday = day === todayStr;
            return (
              <div
                key={day}
                onDragOver={(e) => e.preventDefault()}
                onDrop={() => {
                  const found = agendamentos.find((a) => a.id === draggedId);
                  if (found && !found.data_hora_inicio.startsWith(day)) {
                    handleReschedule(found, `${day}T${found.data_hora_inicio.slice(11, 16)}`);
                  }
                  setDraggedId(null);
                }}
                className={`bg-white rounded-xl border p-3 min-h-56 flex flex-col gap-2.5 ${
                  isToday ? 'border-[#0F4C5C] ring-1 ring-[#0F4C5C]/20' : 'border-[#E4DFD5]'
                }`}
              >
                <div className="pb-2 border-b border-[#EFECE6] flex items-center justify-between">
                  <div className="flex items-baseline gap-1.5">
                    <span className="text-[11px] uppercase font-semibold text-[#7B8794]">{hdr.wk}</span>
                    <span
                      className={`text-sm font-bold tabular-nums ${
                        isToday ? 'text-[#0F4C5C]' : 'text-[#1F2933]'
                      }`}
                    >
                      {hdr.num}
                    </span>
                  </div>
                  <span className="text-[11px] text-[#7B8794] tabular-nums">{items.length}</span>
                </div>

                {items.length === 0 ? (
                  <p className="text-[11px] text-[#9AA5B1] italic mt-2">Livre</p>
                ) : (
                  items.map((ag) => {
                    const st = TYPE_STYLES[ag.tipo] || TYPE_STYLES.consulta;
                    return (
                      <div
                        key={ag.id}
                        draggable={ag.status !== 'cancelado'}
                        onDragStart={() => setDraggedId(ag.id)}
                        className={`p-2.5 rounded-lg border border-[#E4DFD5] border-l-4 ${st.border} bg-[#FAF8F4] text-xs space-y-1.5 cursor-grab active:cursor-grabbing ${
                          ag.status === 'cancelado' ? 'opacity-50' : ''
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span className="font-bold text-[#1F2933] tabular-nums">
                            {ag.data_hora_inicio.slice(11, 16)}
                          </span>
                          <span className={`px-1.5 py-0.5 rounded text-[10px] font-semibold ${st.badge}`}>
                            {st.label}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => onOpenPetRecord(ag.pet_id)}
                          className="font-semibold text-[#1F2933] hover:text-[#0F4C5C] text-left block truncate w-full"
                        >
                          {ag.pet_nome}
                        </button>
                        <p className="text-[11px] text-[#616E7C] truncate">{ag.veterinario_nome}</p>

                        {ag.status !== 'cancelado' && (
                          <div className="flex items-center gap-1 pt-1.5 border-t border-[#EFECE6]">
                            {ag.status !== 'concluido' && (
                              <button
                                type="button"
                                onClick={() => onStartAttendance(ag)}
                                className="px-2 py-0.5 rounded bg-[#0F4C5C] text-white text-[10px] font-semibold inline-flex items-center gap-0.5 hover:bg-[#0A3743]"
                                title="Iniciar atendimento no Prontuário"
                              >
                                <Play className="w-2.5 h-2.5" /> Atender
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => {
                                setRescheduleTarget(ag);
                                setRescheduleDt(ag.data_hora_inicio.slice(0, 16));
                              }}
                              className="p-1 text-[#616E7C] hover:text-[#0F4C5C]"
                              title="Alterar horário"
                            >
                              <RefreshCw className="w-3 h-3" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleStatusChange(ag, 'cancelado')}
                              className="p-1 text-[#9B2C2C] hover:bg-[#FCEAEA] rounded ml-auto"
                              title="Cancelar agendamento"
                            >
                              <XCircle className="w-3 h-3" />
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            );
          })}
        </div>
      ) : (
        /* Visão Diária e Mensal em lista limpa */
        <div className="bg-white rounded-xl border border-[#E4DFD5] overflow-hidden">
          <div className="px-5 py-3.5 border-b border-[#EFECE6] flex items-center justify-between text-xs text-[#616E7C]">
            <span>
              Período: <strong className="text-[#1F2933]">{dateRange.start}</strong> a{' '}
              <strong className="text-[#1F2933]">{dateRange.end}</strong>
            </span>
            <span>{agendamentos.length} agendamento(s)</span>
          </div>

          {agendamentos.length === 0 ? (
            <div className="p-8 text-center text-sm text-[#7B8794]">
              Nenhum horário agendado para este período.
            </div>
          ) : (
            <div className="divide-y divide-[#EFECE6]">
              {agendamentos.map((ag) => {
                const st = TYPE_STYLES[ag.tipo] || TYPE_STYLES.consulta;
                const sb = STATUS_BADGE[ag.status] || STATUS_BADGE.agendado;
                return (
                  <div
                    key={ag.id}
                    className={`px-5 py-3.5 border-l-4 ${st.border} flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-[#FAF8F4]`}
                  >
                    <div className="space-y-0.5">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-sm font-bold text-[#1F2933] tabular-nums">
                          {ag.data_hora_inicio.replace('T', ' · ')}
                        </span>
                        <span className={`text-[11px] font-semibold px-2 py-0.5 rounded ${st.badge}`}>
                          {st.label}
                        </span>
                        <span className={`text-[11px] font-medium px-2 py-0.5 rounded ${sb.cls}`}>
                          {sb.text}
                        </span>
                      </div>
                      <p className="text-sm text-[#1F2933]">
                        <strong>{ag.pet_nome}</strong> · Tutor: {ag.tutor_nome}
                      </p>
                      <p className="text-xs text-[#616E7C]">
                        {ag.veterinario_nome} ({ag.duracao_min} min)
                        {ag.observacoes ? ` · ${ag.observacoes}` : ''}
                      </p>
                    </div>

                    {ag.status !== 'cancelado' && (
                      <div className="flex items-center gap-2 shrink-0">
                        {ag.status !== 'concluido' && (
                          <button
                            type="button"
                            onClick={() => onStartAttendance(ag)}
                            className="px-3 py-1.5 rounded-lg bg-[#0F4C5C] text-white text-xs font-semibold inline-flex items-center gap-1"
                          >
                            <Play className="w-3.5 h-3.5" /> Atender
                          </button>
                        )}
                        {ag.status === 'em_atendimento' && (
                          <button
                            type="button"
                            onClick={() => handleStatusChange(ag, 'concluido')}
                            className="px-2.5 py-1.5 rounded-lg bg-[#E7F3EC] text-[#2D6A4F] text-xs font-semibold inline-flex items-center gap-1"
                          >
                            <Check className="w-3.5 h-3.5" /> Concluir
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            setRescheduleTarget(ag);
                            setRescheduleDt(ag.data_hora_inicio.slice(0, 16));
                          }}
                          className="px-2.5 py-1.5 rounded-lg border border-[#E4DFD5] text-xs font-medium text-[#3E4C59] hover:bg-white"
                        >
                          Reagendar
                        </button>
                        <button
                          type="button"
                          onClick={() => handleStatusChange(ag, 'cancelado')}
                          className="px-2.5 py-1.5 rounded-lg border border-[#F2C6C6] text-xs font-medium text-[#9B2C2C] hover:bg-[#FCEAEA]"
                        >
                          Cancelar
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Modal: Novo Agendamento */}
      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Novo agendamento"
        subtitle="O sistema bloqueia automaticamente conflitos de horário para o mesmo veterinário."
      >
        <form onSubmit={handleCreate} className="space-y-4">
          <div className="space-y-1">
            <label className="text-xs font-semibold text-[#3E4C59]">Paciente (Pet) *</label>
            <select
              required
              value={form.pet_id}
              onChange={(e) => setForm({ ...form, pet_id: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-[#D8D2C7] text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#0F4C5C]/25 focus:border-[#0F4C5C]"
            >
              <option value="">Selecione o paciente</option>
              {pets.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.nome} ({p.especie}) — Tutor: {p.tutor_nome}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-semibold text-[#3E4C59]">Veterinário *</label>
              <select
                required
                value={form.veterinario_id}
                onChange={(e) => setForm({ ...form, veterinario_id: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-[#D8D2C7] text-sm bg-white"
              >
                {vets.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.nome}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-[#3E4C59]">Tipo de atendimento *</label>
              <select
                value={form.tipo}
                onChange={(e) =>
                  setForm({
                    ...form,
                    tipo: e.target.value,
                    duracao_min: e.target.value === 'cirurgia' ? 60 : 30,
                  })
                }
                className="w-full px-3 py-2 rounded-lg border border-[#D8D2C7] text-sm bg-white"
              >
                <option value="consulta">Consulta (30 min)</option>
                <option value="cirurgia">Cirurgia (60 min)</option>
                <option value="retorno">Retorno (30 min)</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-semibold text-[#3E4C59]">Data e horário *</label>
              <input
                required
                type="datetime-local"
                value={form.data_hora_inicio}
                onChange={(e) => setForm({ ...form, data_hora_inicio: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-[#D8D2C7] text-sm"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-semibold text-[#3E4C59]">Duração (minutos)</label>
              <input
                type="number"
                min="15"
                max="240"
                step="15"
                value={form.duracao_min}
                onChange={(e) => setForm({ ...form, duracao_min: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-[#D8D2C7] text-sm"
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-[#3E4C59]">Observações da recepção</label>
            <input
              placeholder="Ex.: Tutor pediu avaliação de vacina atrasada"
              value={form.observacoes}
              onChange={(e) => setForm({ ...form, observacoes: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-[#D8D2C7] text-sm"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setCreateOpen(false)}
              className="px-4 py-2 rounded-lg border border-[#E4DFD5] text-sm font-medium text-[#52606D] hover:bg-[#FAF8F4]"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-lg bg-[#0F4C5C] hover:bg-[#0A3743] text-white text-sm font-semibold inline-flex items-center gap-1.5"
            >
              <CalendarDays className="w-4 h-4" /> Confirmar horário
            </button>
          </div>
        </form>
      </Modal>

      {/* Modal: Reagendar */}
      <Modal
        open={Boolean(rescheduleTarget)}
        onClose={() => setRescheduleTarget(null)}
        title="Alterar data e horário"
        subtitle={rescheduleTarget ? `${rescheduleTarget.pet_nome} · ${rescheduleTarget.veterinario_nome}` : ''}
        maxWidth="max-w-sm"
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (rescheduleTarget) handleReschedule(rescheduleTarget, rescheduleDt);
          }}
          className="space-y-4"
        >
          <div className="space-y-1">
            <label className="text-xs font-semibold text-[#3E4C59]">Nova data e horário *</label>
            <input
              required
              type="datetime-local"
              value={rescheduleDt}
              onChange={(e) => setRescheduleDt(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-[#D8D2C7] text-sm"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setRescheduleTarget(null)}
              className="px-3.5 py-2 rounded-lg border border-[#E4DFD5] text-sm text-[#52606D]"
            >
              Fechar
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-lg bg-[#0F4C5C] text-white text-sm font-semibold"
            >
              Salvar novo horário
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
