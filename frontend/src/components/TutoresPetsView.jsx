import React, { useEffect, useState } from 'react';
import {
  CalendarPlus,
  HeartPulse,
  PawPrint,
  Pencil,
  Plus,
  Search,
  ShieldCheck,
  ShieldOff,
  UserPlus,
} from 'lucide-react';
import { api } from '../api';
import Modal from './Modal';

const EMPTY_TUTOR = { nome: '', telefone: '', email: '', cpf: '', consentimento_lgpd: true };
const EMPTY_PET = { tutor_id: '', nome: '', especie: 'Cão', raca: '', idade_anos: '', peso_kg: '', alergias: '' };

export default function TutoresPetsView({
  onDataChanged,
  onOpenPetRecord,
  onSchedulePet,
  onToast,
}) {
  const [tutores, setTutores] = useState([]);
  const [search, setSearch] = useState('');

  const [tutorModal, setTutorModal] = useState({ open: false, editingId: null });
  const [tutorForm, setTutorForm] = useState(EMPTY_TUTOR);

  const [petModal, setPetModal] = useState({ open: false, editingId: null, tutorName: '' });
  const [petForm, setPetForm] = useState(EMPTY_PET);

  const load = (q = search) => {
    api
      .tutores(q)
      .then(setTutores)
      .catch((e) => onToast?.(e.message, 'error'));
  };

  useEffect(() => {
    const t = setTimeout(() => load(search), 150);
    return () => clearTimeout(t);
  }, [search]);

  const openNewTutor = () => {
    setTutorForm(EMPTY_TUTOR);
    setTutorModal({ open: true, editingId: null });
  };

  const openEditTutor = (tutor) => {
    setTutorForm({
      nome: tutor.nome,
      telefone: tutor.telefone,
      email: tutor.email,
      cpf: tutor.cpf || '',
      consentimento_lgpd: tutor.consentimento_lgpd,
    });
    setTutorModal({ open: true, editingId: tutor.id });
  };

  const submitTutor = async (e) => {
    e.preventDefault();
    try {
      if (tutorModal.editingId) {
        await api.updateTutor(tutorModal.editingId, tutorForm);
        onToast?.('Dados do cliente atualizados.', 'success');
      } else {
        const created = await api.createTutor(tutorForm);
        onToast?.(`Cliente ${created.nome} cadastrado.`, 'success');
      }
      setTutorModal({ open: false, editingId: null });
      load();
      onDataChanged?.();
    } catch (err) {
      onToast?.(err.message, 'error');
    }
  };

  const openNewPet = (tutor) => {
    setPetForm({ ...EMPTY_PET, tutor_id: String(tutor.id) });
    setPetModal({ open: true, editingId: null, tutorName: tutor.nome });
  };

  const openEditPet = (tutor, pet) => {
    setPetForm({
      tutor_id: String(tutor.id),
      nome: pet.nome,
      especie: pet.especie,
      raca: pet.raca || '',
      idade_anos: pet.idade_anos ?? '',
      peso_kg: pet.peso_kg ?? '',
      alergias: pet.alergias || '',
    });
    setPetModal({ open: true, editingId: pet.id, tutorName: tutor.nome });
  };

  const submitPet = async (e) => {
    e.preventDefault();
    const payload = {
      ...petForm,
      tutor_id: Number(petForm.tutor_id),
      idade_anos: Number(petForm.idade_anos || 0),
      peso_kg: Number(petForm.peso_kg || 0),
    };
    try {
      if (petModal.editingId) {
        await api.updatePet(petModal.editingId, payload);
        onToast?.(`Ficha do pet ${payload.nome} atualizada.`, 'success');
      } else {
        await api.createPet(payload);
        onToast?.(`Pet ${payload.nome} vinculado a ${petModal.tutorName}.`, 'success');
      }
      setPetModal({ open: false, editingId: null, tutorName: '' });
      load();
      onDataChanged?.();
    } catch (err) {
      onToast?.(err.message, 'error');
    }
  };

  const toggleLgpd = async (tutor) => {
    try {
      await api.updateTutor(tutor.id, { consentimento_lgpd: !tutor.consentimento_lgpd });
      onToast?.(
        !tutor.consentimento_lgpd
          ? `Consentimento LGPD ativado para ${tutor.nome}.`
          : `Lembretes bloqueados (LGPD) para ${tutor.nome}.`,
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
      {/* Barra de busca e ação primária */}
      <div className="bg-white p-4 rounded-xl border border-[#E4DFD5] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-lg">
          <Search className="w-4 h-4 text-[#7B8794] absolute left-3 top-2.5" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filtrar por tutor, telefone, e-mail ou nome do pet..."
            className="w-full pl-9 pr-3 py-2 rounded-lg bg-[#FAF8F4] border border-[#E4DFD5] text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0F4C5C]/25 focus:border-[#0F4C5C]"
          />
        </div>
        <button
          type="button"
          onClick={openNewTutor}
          className="px-4 py-2 rounded-lg bg-[#0F4C5C] hover:bg-[#0A3743] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 shrink-0"
        >
          <UserPlus className="w-4 h-4" /> Novo cliente
        </button>
      </div>

      {/* Lista de Tutores e seus Pets */}
      {tutores.length === 0 ? (
        <div className="bg-white rounded-xl border border-[#E4DFD5] p-8 text-center text-sm text-[#7B8794]">
          Nenhum cliente encontrado.
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {tutores.map((tutor) => (
            <div
              key={tutor.id}
              className="bg-white rounded-xl border border-[#E4DFD5] overflow-hidden flex flex-col"
            >
              <div className="px-5 py-4 border-b border-[#EFECE6] flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <h3 className="font-bold text-[#1F2933] truncate">{tutor.nome}</h3>
                    <button
                      type="button"
                      onClick={() => openEditTutor(tutor)}
                      className="p-1 text-[#7B8794] hover:text-[#0F4C5C] rounded"
                      title="Editar cliente"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <p className="text-xs text-[#616E7C] mt-0.5">
                    {tutor.telefone} · {tutor.email}
                  </p>
                  {tutor.cpf_mascarado && (
                    <p className="text-[11px] text-[#7B8794] mt-0.5">CPF: {tutor.cpf_mascarado}</p>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => toggleLgpd(tutor)}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-semibold shrink-0 transition ${
                    tutor.consentimento_lgpd
                      ? 'bg-[#E7F3EC] text-[#2D6A4F] hover:bg-[#d7ebdf]'
                      : 'bg-[#FCEAEA] text-[#9B2C2C] hover:bg-[#f7dada]'
                  }`}
                  title="Clique para alterar autorização LGPD"
                >
                  {tutor.consentimento_lgpd ? (
                    <>
                      <ShieldCheck className="w-3.5 h-3.5" /> LGPD autorizada
                    </>
                  ) : (
                    <>
                      <ShieldOff className="w-3.5 h-3.5" /> Sem LGPD
                    </>
                  )}
                </button>
              </div>

              <div className="p-4 bg-[#FAF8F4]/70 flex-1 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-[#7B8794]">
                    Pets vinculados ({tutor.pets.length})
                  </span>
                  <button
                    type="button"
                    onClick={() => openNewPet(tutor)}
                    className="text-xs font-semibold text-[#0F4C5C] hover:underline inline-flex items-center gap-1"
                  >
                    <Plus className="w-3.5 h-3.5" /> Adicionar pet
                  </button>
                </div>

                {tutor.pets.length === 0 ? (
                  <p className="text-xs text-[#9AA5B1] italic py-2">
                    Nenhum pet cadastrado para este tutor ainda.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {tutor.pets.map((pet) => (
                      <div
                        key={pet.id}
                        className="p-3 rounded-lg bg-white border border-[#E4DFD5] flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                      >
                        <div className="flex items-start gap-2.5 min-w-0">
                          <div className="w-8 h-8 rounded-lg bg-[#E6F1F3] text-[#0F4C5C] flex items-center justify-center shrink-0 mt-0.5">
                            <PawPrint className="w-4 h-4" />
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <p className="text-sm font-bold text-[#1F2933] truncate">{pet.nome}</p>
                              <button
                                type="button"
                                onClick={() => openEditPet(tutor, pet)}
                                className="p-0.5 text-[#7B8794] hover:text-[#0F4C5C]"
                                title="Editar pet"
                              >
                                <Pencil className="w-3 h-3" />
                              </button>
                            </div>
                            <p className="text-xs text-[#616E7C]">
                              {pet.especie} · {pet.raca || 'SRD'} · {pet.peso_kg} kg
                              {pet.alergias && pet.alergias !== 'Nenhuma conhecida'
                                ? ` · Alergia: ${pet.alergias}`
                                : ''}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => onOpenPetRecord(pet.id)}
                            className="px-2.5 py-1.5 rounded-md bg-[#E6F1F3] text-[#0F4C5C] hover:bg-[#0F4C5C] hover:text-white text-xs font-semibold inline-flex items-center gap-1 transition"
                          >
                            <HeartPulse className="w-3.5 h-3.5" /> Prontuário
                          </button>
                          <button
                            type="button"
                            onClick={() => onSchedulePet(pet.id)}
                            className="px-2.5 py-1.5 rounded-md bg-[#FBF0E9] text-[#A9572A] hover:bg-[#C86D3B] hover:text-white text-xs font-semibold inline-flex items-center gap-1 transition"
                          >
                            <CalendarPlus className="w-3.5 h-3.5" /> Agendar
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal: Criar / Editar Tutor */}
      <Modal
        open={tutorModal.open}
        onClose={() => setTutorModal({ open: false, editingId: null })}
        title={tutorModal.editingId ? 'Editar cliente' : 'Novo cliente (Tutor)'}
        subtitle="O CPF é protegido e exibido de forma mascarada nas listagens."
      >
        <form onSubmit={submitTutor} className="space-y-3.5">
          <div className="space-y-1">
            <label className="text-xs font-semibold text-[#3E4C59]">Nome completo *</label>
            <input
              required
              value={tutorForm.nome}
              onChange={(e) => setTutorForm({ ...tutorForm, nome: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-[#D8D2C7] text-sm"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-semibold text-[#3E4C59]">WhatsApp / Telefone *</label>
              <input
                required
                placeholder="(88) 99999-0000"
                value={tutorForm.telefone}
                onChange={(e) => setTutorForm({ ...tutorForm, telefone: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-[#D8D2C7] text-sm"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-semibold text-[#3E4C59]">CPF</label>
              <input
                placeholder="000.000.000-00"
                value={tutorForm.cpf}
                onChange={(e) => setTutorForm({ ...tutorForm, cpf: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-[#D8D2C7] text-sm"
              />
            </div>
          </div>
          <div className="space-y-1">
            <label className="text-xs font-semibold text-[#3E4C59]">E-mail *</label>
            <input
              required
              type="email"
              value={tutorForm.email}
              onChange={(e) => setTutorForm({ ...tutorForm, email: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-[#D8D2C7] text-sm"
            />
          </div>
          <label className="flex items-start gap-2 text-xs text-[#52606D] pt-1 cursor-pointer">
            <input
              type="checkbox"
              checked={tutorForm.consentimento_lgpd}
              onChange={(e) => setTutorForm({ ...tutorForm, consentimento_lgpd: e.target.checked })}
              className="mt-0.5 rounded accent-[#0F4C5C]"
            />
            <span>Cliente autoriza o recebimento de lembretes de vacinas e consultas (LGPD).</span>
          </label>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setTutorModal({ open: false, editingId: null })}
              className="px-4 py-2 rounded-lg border border-[#E4DFD5] text-sm text-[#52606D]"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-lg bg-[#0F4C5C] hover:bg-[#0A3743] text-white text-sm font-semibold"
            >
              Salvar cliente
            </button>
          </div>
        </form>
      </Modal>

      {/* Modal: Criar / Editar Pet */}
      <Modal
        open={petModal.open}
        onClose={() => setPetModal({ open: false, editingId: null, tutorName: '' })}
        title={petModal.editingId ? 'Editar ficha do pet' : 'Adicionar pet'}
        subtitle={`Tutor: ${petModal.tutorName}`}
      >
        <form onSubmit={submitPet} className="space-y-3.5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-semibold text-[#3E4C59]">Nome do pet *</label>
              <input
                required
                value={petForm.nome}
                onChange={(e) => setPetForm({ ...petForm, nome: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-[#D8D2C7] text-sm"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-semibold text-[#3E4C59]">Espécie *</label>
              <select
                value={petForm.especie}
                onChange={(e) => setPetForm({ ...petForm, especie: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-[#D8D2C7] text-sm bg-white"
              >
                <option value="Cão">Cão</option>
                <option value="Gato">Gato</option>
                <option value="Ave">Ave</option>
                <option value="Silvestre">Silvestre / Outro</option>
              </select>
            </div>
            <div className="space-y-1">
              <label className="text-xs font-semibold text-[#3E4C59]">Raça</label>
              <input
                placeholder="Ex.: SRD, Poodle"
                value={petForm.raca}
                onChange={(e) => setPetForm({ ...petForm, raca: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-[#D8D2C7] text-sm"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-[#3E4C59]">Idade (anos)</label>
                <input
                  type="number"
                  step="0.1"
                  min="0"
                  value={petForm.idade_anos}
                  onChange={(e) => setPetForm({ ...petForm, idade_anos: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-[#D8D2C7] text-sm"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-[#3E4C59]">Peso (kg)</label>
                <input
                  type="number"
                  step="0.1"
                  min="0"
                  value={petForm.peso_kg}
                  onChange={(e) => setPetForm({ ...petForm, peso_kg: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-[#D8D2C7] text-sm"
                />
              </div>
            </div>
          </div>
          <div className="space-y-1">
            <label className="text-xs font-semibold text-[#3E4C59]">Alergias ou restrições conhecidas</label>
            <input
              placeholder="Ex.: Alergia a dipirona"
              value={petForm.alergias}
              onChange={(e) => setPetForm({ ...petForm, alergias: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-[#D8D2C7] text-sm"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setPetModal({ open: false, editingId: null, tutorName: '' })}
              className="px-4 py-2 rounded-lg border border-[#E4DFD5] text-sm text-[#52606D]"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-lg bg-[#0F4C5C] hover:bg-[#0A3743] text-white text-sm font-semibold"
            >
              Salvar pet
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
