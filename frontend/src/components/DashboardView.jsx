import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Bell,
  CalendarDays,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Circle,
  Clock,
  Play,
  Plus,
  Stethoscope,
} from 'lucide-react';
import { api } from '../api';

const TIPO_LABEL = {
  consulta: { text: 'Consulta', cls: 'bg-[#E6F1F3] text-[#0F4C5C]' },
  cirurgia: { text: 'Cirurgia', cls: 'bg-[#FCEAEA] text-[#9B2C2C]' },
  retorno: { text: 'Retorno', cls: 'bg-[#E7F3EC] text-[#2D6A4F]' },
};

const STATUS_LABEL = {
  agendado: { text: 'Aguardando', cls: 'text-[#616E7C]' },
  em_atendimento: { text: 'Em atendimento', cls: 'text-[#C86D3B] font-semibold' },
  concluido: { text: 'Concluído', cls: 'text-[#2D6A4F]' },
  cancelado: { text: 'Cancelado', cls: 'text-[#9B2C2C] line-through' },
};

export default function DashboardView({
  refreshSeed,
  onNavigate,
  onStartAttendance,
  onOpenNewSchedule,
  onToast,
}) {
  const [kpis, setKpis] = useState(null);
  const [todayAgenda, setTodayAgenda] = useState([]);
  const [lembretesState, setLembretesState] = useState({ pendentes: [], historico: [] });
  const [showMetricsDrawer, setShowMetricsDrawer] = useState(false);

  const todayIso = new Date().toISOString().slice(0, 10);
  const formattedDate = new Intl.DateTimeFormat('pt-BR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  }).format(new Date());

  const loadAll = () => {
    Promise.all([
      api.kpis(),
      api.agendamentos({ data_inicio: todayIso, data_fim: todayIso }),
      api.lembretes(),
    ])
      .then(([k, ag, lemb]) => {
        setKpis(k);
        setTodayAgenda(ag);
        setLembretesState(lemb);
      })
      .catch((e) => onToast?.(e.message, 'error'));
  };

  useEffect(() => {
    loadAll();
  }, [refreshSeed]);

  const handleToggleStep = async (passo) => {
    try {
      await api.toggleOnboarding(passo.passo_codigo, !passo.concluido);
      loadAll();
    } catch (err) {
      onToast?.(err.message, 'error');
    }
  };

  if (!kpis) {
    return <div className="text-sm text-[#616E7C] py-10">Carregando resumo do dia...</div>;
  }

  const { operacao, qualidade_iso25010: iso, estoque, onboarding, evm_referencia_projeto: evm } = kpis;
  const ativosHoje = todayAgenda.filter((a) => a.status !== 'cancelado');

  return (
    <div className="space-y-6">
      {/* Cabeçalho humano */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-[#7B8794] capitalize">
            {formattedDate}
          </p>
          <h2 className="text-2xl font-bold text-[#1F2933] mt-0.5">Bom dia, Dra. Mariana</h2>
          <p className="text-sm text-[#616E7C] mt-0.5">
            Você tem <strong className="text-[#1F2933]">{ativosHoje.length} atendimento(s)</strong> previsto(s)
            para hoje e <strong className="text-[#1F2933]">{lembretesState.pendentes.length} lembrete(s)</strong> na fila.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onNavigate('tutores')}
            className="px-3.5 py-2 rounded-lg bg-white border border-[#E4DFD5] text-xs sm:text-sm font-medium text-[#3E4C59] hover:bg-[#FAF8F4] transition"
          >
            Ver clientes
          </button>
          <button
            type="button"
            onClick={onOpenNewSchedule}
            className="px-3.5 py-2 rounded-lg bg-[#0F4C5C] hover:bg-[#0A3743] text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 transition"
          >
            <Plus className="w-4 h-4" /> Encaixar consulta
          </button>
        </div>
      </div>

      {/* Faixa compacta de resumo operacional */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <button
          type="button"
          onClick={() => onNavigate('agenda')}
          className="text-left bg-white p-4 rounded-xl border border-[#E4DFD5] hover:border-[#0F4C5C]/40 transition"
        >
          <span className="text-xs text-[#616E7C] font-medium">Agenda de hoje</span>
          <p className="text-2xl font-bold text-[#1F2933] mt-1 tabular-nums">{ativosHoje.length}</p>
          <span className="text-xs text-[#0F4C5C] font-medium mt-1 inline-block">
            {operacao.total_agendamentos} no total
          </span>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('tutores')}
          className="text-left bg-white p-4 rounded-xl border border-[#E4DFD5] hover:border-[#0F4C5C]/40 transition"
        >
          <span className="text-xs text-[#616E7C] font-medium">Pacientes ativos</span>
          <p className="text-2xl font-bold text-[#1F2933] mt-1 tabular-nums">{operacao.total_pets}</p>
          <span className="text-xs text-[#616E7C] mt-1 inline-block">
            {operacao.total_tutores} tutores cadastrados
          </span>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('estoque')}
          className="text-left bg-white p-4 rounded-xl border border-[#E4DFD5] hover:border-[#C86D3B]/50 transition"
        >
          <span className="text-xs text-[#616E7C] font-medium">Alertas de farmácia</span>
          <p className="text-2xl font-bold text-[#C86D3B] mt-1 tabular-nums">
            {estoque.vencidos + estoque.vencimento_proximo}
          </p>
          <span className="text-xs text-[#616E7C] mt-1 inline-block">
            {estoque.vencidos} vencido(s) · {estoque.estoque_baixo} baixo(s)
          </span>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('lembretes')}
          className="text-left bg-white p-4 rounded-xl border border-[#E4DFD5] hover:border-[#0F4C5C]/40 transition"
        >
          <span className="text-xs text-[#616E7C] font-medium">Lembretes pendentes</span>
          <p className="text-2xl font-bold text-[#1F2933] mt-1 tabular-nums">
            {lembretesState.pendentes.length}
          </p>
          <span className="text-xs text-[#2D6A4F] font-medium mt-1 inline-block">
            Vacinas e retornos (7d / 1d)
          </span>
        </button>
      </div>

      {/* Bloco Principal: Agenda do Dia (esquerda) + Pendências e Primeiros Passos (direita) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section className="lg:col-span-7 bg-white rounded-xl border border-[#E4DFD5] overflow-hidden">
          <div className="px-5 py-4 border-b border-[#EFECE6] flex items-center justify-between">
            <div className="flex items-center gap-2">
              <CalendarDays className="w-4 h-4 text-[#0F4C5C]" />
              <h3 className="font-bold text-sm text-[#1F2933]">Atendimentos de Hoje</h3>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('agenda')}
              className="text-xs font-semibold text-[#0F4C5C] hover:underline inline-flex items-center gap-1"
            >
              Agenda completa <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {todayAgenda.length === 0 ? (
            <div className="p-8 text-center space-y-2">
              <p className="text-sm font-medium text-[#3E4C59]">Nenhum atendimento agendado para hoje.</p>
              <button
                type="button"
                onClick={onOpenNewSchedule}
                className="text-xs font-semibold text-[#0F4C5C] hover:underline"
              >
                + Agendar primeira consulta do dia
              </button>
            </div>
          ) : (
            <div className="divide-y divide-[#EFECE6]">
              {todayAgenda.map((ag) => {
                const tipo = TIPO_LABEL[ag.tipo] || TIPO_LABEL.consulta;
                const st = STATUS_LABEL[ag.status] || STATUS_LABEL.agendado;
                return (
                  <div
                    key={ag.id}
                    className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-[#FAF8F4] transition"
                  >
                    <div className="flex items-start gap-3.5 min-w-0">
                      <span className="text-sm font-bold text-[#0F4C5C] tabular-nums pt-0.5 w-12 shrink-0">
                        {ag.data_hora_inicio.slice(11, 16)}
                      </span>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <p className="text-sm font-semibold text-[#1F2933]">{ag.pet_nome}</p>
                          <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-md ${tipo.cls}`}>
                            {tipo.text}
                          </span>
                          <span className={`text-xs ${st.cls}`}>· {st.text}</span>
                        </div>
                        <p className="text-xs text-[#616E7C] mt-0.5 truncate">
                          Tutor: {ag.tutor_nome} · {ag.veterinario_nome}
                        </p>
                      </div>
                    </div>

                    {ag.status !== 'cancelado' && (
                      <button
                        type="button"
                        onClick={() => onStartAttendance(ag)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 shrink-0 transition ${
                          ag.status === 'concluido'
                            ? 'bg-[#EFECE6] text-[#3E4C59] hover:bg-[#E4DFD5]'
                            : 'bg-[#E6F1F3] text-[#0F4C5C] hover:bg-[#0F4C5C] hover:text-white'
                        }`}
                      >
                        {ag.status === 'concluido' ? (
                          <>
                            <Stethoscope className="w-3.5 h-3.5" /> Ver prontuário
                          </>
                        ) : (
                          <>
                            <Play className="w-3.5 h-3.5" /> Atender
                          </>
                        )}
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Coluna Direita: Pendências práticas + Primeiros Passos */}
        <div className="lg:col-span-5 space-y-5">
          {/* Pendências de Operação */}
          <section className="bg-white rounded-xl border border-[#E4DFD5] p-5 space-y-3">
            <h3 className="font-bold text-sm text-[#1F2933]">Atenção imediata</h3>

            {(estoque.vencidos > 0 || estoque.vencimento_proximo > 0) && (
              <div className="p-3 rounded-lg bg-[#FBF0E9] border border-[#F1D5C3] flex items-start justify-between gap-3">
                <div className="flex items-start gap-2.5">
                  <AlertTriangle className="w-4 h-4 text-[#C86D3B] shrink-0 mt-0.5" />
                  <div className="text-xs">
                    <p className="font-semibold text-[#7A3B19]">Validade na farmácia</p>
                    <p className="text-[#8C4A26] mt-0.5">
                      {estoque.vencidos} lote(s) vencido(s) e {estoque.vencimento_proximo} vencendo em até 30 dias.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate('estoque')}
                  className="text-xs font-semibold text-[#A9572A] hover:underline shrink-0"
                >
                  Revisar
                </button>
              </div>
            )}

            <div className="p-3 rounded-lg bg-[#FAF8F4] border border-[#E4DFD5] flex items-start justify-between gap-3">
              <div className="flex items-start gap-2.5">
                <Bell className="w-4 h-4 text-[#0F4C5C] shrink-0 mt-0.5" />
                <div className="text-xs">
                  <p className="font-semibold text-[#1F2933]">Fila de lembretes do dia</p>
                  <p className="text-[#616E7C] mt-0.5">
                    {lembretesState.pendentes.length > 0
                      ? `${lembretesState.pendentes.length} tutor(es) com vacina ou consulta próxima.`
                      : 'Todos os lembretes elegíveis já foram enviados hoje.'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('lembretes')}
                className="text-xs font-semibold text-[#0F4C5C] hover:underline shrink-0"
              >
                Abrir
              </button>
            </div>
          </section>

          {/* Checklist de Primeiros Passos (Onboarding) */}
          <section className="bg-white rounded-xl border border-[#E4DFD5] p-5 space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-bold text-sm text-[#1F2933]">Primeiros passos da equipe</h3>
                <p className="text-xs text-[#616E7C]">
                  {onboarding.concluidos} de {onboarding.total} concluídos ({onboarding.percentual}%)
                </p>
              </div>
            </div>

            <div className="w-full h-1.5 bg-[#EFECE6] rounded-full overflow-hidden">
              <div
                className="h-full bg-[#2D6A4F] transition-all duration-300"
                style={{ width: `${onboarding.percentual}%` }}
              />
            </div>

            <div className="space-y-2">
              {onboarding.passos.map((passo) => {
                const tab =
                  passo.passo_codigo === 'tutor_pet'
                    ? 'tutores'
                    : passo.passo_codigo === 'agendamento'
                    ? 'agenda'
                    : 'pep';
                return (
                  <div
                    key={passo.passo_codigo}
                    className="flex items-center justify-between gap-2 py-1.5 text-xs"
                  >
                    <button
                      type="button"
                      onClick={() => handleToggleStep(passo)}
                      className="flex items-center gap-2 text-left text-[#3E4C59] hover:text-[#1F2933]"
                    >
                      {passo.concluido ? (
                        <CheckCircle2 className="w-4 h-4 text-[#2D6A4F] shrink-0" />
                      ) : (
                        <Circle className="w-4 h-4 text-[#9AA5B1] shrink-0" />
                      )}
                      <span className={passo.concluido ? 'line-through text-[#7B8794]' : 'font-medium'}>
                        {passo.titulo}
                      </span>
                    </button>
                    {!passo.concluido && (
                      <button
                        type="button"
                        onClick={() => onNavigate(tab)}
                        className="text-[11px] font-semibold text-[#0F4C5C] hover:underline shrink-0"
                      >
                        Ir agora
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      </div>

      {/* Painel Gerencial Recolhível (Métricas de Qualidade / Projeto — discreto para a recepção, completo para gestão) */}
      <section className="bg-white rounded-xl border border-[#E4DFD5] overflow-hidden">
        <button
          type="button"
          onClick={() => setShowMetricsDrawer((v) => !v)}
          className="w-full px-5 py-3.5 flex items-center justify-between text-left hover:bg-[#FAF8F4] transition"
        >
          <div className="flex items-center gap-2 text-xs sm:text-sm font-semibold text-[#3E4C59]">
            <Clock className="w-4 h-4 text-[#616E7C]" />
            <span>Indicadores de Desempenho da Clínica & SLA</span>
            <span className="text-[11px] font-normal text-[#7B8794] hidden sm:inline">
              · Tempo médio agendamento: {iso.tempo_medio_agendamento_seg}s · Disponibilidade: {iso.disponibilidade_alvo}
            </span>
          </div>
          {showMetricsDrawer ? (
            <ChevronUp className="w-4 h-4 text-[#616E7C]" />
          ) : (
            <ChevronDown className="w-4 h-4 text-[#616E7C]" />
          )}
        </button>

        {showMetricsDrawer && (
          <div className="px-5 pb-5 pt-2 border-t border-[#EFECE6] grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div className="p-4 rounded-lg bg-[#FAF8F4] border border-[#EFECE6] space-y-1.5">
              <p className="font-bold text-[#1F2933]">Qualidade e Operação (ISO/IEC 25010)</p>
              <p className="text-[#52606D]">
                Tempo médio de agendamento: <strong>{iso.tempo_medio_agendamento_seg}s</strong> (meta &lt; {iso.meta_agendamento_seg}s)
              </p>
              <p className="text-[#52606D]">
                Conclusão do onboarding: <strong>{onboarding.percentual}%</strong> (meta ≥ {iso.meta_onboarding_pct}%)
              </p>
              <p className="text-[#52606D]">
                Tutores com consentimento LGPD: <strong>{operacao.tutores_com_lgpd}/{operacao.total_tutores}</strong> · Vulnerabilidades críticas: <strong>{iso.vulnerabilidades_criticas}</strong>
              </p>
            </div>

            <div className="p-4 rounded-lg bg-[#FAF8F4] border border-[#EFECE6] space-y-1.5">
              <p className="font-bold text-[#1F2933]">Acompanhamento de Projeto (EVM — Referência)</p>
              <p className="text-[#52606D]">
                Orçamento (BAC): <strong>R$ {evm.bac.toLocaleString('pt-BR')}</strong> · Projeção (EAC): <strong>R$ {evm.eac.toLocaleString('pt-BR')}</strong>
              </p>
              <p className="text-[#52606D]">
                SPI: <strong>{evm.spi.toFixed(2)}</strong> · CPI: <strong>{evm.cpi.toFixed(2)}</strong> · TCPI: <strong>{evm.tcpi.toFixed(2)}</strong>
              </p>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
