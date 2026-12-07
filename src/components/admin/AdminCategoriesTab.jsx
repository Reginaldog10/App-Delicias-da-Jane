import React, { useState } from 'react';
import { Plus, Edit3, Trash2, ArrowUp, ArrowDown, X, Loader2 } from 'lucide-react';
import { isSim, parseNumber } from '../../utils/format';
import CategoryIcon, { ChupChupIcon } from '../CategoryIcon';

const SWEET_EMOJIS = [
  '🍰', '🧁', '🍫', '🥧', '🍨', '🍪', '🍩', '🍓', '🍮', '🎂', '🍬', '🍯', '🥐', '🧇', '🍧', '🎁',
];

export default function AdminCategoriesTab({
  categorias = [],
  onSaveCategory,
  onDeleteCategory,
}) {
  const [editing, setEditing] = useState(null);
  const [saving, setSaving] = useState(false);

  const sorted = [...categorias].sort(
    (a, b) => parseNumber(a.Ordem, 99) - parseNumber(b.Ordem, 99)
  );

  const openNew = () => {
    setEditing({
      ID_Categoria: '',
      Nome: '',
      Icone: '🍰',
      Ordem: sorted.length + 1,
      Ativa: 'SIM',
    });
  };

  const openEdit = (cat) => {
    setEditing({
      ID_Categoria: cat.ID_Categoria || '',
      Nome: cat.Nome || '',
      Icone: cat.Icone || '🍰',
      Ordem: parseNumber(cat.Ordem, 1),
      Ativa: isSim(cat.Ativa) ? 'SIM' : 'NÃO',
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!editing.Nome.trim()) return;
    setSaving(true);
    try {
      await onSaveCategory({
        ...editing,
        Ordem: parseNumber(editing.Ordem, 1),
      });
      setEditing(null);
    } finally {
      setSaving(false);
    }
  };

  const handleMove = async (cat, delta) => {
    const newOrdem = Math.max(1, parseNumber(cat.Ordem, 1) + delta);
    await onSaveCategory({
      ...cat,
      Ordem: newOrdem,
      Ativa: isSim(cat.Ativa) ? 'SIM' : 'NÃO',
    });
  };

  const handleToggleAtiva = async (cat) => {
    await onSaveCategory({
      ...cat,
      Ativa: isSim(cat.Ativa) ? 'NÃO' : 'SIM',
    });
  };

  const handleDelete = async (cat) => {
    if (!window.confirm(`Excluir a categoria "${cat.Nome}"?`)) return;
    await onDeleteCategory(cat.ID_Categoria);
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-base font-extrabold text-[#4A2518]">
            Categorias do Cardápio
          </h3>
          <p className="text-xs text-[#8C6E63]">
            Organize a ordem e os ícones que aparecem no carrossel da loja
          </p>
        </div>
        <button
          type="button"
          onClick={openNew}
          className="inline-flex items-center gap-2 rounded-2xl bg-[#D66D69] hover:bg-[#c25b57] text-white text-xs sm:text-sm font-bold px-4 py-2.5 shadow-sm transition"
        >
          <Plus className="w-4 h-4" />
          Nova Categoria
        </button>
      </div>

      <div className="space-y-2.5">
        {sorted.map((cat, idx) => {
          const ativa = isSim(cat.Ativa);
          return (
            <div
              key={cat.ID_Categoria}
              className={`rounded-2xl bg-white border border-[#F3DFDD] p-3.5 shadow-soft flex items-center justify-between gap-3 ${
                !ativa ? 'opacity-60' : ''
              }`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#FDF4F3] text-[#4A2518] shrink-0">
                  <CategoryIcon icon={cat.Icone} className="w-6 h-6 text-[#4A2518]" />
                </div>
                <div className="min-w-0">
                  <h4 className="text-sm font-bold text-[#4A2518] truncate">
                    {cat.Nome}
                  </h4>
                  <p className="text-[11px] text-[#8C6E63]">
                    Ordem: {cat.Ordem} • {ativa ? 'Ativa' : 'Oculta'}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  disabled={idx === 0}
                  onClick={() => handleMove(cat, -1)}
                  className="p-2 rounded-xl bg-[#FAF7F5] hover:bg-[#FDF4F3] text-[#4A2518] disabled:opacity-30"
                  aria-label="Mover para cima"
                >
                  <ArrowUp className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  disabled={idx === sorted.length - 1}
                  onClick={() => handleMove(cat, 1)}
                  className="p-2 rounded-xl bg-[#FAF7F5] hover:bg-[#FDF4F3] text-[#4A2518] disabled:opacity-30"
                  aria-label="Mover para baixo"
                >
                  <ArrowDown className="w-3.5 h-3.5" />
                </button>

                <button
                  type="button"
                  onClick={() => handleToggleAtiva(cat)}
                  className={`relative inline-flex h-6 w-10 items-center rounded-full transition mx-1 ${
                    ativa ? 'bg-emerald-500' : 'bg-[#D9CCC7]'
                  }`}
                  aria-label="Alternar categoria ativa"
                >
                  <span
                    className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition ${
                      ativa ? 'translate-x-5' : 'translate-x-1'
                    }`}
                  />
                </button>

                <button
                  type="button"
                  onClick={() => openEdit(cat)}
                  className="p-2 rounded-xl bg-[#FAF7F5] hover:bg-[#FDF4F3] text-[#4A2518]"
                  aria-label="Editar categoria"
                >
                  <Edit3 className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(cat)}
                  className="p-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-600"
                  aria-label="Excluir categoria"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Modal Criar/Editar Categoria */}
      {editing && (
        <div
          className="fixed inset-0 z-[110] flex items-end sm:items-center justify-center bg-[#4A2518]/50 backdrop-blur-xs p-0 sm:p-4"
          onClick={() => setEditing(null)}
        >
          <div
            className="w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl bg-white shadow-float overflow-hidden animate-slide-up sm:animate-scale-in"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-5 py-4 border-b border-[#F3DFDD] bg-[#FDF4F3]">
              <h3 className="font-display text-lg font-bold text-[#4A2518]">
                {editing.ID_Categoria ? 'Editar Categoria' : 'Nova Categoria'}
              </h3>
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="p-1.5 rounded-full hover:bg-white text-[#4A2518]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-5 space-y-4">
              <div>
                <label className="block text-xs font-bold text-[#4A2518] mb-1">
                  Nome da Categoria *
                </label>
                <input
                  type="text"
                  required
                  value={editing.Nome}
                  onChange={(e) =>
                    setEditing({ ...editing, Nome: e.target.value })
                  }
                  placeholder="Ex: Bolos no Pote"
                  className="w-full rounded-xl bg-[#FAF7F5] border border-[#F3DFDD] px-3.5 py-2.5 text-sm text-[#4A2518] focus:bg-white focus:outline-none focus:border-[#E08A87]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#4A2518] mb-1.5">
                  Ícone / Emoji
                </label>

                {/* Ícone Personalizado Chup-Chup Gourmet */}
                <button
                  type="button"
                  onClick={() => setEditing({ ...editing, Icone: 'chup-chup' })}
                  className={`mb-2 w-full flex items-center justify-between rounded-xl border px-3.5 py-2.5 text-xs font-bold transition ${
                    editing.Icone === 'chup-chup'
                      ? 'bg-[#FDF4F3] border-[#E08A87] text-[#4A2518] ring-2 ring-[#E08A87]/25'
                      : 'bg-[#FAF7F5] border-[#F3DFDD] text-[#4A2518] hover:border-[#E08A87]'
                  }`}
                >
                  <span className="inline-flex items-center gap-2.5">
                    <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-white border border-[#F3DFDD] text-[#4A2518]">
                      <ChupChupIcon className="w-5 h-5" />
                    </span>
                    Chup-Chup Gourmet (Ícone Artesanal)
                  </span>
                  {editing.Icone === 'chup-chup' && (
                    <span className="rounded-full bg-[#E08A87] px-2 py-0.5 text-[10px] font-extrabold text-white">
                      Selecionado
                    </span>
                  )}
                </button>

                <div className="grid grid-cols-8 gap-1.5">
                  {SWEET_EMOJIS.map((em) => (
                    <button
                      key={em}
                      type="button"
                      onClick={() => setEditing({ ...editing, Icone: em })}
                      className={`h-10 rounded-xl text-xl flex items-center justify-center border transition ${
                        editing.Icone === em
                          ? 'bg-[#FDF4F3] border-[#E08A87] scale-105'
                          : 'bg-[#FAF7F5] border-transparent hover:border-[#F3DFDD]'
                      }`}
                    >
                      {em}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-[#4A2518] mb-1">
                    Ordem
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={editing.Ordem}
                    onChange={(e) =>
                      setEditing({ ...editing, Ordem: e.target.value })
                    }
                    className="w-full rounded-xl bg-[#FAF7F5] border border-[#F3DFDD] px-3.5 py-2.5 text-sm text-[#4A2518] focus:bg-white focus:outline-none focus:border-[#E08A87]"
                  />
                </div>

                <label className="flex items-center justify-between rounded-xl bg-[#FAF7F5] border border-[#F3DFDD] px-3.5 py-2.5 mt-5 cursor-pointer">
                  <span className="text-xs font-bold text-[#4A2518]">Ativa</span>
                  <input
                    type="checkbox"
                    checked={editing.Ativa === 'SIM'}
                    onChange={(e) =>
                      setEditing({
                        ...editing,
                        Ativa: e.target.checked ? 'SIM' : 'NÃO',
                      })
                    }
                    className="h-4 w-4 accent-[#D66D69]"
                  />
                </label>
              </div>

              <div className="flex gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setEditing(null)}
                  className="flex-1 rounded-2xl bg-[#FAF7F5] text-[#4A2518] font-bold py-3 text-sm"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="flex-1 inline-flex items-center justify-center gap-2 rounded-2xl bg-[#D66D69] hover:bg-[#c25b57] text-white font-bold py-3 text-sm"
                >
                  {saving && <Loader2 className="w-4 h-4 animate-spin" />}
                  Salvar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
