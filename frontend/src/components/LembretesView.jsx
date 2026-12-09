import React, { useEffect, useState } from 'react';
import { Bell, Mail, Send, ShieldAlert } from 'lucide-react';
import { api } from '../api';

const STATUS_BADGE = {
  ENVIADO: { text: 'Enviado (WhatsApp)', cls: 'bg-[#E7F3EC] text-[#2D6A4F]' },
  FALLBACK_EMAIL: { text: 'Enviado via E-mail', cls: 'bg-[#FBF0E9] text-[#A9572A]' },
  BLOQUEADO_LGPD: { text: 'Bloqueado (LGPD)', cls: 'bg-[#FCEAEA] text-[#9B2C2C]' },
  FALHA: { text: 'Falha no envio', cls: 'bg-[#EFECE6] text-[#52606D]' },
};

export default function LembretesView({ onDataChanged, onToast }) {
  const [state, setState] = useState({ pendentes: [], historico: [] });
  const [simulateOutage, setSimulateOutage] = useState(false);

  const load = () => {
    api.lembretes().then(setState).catch((e) => onToast?.(e.message, 'error'));
  };

  useEffect(() => {
    load();
  }, []);

  const handleDispatch = async () => {
    try {
      const res = await api.dispararLembretes(simulateOutage);
      onToast?.(
        res.total_processados > 0
          ? `${res.total_processados} lembrete(s) processado(s) com sucesso.`
          : `Nenhum novo envio (${res.ignorados_duplicados} já enviado(s) anteriormente).`,
        'success'
      );
      load();
      onDataChanged?.();
    } catch (err) {
      onToast?.(err.message, 'error');
    }
  };

  return (
    <div className="space-y-5">
      {/* Painel de disparo */}
      <div className="bg-white p-5 rounded-xl border border-[#E4DFD5] flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-2">
          <h2 className="font-bold text-base text-[#1F2933]">
            Avisos automáticos de vacinas e consultas (7 dias e 1 dia antes)
          </h2>
          <label className="inline-flex items-center gap-2 text-xs text-[#52606D] cursor-pointer">
            <input
              type="checkbox"
              checked={simulateOutage}
              onChange={(e) => setSimulateOutage(e.target.checked)}
              className="rounded accent-[#C86D3B]"
            />
            <span className="inline-flex items-center gap-1">
              <Mail className="w-3.5 h-3.5 text-[#C86D3B]" />
              Simular indisponibilidade do WhatsApp (aciona envio automático por E-mail)
            </span>
          </label>
        </div>

        <button
          type="button"
          onClick={handleDispatch}
          className="px-4 py-2.5 rounded-lg bg-[#0F4C5C] hover:bg-[#0A3743] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 shrink-0"
        >
          <Send className="w-4 h-4" /> Enviar pendentes ({state.pendentes.length})
        </button>
      </div>

      {/* Fila elegível */}
      <section className="bg-white rounded-xl border border-[#E4DFD5] overflow-hidden">
        <div className="px-5 py-3.5 border-b border-[#EFECE6] flex items-center gap-2">
          <Bell className="w-4 h-4 text-[#0F4C5C]" />
          <h3 className="font-bold text-sm text-[#1F2933]">Fila elegível para envio hoje</h3>
        </div>

        {state.pendentes.length === 0 ? (
          <p className="p-6 text-sm text-[#7B8794]">
            Nenhum aviso pendente no momento. O sistema evita envios repetidos automaticamente.
          </p>
        ) : (
          <div className="divide-y divide-[#EFECE6]">
            {state.pendentes.map((p) => (
              <div
                key={`${p.tipo_evento}-${p.referencia_id}-${p.janela_dias}`}
                className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
              >
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-[#1F2933] capitalize">
                      {p.tipo_evento} · {p.pet_nome}
                    </span>
                    <span className="px-2 py-0.5 rounded bg-[#EFECE6] text-[#52606D] font-medium">
                      Falta {p.janela_dias} dia(s)
                    </span>
                  </div>
                  <p className="text-[#3E4C59]">{p.mensagem}</p>
                  <p className="text-[#7B8794]">
                    {p.tutor_nome} · {p.tutor_telefone} · {p.tutor_email}
                  </p>
                </div>

                {p.consentimento_lgpd ? (
                  <span className="px-2.5 py-1 rounded-md bg-[#E7F3EC] text-[#2D6A4F] font-semibold self-start sm:self-center shrink-0">
                    Pronto para envio
                  </span>
                ) : (
                  <span className="px-2.5 py-1 rounded-md bg-[#FCEAEA] text-[#9B2C2C] font-semibold inline-flex items-center gap-1 self-start sm:self-center shrink-0">
                    <ShieldAlert className="w-3.5 h-3.5" /> Sem autorização LGPD
                  </span>
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Histórico */}
      <section className="bg-white rounded-xl border border-[#E4DFD5] overflow-hidden">
        <div className="px-5 py-3.5 border-b border-[#EFECE6]">
          <h3 className="font-bold text-sm text-[#1F2933]">Histórico de envios</h3>
        </div>
        {state.historico.length === 0 ? (
          <p className="p-6 text-sm text-[#7B8794]">
            Ainda não há envios registrados nesta sessão.
          </p>
        ) : (
          <div className="divide-y divide-[#EFECE6]">
            {state.historico.map((h) => {
              const badge = STATUS_BADGE[h.status] || STATUS_BADGE.FALHA;
              return (
                <div
                  key={h.id}
                  className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                >
                  <div>
                    <p className="font-semibold text-[#1F2933]">
                      {h.pet_nome} ({h.tutor_nome}) · {h.tipo_evento} (-{h.janela_dias}d)
                    </p>
                    <p className="text-[#616E7C] mt-0.5">{h.detalhe}</p>
                  </div>
                  <span className={`px-2.5 py-1 rounded-md font-semibold self-start sm:self-center ${badge.cls}`}>
                    {badge.text}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
