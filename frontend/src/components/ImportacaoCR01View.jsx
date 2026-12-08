import React, { useEffect, useState } from 'react';
import { CheckCircle2, Download, FileUp, ShieldAlert, UploadCloud } from 'lucide-react';
import { api } from '../api';

export default function ImportacaoCR01View({ onDataChanged }) {
  const [csvText, setCsvText] = useState('');
  const [fileName, setFileName] = useState('modelo_vetsys_cr01.csv');
  const [preview, setPreview] = useState(null);
  const [historico, setHistorico] = useState([]);
  const [feedback, setFeedback] = useState({ type: '', text: '' });

  const loadHistorico = () => {
    api.importacaoHistorico().then(setHistorico).catch(() => {});
  };

  useEffect(() => {
    api.importacaoModelo().then(setCsvText).catch(() => {});
    loadHistorico();
  }, []);

  const handleFileLoad = (file) => {
    if (!file) return;
    setFileName(file.name);
    const reader = new FileReader();
    reader.onload = () => {
      setCsvText(String(reader.result || ''));
      setPreview(null);
    };
    reader.readAsText(file);
  };

  const handlePreview = async () => {
    try {
      const res = await api.importacaoPreview(csvText);
      setPreview(res);
      setFeedback({
        type: res.pode_importar ? 'success' : 'error',
        text: res.pode_importar
          ? `Preview aprovado: ${res.validas} registro(s) prontos para migração segura.`
          : `Foram detectados ${res.com_erro} erro(s). A confirmação aplicará rollback preventivo (R3).`,
      });
    } catch (err) {
      setFeedback({ type: 'error', text: err.message });
    }
  };

  const handleConfirm = async () => {
    try {
      const res = await api.importacaoConfirmar(csvText, fileName);
      setFeedback({
        type: 'success',
        text: `Migração CR-01 concluída! ${res.importados} registros importados com integridade transacional.`,
      });
      setPreview(null);
      loadHistorico();
      onDataChanged?.();
    } catch (err) {
      setFeedback({ type: 'error', text: err.message });
      loadHistorico();
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <span className="text-xs font-semibold text-amber-800 bg-amber-100 px-2.5 py-1 rounded-full">
            Change Request CR-01 · Controle Integrado de Mudanças · Mitigação R1 & R3
          </span>
          <h2 className="text-2xl font-bold text-slate-900 mt-2">Importação Assistida de Prontuários Legados (CSV)</h2>
          <p className="text-sm text-slate-600">
            Elimina a transição "Big Bang" (R1) e garante migração com validação prévia e rollback atômico (R3).
          </p>
        </div>
        <a
          href="/api/importacao/modelo"
          download="modelo_vetsys_cr01.csv"
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-100"
        >
          <Download className="w-4 h-4" /> Baixar Modelo CSV
        </a>
      </div>

      {feedback.text && (
        <div
          className={`p-3.5 rounded-xl text-sm border ${
            feedback.type === 'error'
              ? 'bg-rose-50 border-rose-200 text-rose-800'
              : 'bg-emerald-50 border-emerald-200 text-emerald-800'
          }`}
        >
          {feedback.text}
        </div>
      )}

      {/* Editor / Upload CSV */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-bold text-slate-900 flex items-center gap-2">
            <FileUp className="w-4 h-4 text-amber-600" /> Conteúdo do Lote CSV ({fileName})
          </h3>
          <label className="cursor-pointer inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-semibold text-slate-700">
            <UploadCloud className="w-4 h-4" /> Carregar arquivo .csv
            <input type="file" accept=".csv,text/csv" className="hidden" onChange={(e) => handleFileLoad(e.target.files?.[0])} />
          </label>
        </div>

        <textarea
          rows={6}
          value={csvText}
          onChange={(e) => setCsvText(e.target.value)}
          className="w-full p-3 rounded-xl border border-slate-300 font-mono text-xs bg-slate-50"
        />

        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={handlePreview}
            className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold"
          >
            1. Validar Preview (Sem Gravar)
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold inline-flex items-center gap-1.5"
          >
            <CheckCircle2 className="w-4 h-4" /> 2. Confirmar Migração Atômica
          </button>
        </div>
      </div>

      {/* Resultado do Preview */}
      {preview && (
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-3">
          <h3 className="font-bold text-slate-900">
            Resultado da Validação: {preview.validas} válida(s) · {preview.com_erro} com erro
          </h3>
          {preview.erros.length > 0 && (
            <div className="space-y-2">
              {preview.erros.map((err) => (
                <div key={err.linha} className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800 flex items-center gap-2">
                  <ShieldAlert className="w-4 h-4 shrink-0" />
                  <span>
                    <strong>Linha {err.linha}:</strong> {err.erros.join(', ')}
                  </span>
                </div>
              ))}
            </div>
          )}
          {preview.preview_validas.length > 0 && (
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-50 text-slate-500 uppercase">
                  <tr>
                    <th className="px-3 py-2">Linha</th>
                    <th className="px-3 py-2">Tutor</th>
                    <th className="px-3 py-2">Pet</th>
                    <th className="px-3 py-2">Ficha Legada</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {preview.preview_validas.map((r) => (
                    <tr key={r.linha}>
                      <td className="px-3 py-2">{r.linha}</td>
                      <td className="px-3 py-2 font-medium">{r.tutor_nome} ({r.tutor_email})</td>
                      <td className="px-3 py-2">{r.pet_nome} · {r.pet_especie}</td>
                      <td className="px-3 py-2">{r.ficha_legada_ref}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Auditoria */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-3">
        <h3 className="font-bold text-slate-900">Auditoria de Migrações (CR-01 / R3)</h3>
        {historico.length === 0 ? (
          <p className="text-sm text-slate-400">Nenhuma tentativa de migração registrada ainda.</p>
        ) : (
          <div className="space-y-2">
            {historico.map((h) => (
              <div key={h.id} className="p-3 rounded-xl border border-slate-200 flex items-center justify-between text-xs">
                <div>
                  <p className="font-semibold text-slate-900">{h.arquivo_nome}</p>
                  <p className="text-slate-600">{h.detalhes}</p>
                </div>
                <span
                  className={`px-2.5 py-1 rounded-full font-bold ${
                    h.status === 'CONCLUIDA' ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'
                  }`}
                >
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
