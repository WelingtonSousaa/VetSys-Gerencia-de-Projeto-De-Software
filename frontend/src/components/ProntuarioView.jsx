import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  FileText,
  Paperclip,
  Plus,
  Printer,
  Stethoscope,
  Syringe,
  X,
} from 'lucide-react';
import { api } from '../api';
import Modal from './Modal';

export default function ProntuarioView({
  selectedPetId,
  onSelectPet,
  activeAppointment,
  onClearAppointment,
  onDataChanged,
  onToast,
}) {
  const [pets, setPets] = useState([]);
  const [vets, setVets] = useState([]);
  const [pepData, setPepData] = useState(null);
  const [printRecord, setPrintRecord] = useState(null);
  const [concluirConsulta, setConcluirConsulta] = useState(true);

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
      if (!selectedPetId && p[0]) onSelectPet?.(p[0].id);
      if (v[0]) {
        setForm((f) => ({
          ...f,
          veterinario_id: activeAppointment?.veterinario_id
            ? String(activeAppointment.veterinario_id)
            : f.veterinario_id || String(v[0].id),
        }));
      }
    });
  }, []);

  useEffect(() => {
    if (activeAppointment?.veterinario_id) {
      setForm((f) => ({ ...f, veterinario_id: String(activeAppointment.veterinario_id) }));
    }
  }, [activeAppointment]);

  const loadPep = (petId = selectedPetId) => {
    if (!petId) return;
    api
      .prontuariosByPet(Number(petId))
      .then(setPepData)
      .catch((e) => onToast?.(e.message, 'error'));
  };

  useEffect(() => {
    loadPep(selectedPetId);
  }, [selectedPetId]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await api.createProntuario(Number(selectedPetId), {
        ...form,
        agendamento_id: activeAppointment?.id || null,
        concluir_agendamento: Boolean(activeAppointment && concluirConsulta),
      });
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
      if (activeAppointment && concluirConsulta) {
        onClearAppointment?.();
        onToast?.('Prontuário salvo e consulta marcada como concluída.', 'success');
      } else {
        onToast?.('Atendimento registrado no prontuário.', 'success');
      }
      loadPep();
      onDataChanged?.();
    } catch (err) {
      onToast?.(err.message, 'error');
    }
  };

  const handleUpload = async (prontuarioId, file) => {
    if (!file) return;
    try {
      await api.uploadExame(prontuarioId, file, file.name);
      onToast?.(`Exame "${file.name}" anexado ao prontuário.`, 'success');
      loadPep();
    } catch (err) {
      onToast?.(err.message, 'error');
    }
  };

  const hasAllergy =
    pepData?.pet?.alergias &&
    pepData.pet.alergias.trim() !== '' &&
    pepData.pet.alergias.toLowerCase() !== 'nenhuma conhecida';

  return (
    <div className="space-y-5">
      {/* Faixa de atendimento em andamento vindo da Agenda */}
      {activeAppointment && (
        <div className="p-3.5 rounded-xl bg-[#E6F1F3] border border-[#BFDDE3] flex flex-wrap items-center justify-between gap-3 text-xs sm:text-sm">
          <div className="flex items-center gap-2.5 text-[#0F4C5C]">
            <Stethoscope className="w-4 h-4 shrink-0" />
            <span>
              <strong>Atendimento em andamento:</strong> {activeAppointment.pet_nome} ·{' '}
              {activeAppointment.data_hora_inicio.replace('T', ' às ')}
            </span>
          </div>
          <div className="flex items-center gap-3">
            <label className="inline-flex items-center gap-1.5 text-xs font-medium text-[#0F4C5C] cursor-pointer">
              <input
                type="checkbox"
                checked={concluirConsulta}
                onChange={(e) => setConcluirConsulta(e.target.checked)}
                className="accent-[#0F4C5C]"
              />
              Concluir consulta ao salvar
            </label>
            <button
              type="button"
              onClick={onClearAppointment}
              className="p-1 text-[#0F4C5C] hover:bg-white/60 rounded"
              title="Desvincular agendamento"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Cabeçalho do Paciente */}
      <div className="bg-white p-4 rounded-xl border border-[#E4DFD5] flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-col sm:flex-row sm:items-center gap-3 flex-1">
          <label className="text-xs font-semibold uppercase tracking-wider text-[#7B8794]">
            Paciente
          </label>
          <select
            value={selectedPetId || ''}
            onChange={(e) => onSelectPet?.(Number(e.target.value))}
            className="flex-1 max-w-md px-3 py-2 rounded-lg border border-[#D8D2C7] text-sm font-medium bg-white"
          >
            {pets.map((p) => (
              <option key={p.id} value={p.id}>
                {p.nome} ({p.especie} · {p.raca}) — Tutor: {p.tutor_nome}
              </option>
            ))}
          </select>
        </div>

        {pepData?.pet && (
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="px-2.5 py-1 rounded-md bg-[#FAF8F4] border border-[#E4DFD5] text-[#3E4C59]">
              Peso: <strong>{pepData.pet.peso_kg} kg</strong>
            </span>
            <span className="px-2.5 py-1 rounded-md bg-[#FAF8F4] border border-[#E4DFD5] text-[#3E4C59]">
              Tutor: <strong>{pepData.pet.tutor_nome}</strong>
            </span>
            {hasAllergy && (
              <span className="px-2.5 py-1 rounded-md bg-[#FCEAEA] border border-[#F2C6C6] text-[#9B2C2C] font-semibold inline-flex items-center gap-1">
                <AlertTriangle className="w-3.5 h-3.5" /> Alergia: {pepData.pet.alergias}
              </span>
            )}
          </div>
        )}
      </div>

      {/* Formulário Clínico Enxuto + Linha do Tempo */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-5 bg-white p-5 rounded-xl border border-[#E4DFD5] space-y-3.5 h-fit"
        >
          <div>
            <h3 className="font-bold text-sm text-[#1F2933]">Novo registro clínico</h3>
            <p className="text-xs text-[#616E7C]">Preencha queixa e conduta; demais campos são opcionais.</p>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-[#3E4C59]">Veterinário responsável *</label>
            <select
              required
              value={form.veterinario_id}
              onChange={(e) => setForm({ ...form, veterinario_id: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-[#D8D2C7] text-sm bg-white"
            >
              {vets.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.nome} ({v.crmv})
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-[#3E4C59]">Queixa / Motivo *</label>
            <input
              required
              placeholder="Ex.: Avaliação de pele, retorno pós-cirúrgico..."
              value={form.queixa_motivo}
              onChange={(e) => setForm({ ...form, queixa_motivo: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-[#D8D2C7] text-sm"
            />
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-[#3E4C59]">Conduta e prescrição *</label>
            <textarea
              required
              rows={3}
              placeholder="Descreva o tratamento, medicação e orientações ao tutor..."
              value={form.conduta_prescricao}
              onChange={(e) => setForm({ ...form, conduta_prescricao: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-[#D8D2C7] text-sm"
            />
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <input
              placeholder="Diagnóstico (opcional)"
              value={form.diagnostico}
              onChange={(e) => setForm({ ...form, diagnostico: e.target.value })}
              className="px-3 py-2 rounded-lg border border-[#D8D2C7] text-sm"
            />
            <input
              type="number"
              step="0.1"
              placeholder="Peso hoje (kg)"
              value={form.peso_consulta_kg}
              onChange={(e) => setForm({ ...form, peso_consulta_kg: e.target.value })}
              className="px-3 py-2 rounded-lg border border-[#D8D2C7] text-sm"
            />
          </div>

          <div className="p-3.5 rounded-lg bg-[#FAF8F4] border border-[#E4DFD5] space-y-2">
            <p className="text-xs font-semibold text-[#2D6A4F] flex items-center gap-1.5">
              <Syringe className="w-3.5 h-3.5" /> Vacinação (gera lembrete automático)
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <input
                placeholder="Vacina aplicada"
                value={form.vacina_nome}
                onChange={(e) => setForm({ ...form, vacina_nome: e.target.value })}
                className="px-2.5 py-1.5 rounded-lg border border-[#D8D2C7] text-xs bg-white"
              />
              <input
                type="date"
                title="Data da próxima dose"
                value={form.vacina_proxima_dose}
                onChange={(e) => setForm({ ...form, vacina_proxima_dose: e.target.value })}
                className="px-2.5 py-1.5 rounded-lg border border-[#D8D2C7] text-xs bg-white"
              />
            </div>
          </div>

          <input
            placeholder="Código de ficha antiga em papel (se houver)"
            value={form.ficha_legada_ref}
            onChange={(e) => setForm({ ...form, ficha_legada_ref: e.target.value })}
            className="w-full px-3 py-2 rounded-lg border border-[#D8D2C7] text-xs"
          />

          <button
            type="submit"
            className="w-full py-2.5 rounded-lg bg-[#0F4C5C] hover:bg-[#0A3743] text-white text-sm font-semibold inline-flex items-center justify-center gap-1.5 transition"
          >
            <Plus className="w-4 h-4" /> Salvar atendimento
          </button>
        </form>

        {/* Histórico Cronológico */}
        <div className="lg:col-span-7 space-y-3.5">
          <h3 className="font-bold text-sm text-[#1F2933]">
            Histórico clínico ({pepData?.prontuarios?.length || 0})
          </h3>

          {!pepData || pepData.prontuarios.length === 0 ? (
            <div className="bg-white p-6 rounded-xl border border-[#E4DFD5] text-sm text-[#7B8794]">
              Nenhum atendimento registrado para este paciente ainda.
            </div>
          ) : (
            pepData.prontuarios.map((pr) => (
              <article
                key={pr.id}
                className="bg-white p-5 rounded-xl border border-[#E4DFD5] space-y-3"
              >
                <div className="flex items-start justify-between gap-3 border-b border-[#EFECE6] pb-3">
                  <div>
                    <h4 className="font-bold text-sm text-[#1F2933]">{pr.queixa_motivo}</h4>
                    <p className="text-xs text-[#616E7C] mt-0.5">
                      {pr.veterinario_nome} ({pr.veterinario_crmv}) · {pr.criado_em}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {pr.ficha_legada_ref && (
                      <span className="text-[11px] font-medium px-2 py-0.5 rounded bg-[#FBF0E9] text-[#A9572A]">
                        Ficha: {pr.ficha_legada_ref}
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() => setPrintRecord(pr)}
                      className="px-2.5 py-1 rounded-md border border-[#E4DFD5] text-xs font-medium text-[#3E4C59] hover:bg-[#FAF8F4] inline-flex items-center gap-1"
                    >
                      <Printer className="w-3.5 h-3.5" /> Resumo
                    </button>
                  </div>
                </div>

                {pr.diagnostico && (
                  <p className="text-xs text-[#3E4C59]">
                    <strong className="text-[#1F2933]">Diagnóstico:</strong> {pr.diagnostico}
                  </p>
                )}
                <p className="text-sm text-[#1F2933] leading-relaxed">{pr.conduta_prescricao}</p>

                {pr.vacina_nome && (
                  <div className="inline-flex items-center gap-1.5 text-xs bg-[#E7F3EC] text-[#2D6A4F] px-3 py-1 rounded-md font-medium">
                    <Syringe className="w-3.5 h-3.5" />
                    <span>{pr.vacina_nome}</span>
                    {pr.vacina_proxima_dose && <span>· Próxima dose: {pr.vacina_proxima_dose}</span>}
                  </div>
                )}

                <div className="pt-3 border-t border-[#EFECE6] flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap gap-2">
                    {pr.exames.length === 0 ? (
                      <span className="text-xs text-[#9AA5B1]">Sem exames anexados</span>
                    ) : (
                      pr.exames.map((ex) => {
                        const isImg = ex.tipo_mime?.startsWith('image/');
                        return (
                          <a
                            key={ex.id}
                            href={ex.url}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-2 text-xs px-2.5 py-1.5 rounded-lg bg-[#FAF8F4] border border-[#E4DFD5] hover:border-[#0F4C5C] text-[#1F2933]"
                          >
                            {isImg ? (
                              <img
                                src={ex.url}
                                alt={ex.nome_original}
                                className="w-6 h-6 object-cover rounded"
                              />
                            ) : (
                              <FileText className="w-4 h-4 text-[#0F4C5C]" />
                            )}
                            <span className="max-w-40 truncate">{ex.nome_original}</span>
                          </a>
                        );
                      })
                    )}
                  </div>

                  <label className="cursor-pointer inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg border border-[#D8D2C7] text-[#3E4C59] hover:bg-[#FAF8F4]">
                    <Paperclip className="w-3.5 h-3.5 text-[#0F4C5C]" />
                    Anexar exame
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

      {/* Modal: Resumo / Receita Imprimível */}
      <Modal
        open={Boolean(printRecord)}
        onClose={() => setPrintRecord(null)}
        title="Resumo do Atendimento / Orientações"
        subtitle="Pronto para impressão ou envio ao tutor."
      >
        {printRecord && pepData?.pet && (
          <div className="space-y-4 text-sm">
            <div className="p-4 rounded-lg bg-[#FAF8F4] border border-[#E4DFD5] space-y-1">
              <p className="font-bold text-[#0F4C5C]">Clínica VetCare · VetSys</p>
              <p className="text-xs text-[#616E7C]">
                Paciente: <strong>{pepData.pet.nome}</strong> ({pepData.pet.especie} · {pepData.pet.raca}) · Tutor:{' '}
                <strong>{pepData.pet.tutor_nome}</strong>
              </p>
              <p className="text-xs text-[#616E7C]">
                Responsável: {printRecord.veterinario_nome} ({printRecord.veterinario_crmv}) · Data:{' '}
                {printRecord.criado_em}
              </p>
            </div>
            <div>
              <p className="text-xs font-semibold uppercase text-[#7B8794]">Queixa</p>
              <p className="text-[#1F2933] mt-0.5">{printRecord.queixa_motivo}</p>
            </div>
            {printRecord.diagnostico && (
              <div>
                <p className="text-xs font-semibold uppercase text-[#7B8794]">Diagnóstico</p>
                <p className="text-[#1F2933] mt-0.5">{printRecord.diagnostico}</p>
              </div>
            )}
            <div>
              <p className="text-xs font-semibold uppercase text-[#7B8794]">Conduta e Prescrição</p>
              <p className="text-[#1F2933] mt-0.5 whitespace-pre-line">{printRecord.conduta_prescricao}</p>
            </div>
            <div className="flex justify-end gap-2 pt-3 border-t border-[#EFECE6]">
              <button
                type="button"
                onClick={() => setPrintRecord(null)}
                className="px-3.5 py-2 rounded-lg border border-[#E4DFD5] text-xs font-medium text-[#52606D]"
              >
                Fechar
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="px-4 py-2 rounded-lg bg-[#0F4C5C] text-white text-xs font-semibold inline-flex items-center gap-1.5"
              >
                <Printer className="w-3.5 h-3.5" /> Imprimir
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
