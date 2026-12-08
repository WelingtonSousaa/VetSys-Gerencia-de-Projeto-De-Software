import React, { useEffect, useState } from 'react';
import { FileText, HeartPulse, Paperclip, Plus, Syringe } from 'lucide-react';
import { api } from '../api';

export default function ProntuarioView({ onDataChanged }) {
  const [pets, setPets] = useState([]);
  const [vets, setVets] = useState([]);
  const [selectedPetId, setSelectedPetId] = useState('');
  const [pepData, setPepData] = useState(null);
  const [feedback, setFeedback] = useState({ type: '', text: '' });

  const [form, setForm] = useState({
    veterinario_id: '',
    queixa_motivo: '',
    conduta_prescricao: '',
    diagnostico: '',
    peso_consulta_kg: '',
    vacina_nome: '',
    vacina_proxima_dose: '',
    ficha_legada_ref: '',
  });

  useEffect(() => {
    Promise.all([api.pets(), api.veterinarios()]).then(([p, v]) => {
      setPets(p);
      setVets(v);
      if (p[0]) setSelectedPetId(String(p[0].id));
      if (v[0]) setForm((f) => ({ ...f, veterinario_id: String(v[0].id) }));
    });
  }, []);

  const loadPep = (petId = selectedPetId) => {
    if (!petId) return;
    api
      .prontuariosByPet(Number(petId))
      .then(setPepData)
      .catch((e) => setFeedback({ type: 'error', text: e.message }));
  };

  useEffect(() => {
    loadPep(selectedPetId);
  }, [selectedPetId]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await api.createProntuario(Number(selectedPetId), form);
      setForm((f) => ({
        ...f,
        queixa_motivo: '',
        conduta_prescricao: '',
        diagnostico: '',
        peso_consulta_kg: '',
        vacina_nome: '',
        vacina_proxima_dose: '',
        ficha_legada_ref: '',
      }));
      setFeedback({ type: 'success', text: 'Atendimento registrado no Prontuário Eletrônico!' });
      loadPep();
      onDataChanged?.();
    } catch (err) {
      setFeedback({ type: 'error', text: err.message });
    }
  };

  const handleUpload = async (prontuarioId, file) => {
    if (!file) return;
    try {
      await api.uploadExame(prontuarioId, file, `Exame anexado (${file.name})`);
      setFeedback({ type: 'success', text: `Exame '${file.name}' anexado ao prontuário!` });
      loadPep();
    } catch (err) {
      setFeedback({ type: 'error', text: err.message });
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <span className="text-xs font-semibold text-indigo-700 bg-indigo-100 px-2.5 py-1 rounded-full">
          US03 · EAP 1.4 · PEP Enxuto (Mitigação R1 Ishikawa)
        </span>
        <h2 className="text-2xl font-bold text-slate-900 mt-2">Prontuário Eletrônico do Paciente (PEP)</h2>
        <p className="text-sm text-slate-600">
          Registro rápido com apenas campos essenciais obrigatórios, histórico cronológico, vacinas e anexos de exames.
        </p>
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

      {/* Seletor de Paciente */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 flex flex-col sm:flex-row sm:items-center gap-3">
        <label className="text-sm font-semibold text-slate-700">Paciente selecionado:</label>
        <select
          value={selectedPetId}
          onChange={(e) => setSelectedPetId(e.target.value)}
          className="flex-1 max-w-md px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
        >
          {pets.map((p) => (
            <option key={p.id} value={p.id}>
              {p.nome} ({p.especie} · {p.raca}) — Tutor: {p.tutor_nome}
            </option>
          ))}
        </select>
        {pepData?.pet && (
          <div className="text-xs text-slate-600 sm:ml-auto">
            Peso atual: <strong>{pepData.pet.peso_kg} kg</strong> · Alergias:{' '}
            <strong>{pepData.pet.alergias || 'Nenhuma'}</strong>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        {/* Formulário Enxuto */}
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-2 bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-3 h-fit"
        >
          <h3 className="font-bold text-slate-900 flex items-center gap-2">
            <HeartPulse className="w-4 h-4 text-indigo-600" /> Novo Registro Clínico
          </h3>

          <select
            required
            value={form.veterinario_id}
            onChange={(e) => setForm({ ...form, veterinario_id: e.target.value })}
            className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
          >
            {vets.map((v) => (
              <option key={v.id} value={v.id}>
                {v.nome} ({v.crmv})
              </option>
            ))}
          </select>

          <input
            required
            placeholder="Queixa / Motivo da consulta *"
            value={form.queixa_motivo}
            onChange={(e) => setForm({ ...form, queixa_motivo: e.target.value })}
            className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
          />

          <textarea
            required
            rows={3}
            placeholder="Conduta / Prescrição *"
            value={form.conduta_prescricao}
            onChange={(e) => setForm({ ...form, conduta_prescricao: e.target.value })}
            className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
          />

          <div className="grid grid-cols-2 gap-2">
            <input
              placeholder="Diagnóstico (opcional)"
              value={form.diagnostico}
              onChange={(e) => setForm({ ...form, diagnostico: e.target.value })}
              className="px-3 py-2 rounded-xl border border-slate-300 text-sm"
            />
            <input
              type="number"
              step="0.1"
              placeholder="Peso atual (kg)"
              value={form.peso_consulta_kg}
              onChange={(e) => setForm({ ...form, peso_consulta_kg: e.target.value })}
              className="px-3 py-2 rounded-xl border border-slate-300 text-sm"
            />
          </div>

          <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
            <p className="text-xs font-semibold text-slate-700 flex items-center gap-1.5">
              <Syringe className="w-3.5 h-3.5 text-emerald-600" /> Vacina (alimenta Lembretes RF03)
            </p>
            <input
              placeholder="Nome da vacina (ex.: V10, Antirrábica)"
              value={form.vacina_nome}
              onChange={(e) => setForm({ ...form, vacina_nome: e.target.value })}
              className="w-full px-3 py-1.5 rounded-lg border border-slate-300 text-xs bg-white"
            />
            <label className="block text-[11px] text-slate-600">
              Próxima dose:
              <input
                type="date"
                value={form.vacina_proxima_dose}
                onChange={(e) => setForm({ ...form, vacina_proxima_dose: e.target.value })}
                className="w-full mt-1 px-3 py-1.5 rounded-lg border border-slate-300 text-xs bg-white"
              />
            </label>
          </div>

          <input
            placeholder="Ref. Ficha de Papel (Modo Transição Híbrida CR-01)"
            value={form.ficha_legada_ref}
            onChange={(e) => setForm({ ...form, ficha_legada_ref: e.target.value })}
            className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs"
          />

          <button
            type="submit"
            className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold inline-flex items-center justify-center gap-2"
          >
            <Plus className="w-4 h-4" /> Registrar no Prontuário
          </button>
        </form>

        {/* Linha do Tempo Clínica */}
        <div className="lg:col-span-3 space-y-4">
          <h3 className="font-bold text-slate-900">Histórico Clínico Cronológico</h3>
          {!pepData || pepData.prontuarios.length === 0 ? (
            <div className="bg-white p-6 rounded-2xl border border-slate-200 text-sm text-slate-400">
              Nenhum registro clínico para este paciente ainda.
            </div>
          ) : (
            pepData.prontuarios.map((pr) => (
              <article key={pr.id} className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2">
                  <div>
                    <p className="text-sm font-bold text-slate-900">{pr.queixa_motivo}</p>
                    <p className="text-xs text-slate-500">
                      {pr.veterinario_nome} ({pr.veterinario_crmv}) · {pr.criado_em}
                    </p>
                  </div>
                  {pr.ficha_legada_ref && (
                    <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800">
                      Híbrido CR-01: {pr.ficha_legada_ref}
                    </span>
                  )}
                </div>

                {pr.diagnostico && (
                  <p className="text-xs text-slate-700">
                    <strong>Diagnóstico:</strong> {pr.diagnostico}
                  </p>
                )}
                <p className="text-sm text-slate-800">
                  <strong>Conduta:</strong> {pr.conduta_prescricao}
                </p>

                {pr.vacina_nome && (
                  <div className="inline-flex items-center gap-1.5 text-xs bg-emerald-50 border border-emerald-200 text-emerald-800 px-3 py-1 rounded-lg">
                    <Syringe className="w-3.5 h-3.5" />
                    <strong>{pr.vacina_nome}</strong>
                    {pr.vacina_proxima_dose && <span>· Próxima dose: {pr.vacina_proxima_dose}</span>}
                  </div>
                )}

                {/* Anexos de exames */}
                <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap gap-2">
                    {pr.exames.length === 0 ? (
                      <span className="text-xs text-slate-400">Sem exames anexados</span>
                    ) : (
                      pr.exames.map((ex) => (
                        <a
                          key={ex.id}
                          href={ex.url}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1.5 text-xs px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800"
                        >
                          <FileText className="w-3.5 h-3.5 text-indigo-600" />
                          {ex.nome_original}
                        </a>
                      ))
                    )}
                  </div>

                  <label className="cursor-pointer inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg border border-indigo-200 text-indigo-700 hover:bg-indigo-50">
                    <Paperclip className="w-3.5 h-3.5" />
                    Anexar Exame (PNG/JPG/PDF)
                    <input
                      type="file"
                      accept=".png,.jpg,.jpeg,.webp,.pdf"
                      className="hidden"
                      onChange={(e) => handleUpload(pr.id, e.target.files?.[0])}
                    />
                  </label>
                </div>
              </article>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
