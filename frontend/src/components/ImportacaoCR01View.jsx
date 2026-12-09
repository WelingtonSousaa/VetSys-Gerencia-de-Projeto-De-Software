import React, { useEffect, useState } from 'react';
import { CheckCircle2, Download, FileSpreadsheet, ShieldAlert, UploadCloud } from 'lucide-react';
import { api } from '../api';

export default function ImportacaoCR01View({ onDataChanged, onToast }) {
  const [csvText, setCsvText] = useState('');
  const [fileName, setFileName] = useState('modelo_vetsys_cr01.csv');
  const [preview, setPreview] = useState(null);
  const [historico, setHistorico] = useState([]);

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
      onToast?.(
        res.pode_importar
          ? `Validação aprovada: ${res.validas} registro(s) prontos para importar.`
          : `Foram encontrados ${res.com_erro} erro(s) na planilha.`,
        res.pode_importar ? 'success' : 'error'
      );
    } catch (err) {
      onToast?.(err.message, 'error');
    }
  };

  const handleConfirm = async () => {
    try {
      const res = await api.importacaoConfirmar(csvText, fileName);
      onToast?.(`${res.importados} registros importados com segurança!`, 'success');
      setPreview(null);
      loadHistorico();
      onDataChanged?.();
    } catch (err) {
      onToast?.(err.message, 'error');
      loadHistorico();
    }
  };

  return (
    <div className="space-y-5">
      {/* Cabeçalho com passos visuais */}
      <div className="bg-white p-5 rounded-xl border border-[#E4DFD5] flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="font-bold text-base text-[#1F2933]">
            Importar fichas de clientes e pets via planilha (CSV)
          </h2>
          <p className="text-xs text-[#616E7C] mt-0.5">
            Valide os dados antes de gravar. Se houver qualquer erro, nenhum dado parcial é salvo no banco.
          </p>
        </div>

        <a
          href="/api/importacao/modelo"
          download="modelo_vetsys_cr01.csv"
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#FAF8F4] border border-[#E4DFD5] text-xs font-semibold text-[#3E4C59] hover:bg-[#EFECE6] shrink-0"
        >
          <Download className="w-4 h-4" /> Baixar planilha modelo
        </a>
      </div>

      {/* Área de carregamento e validação */}
      <div className="bg-white p-5 rounded-xl border border-[#E4DFD5] space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-sm font-semibold text-[#1F2933]">
            <FileSpreadsheet className="w-4 h-4 text-[#0F4C5C]" />
            <span>{fileName}</span>
          </div>
          <label className="cursor-pointer inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#D8D2C7] text-xs font-semibold text-[#3E4C59] hover:bg-[#FAF8F4]">
            <UploadCloud className="w-4 h-4 text-[#0F4C5C]" /> Escolher arquivo .csv
            <input
              type="file"
              accept=".csv,text/csv"
              className="hidden"
              onChange={(e) => handleFileLoad(e.target.files?.[0])}
            />
          </label>
        </div>

        <textarea
          rows={6}
          value={csvText}
          onChange={(e) => {
            setCsvText(e.target.value);
            setPreview(null);
          }}
          className="w-full p-3.5 rounded-lg border border-[#D8D2C7] font-mono text-xs bg-[#FAF8F4] text-[#1F2933]"
        />

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handlePreview}
            className="px-4 py-2 rounded-lg bg-[#FAF8F4] border border-[#0F4C5C] text-[#0F4C5C] hover:bg-[#E6F1F3] text-xs sm:text-sm font-semibold"
          >
            1. Conferir prévia
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            className="px-4 py-2 rounded-lg bg-[#0F4C5C] hover:bg-[#0A3743] text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5"
          >
            <CheckCircle2 className="w-4 h-4" /> 2. Confirmar importação
          </button>
        </div>
      </div>

      {/* Prévia */}
      {preview && (
        <section className="bg-white p-5 rounded-xl border border-[#E4DFD5] space-y-3">
          <h3 className="font-bold text-sm text-[#1F2933]">
            Prévia da planilha: {preview.validas} válida(s) · {preview.com_erro} erro(s)
          </h3>

          {preview.erros.length > 0 && (
            <div className="space-y-2">
              {preview.erros.map((err) => (
                <div
                  key={err.linha}
                  className="p-3 rounded-lg bg-[#FCEAEA] border border-[#F2C6C6] text-xs text-[#9B2C2C] flex items-center gap-2"
                >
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
                <thead className="bg-[#FAF8F4] text-[#7B8794] uppercase border-b border-[#EFECE6]">
                  <tr>
                    <th className="px-3 py-2">Linha</th>
                    <th className="px-3 py-2">Tutor</th>
                    <th className="px-3 py-2">Pet</th>
                    <th className="px-3 py-2">Ficha anterior</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EFECE6]">
                  {preview.preview_validas.map((r) => (
                    <tr key={r.linha}>
                      <td className="px-3 py-2 tabular-nums">{r.linha}</td>
                      <td className="px-3 py-2 font-medium text-[#1F2933]">
                        {r.tutor_nome} ({r.tutor_email})
                      </td>
                      <td className="px-3 py-2">
                        {r.pet_nome} · {r.pet_especie}
                      </td>
                      <td className="px-3 py-2 text-[#616E7C]">{r.ficha_legada_ref}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {/* Histórico */}
      <section className="bg-white rounded-xl border border-[#E4DFD5] overflow-hidden">
        <div className="px-5 py-3.5 border-b border-[#EFECE6]">
          <h3 className="font-bold text-sm text-[#1F2933]">Histórico de importações</h3>
        </div>
        {historico.length === 0 ? (
          <p className="p-5 text-sm text-[#7B8794]">Nenhuma importação realizada ainda.</p>
        ) : (
          <div className="divide-y divide-[#EFECE6]">
            {historico.map((h) => (
              <div key={h.id} className="px-5 py-3 flex items-center justify-between gap-2 text-xs">
                <div>
                  <p className="font-semibold text-[#1F2933]">{h.arquivo_nome}</p>
                  <p className="text-[#616E7C]">{h.detalhes}</p>
                </div>
                <span
                  className={`px-2.5 py-1 rounded-md font-semibold ${
                    h.status === 'CONCLUIDA'
                      ? 'bg-[#E7F3EC] text-[#2D6A4F]'
                      : 'bg-[#FCEAEA] text-[#9B2C2C]'
                  }`}
                >
                  {h.status === 'CONCLUIDA' ? 'Concluída' : 'Cancelada (Rollback)'}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
