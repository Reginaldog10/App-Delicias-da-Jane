import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  UtensilsCrossed,
  Search,
  ShoppingBag,
  Receipt,
  Lock,
  AlertCircle,
  RefreshCw,
  Smartphone,
} from 'lucide-react';
import SplashScreen from './components/SplashScreen';
import ToastContainer from './components/ToastContainer';
import StorefrontView from './components/StorefrontView';
import ProductModal from './components/ProductModal';
import CartCheckoutPanel from './components/CartCheckoutPanel';
import OrdersInfoView from './components/OrdersInfoView';
import AdminPanel from './components/admin/AdminPanel';
import PwaInstallBanner from './components/PwaInstallBanner';
import { getCatalogo } from './services/api';
import {
  getEffectivePrice,
  getGreeting,
  isProdutoEsgotado,
  isSim,
  parseNumber,
} from './utils/format';

const CART_STORAGE_KEY = 'delicias_jane_cart_v1';
const ORDERS_STORAGE_KEY = 'delicias_jane_orders_v1';

export default function App() {
  const [showSplash, setShowSplash] = useState(true);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  const [config, setConfig] = useState({});
  const [categorias, setCategorias] = useState([]);
  const [produtos, setProdutos] = useState([]);
  const [bairros, setBairros] = useState([]);

  const [activeTab, setActiveTab] = useState('menu'); // 'menu' | 'cart' | 'orders'
  const [selectedCategory, setSelectedCategory] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [showAdmin, setShowAdmin] = useState(false);

  const [cart, setCart] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(CART_STORAGE_KEY) || '[]');
    } catch {
      return [];
    }
  });

  const [orderHistory, setOrderHistory] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(ORDERS_STORAGE_KEY) || '[]');
    } catch {
      return [];
    }
  });

  const [toasts, setToasts] = useState([]);
  const [deferredPrompt, setDeferredPrompt] = useState(null);

  const searchInputRef = useRef(null);

  const showToast = useCallback((message, type = 'info') => {
    const id = `${Date.now()}-${Math.random()}`;
    setToasts((prev) => [...prev.slice(-2), { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4000);
  }, []);

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  // Persiste carrinho e histórico no localStorage
  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    } catch {
      // ignore
    }
  }, [cart]);

  useEffect(() => {
    try {
      localStorage.setItem(ORDERS_STORAGE_KEY, JSON.stringify(orderHistory));
    } catch {
      // ignore
    }
  }, [orderHistory]);

  // Captura evento de instalação PWA e limpa ao instalar
  useEffect(() => {
    const handleBeforeInstall = (e) => {
      e.preventDefault();
      setDeferredPrompt(e);
    };
    const handleInstalled = () => {
      setDeferredPrompt(null);
    };
    window.addEventListener('beforeinstallprompt', handleBeforeInstall);
    window.addEventListener('appinstalled', handleInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
      window.removeEventListener('appinstalled', handleInstalled);
    };
  }, []);

  const handleInstallPwa = async () => {
    if (!deferredPrompt) return false;
    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === 'accepted') {
      showToast('Aplicativo Delícias da Jane instalado!', 'success');
      setDeferredPrompt(null);
      return true;
    }
    return false;
  };

  // Carrega catálogo da API do Google Apps Script
  const fetchCatalog = useCallback(async (isInitial = false) => {
    if (!isInitial) setLoading(true);
    setLoadError('');
    try {
      const data = await getCatalogo();
      if (data && data.status === 'erro') {
        throw new Error(data.mensagem || 'Não foi possível carregar o cardápio.');
      }
      const cfg = data.config || {};
      setConfig(cfg);
      setCategorias(Array.isArray(data.categorias) ? data.categorias : []);
      setProdutos(Array.isArray(data.produtos) ? data.produtos : []);
      setBairros(Array.isArray(data.bairros) ? data.bairros : []);

      // Aplica cores dinâmicas da planilha se configuradas
      if (cfg.Cor_Primaria && /^#([0-9A-F]{3}){1,2}$/i.test(cfg.Cor_Primaria)) {
        document.documentElement.style.setProperty('--cor-primaria', cfg.Cor_Primaria);
      }
      if (cfg.Cor_Secundaria && /^#([0-9A-F]{3}){1,2}$/i.test(cfg.Cor_Secundaria)) {
        document.documentElement.style.setProperty('--cor-secundaria', cfg.Cor_Secundaria);
      }
    } catch (err) {
      setLoadError(err.message || 'Erro ao conectar com o cardápio da loja.');
    } finally {
      setLoading(false);
      if (isInitial) {
        setTimeout(() => setShowSplash(false), 650);
      }
    }
  }, []);

  useEffect(() => {
    fetchCatalog(true);
  }, [fetchCatalog]);

  const productMap = useMemo(() => {
    const map = {};
    produtos.forEach((p) => {
      map[p.ID_Produto] = p;
    });
    return map;
  }, [produtos]);

  const cartQtyMap = useMemo(() => {
    const map = {};
    cart.forEach((item) => {
      map[item.id] = item.qtd;
    });
    return map;
  }, [cart]);

  const totalCartItems = useMemo(
    () => cart.reduce((acc, item) => acc + item.qtd, 0),
    [cart]
  );

  // Adicionar item respeitando estoque
  const handleAddToCart = useCallback(
    (produto, qtdToAdd = 1) => {
      if (isProdutoEsgotado(produto)) {
        showToast('Este doce está esgotado no momento.', 'warning');
        return;
      }

      const controlaEstoque = isSim(produto.Controlar_Estoque);
      const estoqueMax = parseNumber(produto.Estoque_Atual, 0);
      const existing = cart.find((i) => i.id === produto.ID_Produto);
      const currentQty = existing ? existing.qtd : 0;
      const desiredQty = currentQty + qtdToAdd;

      if (controlaEstoque && desiredQty > estoqueMax) {
        showToast(
          `Ops! Temos apenas ${estoqueMax} ${
            estoqueMax === 1 ? 'unidade disponível' : 'unidades disponíveis'
          } de ${produto.Nome}.`,
          'warning'
        );
        return;
      }

      const preco = getEffectivePrice(produto);
      setCart((prev) => {
        const idx = prev.findIndex((i) => i.id === produto.ID_Produto);
        if (idx >= 0) {
          const copy = [...prev];
          copy[idx] = { ...copy[idx], qtd: desiredQty, preco };
          return copy;
        }
        return [
          ...prev,
          {
            id: produto.ID_Produto,
            nome: produto.Nome,
            preco,
            foto: produto.Foto_URL || '',
            qtd: qtdToAdd,
          },
        ];
      });

      showToast(`${produto.Nome} adicionado à sacola!`, 'success');
    },
    [cart, showToast]
  );

  const handleUpdateCartQty = useCallback(
    (productId, newQty) => {
      if (newQty <= 0) {
        setCart((prev) => prev.filter((i) => i.id !== productId));
        return;
      }

      const prod = productMap[productId];
      if (prod && isSim(prod.Controlar_Estoque)) {
        const estoqueMax = parseNumber(prod.Estoque_Atual, 0);
        if (newQty > estoqueMax) {
          showToast(
            `Limite atingido: temos apenas ${estoqueMax} ${
              estoqueMax === 1 ? 'unidade' : 'unidades'
            } em estoque.`,
            'warning'
          );
          return;
        }
      }

      setCart((prev) =>
        prev.map((item) => (item.id === productId ? { ...item, qtd: newQty } : item))
      );
    },
    [productMap, showToast]
  );

  const handleRemoveCartItem = useCallback((productId) => {
    setCart((prev) => prev.filter((i) => i.id !== productId));
  }, []);

  const handleClearCart = useCallback(() => {
    setCart([]);
  }, []);

  const handleOrderCreated = useCallback(
    (pedido) => {
      setOrderHistory((prev) => [pedido, ...prev].slice(0, 20));
      // Atualiza o catálogo em segundo plano para refletir baixa automática de estoque
      fetchCatalog(false);
    },
    [fetchCatalog]
  );

  const handleRepeatOrder = useCallback(
    (order) => {
      const itemsToRestore = [];
      let skipped = 0;

      (order.itens || []).forEach((item) => {
        const liveProd = productMap[item.id];
        if (liveProd) {
          if (isProdutoEsgotado(liveProd)) {
            skipped += 1;
            return;
          }
          let qty = item.qtd || 1;
          if (isSim(liveProd.Controlar_Estoque)) {
            const est = parseNumber(liveProd.Estoque_Atual, 0);
            qty = Math.min(qty, est);
          }
          if (qty > 0) {
            itemsToRestore.push({
              id: liveProd.ID_Produto,
              nome: liveProd.Nome,
              preco: getEffectivePrice(liveProd),
              foto: liveProd.Foto_URL || '',
              qtd: qty,
            });
          }
        } else {
          itemsToRestore.push({
            id: item.id,
            nome: item.nome,
            preco: item.preco,
            foto: '',
            qtd: item.qtd || 1,
          });
        }
      });

      if (itemsToRestore.length === 0) {
        showToast('Os itens deste pedido estão esgotados no momento.', 'warning');
        return;
      }

      setCart(itemsToRestore);
      setActiveTab('cart');
      showToast(
        skipped > 0
          ? 'Pedido adicionado à sacola (alguns itens esgotados foram removidos).'
          : 'Pedido anterior adicionado à sacola!',
        'success'
      );
    },
    [productMap, showToast]
  );

  const handleFocusSearch = () => {
    setActiveTab('menu');
    setTimeout(() => {
      searchInputRef.current?.focus();
      searchInputRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 100);
  };

  const lojaAberta = String(config?.Status_Loja || 'ABERTA').toUpperCase() !== 'FECHADA';
  const greeting = getGreeting();

  return (
    <div className="min-h-screen bg-[#FAF7F5] text-[#4A2518] flex flex-col">
      <SplashScreen visible={showSplash} storeName={config?.Nome_Loja} />
      <ToastContainer toasts={toasts} onDismiss={dismissToast} />

      {/* Banner de Loja Fechada no topo */}
      {!loading && !lojaAberta && (
        <div className="bg-[#4A2518] text-[#FAF7F5] px-4 py-2.5 text-center text-xs sm:text-sm font-medium flex items-center justify-center gap-2">
          <AlertCircle className="w-4 h-4 text-[#E08A87] shrink-0" />
          <span>
            {config?.Mensagem_Loja_Fechada ||
              'Estamos fechados no momento. Voltamos em breve com doces fresquinhos!'}
          </span>
        </div>
      )}

      {/* HEADER RESPONSIVO (Mobile App + Desktop Full-Width Topbar) */}
      <header className="sticky top-0 z-40 bg-[#FAF7F5]/95 backdrop-blur-md border-b border-[#F3DFDD]/80 pt-safe">
        <div className="w-full px-4 sm:px-6 lg:px-8 py-3 flex items-center justify-between gap-4">
          {/* Logo + Saudação */}
          <div
            onClick={() => setActiveTab('menu')}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => e.key === 'Enter' && setActiveTab('menu')}
            className="flex items-center gap-3 min-w-0 cursor-pointer"
          >
            <img
              src="/logo.png"
              alt={config?.Nome_Loja || 'Delícias da Jane'}
              className="h-12 sm:h-14 w-auto shrink-0 drop-shadow-xs"
            />
            <div className="min-w-0">
              <p className="text-[11px] sm:text-xs font-semibold text-[#D66D69] truncate">
                {greeting}
              </p>
              <div className="flex items-center gap-2 flex-wrap mt-0.5">
                <h1 className="font-display text-base sm:text-xl font-bold text-[#4A2518] leading-tight truncate">
                  {config?.Nome_Loja || 'Delícias da Jane'}
                </h1>
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-extrabold tracking-wide ${
                    lojaAberta
                      ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                      : 'bg-rose-50 text-rose-700 border border-rose-200'
                  }`}
                >
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${
                      lojaAberta ? 'bg-emerald-500 animate-pulse' : 'bg-rose-500'
                    }`}
                  />
                  {lojaAberta ? 'ABERTA' : 'FECHADA'}
                </span>
              </div>
            </div>
          </div>

          {/* Navegação Desktop (>= 1024px) */}
          <nav className="hidden lg:flex items-center gap-2">
            <button
              type="button"
              onClick={() => setActiveTab('menu')}
              className={`inline-flex items-center gap-2 rounded-2xl px-4 py-2.5 text-sm font-bold transition ${
                activeTab === 'menu'
                  ? 'bg-[#E08A87] text-white shadow-sm'
                  : 'text-[#4A2518] hover:bg-[#FDF4F3]'
              }`}
            >
              <UtensilsCrossed className="w-4 h-4" />
              Cardápio
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('orders')}
              className={`inline-flex items-center gap-2 rounded-2xl px-4 py-2.5 text-sm font-bold transition ${
                activeTab === 'orders'
                  ? 'bg-[#E08A87] text-white shadow-sm'
                  : 'text-[#4A2518] hover:bg-[#FDF4F3]'
              }`}
            >
              <Receipt className="w-4 h-4" />
              Meus Pedidos &amp; Info
              {orderHistory.length > 0 && (
                <span className="rounded-full bg-[#4A2518]/15 px-2 py-0.5 text-[11px]">
                  {orderHistory.length}
                </span>
              )}
            </button>

            {deferredPrompt && (
              <button
                type="button"
                onClick={handleInstallPwa}
                className="inline-flex items-center gap-1.5 rounded-2xl bg-[#FDF4F3] border border-[#F3DFDD] px-3.5 py-2.5 text-xs font-bold text-[#4A2518] hover:bg-[#F3DFDD] transition"
              >
                <Smartphone className="w-4 h-4 text-[#D66D69]" />
                Instalar App
              </button>
            )}

            <button
              type="button"
              onClick={() => setShowAdmin(true)}
              title="Área da Jane"
              className="inline-flex items-center gap-1.5 rounded-2xl px-3.5 py-2.5 text-xs font-semibold text-[#8C6E63] hover:text-[#4A2518] hover:bg-[#FDF4F3] transition"
            >
              <Lock className="w-3.5 h-3.5 text-[#E08A87]" />
              Área da Jane
            </button>
          </nav>
        </div>
      </header>

      {/* CONTEÚDO PRINCIPAL: 70% Esquerda (Vitrine/Pedidos) + 30% Direita (Sacola Fixa no Desktop) */}
      <main className="flex-1 w-full px-4 sm:px-6 lg:px-8 pt-4 sm:pt-6 pb-24 lg:pb-10">
        {loadError && (
          <div className="mb-6 rounded-3xl bg-rose-50 border border-rose-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 text-sm text-rose-900">
              <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />
              <span>{loadError}</span>
            </div>
            <button
              type="button"
              onClick={() => fetchCatalog(false)}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold px-4 py-2 transition"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Tentar Novamente
            </button>
          </div>
        )}

        <div className="flex flex-col lg:flex-row gap-6 xl:gap-8 items-start w-full">
          {/* Coluna Esquerda (70% no Desktop, 100% no Mobile) */}
          <div className="w-full lg:w-[70%] min-w-0">
            {/* No Mobile: exibe a aba ativa (menu, cart ou orders) */}
            {/* No Desktop: exibe menu ou orders (pois a sacola já está fixa à direita) */}
            <div className={activeTab === 'cart' ? 'hidden lg:block' : 'block'}>
              {activeTab === 'orders' ? (
                <OrdersInfoView
                  orderHistory={orderHistory}
                  config={config}
                  onRepeatOrder={handleRepeatOrder}
                  onOpenAdmin={() => setShowAdmin(true)}
                  canInstallPwa={Boolean(deferredPrompt)}
                  onInstallPwa={handleInstallPwa}
                  onReloadCatalog={() => fetchCatalog(false)}
                  onShowToast={showToast}
                />
              ) : (
                <StorefrontView
                  loading={loading}
                  config={config}
                  categorias={categorias}
                  produtos={produtos}
                  selectedCategory={selectedCategory}
                  onSelectCategory={setSelectedCategory}
                  searchQuery={searchQuery}
                  onSearchChange={setSearchQuery}
                  searchInputRef={searchInputRef}
                  cartQtyMap={cartQtyMap}
                  onSelectProduct={setSelectedProduct}
                  onQuickAdd={handleAddToCart}
                />
              )}
            </div>

            {/* Sacola dedicada no Mobile/Tablet quando aba = 'cart' */}
            {activeTab === 'cart' && (
              <div className="lg:hidden">
                <CartCheckoutPanel
                  cart={cart}
                  config={config}
                  bairros={bairros}
                  onUpdateQty={handleUpdateCartQty}
                  onRemoveItem={handleRemoveCartItem}
                  onClearCart={handleClearCart}
                  onOrderCreated={handleOrderCreated}
                  onShowToast={showToast}
                />
              </div>
            )}
          </div>

          {/* Coluna Direita (30% fixa no Desktop >= 1024px) */}
          <aside className="hidden lg:block lg:w-[30%] shrink-0">
            <CartCheckoutPanel
              cart={cart}
              config={config}
              bairros={bairros}
              onUpdateQty={handleUpdateCartQty}
              onRemoveItem={handleRemoveCartItem}
              onClearCart={handleClearCart}
              onOrderCreated={handleOrderCreated}
              onShowToast={showToast}
              isSidebar
            />
          </aside>
        </div>
      </main>

      {/* BOTTOM NAVIGATION BAR (Mobile & Tablet < 1024px) */}
      <nav className="lg:hidden fixed bottom-0 inset-x-0 z-50 bg-white/95 backdrop-blur-md border-t border-[#F3DFDD] shadow-[0_-4px_20px_rgba(74,37,24,0.06)] pb-safe">
        <div className="grid grid-cols-4 h-16 max-w-lg mx-auto px-2">
          <button
            type="button"
            onClick={() => setActiveTab('menu')}
            className={`flex flex-col items-center justify-center gap-1 transition ${
              activeTab === 'menu' ? 'text-[#4A2518]' : 'text-[#8C6E63]'
            }`}
          >
            <span
              className={`flex h-8 w-12 items-center justify-center rounded-full transition ${
                activeTab === 'menu' ? 'bg-[#FDF4F3] text-[#D66D69]' : ''
              }`}
            >
              <UtensilsCrossed className="w-5 h-5" />
            </span>
            <span className="text-[11px] font-bold">Cardápio</span>
          </button>

          <button
            type="button"
            onClick={handleFocusSearch}
            className="flex flex-col items-center justify-center gap-1 text-[#8C6E63] hover:text-[#4A2518] transition"
          >
            <span className="flex h-8 w-12 items-center justify-center rounded-full">
              <Search className="w-5 h-5" />
            </span>
            <span className="text-[11px] font-bold">Buscar</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('cart')}
            className={`relative flex flex-col items-center justify-center gap-1 transition ${
              activeTab === 'cart' ? 'text-[#4A2518]' : 'text-[#8C6E63]'
            }`}
          >
            <span
              className={`relative flex h-8 w-12 items-center justify-center rounded-full transition ${
                activeTab === 'cart' ? 'bg-[#FDF4F3] text-[#D66D69]' : ''
              }`}
            >
              <ShoppingBag className="w-5 h-5" />
              {totalCartItems > 0 && (
                <span className="absolute -top-0.5 right-1 flex h-5 min-w-[20px] items-center justify-center rounded-full bg-[#D66D69] px-1 text-[10px] font-extrabold text-white shadow-sm">
                  {totalCartItems}
                </span>
              )}
            </span>
            <span className="text-[11px] font-bold">Sacola</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('orders')}
            className={`flex flex-col items-center justify-center gap-1 transition ${
              activeTab === 'orders' ? 'text-[#4A2518]' : 'text-[#8C6E63]'
            }`}
          >
            <span
              className={`flex h-8 w-12 items-center justify-center rounded-full transition ${
                activeTab === 'orders' ? 'bg-[#FDF4F3] text-[#D66D69]' : ''
              }`}
            >
              <Receipt className="w-5 h-5" />
            </span>
            <span className="text-[11px] font-bold">Pedidos</span>
          </button>
        </div>
      </nav>

      {/* Modal / Bottom-Sheet de Detalhes do Produto */}
      <ProductModal
        produto={selectedProduct}
        cartQty={selectedProduct ? cartQtyMap[selectedProduct.ID_Produto] || 0 : 0}
        onClose={() => setSelectedProduct(null)}
        onAddToCart={handleAddToCart}
      />

      {/* Banner Pop-up Inteligente de Instalação PWA */}
      <PwaInstallBanner
        deferredPrompt={deferredPrompt}
        onInstall={handleInstallPwa}
        ready={!loading && !showSplash && !showAdmin}
      />

      {/* Painel Administrativo Completo da Jane */}
      {showAdmin && (
        <AdminPanel
          onClose={() => setShowAdmin(false)}
          onCatalogChanged={() => fetchCatalog(false)}
          onShowToast={showToast}
        />
      )}
    </div>
  );
}
