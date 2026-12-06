import React, { useEffect, useState } from 'react';
import { X, Minus, Plus, ShoppingBag, Package } from 'lucide-react';
import {
  formatCurrency,
  getEffectivePrice,
  hasPromo,
  isProdutoEsgotado,
  isSim,
  parseNumber,
} from '../utils/format';

export default function ProductModal({
  produto,
  cartQty = 0,
  onClose,
  onAddToCart,
}) {
  const [qty, setQty] = useState(1);

  useEffect(() => {
    setQty(1);
  }, [produto?.ID_Produto]);

  if (!produto) return null;

  const esgotado = isProdutoEsgotado(produto);
  const emPromo = hasPromo(produto);
  const precoEfetivo = getEffectivePrice(produto);
  const controlaEstoque = isSim(produto.Controlar_Estoque);
  const estoqueAtual = parseNumber(produto.Estoque_Atual, 0);
  const maxDisponivel = controlaEstoque ? Math.max(0, estoqueAtual - cartQty) : 99;

  const handleIncrease = () => {
    if (controlaEstoque && qty >= maxDisponivel) return;
    setQty((prev) => prev + 1);
  };

  const handleDecrease = () => {
    setQty((prev) => Math.max(1, prev - 1));
  };

  const handleConfirm = () => {
    if (esgotado) return;
    if (controlaEstoque && maxDisponivel <= 0) {
      onAddToCart(produto, 1); // dispara o aviso amigável de limite de estoque
      return;
    }
    onAddToCart(produto, qty);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-[80] flex items-end sm:items-center justify-center bg-[#4A2518]/45 backdrop-blur-xs p-0 sm:p-4 animate-fade-in"
      onClick={onClose}
    >
      <div
        className="relative w-full sm:max-w-lg rounded-t-[2rem] sm:rounded-3xl bg-white shadow-float overflow-hidden max-h-[92vh] flex flex-col animate-slide-up sm:animate-scale-in"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Botão fechar */}
        <button
          type="button"
          onClick={onClose}
          aria-label="Fechar detalhes do produto"
          className="absolute top-4 right-4 z-10 flex h-9 w-9 items-center justify-center rounded-full bg-white/90 text-[#4A2518] shadow-md hover:bg-white transition"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Imagem ampliada */}
        <div className="relative h-60 sm:h-72 w-full bg-[#FDF4F3] shrink-0">
          {produto.Foto_URL ? (
            <img
              src={produto.Foto_URL}
              alt={produto.Nome}
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="h-full w-full flex items-center justify-center text-6xl">🍰</div>
          )}

          {esgotado && (
            <div className="absolute inset-0 bg-[#4A2518]/40 flex items-center justify-center">
              <span className="rounded-full bg-[#4A2518] px-5 py-2 text-sm font-bold uppercase tracking-wider text-white shadow-lg">
                Produto Esgotado
              </span>
            </div>
          )}

          {!esgotado && emPromo && (
            <span className="absolute bottom-3 left-4 rounded-full bg-[#D66D69] px-3 py-1 text-xs font-bold uppercase tracking-wider text-white shadow">
              Preço Promocional
            </span>
          )}
        </div>

        {/* Conteúdo */}
        <div className="p-5 sm:p-6 overflow-y-auto flex-1">
          {produto.Categoria_Nome && (
            <span className="inline-block rounded-full bg-[#FDF4F3] px-3 py-1 text-xs font-semibold text-[#D66D69] mb-2">
              {produto.Categoria_Nome}
            </span>
          )}

          <h2 className="font-display text-2xl font-bold text-[#4A2518] leading-tight">
            {produto.Nome}
          </h2>

          <p className="mt-2.5 text-sm text-[#8C6E63] leading-relaxed">
            {produto.Descricao || 'Doce artesanal preparado com carinho pela Delícias da Jane.'}
          </p>

          <div className="mt-4 flex items-center justify-between flex-wrap gap-2">
            <div className="flex items-baseline gap-2.5">
              <span className="text-2xl font-extrabold text-[#4A2518]">
                {formatCurrency(precoEfetivo)}
              </span>
              {emPromo && (
                <span className="text-sm text-[#8C6E63] line-through">
                  {formatCurrency(produto.Preco)}
                </span>
              )}
            </div>

            {controlaEstoque && !esgotado && (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FDF4F3] px-3 py-1 text-xs font-semibold text-[#4A2518]">
                <Package className="w-3.5 h-3.5 text-[#E08A87]" />
                {estoqueAtual} em estoque
                {cartQty > 0 ? ` (${cartQty} na sacola)` : ''}
              </span>
            )}
          </div>
        </div>

        {/* Rodapé de ação */}
        <div className="border-t border-[#F3DFDD] bg-[#FAF7F5] px-5 py-4 pb-safe flex items-center gap-3">
          {!esgotado && (
            <div className="flex items-center rounded-2xl bg-white border border-[#F3DFDD] p-1 shadow-xs">
              <button
                type="button"
                onClick={handleDecrease}
                disabled={qty <= 1}
                className="flex h-9 w-9 items-center justify-center rounded-xl text-[#4A2518] hover:bg-[#FDF4F3] disabled:opacity-40 transition"
                aria-label="Diminuir quantidade"
              >
                <Minus className="w-4 h-4" />
              </button>
              <span className="w-9 text-center text-sm font-extrabold text-[#4A2518]">
                {qty}
              </span>
              <button
                type="button"
                onClick={handleIncrease}
                disabled={controlaEstoque && qty >= maxDisponivel}
                className="flex h-9 w-9 items-center justify-center rounded-xl text-[#4A2518] hover:bg-[#FDF4F3] disabled:opacity-40 transition"
                aria-label="Aumentar quantidade"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>
          )}

          <button
            type="button"
            disabled={esgotado}
            onClick={handleConfirm}
            className={`flex-1 flex items-center justify-center gap-2 rounded-2xl py-3.5 px-4 text-sm font-bold transition shadow-sm ${
              esgotado
                ? 'bg-[#EAE0DC] text-[#8C6E63] cursor-not-allowed'
                : 'bg-[#D66D69] text-white hover:bg-[#c25b57] active:scale-[0.98]'
            }`}
          >
            <ShoppingBag className="w-4 h-4" />
            {esgotado
              ? 'Indisponível no momento'
              : controlaEstoque && maxDisponivel <= 0
              ? 'Limite de estoque na sacola'
              : `Adicionar • ${formatCurrency(precoEfetivo * qty)}`}
          </button>
        </div>
      </div>
    </div>
  );
}
