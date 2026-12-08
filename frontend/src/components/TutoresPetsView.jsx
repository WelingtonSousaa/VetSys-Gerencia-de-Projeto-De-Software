import React, { useEffect, useState } from 'react';
import { PawPrint, Plus, Search, ShieldCheck, ShieldOff, UserPlus } from 'lucide-react';
import { api } from '../api';

export default function TutoresPetsView({ onDataChanged }) {
  const [tutores, setTutores] = useState([]);
  const [search, setSearch] = useState('');
  const [feedback, setFeedback] = useState({ type: '', text: '' });

  const [tutorForm, setTutorForm] = useState({
    nome: '',
    telefone: '',
    email: '',
    cpf: '',
    consentimento_lgpd: true,
  });

  const [petForm, setPetForm] = useState({
    tutor_id: '',
    nome: '',
    especie: 'Cão',
    raca: '',
    idade_anos: '',
    peso_kg: '',
    alergias: '',
  });

  const load = (q = search) => {
    api
      .tutores(q)
      .then((res) => {
        setTutores(res);
        if (!petForm.tutor_id && res.length > 0) {
          setPetForm((f) => ({ ...f, tutor_id: String(res[0].id) }));
        }
      })
      .catch((e) => setFeedback({ type: 'error', text: e.message }));
  };

  useEffect(() => {
    const t = setTimeout(() => load(search), 150);
    return () => clearTimeout(t);
  }, [search]);

  const submitTutor = async (e) => {
    e.preventDefault();
    try {
      const created = await api.createTutor(tutorForm);
      setTutorForm({ nome: '', telefone: '', email: '', cpf: '', consentimento_lgpd: true });
      setPetForm((f) => ({ ...f, tutor_id: String(created.id) }));
      setFeedback({ type: 'success', text: `Tutor '${created.nome}' cadastrado com sucesso!` });
      load();
      onDataChanged?.();
    } catch (err) {
      setFeedback({ type: 'error', text: err.message });
    }
  };

  const submitPet = async (e) => {
    e.preventDefault();
    try {
      const created = await api.createPet({
        ...petForm,
        tutor_id: Number(petForm.tutor_id),
        idade_anos: Number(petForm.idade_anos || 0),
        peso_kg: Number(petForm.peso_kg || 0),
      });
      setPetForm((f) => ({ ...f, nome: '', raca: '', idade_anos: '', peso_kg: '', alergias: '' }));
      setFeedback({ type: 'success', text: `Pet '${created.nome}' vinculado com sucesso!` });
      load();
      onDataChanged?.();
    } catch (err) {
      setFeedback({ type: 'error', text: err.message });
    }
  };

  const toggleLgpd = async (tutor) => {
    try {
      await api.updateTutor(tutor.id, { consentimento_lgpd: !tutor.consentimento_lgpd });
      load();
      onDataChanged?.();
    } catch (err) {
      setFeedback({ type: 'error', text: err.message });
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <span className="text-xs font-semibold text-sky-700 bg-sky-100 px-2.5 py-1 rounded-full">
          US01 · RF01 · Relação 1:N & LGPD
        </span>
        <h2 className="text-2xl font-bold text-slate-900 mt-2">Cadastro de Tutores e Pacientes (Pets)</h2>
        <p className="text-sm text-slate-600">
          Vincule múltiplos pets a um único tutor, gerencie consentimento LGPD e pesquise em tempo real.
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

      {/* Formulários lado a lado */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <form onSubmit={submitTutor} className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-3">
          <h3 className="font-bold text-slate-900 flex items-center gap-2">
            <UserPlus className="w-4 h-4 text-emerald-600" /> Novo Tutor
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              required
              placeholder="Nome completo *"
              value={tutorForm.nome}
              onChange={(e) => setTutorForm({ ...tutorForm, nome: e.target.value })}
              className="px-3 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
            <input
              required
              placeholder="WhatsApp / Telefone *"
              value={tutorForm.telefone}
              onChange={(e) => setTutorForm({ ...tutorForm, telefone: e.target.value })}
              className="px-3 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
            <input
              required
              type="email"
              placeholder="E-mail *"
              value={tutorForm.email}
              onChange={(e) => setTutorForm({ ...tutorForm, email: e.target.value })}
              className="px-3 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
            <input
              placeholder="CPF (mascarado sob LGPD)"
              value={tutorForm.cpf}
              onChange={(e) => setTutorForm({ ...tutorForm, cpf: e.target.value })}
              className="px-3 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>
          <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer pt-1">
            <input
              type="checkbox"
              checked={tutorForm.consentimento_lgpd}
              onChange={(e) => setTutorForm({ ...tutorForm, consentimento_lgpd: e.target.checked })}
              className="rounded text-emerald-600 focus:ring-emerald-500"
            />
            Tutor autoriza contato e lembretes de vacinas/consultas (Consentimento LGPD)
          </label>
          <button
            type="submit"
            className="w-full sm:w-auto px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold inline-flex items-center justify-center gap-2"
          >
            <Plus className="w-4 h-4" /> Salvar Tutor
          </button>
        </form>

        <form onSubmit={submitPet} className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-3">
          <h3 className="font-bold text-slate-900 flex items-center gap-2">
            <PawPrint className="w-4 h-4 text-sky-600" /> Vincular Novo Pet (1:N)
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <select
              required
              value={petForm.tutor_id}
              onChange={(e) => setPetForm({ ...petForm, tutor_id: e.target.value })}
              className="sm:col-span-2 px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-sky-500"
            >
              <option value="">Selecione o Tutor *</option>
              {tutores.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.nome} ({t.telefone})
                </option>
              ))}
            </select>
            <input
              required
              placeholder="Nome do Pet *"
              value={petForm.nome}
              onChange={(e) => setPetForm({ ...petForm, nome: e.target.value })}
              className="px-3 py-2 rounded-xl border border-slate-300 text-sm"
            />
            <select
              value={petForm.especie}
              onChange={(e) => setPetForm({ ...petForm, especie: e.target.value })}
              className="px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
            >
              <option value="Cão">Cão</option>
              <option value="Gato">Gato</option>
              <option value="Ave">Ave</option>
              <option value="Silvestre">Silvestre / Outro</option>
            </select>
            <input
              placeholder="Raça (ex.: SRD, Poodle)"
              value={petForm.raca}
              onChange={(e) => setPetForm({ ...petForm, raca: e.target.value })}
              className="px-3 py-2 rounded-xl border border-slate-300 text-sm"
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                type="number"
                step="0.1"
                min="0"
                placeholder="Idade (anos)"
                value={petForm.idade_anos}
                onChange={(e) => setPetForm({ ...petForm, idade_anos: e.target.value })}
                className="px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
              <input
                type="number"
                step="0.1"
                min="0"
                placeholder="Peso (kg)"
                value={petForm.peso_kg}
                onChange={(e) => setPetForm({ ...petForm, peso_kg: e.target.value })}
                className="px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <input
              placeholder="Alergias conhecidas"
              value={petForm.alergias}
              onChange={(e) => setPetForm({ ...petForm, alergias: e.target.value })}
              className="sm:col-span-2 px-3 py-2 rounded-xl border border-slate-300 text-sm"
            />
          </div>
          <button
            type="submit"
            className="w-full sm:w-auto px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-sm font-semibold inline-flex items-center justify-center gap-2"
          >
            <Plus className="w-4 h-4" /> Vincular Pet
          </button>
        </form>
      </div>

      {/* Busca e Listagem */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar em tempo real por nome do tutor, telefone, e-mail ou nome do pet..."
            className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {tutores.map((tutor) => (
            <div key={tutor.id} className="p-4 rounded-xl border border-slate-200 bg-slate-50/70 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h4 className="font-bold text-slate-900">{tutor.nome}</h4>
                  <p className="text-xs text-slate-600">
                    {tutor.telefone} · {tutor.email}
                  </p>
                  {tutor.cpf_mascarado && (
                    <p className="text-[11px] text-slate-500">CPF (LGPD): {tutor.cpf_mascarado}</p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => toggleLgpd(tutor)}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold ${
                    tutor.consentimento_lgpd
                      ? 'bg-emerald-100 text-emerald-800'
                      : 'bg-rose-100 text-rose-800'
                  }`}
                  title="Alternar consentimento LGPD"
                >
                  {tutor.consentimento_lgpd ? (
                    <>
                      <ShieldCheck className="w-3.5 h-3.5" /> LGPD OK
                    </>
                  ) : (
                    <>
                      <ShieldOff className="w-3.5 h-3.5" /> Sem LGPD
                    </>
                  )}
                </button>
              </div>

              <div className="flex flex-wrap gap-2">
                {tutor.pets.length === 0 ? (
                  <span className="text-xs text-slate-400 italic">Nenhum pet vinculado ainda</span>
                ) : (
                  tutor.pets.map((pet) => (
                    <span
                      key={pet.id}
                      className="inline-flex items-center gap-1.5 text-xs bg-white border border-slate-200 px-2.5 py-1 rounded-lg text-slate-700"
                    >
                      <PawPrint className="w-3.5 h-3.5 text-emerald-600" />
                      <strong>{pet.nome}</strong> · {pet.especie} ({pet.raca}) · {pet.peso_kg}kg
                    </span>
                  ))
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
