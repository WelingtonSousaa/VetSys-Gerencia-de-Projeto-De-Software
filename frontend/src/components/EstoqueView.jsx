import React, { useEffect, useState } from 'react';
import { ArrowDownCircle, ArrowUpCircle, Package, Plus } from 'lucide-react';
import { api } from '../api';

const BADGE_MAP = {
  VENCIDO: 'bg-rose-100 text-rose-800 border-rose-200',
  VENCIMENTO_PROXIMO: 'bg-amber-100 text-amber-800 border-amber-200',
  ESTOQUE_BAIXO: 'bg-orange-100 text-orange-800 border-orange-200',
};

export default function EstoqueView({ onDataChanged }) {
  const [data, setData] = useState({ itens: [], resumo: {} });
  const [filter, setFilter] = useState('todos');
  const [feedback, setFeedback] = useState({ type: '', text: '' });
  const [form, setForm] = useState({
    nome: '',
    categoria: 'Medicamento',
    lote: '',
    quantidade: 10,
    estoque_minimo: 5,
    unidade: 'cx',
    data_validade: '',
  });

  const load = () => {
    api
      .estoque()
      .then(setData)
      .catch((e) => setFeedback({ type: 'error', text: e.message }));
  };

  useEffect(() => {
    load();
  }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await api.createEstoque({
        ...form,
        quantidade: Number(form.quantidade),
        estoque_minimo: Number(form.estoque_minimo),
      });
      setForm({ nome: '', categoria: 'Medicamento', lote: '', quantidade: 10, estoque_minimo: 5, unidade: 'cx', data_validade: '' });
      setFeedback({ type: 'success', text: 'Item cadastrado no estoque!' });
      load();
      onDataChanged?.();
    } catch (err) {
      setFeedback({ type: 'error', text: err.message });
    }
  };

  const handleMove = async (item, tipo) => {
    try {
      await api.movimentarEstoque(item.id, {
        tipo,
        quantidade: 1,
        motivo: tipo === 'entrada' ? 'Reposição rápida' : 'Uso em atendimento clínico',
      });
      setFeedback({ type: 'success', text: `${tipo === 'entrada' ? 'Entrada' : 'Saída'} registrada para ${item.nome}.` });
      load();
      onDataChanged?.();
    } catch (err) {
      setFeedback({ type: 'error', text: err.message });
    }
  };

  const filteredItems = data.itens.filter((item) => {
    if (filter === 'alertas') return item.alertas.length > 0;
    if (filter === 'criticos') return item.severidade === 'critico';
    return true;
  });

  return (
    <div className="space-y-6">
      <div>
        <span className="text-xs font-semibold text-amber-700 bg-amber-100 px-2.5 py-1 rounded-full">
          US04 · EAP 1.5 · Meta Business Case: ~0% Desperdício
        </span>
        <h2 className="text-2xl font-bold text-slate-900 mt-2">Gestão de Estoque e Alertas de Validade</h2>
        <p className="text-sm text-slate-600">
          Controle por lote, alertas automáticos para itens vencidos ou vencendo em ≤ 30 dias e reposição preventiva.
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

      {/* Formulário de Novo Insumo */}
      <form onSubmit={handleCreate} className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-3">
        <h3 className="font-bold text-slate-900 flex items-center gap-2">
          <Package className="w-4 h-4 text-amber-600" /> Cadastrar Medicamento / Insumo
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-7 gap-3">
          <input
            required
            placeholder="Nome do item *"
            value={form.nome}
            onChange={(e) => setForm({ ...form, nome: e.target.value })}
            className="lg:col-span-2 px-3 py-2 rounded-xl border border-slate-300 text-sm"
          />
          <input
            required
            placeholder="Lote *"
            value={form.lote}
            onChange={(e) => setForm({ ...form, lote: e.target.value })}
            className="px-3 py-2 rounded-xl border border-slate-300 text-sm"
          />
          <input
            required
            type="number"
            min="0"
            placeholder="Qtd *"
            value={form.quantidade}
            onChange={(e) => setForm({ ...form, quantidade: e.target.value })}
            className="px-3 py-2 rounded-xl border border-slate-300 text-sm"
          />
          <input
            required
            type="number"
            min="0"
            placeholder="Mínimo"
            value={form.estoque_minimo}
            onChange={(e) => setForm({ ...form, estoque_minimo: e.target.value })}
            className="px-3 py-2 rounded-xl border border-slate-300 text-sm"
          />
          <input
            required
            type="date"
            value={form.data_validade}
            onChange={(e) => setForm({ ...form, data_validade: e.target.value })}
            className="px-3 py-2 rounded-xl border border-slate-300 text-sm"
          />
          <button
            type="submit"
            className="px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-sm font-semibold inline-flex items-center justify-center gap-1.5"
          >
            <Plus className="w-4 h-4" /> Adicionar
          </button>
        </div>
      </form>

      {/* Filtros + Tabela */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="p-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
          <div className="flex gap-2">
            {[
              { id: 'todos', label: `Todos (${data.resumo.total_itens || 0})` },
              { id: 'alertas', label: 'Somente com Alertas' },
              { id: 'criticos', label: `Críticos (${data.resumo.vencidos || 0} vencidos)` },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${
                  filter === tab.id ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500 border-b border-slate-200">
              <tr>
                <th className="px-4 py-3">Item / Lote</th>
                <th className="px-4 py-3">Saldo / Mín.</th>
                <th className="px-4 py-3">Validade</th>
                <th className="px-4 py-3">Alertas Automáticos</th>
                <th className="px-4 py-3 text-right">Movimentação</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredItems.map((item) => (
                <tr key={item.id} className="hover:bg-slate-50/80">
                  <td className="px-4 py-3">
                    <p className="font-semibold text-slate-900">{item.nome}</p>
                    <p className="text-xs text-slate-500">
                      {item.categoria} · {item.lote}
                    </p>
                  </td>
                  <td className="px-4 py-3 font-medium">
                    {item.quantidade} {item.unidade}{' '}
                    <span className="text-xs text-slate-400">(mín. {item.estoque_minimo})</span>
                  </td>
                  <td className="px-4 py-3 text-xs">
                    <span className="font-semibold text-slate-800">{item.data_validade}</span>
                    <span className="block text-slate-500">
                      {item.dias_para_vencer < 0
                        ? `Vencido há ${Math.abs(item.dias_para_vencer)} dia(s)`
                        : `Vence em ${item.dias_para_vencer} dia(s)`}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap gap-1.5">
                      {item.alertas.length === 0 ? (
                        <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                          OK
                        </span>
                      ) : (
                        item.alertas.map((a) => (
                          <span
                            key={a}
                            className={`text-[11px] font-semibold px-2 py-0.5 rounded-full border ${BADGE_MAP[a]}`}
                          >
                            {a.replace('_', ' ')}
                          </span>
                        ))
                      )}
                    </div>
                  </td>
                  <td className="px-4 py-3 text-right whitespace-nowrap space-x-1.5">
                    <button
                      type="button"
                      onClick={() => handleMove(item, 'entrada')}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 hover:bg-emerald-100 text-xs font-semibold"
                    >
                      <ArrowUpCircle className="w-3.5 h-3.5" /> +1
                    </button>
                    <button
                      type="button"
                      onClick={() => handleMove(item, 'saida')}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-50 text-rose-700 hover:bg-rose-100 text-xs font-semibold"
                    >
                      <ArrowDownCircle className="w-3.5 h-3.5" /> -1
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
