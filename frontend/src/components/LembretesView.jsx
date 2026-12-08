import React, { useEffect, useState } from 'react';
import { Bell, MailWarning, Send, ShieldAlert } from 'lucide-react';
import { api } from '../api';

const STATUS_BADGE = {
  ENVIADO: 'bg-emerald-100 text-emerald-800',
  FALLBACK_EMAIL: 'bg-amber-100 text-amber-800',
  BLOQUEADO_LGPD: 'bg-rose-100 text-rose-800',
  FALHA: 'bg-slate-200 text-slate-800',
};

export default function LembretesView({ onDataChanged }) {
  const [state, setState] = useState({ pendentes: [], historico: [] });
  const [simulateOutage, setSimulateOutage] = useState(false);
  const [feedback, setFeedback] = useState('');

  const load = () => {
    api.lembretes().then(setState).catch((e) => setFeedback(e.message));
  };

  useEffect(() => {
    load();
  }, []);

  const handleDispatch = async () => {
    try {
      const res = await api.dispararLembretes(simulateOutage);
      setFeedback(
        `Ciclo concluído: ${res.total_processados} lembrete(s) processado(s) · ${res.ignorados_duplicados} duplicado(s) evitado(s).`
      );
      load();
      onDataChanged?.();
    } catch (err) {
      setFeedback(err.message);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <span className="text-xs font-semibold text-purple-700 bg-purple-100 px-2.5 py-1 rounded-full">
          US05 · RF03 · Caminho Crítico (CPM) · Adapter & Fallback Risco R2
        </span>
        <h2 className="text-2xl font-bold text-slate-900 mt-2">Motor de Lembretes Automáticos (7 dias e 1 dia)</h2>
        <p className="text-sm text-slate-600">
          Disparo idempotente (sem spam) respeitando consentimento LGPD e com contingência automática por E-mail caso a
          API do WhatsApp falhe (R2).
        </p>
      </div>

      {/* Painel de Controle / Simulação R2 */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <label className="flex items-start gap-2.5 text-sm text-slate-700 cursor-pointer">
          <input
            type="checkbox"
            checked={simulateOutage}
            onChange={(e) => setSimulateOutage(e.target.checked)}
            className="mt-1 rounded text-amber-600 focus:ring-amber-500"
          />
          <span>
            <strong className="flex items-center gap-1.5 text-amber-800">
              <MailWarning className="w-4 h-4" /> Simular queda da API WhatsApp (Risco R2)
            </strong>
            <span className="text-xs text-slate-500 block">
              Ativa o Adapter de contingência redirecionando os envios elegíveis para Fallback de E-mail.
            </span>
          </span>
        </label>

        <button
          type="button"
          onClick={handleDispatch}
          className="px-5 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 shrink-0"
        >
          <Send className="w-4 h-4" /> Executar Disparos Elegíveis ({state.pendentes.length})
        </button>
      </div>

      {feedback && (
        <div className="p-3.5 rounded-xl bg-purple-50 border border-purple-200 text-purple-900 text-sm">{feedback}</div>
      )}

      {/* Pendentes */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-3">
        <h3 className="font-bold text-slate-900 flex items-center gap-2">
          <Bell className="w-4 h-4 text-purple-600" /> Fila Elegível Hoje (Janelas 7d e 1d)
        </h3>
        {state.pendentes.length === 0 ? (
          <p className="text-sm text-slate-500">
            Nenhum lembrete pendente no momento (todos os eventos de +1d/+7d já foram processados sem duplicação).
          </p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {state.pendentes.map((p) => (
              <div
                key={`${p.tipo_evento}-${p.referencia_id}-${p.janela_dias}`}
                className="p-3.5 rounded-xl border border-slate-200 bg-slate-50 space-y-1 text-xs"
              >
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-900 uppercase">
                    {p.tipo_evento} · -{p.janela_dias} dia(s)
                  </span>
                  {p.consentimento_lgpd ? (
                    <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-semibold">
                      LGPD OK
                    </span>
                  ) : (
                    <span className="px-2 py-0.5 rounded-full bg-rose-100 text-rose-800 font-semibold inline-flex items-center gap-1">
                      <ShieldAlert className="w-3 h-3" /> Será bloqueado (Sem LGPD)
                    </span>
                  )}
                </div>
                <p className="text-slate-700">{p.mensagem}</p>
                <p className="text-slate-500">
                  Destino: {p.tutor_telefone} / {p.tutor_email}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Histórico de Envios */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-3">
        <h3 className="font-bold text-slate-900">Histórico Auditável de Lembretes</h3>
        {state.historico.length === 0 ? (
          <p className="text-sm text-slate-400">Clique em "Executar Disparos Elegíveis" para simular o motor.</p>
        ) : (
          <div className="space-y-2.5">
            {state.historico.map((h) => (
              <div key={h.id} className="p-3.5 rounded-xl border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                <div className="space-y-0.5">
                  <p className="font-semibold text-slate-900">
                    {h.pet_nome} ({h.tutor_nome}) · {h.tipo_evento.toUpperCase()} (-{h.janela_dias}d)
                  </p>
                  <p className="text-slate-600">{h.detalhe}</p>
                </div>
                <span className={`px-2.5 py-1 rounded-full font-bold self-start sm:self-center ${STATUS_BADGE[h.status]}`}>
                  {h.status}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
