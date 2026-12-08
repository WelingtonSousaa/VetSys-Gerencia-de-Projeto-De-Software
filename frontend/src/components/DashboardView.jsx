import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Circle,
  Clock,
  HeartPulse,
  ShieldCheck,
  TrendingUp,
} from 'lucide-react';
import { api } from '../api';

export default function DashboardView({ refreshSeed, onNavigate }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  const load = () => {
    api
      .kpis()
      .then((res) => {
        setData(res);
        setError('');
      })
      .catch((e) => setError(e.message));
  };

  useEffect(() => {
    load();
  }, [refreshSeed]);

  const handleToggleStep = async (passo) => {
    try {
      await api.toggleOnboarding(passo.passo_codigo, !passo.concluido);
      load();
    } catch (e) {
      setError(e.message);
    }
  };

  if (error) {
    return (
      <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm">
        Erro ao carregar KPIs: {error}
      </div>
    );
  }

  if (!data) {
    return <div className="text-sm text-slate-500 py-8">Carregando painel gerencial...</div>;
  }

  const { operacao, qualidade_iso25010: iso, estoque, lembretes, evm_referencia_projeto: evm, onboarding, saude_servico } = data;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 bg-emerald-100 px-2.5 py-1 rounded-full">
            Marco 3 · Monitoramento, KPIs & Mitigação R1
          </span>
          <h2 className="text-2xl font-bold text-slate-900 mt-2">Painel Gerencial VetSys</h2>
          <p className="text-sm text-slate-600">
            Visão integrada de operação clínica, métricas ISO/IEC 25010, alertas de estoque e baseline EVM.
          </p>
        </div>
        <div className="flex items-center gap-2 text-xs bg-white border border-slate-200 rounded-xl px-3.5 py-2 shadow-xs">
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
          <span className="font-medium text-slate-700">
            Latência BD: {saude_servico.latency_ms} ms · Alvo SLA: {saude_servico.sla_target}
          </span>
        </div>
      </div>

      {/* Cards de KPIs Operacionais e ISO 25010 */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 text-xs font-semibold">
            <span>AGENDAMENTO MÉDIO (ISO 25010)</span>
            <Clock className="w-4 h-4 text-emerald-600" />
          </div>
          <p className="text-3xl font-bold text-slate-900 mt-2">{iso.tempo_medio_agendamento_seg}s</p>
          <p className="text-xs mt-1 font-medium text-emerald-700">
            Meta &lt; {iso.meta_agendamento_seg}s · {iso.atende_meta_agendamento ? 'Dentro da meta' : 'Acima da meta'}
          </p>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 text-xs font-semibold">
            <span>TUTORES & PACIENTES (LGPD)</span>
            <ShieldCheck className="w-4 h-4 text-sky-600" />
          </div>
          <p className="text-3xl font-bold text-slate-900 mt-2">
            {operacao.total_pets}{' '}
            <span className="text-base font-medium text-slate-500">pets</span>
          </p>
          <p className="text-xs text-slate-600 mt-1">
            {operacao.total_tutores} tutores ({operacao.tutores_com_lgpd} com consentimento LGPD)
          </p>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 text-xs font-semibold">
            <span>ALERTAS DE ESTOQUE</span>
            <AlertTriangle className="w-4 h-4 text-amber-500" />
          </div>
          <p className="text-3xl font-bold text-slate-900 mt-2">
            {estoque.vencidos + estoque.vencimento_proximo}
          </p>
          <p className="text-xs text-slate-600 mt-1">
            {estoque.vencidos} vencido(s) · {estoque.vencimento_proximo} vencendo · {estoque.estoque_baixo} baixo(s)
          </p>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 text-xs font-semibold">
            <span>LEMBRETES & FALLBACK (R2)</span>
            <HeartPulse className="w-4 h-4 text-indigo-600" />
          </div>
          <p className="text-3xl font-bold text-slate-900 mt-2">{lembretes.total_disparos_validos}</p>
          <p className="text-xs text-slate-600 mt-1">
            {lembretes.fallbacks_email_r2} fallback e-mail · {lembretes.bloqueados_lgpd} bloqueado(s) LGPD
          </p>
        </div>
      </div>

      {/* Onboarding Assistido (Mitigação R1) + Referência EVM */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        <section className="lg:col-span-3 bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h3 className="font-bold text-slate-900">Onboarding Assistido da Clínica (Mitigação R1)</h3>
              <p className="text-xs text-slate-500">
                Meta ISO/IEC 25010: ≥ 95% de conclusão nas tarefas iniciais contra rejeição/tecnofobia.
              </p>
            </div>
            <span className="text-sm font-bold px-3 py-1 rounded-full bg-emerald-100 text-emerald-800">
              {onboarding.percentual}%
            </span>
          </div>

          <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
            <div
              className="h-full bg-emerald-500 transition-all duration-300"
              style={{ width: `${onboarding.percentual}%` }}
            />
          </div>

          <div className="space-y-2.5">
            {onboarding.passos.map((passo) => {
              const targetTab =
                passo.passo_codigo === 'tutor_pet'
                  ? 'tutores'
                  : passo.passo_codigo === 'agendamento'
                  ? 'agenda'
                  : 'pep';
              return (
                <div
                  key={passo.passo_codigo}
                  className={`p-3.5 rounded-xl border flex items-center justify-between gap-3 ${
                    passo.concluido
                      ? 'bg-emerald-50/70 border-emerald-200'
                      : 'bg-slate-50 border-slate-200'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => handleToggleStep(passo)}
                    className="flex items-start gap-3 text-left flex-1"
                  >
                    {passo.concluido ? (
                      <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                    ) : (
                      <Circle className="w-5 h-5 text-slate-400 shrink-0 mt-0.5" />
                    )}
                    <div>
                      <p className="text-sm font-semibold text-slate-900">{passo.titulo}</p>
                      <p className="text-xs text-slate-600">{passo.descricao}</p>
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate(targetTab)}
                    className="text-xs font-semibold text-emerald-700 hover:text-emerald-900 inline-flex items-center gap-1 shrink-0"
                  >
                    Abrir <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              );
            })}
          </div>
        </section>

        <section className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-slate-900">Baseline EVM do Projeto</h3>
            <TrendingUp className="w-4 h-4 text-slate-500" />
          </div>
          <p className="text-xs text-slate-500">
            Referência consolidada do Incremento 2 (Mês 3) para acompanhamento gerencial no Marco 3.
          </p>

          <div className="grid grid-cols-2 gap-3 text-sm">
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
              <p className="text-xs text-slate-500">BAC (Orçamento)</p>
              <p className="font-bold text-slate-900">R$ {evm.bac.toLocaleString('pt-BR')}</p>
            </div>
            <div className="p-3 rounded-xl bg-amber-50 border border-amber-200">
              <p className="text-xs text-amber-700">EAC (Projeção)</p>
              <p className="font-bold text-amber-900">R$ {evm.eac.toLocaleString('pt-BR')}</p>
            </div>
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200">
              <p className="text-xs text-rose-700">SPI (Prazo)</p>
              <p className="font-bold text-rose-900">{evm.spi.toFixed(2)} (atrasado)</p>
            </div>
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200">
              <p className="text-xs text-rose-700">CPI (Custo)</p>
              <p className="font-bold text-rose-900">{evm.cpi.toFixed(2)} (acima)</p>
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-indigo-50 border border-indigo-200 text-xs text-indigo-900">
            <strong>Ação Corretiva (Marco 3):</strong> Manter squad enxuta (n = 6, 15 canais — sem
            Lei de Brooks), aplicar CR-01 com escopo controlado (R$ 2.400) e proteger VPL de R$
            46.119,45.
          </div>
        </section>
      </div>
    </div>
  );
}
