import React, { useEffect, useState } from 'react';
import { ArrowDownCircle, ArrowUpCircle, History, Plus } from 'lucide-react';
import { api } from '../api';
import Modal from './Modal';

const BADGE_MAP = {
  VENCIDO: { label: 'Vencido', cls: 'bg-[#FCEAEA] text-[#9B2C2C]' },
  VENCIMENTO_PROXIMO: { label: 'Vence em breve', cls: 'bg-[#FBF0E9] text-[#A9572A]' },
  ESTOQUE_BAIXO: { label: 'Estoque baixo', cls: 'bg-[#FEF3C7] text-[#92400E]' },
};

const EMPTY_ITEM = {
  nome: '',
  categoria: 'Medicamento',
  lote: '',
  quantidade: 10,
  estoque_minimo: 5,
  unidade: 'cx',
  data_validade: '',
};

export default function EstoqueView({ onDataChanged, onToast }) {
  const [data, setData] = useState({ itens: [], resumo: {} });
  const [filter, setFilter] = useState('todos');
  const [createOpen, setCreateOpen] = useState(false);
  const [form, setForm] = useState(EMPTY_ITEM);

  const [historyItem, setHistoryItem] = useState(null);
  const [movimentacoes, setMovimentacoes] = useState([]);

  const load = () => {
    api
      .estoque()
      .then(setData)
      .catch((e) => onToast?.(e.message, 'error'));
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
      setForm(EMPTY_ITEM);
      setCreateOpen(false);
      onToast?.('Item adicionado à farmácia.', 'success');
      load();
      onDataChanged?.();
    } catch (err) {
      onToast?.(err.message, 'error');
    }
  };

  const handleMove = async (item, tipo) => {
    try {
      await api.movimentarEstoque(item.id, {
        tipo,
        quantidade: 1,
        motivo: tipo === 'entrada' ? 'Reposição de estoque' : 'Uso em atendimento clínico',
      });
      onToast?.(
        `${tipo === 'entrada' ? 'Entrada (+1)' : 'Saída (-1)'} registrada para ${item.nome}.`,
        'success'
      );
      load();
      onDataChanged?.();
    } catch (err) {
      onToast?.(err.message, 'error');
    }
  };

  const openHistory = async (item) => {
    setHistoryItem(item);
    try {
      const list = await api.estoqueMovimentacoes(item.id);
      setMovimentacoes(list);
    } catch (err) {
      setMovimentacoes([]);
      onToast?.(err.message, 'error');
    }
  };

  const filteredItems = data.itens.filter((item) => {
    if (filter === 'alertas') return item.alertas.length > 0;
    if (filter === 'criticos') return item.severidade === 'critico';
    return true;
  });

  return (
    <div className="space-y-5">
      {/* Barra superior */}
      <div className="bg-white p-4 rounded-xl border border-[#E4DFD5] flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {[
            { id: 'todos', label: `Todos (${data.resumo.total_itens || 0})` },
            { id: 'alertas', label: 'Com alertas' },
            { id: 'criticos', label: `Vencidos / Críticos (${data.resumo.vencidos || 0})` },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                filter === tab.id
                  ? 'bg-[#0F4C5C] text-white'
                  : 'bg-[#FAF8F4] text-[#52606D] border border-[#E4DFD5] hover:bg-[#EFECE6]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => setCreateOpen(true)}
          className="px-4 py-2 rounded-lg bg-[#0F4C5C] hover:bg-[#0A3743] text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5"
        >
          <Plus className="w-4 h-4" /> Cadastrar item
        </button>
      </div>

      {/* Tabela FEFO */}
      <div className="bg-white rounded-xl border border-[#E4DFD5] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-[#FAF8F4] text-[11px] uppercase tracking-wider text-[#7B8794] border-b border-[#EFECE6]">
              <tr>
                <th className="px-5 py-3">Medicamento / Lote</th>
                <th className="px-5 py-3">Saldo</th>
                <th className="px-5 py-3">Validade</th>
                <th className="px-5 py-3">Situação</th>
                <th className="px-5 py-3 text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EFECE6]">
              {filteredItems.map((item) => (
                <tr key={item.id} className="hover:bg-[#FAF8F4]/70">
                  <td className="px-5 py-3.5">
                    <p className="font-semibold text-[#1F2933]">{item.nome}</p>
                    <p className="text-xs text-[#616E7C]">
                      {item.categoria} · Lote {item.lote}
                    </p>
                  </td>
                  <td className="px-5 py-3.5 tabular-nums">
                    <span className="font-semibold text-[#1F2933]">
                      {item.quantidade} {item.unidade}
                    </span>
                    <span className="block text-[11px] text-[#7B8794]">
                      Mínimo: {item.estoque_minimo}
                    </span>
                  </td>
                  <td className="px-5 py-3.5 text-xs tabular-nums">
                    <span className="font-semibold text-[#1F2933]">{item.data_validade}</span>
                    <span className="block text-[#616E7C]">
                      {item.dias_para_vencer < 0
                        ? `Vencido há ${Math.abs(item.dias_para_vencer)}d`
                        : `Em ${item.dias_para_vencer} dia(s)`}
                    </span>
                  </td>
                  <td className="px-5 py-3.5">
                    <div className="flex flex-wrap gap-1">
                      {item.alertas.length === 0 ? (
                        <span className="text-[11px] font-semibold px-2 py-0.5 rounded bg-[#E7F3EC] text-[#2D6A4F]">
                          Regular
                        </span>
                      ) : (
                        item.alertas.map((a) => {
                          const info = BADGE_MAP[a] || { label: a, cls: 'bg-[#EFECE6] text-[#3E4C59]' };
                          return (
                            <span
                              key={a}
                              className={`text-[11px] font-semibold px-2 py-0.5 rounded ${info.cls}`}
                            >
                              {info.label}
                            </span>
                          );
                        })
                      )}
                    </div>
                  </td>
                  <td className="px-5 py-3.5 text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleMove(item, 'entrada')}
                        className="px-2 py-1 rounded-md bg-[#E7F3EC] text-[#2D6A4F] hover:bg-[#d7ebdf] text-xs font-semibold inline-flex items-center gap-1"
                        title="Registrar entrada (+1)"
                      >
                        <ArrowUpCircle className="w-3.5 h-3.5" /> +1
                      </button>
                      <button
                        type="button"
                        onClick={() => handleMove(item, 'saida')}
                        className="px-2 py-1 rounded-md bg-[#FBF0E9] text-[#A9572A] hover:bg-[#f4dfd1] text-xs font-semibold inline-flex items-center gap-1"
                        title="Registrar saída (-1)"
                      >
                        <ArrowDownCircle className="w-3.5 h-3.5" /> -1
                      </button>
                      <button
                        type="button"
                        onClick={() => openHistory(item)}
                        className="p-1.5 rounded-md border border-[#E4DFD5] text-[#52606D] hover:bg-white"
                        title="Ver histórico de movimentações"
                      >
                        <History className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal: Cadastrar Item */}
      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Novo medicamento ou insumo"
        subtitle="Itens são ordenados automaticamente pela validade mais próxima."
      >
        <form onSubmit={handleCreate} className="space-y-3.5">
          <div className="space-y-1">
            <label className="text-xs font-semibold text-[#3E4C59]">Nome do produto *</label>
            <input
              required
              value={form.nome}
              onChange={(e) => setForm({ ...form, nome: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-[#D8D2C7] text-sm"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-semibold text-[#3E4C59]">Categoria</label>
              <select
                value={form.categoria}
                onChange={(e) => setForm({ ...form, categoria: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-[#D8D2C7] text-sm bg-white"
              >
                <option value="Medicamento">Medicamento</option>
                <option value="Vacina">Vacina</option>
                <option value="Antibiótico">Antibiótico</option>
                <option value="Anti-inflamatório">Anti-inflamatório</option>
                <option value="Insumo">Insumo clínico</option>
              </select>
            </div>
            <div className="space-y-1">
              <label className="text-xs font-semibold text-[#3E4C59]">Lote *</label>
              <input
                required
                placeholder="Ex.: LOTE-2026A"
                value={form.lote}
                onChange={(e) => setForm({ ...form, lote: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-[#D8D2C7] text-sm"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-semibold text-[#3E4C59]">Quantidade inicial *</label>
              <input
                required
                type="number"
                min="0"
                value={form.quantidade}
                onChange={(e) => setForm({ ...form, quantidade: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-[#D8D2C7] text-sm"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-semibold text-[#3E4C59]">Estoque mínimo</label>
              <input
                type="number"
                min="0"
                value={form.estoque_minimo}
                onChange={(e) => setForm({ ...form, estoque_minimo: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-[#D8D2C7] text-sm"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-semibold text-[#3E4C59]">Unidade</label>
              <input
                value={form.unidade}
                onChange={(e) => setForm({ ...form, unidade: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-[#D8D2C7] text-sm"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-semibold text-[#3E4C59]">Validade *</label>
              <input
                required
                type="date"
                value={form.data_validade}
                onChange={(e) => setForm({ ...form, data_validade: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-[#D8D2C7] text-sm"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setCreateOpen(false)}
              className="px-4 py-2 rounded-lg border border-[#E4DFD5] text-sm text-[#52606D]"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-lg bg-[#0F4C5C] text-white text-sm font-semibold"
            >
              Salvar item
            </button>
          </div>
        </form>
      </Modal>

      {/* Modal: Extrato de Movimentações */}
      <Modal
        open={Boolean(historyItem)}
        onClose={() => setHistoryItem(null)}
        title="Histórico de movimentações"
        subtitle={historyItem ? `${historyItem.nome} · Lote ${historyItem.lote}` : ''}
      >
        {movimentacoes.length === 0 ? (
          <p className="text-sm text-[#7B8794] py-4 text-center">
            Nenhuma entrada ou saída registrada após a carga inicial.
          </p>
        ) : (
          <div className="divide-y divide-[#EFECE6]">
            {movimentacoes.map((m) => (
              <div key={m.id} className="py-2.5 flex items-center justify-between text-xs">
                <div>
                  <p className="font-semibold text-[#1F2933]">{m.motivo || 'Movimentação manual'}</p>
                  <p className="text-[#7B8794]">{m.criado_em}</p>
                </div>
                <span
                  className={`font-bold px-2 py-0.5 rounded tabular-nums ${
                    m.tipo === 'entrada'
                      ? 'bg-[#E7F3EC] text-[#2D6A4F]'
                      : 'bg-[#FBF0E9] text-[#A9572A]'
                  }`}
                >
                  {m.tipo === 'entrada' ? `+${m.quantidade}` : `-${m.quantidade}`}
                </span>
              </div>
            ))}
          </div>
        )}
      </Modal>
    </div>
  );
}
