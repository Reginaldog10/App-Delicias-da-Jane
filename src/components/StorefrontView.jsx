import React from 'react';
import { Search, X, Flame, Sparkles, SlidersHorizontal } from 'lucide-react';
import ProductCard from './ProductCard';
import PromoBanner from './PromoBanner';
import CatalogSkeleton from './CatalogSkeleton';
import CategoryIcon from './CategoryIcon';
import { isProdutoEsgotado, isProdutoInativo, isSim, parseNumber } from '../utils/format';

export default function StorefrontView({
  loading,
  config,
  categorias,
  produtos,
  selectedCategory,
  onSelectCategory,
  searchQuery,
  onSearchChange,
  searchInputRef,
  cartQtyMap,
  onSelectProduct,
  onQuickAdd,
}) {
  if (loading) {
    return <CatalogSkeleton />;
  }

  const ocultarEsgotados = isSim(config?.Ocultar_Esgotados);

  const visibleProducts = (produtos || []).filter((p) => {
    if (isProdutoInativo(p)) return false;
    if (ocultarEsgotados && isProdutoEsgotado(p)) return false;
    return true;
  });

  const activeCategories = (categorias || [])
    .filter((c) => isSim(c.Ativa))
    .sort((a, b) => parseNumber(a.Ordem, 99) - parseNumber(b.Ordem, 99));

  // Mais Pedidos (Best Sellers): destaques ou ordenados por Total_Vendido
  const bestSellers = [...visibleProducts]
    .filter((p) => !isProdutoEsgotado(p))
    .sort((a, b) => {
      const destA = isSim(a.Destaque) ? 1 : 0;
      const destB = isSim(b.Destaque) ? 1 : 0;
      if (destB !== destA) return destB - destA;
      return parseNumber(b.Total_Vendido, 0) - parseNumber(a.Total_Vendido, 0);
    })
    .slice(0, 8);

  const query = searchQuery.trim().toLowerCase();
  const filteredProducts = visibleProducts.filter((p) => {
    const matchCat =
      !selectedCategory ||
      String(p.ID_Categoria) === String(selectedCategory) ||
      String(p.Categoria_Nome) === String(selectedCategory);

    if (!matchCat) return false;
    if (!query) return true;

    return (
      String(p.Nome || '').toLowerCase().includes(query) ||
      String(p.Descricao || '').toLowerCase().includes(query) ||
      String(p.Categoria_Nome || '').toLowerCase().includes(query)
    );
  });

  const isFiltering = Boolean(query || selectedCategory);
  const selectedCategoryObj = activeCategories.find(
    (c) => String(c.ID_Categoria) === String(selectedCategory)
  );

  return (
    <div className="space-y-6 sm:space-y-8 pb-6">
      {/* Barra de busca rápida */}
      <div className="relative">
        <Search className="w-5 h-5 text-[#E08A87] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          ref={searchInputRef}
          type="text"
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder="Buscar bolos, brigadeiros, tortas..."
          className="w-full rounded-2xl bg-white border border-[#F3DFDD] pl-12 pr-11 py-3.5 text-sm text-[#4A2518] placeholder:text-[#8C6E63]/75 shadow-soft focus:outline-none focus:ring-2 focus:ring-[#E08A87]/40 focus:border-[#E08A87] transition"
        />
        {searchQuery && (
          <button
            type="button"
            onClick={() => onSearchChange('')}
            aria-label="Limpar busca"
            className="absolute right-3.5 top-1/2 -translate-y-1/2 rounded-full p-1 text-[#8C6E63] hover:bg-[#FDF4F3] hover:text-[#4A2518]"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Carrossel horizontal de Categorias (ícones circulares) */}
      {activeCategories.length > 0 && (
        <section>
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-base sm:text-lg font-extrabold text-[#4A2518]">
              Categorias
            </h2>
            {selectedCategory && (
              <button
                type="button"
                onClick={() => onSelectCategory(null)}
                className="text-xs font-semibold text-[#D66D69] hover:underline"
              >
                Ver todas
              </button>
            )}
          </div>

          <div className="flex gap-3.5 sm:gap-4 overflow-x-auto no-scrollbar pb-1 -mx-1 px-1">
            {/* Botão "Todos" */}
            <button
              type="button"
              onClick={() => onSelectCategory(null)}
              className="flex flex-col items-center gap-2 shrink-0 group focus:outline-none"
            >
              <div
                className={`flex h-16 w-16 items-center justify-center rounded-full text-2xl transition-all duration-200 ${
                  !selectedCategory
                    ? 'bg-[#E08A87] text-white shadow-card ring-4 ring-[#E08A87]/25 scale-105'
                    : 'bg-white text-[#4A2518] border border-[#F3DFDD] shadow-soft group-hover:border-[#E08A87]'
                }`}
              >
                <Sparkles className="w-6 h-6" />
              </div>
              <span
                className={`text-xs font-semibold max-w-[76px] text-center leading-tight ${
                  !selectedCategory ? 'text-[#4A2518] font-bold' : 'text-[#8C6E63]'
                }`}
              >
                Todos
              </span>
            </button>

            {activeCategories.map((cat) => {
              const active = String(selectedCategory) === String(cat.ID_Categoria);
              return (
                <button
                  key={cat.ID_Categoria}
                  type="button"
                  onClick={() =>
                    onSelectCategory(active ? null : cat.ID_Categoria)
                  }
                  className="flex flex-col items-center gap-2 shrink-0 group focus:outline-none"
                >
                  <div
                    className={`flex h-16 w-16 items-center justify-center rounded-full text-2xl transition-all duration-200 ${
                      active
                        ? 'bg-[#E08A87] text-white shadow-card ring-4 ring-[#E08A87]/25 scale-105'
                        : 'bg-white text-[#4A2518] border border-[#F3DFDD] shadow-soft group-hover:border-[#E08A87]'
                    }`}
                  >
                    <CategoryIcon
                      icon={cat.Icone}
                      className={`w-7 h-7 ${active ? 'text-white' : 'text-[#4A2518]'}`}
                    />
                  </div>
                  <span
                    className={`text-xs font-semibold max-w-[82px] text-center leading-tight line-clamp-2 ${
                      active ? 'text-[#4A2518] font-bold' : 'text-[#8C6E63]'
                    }`}
                  >
                    {cat.Nome}
                  </span>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* Seção Mais Pedidos (oculta quando o cliente está filtrando) */}
      {!isFiltering && bestSellers.length > 0 && (
        <section>
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#FDF4F3] text-[#D66D69]">
                <Flame className="w-4 h-4" />
              </span>
              <h2 className="text-base sm:text-lg font-extrabold text-[#4A2518]">
                Mais Pedidos
              </h2>
            </div>
            <span className="text-xs font-medium text-[#8C6E63]">
              Queridinhos da casa
            </span>
          </div>

          <div className="flex gap-3.5 overflow-x-auto no-scrollbar pb-2 -mx-1 px-1">
            {bestSellers.map((prod) => (
              <ProductCard
                key={`best-${prod.ID_Produto}`}
                produto={prod}
                cartQty={cartQtyMap[prod.ID_Produto] || 0}
                onSelect={onSelectProduct}
                onQuickAdd={onQuickAdd}
                compact
              />
            ))}
          </div>
        </section>
      )}

      {/* Banner Promocional Central */}
      {!isFiltering && <PromoBanner config={config} />}

      {/* Lista / Grade de Produtos */}
      <section>
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-base sm:text-lg font-extrabold text-[#4A2518] flex items-center gap-2">
              {query ? (
                `Resultados para "${searchQuery}"`
              ) : selectedCategoryObj ? (
                <>
                  <CategoryIcon
                    icon={selectedCategoryObj.Icone}
                    className="w-5 h-5 text-[#D66D69] shrink-0"
                    emojiClassName="text-lg leading-none"
                  />
                  <span>{selectedCategoryObj.Nome}</span>
                </>
              ) : (
                'Nosso Cardápio'
              )}
            </h2>
            <p className="text-xs text-[#8C6E63]">
              {filteredProducts.length}{' '}
              {filteredProducts.length === 1 ? 'delícia encontrada' : 'delícias disponíveis'}
            </p>
          </div>

          {isFiltering && (
            <button
              type="button"
              onClick={() => {
                onSelectCategory(null);
                onSearchChange('');
              }}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#FDF4F3] px-3 py-1.5 text-xs font-bold text-[#D66D69] hover:bg-[#F3DFDD] transition"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              Limpar filtros
            </button>
          )}
        </div>

        {filteredProducts.length === 0 ? (
          <div className="rounded-3xl bg-white border border-[#F3DFDD] p-10 text-center shadow-soft">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[#FDF4F3] text-3xl mb-3">
              🧁
            </div>
            <h3 className="font-display text-lg font-bold text-[#4A2518]">
              Nenhum doce encontrado
            </h3>
            <p className="mt-1 text-sm text-[#8C6E63] max-w-xs mx-auto">
              Tente buscar por outro sabor ou limpar os filtros selecionados.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4 gap-3.5 sm:gap-4">
            {filteredProducts.map((prod) => (
              <ProductCard
                key={prod.ID_Produto}
                produto={prod}
                cartQty={cartQtyMap[prod.ID_Produto] || 0}
                onSelect={onSelectProduct}
                onQuickAdd={onQuickAdd}
              />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
