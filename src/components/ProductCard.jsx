import React from 'react';
import { Plus, Flame, Package } from 'lucide-react';
import {
  formatCurrency,
  getEffectivePrice,
  hasPromo,
  isProdutoEsgotado,
  isSim,
  parseNumber,
} from '../utils/format';

export default function ProductCard({
  produto,
  cartQty = 0,
  onSelect,
  onQuickAdd,
  compact = false,
}) {
  const esgotado = isProdutoEsgotado(produto);
  const emPromo = hasPromo(produto);
  const precoEfetivo = getEffectivePrice(produto);
  const controlaEstoque = isSim(produto.Controlar_Estoque);
  const estoqueAtual = parseNumber(produto.Estoque_Atual, 0);
  const poucasUnidades = !esgotado && controlaEstoque && estoqueAtual > 0 && estoqueAtual <= 3;

  const handleQuickAdd = (e) => {
    e.stopPropagation();
    if (esgotado) return;
    onQuickAdd(produto, 1);
  };

  if (compact) {
    // Card horizontal para seção "Mais Pedidos"
    return (
      <div
        onClick={() => onSelect(produto)}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => e.key === 'Enter' && onSelect(produto)}
        className={`group relative w-52 sm:w-56 shrink-0 rounded-3xl bg-white p-3 shadow-soft border border-[#F3DFDD]/70 transition-all duration-200 hover:shadow-card hover:-translate-y-0.5 cursor-pointer flex flex-col ${
          esgotado ? 'opacity-65 grayscale-[30%]' : ''
        }`}
      >
        <div className="relative h-32 w-full overflow-hidden rounded-2xl bg-[#FDF4F3]">
          {produto.Foto_URL ? (
            <img
              src={produto.Foto_URL}
              alt={produto.Nome}
              className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
              loading="lazy"
            />
          ) : (
            <div className="h-full w-full flex items-center justify-center text-3xl">🧁</div>
          )}

          {esgotado ? (
            <span className="absolute top-2 left-2 rounded-full bg-[#4A2518]/85 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-white">
              Esgotado
            </span>
          ) : emPromo ? (
            <span className="absolute top-2 left-2 rounded-full bg-[#D66D69] px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-white shadow-sm">
              Oferta
            </span>
          ) : (
            <span className="absolute top-2 left-2 inline-flex items-center gap-1 rounded-full bg-white/90 backdrop-blur px-2 py-0.5 text-[10px] font-bold text-[#4A2518] shadow-sm">
              <Flame className="w-3 h-3 text-[#D66D69]" />
              Top
            </span>
          )}

          {cartQty > 0 && !esgotado && (
            <span className="absolute top-2 right-2 flex h-6 min-w-[24px] items-center justify-center rounded-full bg-[#4A2518] px-1.5 text-xs font-bold text-white shadow">
              {cartQty}
            </span>
          )}
        </div>

        <div className="mt-2.5 flex-1 flex flex-col">
          <h3 className="text-sm font-bold text-[#4A2518] line-clamp-1">{produto.Nome}</h3>
          <p className="mt-0.5 text-xs text-[#8C6E63] line-clamp-2 flex-1">
            {produto.Descricao || 'Feito artesanalmente com ingredientes selecionados.'}
          </p>

          <div className="mt-3 flex items-end justify-between gap-2">
            <div>
              {emPromo && (
                <span className="block text-[11px] text-[#8C6E63] line-through leading-none">
                  {formatCurrency(produto.Preco)}
                </span>
              )}
              <span className="text-base font-extrabold text-[#4A2518]">
                {formatCurrency(precoEfetivo)}
              </span>
            </div>

            <button
              type="button"
              disabled={esgotado}
              onClick={handleQuickAdd}
              aria-label={`Adicionar ${produto.Nome}`}
              className={`flex h-9 w-9 items-center justify-center rounded-full transition-all shadow-sm ${
                esgotado
                  ? 'bg-[#EAE0DC] text-[#8C6E63] cursor-not-allowed'
                  : 'bg-[#D66D69] text-white hover:bg-[#c25b57] active:scale-90'
              }`}
            >
              <Plus className="w-4 h-4 stroke-[2.5]" />
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Card principal da grade / lista
  return (
    <div
      onClick={() => onSelect(produto)}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => e.key === 'Enter' && onSelect(produto)}
      className={`group relative rounded-3xl bg-white p-3.5 shadow-soft border border-[#F3DFDD]/70 transition-all duration-200 hover:shadow-card hover:-translate-y-0.5 cursor-pointer flex sm:flex-col gap-3.5 sm:gap-0 ${
        esgotado ? 'opacity-65 grayscale-[25%]' : ''
      }`}
    >
      {/* Imagem */}
      <div className="relative h-28 w-28 sm:h-44 sm:w-full shrink-0 overflow-hidden rounded-2xl bg-[#FDF4F3]">
        {produto.Foto_URL ? (
          <img
            src={produto.Foto_URL}
            alt={produto.Nome}
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
            loading="lazy"
          />
        ) : (
          <div className="h-full w-full flex items-center justify-center text-4xl">🍰</div>
        )}

        {esgotado ? (
          <span className="absolute top-2 left-2 rounded-full bg-[#4A2518]/85 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-white">
            Esgotado
          </span>
        ) : (
          emPromo && (
            <span className="absolute top-2 left-2 rounded-full bg-[#D66D69] px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-white shadow-sm">
              Promoção
            </span>
          )
        )}

        {cartQty > 0 && !esgotado && (
          <span className="absolute top-2 right-2 flex h-6 min-w-[24px] items-center justify-center rounded-full bg-[#4A2518] px-1.5 text-xs font-bold text-white shadow">
            {cartQty}
          </span>
        )}
      </div>

      {/* Informações */}
      <div className="flex-1 flex flex-col sm:mt-3 min-w-0">
        <div className="flex items-start justify-between gap-2">
          <h3 className="text-sm sm:text-[15px] font-bold text-[#4A2518] leading-snug line-clamp-2">
            {produto.Nome}
          </h3>
        </div>

        <p className="mt-1 text-xs text-[#8C6E63] leading-relaxed line-clamp-2 flex-1">
          {produto.Descricao || 'Receita artesanal exclusiva da Delícias da Jane.'}
        </p>

        {poucasUnidades && (
          <div className="mt-1.5 inline-flex items-center gap-1 text-[11px] font-semibold text-amber-700">
            <Package className="w-3 h-3" />
            Restam apenas {estoqueAtual} {estoqueAtual === 1 ? 'unidade' : 'unidades'}
          </div>
        )}

        <div className="mt-3 flex items-end justify-between gap-2">
          <div>
            {emPromo && (
              <span className="block text-[11px] text-[#8C6E63] line-through leading-none mb-0.5">
                {formatCurrency(produto.Preco)}
              </span>
            )}
            <span className="text-base sm:text-lg font-extrabold text-[#4A2518]">
              {formatCurrency(precoEfetivo)}
            </span>
          </div>

          <button
            type="button"
            disabled={esgotado}
            onClick={handleQuickAdd}
            aria-label={`Adicionar ${produto.Nome} à sacola`}
            className={`flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-full transition-all shadow-sm ${
              esgotado
                ? 'bg-[#EAE0DC] text-[#8C6E63] cursor-not-allowed'
                : 'bg-[#D66D69] text-white hover:bg-[#c25b57] active:scale-90'
            }`}
          >
            <Plus className="w-5 h-5 stroke-[2.4]" />
          </button>
        </div>
      </div>
    </div>
  );
}
