import React, { useEffect, useState } from 'react';
import {
  Plus,
  Search,
  Edit3,
  Trash2,
  X,
  Package,
  Loader2,
  Star,
  Image as ImageIcon,
} from 'lucide-react';
import { formatCurrency, isSim, parseNumber } from '../../utils/format';

const EMPTY_FORM = {
  ID_Produto: '',
  Nome: '',
  ID_Categoria: '',
  Descricao: '',
  Preco: '',
  Preco_Promocional: '',
  Foto_URL: '',
  Destaque: 'NÃO',
  Ativo: 'SIM',
  Controlar_Estoque: 'NÃO',
  Estoque_Atual: 0,
};

export default function AdminProductsTab({
  produtos = [],
  categorias = [],
  onToggleStatus,
  onSaveProduct,
  onDeleteProduct,
  productToEditId = null,
  onClearEditRequest,
}) {
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState('');
  const [editing, setEditing] = useState(null); // null ou objeto do form
  const [saving, setSaving] = useState(false);
  const [togglingId, setTogglingId] = useState(null);

  useEffect(() => {
    if (!productToEditId) return;
    const found = produtos.find(
      (p) => String(p.ID_Produto) === String(productToEditId)
    );
    if (found) {
      openEdit(found);
    }
    onClearEditRequest?.();
  }, [productToEditId, produtos, onClearEditRequest]);

  const filtered = produtos.filter((p) => {
    const matchCat = !catFilter || String(p.ID_Categoria) === String(catFilter);
    if (!matchCat) return false;
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      String(p.Nome || '').toLowerCase().includes(q) ||
      String(p.Categoria_Nome || '').toLowerCase().includes(q)
    );
  });

  const openNew = () => {
    setEditing({
      ...EMPTY_FORM,
      ID_Categoria: categorias[0]?.ID_Categoria || '',
    });
  };

  const openEdit = (prod) => {
    setEditing({
      ID_Produto: prod.ID_Produto || '',
      Nome: prod.Nome || '',
      ID_Categoria: prod.ID_Categoria || '',
      Descricao: prod.Descricao || '',
      Preco: prod.Preco ?? '',
      Preco_Promocional: prod.Preco_Promocional || '',
      Foto_URL: prod.Foto_URL || '',
      Destaque: isSim(prod.Destaque) ? 'SIM' : 'NÃO',
      Ativo: isSim(prod.Ativo) ? 'SIM' : 'NÃO',
      Controlar_Estoque: isSim(prod.Controlar_Estoque) ? 'SIM' : 'NÃO',
      Estoque_Atual: parseNumber(prod.Estoque_Atual, 0),
    });
  };

  const handleToggle = async (prod) => {
    setTogglingId(prod.ID_Produto);
    try {
      const novoAtivo = isSim(prod.Ativo) ? 'NÃO' : 'SIM';
      await onToggleStatus(prod.ID_Produto, novoAtivo);
    } finally {
      setTogglingId(null);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!editing.Nome.trim()) return;
    setSaving(true);
    try {
      const catObj = categorias.find(
        (c) => String(c.ID_Categoria) === String(editing.ID_Categoria)
      );
      await onSaveProduct({
        ...editing,
        Categoria_Nome: catObj?.Nome || '',
        Preco: parseNumber(editing.Preco, 0),
        Preco_Promocional: editing.Preco_Promocional
          ? parseNumber(editing.Preco_Promocional, 0)
          : 0,
        Estoque_Atual:
          editing.Controlar_Estoque === 'SIM'
            ? parseNumber(editing.Estoque_Atual, 0)
            : 0,
      });
      setEditing(null);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (prod) => {
    const ok = window.confirm(
      `Tem certeza que deseja excluir o produto "${prod.Nome}"?`
    );
    if (!ok) return;
    await onDeleteProduct(prod.ID_Produto);
  };

  return (
    <div className="space-y-4">
      {/* Barra de controles */}
      <div className="flex flex-col sm:flex-row gap-2.5">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[#8C6E63] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar produto..."
            className="w-full rounded-2xl bg-white border border-[#F3DFDD] pl-10 pr-3 py-2.5 text-sm text-[#4A2518] focus:outline-none focus:border-[#E08A87]"
          />
        </div>

        <select
          value={catFilter}
          onChange={(e) => setCatFilter(e.target.value)}
          className="rounded-2xl bg-white border border-[#F3DFDD] px-3.5 py-2.5 text-sm text-[#4A2518] focus:outline-none focus:border-[#E08A87]"
        >
          <option value="">Todas categorias</option>
          {categorias.map((c) => (
            <option key={c.ID_Categoria} value={c.ID_Categoria}>
              {c.Icone === 'chup-chup' ? '🍧' : c.Icone} {c.Nome}
            </option>
          ))}
        </select>

        <button
          type="button"
          onClick={openNew}
          className="inline-flex items-center justify-center gap-2 rounded-2xl bg-[#D66D69] hover:bg-[#c25b57] text-white text-sm font-bold px-4 py-2.5 shadow-sm transition shrink-0"
        >
          <Plus className="w-4 h-4" />
          Novo Produto
        </button>
      </div>

      {/* Lista de Produtos */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5">
        {filtered.map((prod) => {
          const ativo = isSim(prod.Ativo);
          const controlaEstoque = isSim(prod.Controlar_Estoque);
          const estoque = parseNumber(prod.Estoque_Atual, 0);
          const estoqueCritico = controlaEstoque && estoque <= 0;
          const estoqueBaixo = controlaEstoque && estoque > 0 && estoque <= 3;

          return (
            <div
              key={prod.ID_Produto}
              className={`rounded-3xl bg-white border border-[#F3DFDD] p-4 shadow-soft flex flex-col gap-3 transition ${
                !ativo ? 'opacity-65' : ''
              }`}
            >
              <div className="flex gap-3">
                <div className="h-16 w-16 rounded-2xl overflow-hidden bg-[#FDF4F3] shrink-0">
                  {prod.Foto_URL ? (
                    <img
                      src={prod.Foto_URL}
                      alt={prod.Nome}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="h-full w-full flex items-center justify-center text-2xl">
                      🍰
                    </div>
                  )}
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <h4 className="text-sm font-bold text-[#4A2518] line-clamp-1">
                      {prod.Nome}
                    </h4>
                    {isSim(prod.Destaque) && (
                      <Star className="w-4 h-4 text-amber-500 fill-amber-400 shrink-0" />
                    )}
                  </div>
                  <p className="text-[11px] text-[#8C6E63]">
                    {prod.Categoria_Nome || 'Sem categoria'}
                  </p>
                  <div className="mt-1 flex items-center gap-2 flex-wrap">
                    <span className="text-sm font-extrabold text-[#4A2518]">
                      {formatCurrency(prod.Preco_Promocional > 0 ? prod.Preco_Promocional : prod.Preco)}
                    </span>
                    {parseNumber(prod.Preco_Promocional) > 0 && (
                      <span className="text-[11px] text-[#8C6E63] line-through">
                        {formatCurrency(prod.Preco)}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Badges + Toggle */}
              <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#F3DFDD]/80">
                <div>
                  {controlaEstoque ? (
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold ${
                        estoqueCritico
                          ? 'bg-rose-100 text-rose-800'
                          : estoqueBaixo
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-emerald-50 text-emerald-700'
                      }`}
                    >
                      <Package className="w-3 h-3" />
                      {estoqueCritico ? 'Esgotado (0)' : `Estoque: ${estoque}`}
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#FAF7F5] px-2.5 py-1 text-[11px] font-semibold text-[#8C6E63]">
                      Estoque livre
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  {/* Switch Ativo */}
                  <button
                    type="button"
                    disabled={togglingId === prod.ID_Produto}
                    onClick={() => handleToggle(prod)}
                    aria-label="Alternar produto ativo"
                    className={`relative inline-flex h-6 w-11 items-center rounded-full transition ${
                      ativo ? 'bg-emerald-500' : 'bg-[#D9CCC7]'
                    }`}
                  >
                    <span
                      className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition ${
                        ativo ? 'translate-x-6' : 'translate-x-1'
                      }`}
                    />
                  </button>

                  <button
                    type="button"
                    onClick={() => openEdit(prod)}
                    className="p-2 rounded-xl bg-[#FAF7F5] hover:bg-[#FDF4F3] text-[#4A2518] transition"
                    aria-label="Editar produto"
                  >
                    <Edit3 className="w-4 h-4" />
                  </button>

                  <button
                    type="button"
                    onClick={() => handleDelete(prod)}
                    className="p-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-600 transition"
                    aria-label="Excluir produto"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Modal Cadastrar / Editar Produto */}
      {editing && (
        <div
          className="fixed inset-0 z-[110] flex items-end sm:items-center justify-center bg-[#4A2518]/50 backdrop-blur-xs p-0 sm:p-4"
          onClick={() => setEditing(null)}
        >
          <div
            className="w-full sm:max-w-xl rounded-t-3xl sm:rounded-3xl bg-white shadow-float max-h-[92vh] flex flex-col overflow-hidden animate-slide-up sm:animate-scale-in"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-5 py-4 border-b border-[#F3DFDD] bg-[#FDF4F3]">
              <h3 className="font-display text-lg font-bold text-[#4A2518]">
                {editing.ID_Produto ? 'Editar Produto' : 'Novo Produto'}
              </h3>
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="p-1.5 rounded-full hover:bg-white text-[#4A2518]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form
              onSubmit={handleSubmit}
              className="p-5 overflow-y-auto space-y-4 text-sm"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-[#4A2518] mb-1">
                    Nome do Produto *
                  </label>
                  <input
                    type="text"
                    required
                    value={editing.Nome}
                    onChange={(e) =>
                      setEditing({ ...editing, Nome: e.target.value })
                    }
                    placeholder="Ex: Bolo no Pote Ninho com Morango"
                    className="w-full rounded-xl bg-[#FAF7F5] border border-[#F3DFDD] px-3.5 py-2.5 text-sm text-[#4A2518] focus:bg-white focus:outline-none focus:border-[#E08A87]"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-[#4A2518] mb-1">
                    Categoria *
                  </label>
                  <select
                    required
                    value={editing.ID_Categoria}
                    onChange={(e) =>
                      setEditing({ ...editing, ID_Categoria: e.target.value })
                    }
                    className="w-full rounded-xl bg-[#FAF7F5] border border-[#F3DFDD] px-3.5 py-2.5 text-sm text-[#4A2518] focus:bg-white focus:outline-none focus:border-[#E08A87]"
                  >
                    <option value="">Selecione...</option>
                    {categorias.map((c) => (
                      <option key={c.ID_Categoria} value={c.ID_Categoria}>
                        {c.Icone === 'chup-chup' ? '🍧' : c.Icone} {c.Nome}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-[#4A2518] mb-1">
                    Descrição
                  </label>
                  <textarea
                    rows={2}
                    value={editing.Descricao}
                    onChange={(e) =>
                      setEditing({ ...editing, Descricao: e.target.value })
                    }
                    placeholder="Ingredientes, peso aproximado, detalhes..."
                    className="w-full rounded-xl bg-[#FAF7F5] border border-[#F3DFDD] px-3.5 py-2.5 text-sm text-[#4A2518] focus:bg-white focus:outline-none focus:border-[#E08A87] resize-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#4A2518] mb-1">
                    Preço (R$) *
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    required
                    value={editing.Preco}
                    onChange={(e) =>
                      setEditing({ ...editing, Preco: e.target.value })
                    }
                    placeholder="16.00"
                    className="w-full rounded-xl bg-[#FAF7F5] border border-[#F3DFDD] px-3.5 py-2.5 text-sm text-[#4A2518] focus:bg-white focus:outline-none focus:border-[#E08A87]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#4A2518] mb-1">
                    Preço Promocional (opcional)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={editing.Preco_Promocional}
                    onChange={(e) =>
                      setEditing({
                        ...editing,
                        Preco_Promocional: e.target.value,
                      })
                    }
                    placeholder="0.00"
                    className="w-full rounded-xl bg-[#FAF7F5] border border-[#F3DFDD] px-3.5 py-2.5 text-sm text-[#4A2518] focus:bg-white focus:outline-none focus:border-[#E08A87]"
                  />
                </div>

                {/* URL da Foto + Preview */}
                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-[#4A2518] mb-1">
                    URL da Foto
                  </label>
                  <div className="flex gap-3 items-center">
                    <input
                      type="url"
                      value={editing.Foto_URL}
                      onChange={(e) =>
                        setEditing({ ...editing, Foto_URL: e.target.value })
                      }
                      placeholder="https://..."
                      className="flex-1 rounded-xl bg-[#FAF7F5] border border-[#F3DFDD] px-3.5 py-2.5 text-sm text-[#4A2518] focus:bg-white focus:outline-none focus:border-[#E08A87]"
                    />
                    <div className="h-14 w-14 rounded-2xl overflow-hidden bg-[#FDF4F3] border border-[#F3DFDD] shrink-0 flex items-center justify-center">
                      {editing.Foto_URL ? (
                        <img
                          src={editing.Foto_URL}
                          alt="Preview"
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <ImageIcon className="w-5 h-5 text-[#E08A87]" />
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* Switches Destaque & Ativo */}
              <div className="grid grid-cols-2 gap-3">
                <label className="flex items-center justify-between rounded-2xl bg-[#FAF7F5] border border-[#F3DFDD] px-3.5 py-3 cursor-pointer">
                  <span className="text-xs font-bold text-[#4A2518]">
                    Destaque (Top)
                  </span>
                  <input
                    type="checkbox"
                    checked={editing.Destaque === 'SIM'}
                    onChange={(e) =>
                      setEditing({
                        ...editing,
                        Destaque: e.target.checked ? 'SIM' : 'NÃO',
                      })
                    }
                    className="h-4 w-4 accent-[#D66D69]"
                  />
                </label>

                <label className="flex items-center justify-between rounded-2xl bg-[#FAF7F5] border border-[#F3DFDD] px-3.5 py-3 cursor-pointer">
                  <span className="text-xs font-bold text-[#4A2518]">
                    Produto Ativo
                  </span>
                  <input
                    type="checkbox"
                    checked={editing.Ativo === 'SIM'}
                    onChange={(e) =>
                      setEditing({
                        ...editing,
                        Ativo: e.target.checked ? 'SIM' : 'NÃO',
                      })
                    }
                    className="h-4 w-4 accent-[#D66D69]"
                  />
                </label>
              </div>

              {/* Controle de Estoque */}
              <div className="rounded-2xl bg-[#FDF4F3] border border-[#F3DFDD] p-4 space-y-3">
                <label className="flex items-center justify-between cursor-pointer">
                  <div>
                    <p className="text-xs font-bold text-[#4A2518]">
                      Controlar Estoque deste produto?
                    </p>
                    <p className="text-[11px] text-[#8C6E63]">
                      Baixa automática a cada venda confirmada
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    checked={editing.Controlar_Estoque === 'SIM'}
                    onChange={(e) =>
                      setEditing({
                        ...editing,
                        Controlar_Estoque: e.target.checked ? 'SIM' : 'NÃO',
                      })
                    }
                    className="h-5 w-5 accent-[#D66D69]"
                  />
                </label>

                {editing.Controlar_Estoque === 'SIM' && (
                  <div>
                    <label className="block text-xs font-bold text-[#4A2518] mb-1">
                      Quantidade em Estoque
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={editing.Estoque_Atual}
                      onChange={(e) =>
                        setEditing({
                          ...editing,
                          Estoque_Atual: e.target.value,
                        })
                      }
                      className="w-full rounded-xl bg-white border border-[#F3DFDD] px-3.5 py-2.5 text-sm font-bold text-[#4A2518] focus:outline-none focus:border-[#E08A87]"
                    />
                  </div>
                )}
              </div>

              <div className="flex gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setEditing(null)}
                  className="flex-1 rounded-2xl bg-[#FAF7F5] hover:bg-[#FDF4F3] text-[#4A2518] font-bold py-3 text-sm transition"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="flex-1 inline-flex items-center justify-center gap-2 rounded-2xl bg-[#D66D69] hover:bg-[#c25b57] disabled:opacity-50 text-white font-bold py-3 text-sm transition"
                >
                  {saving && <Loader2 className="w-4 h-4 animate-spin" />}
                  Salvar Produto
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
