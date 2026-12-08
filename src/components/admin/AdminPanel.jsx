import React, { useState } from 'react';
import {
  Lock,
  X,
  RefreshCw,
  LogOut,
  ClipboardList,
  CakeSlice,
  FolderKanban,
  MapPin,
  Settings,
  Loader2,
  Calculator,
  BarChart3,
} from 'lucide-react';
import { adminAction, getAdminData } from '../../services/api';
import AdminDashboardTab from './AdminDashboardTab';
import AdminOrdersTab from './AdminOrdersTab';
import AdminPdvTab from './AdminPdvTab';
import AdminProductsTab from './AdminProductsTab';
import AdminCategoriesTab from './AdminCategoriesTab';
import AdminDeliveryCouponsTab from './AdminDeliveryCouponsTab';
import AdminSettingsTab from './AdminSettingsTab';

const TABS = [
  { id: 'dashboard', label: 'Dashboard', icon: BarChart3 },
  { id: 'orders', label: 'Pedidos & Cozinha', icon: ClipboardList },
  { id: 'pdv', label: 'PDV / Novo Pedido', icon: Calculator },
  { id: 'products', label: 'Produtos & Estoque', icon: CakeSlice },
  { id: 'categories', label: 'Categorias', icon: FolderKanban },
  { id: 'delivery', label: 'Bairros & Cupons', icon: MapPin },
  { id: 'settings', label: 'Configurações', icon: Settings },
];

export default function AdminPanel({
  onClose,
  onCatalogChanged,
  onShowToast,
}) {
  const [pinInput, setPinInput] = useState('');
  const [activePin, setActivePin] = useState('');
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState('');
  const [adminData, setAdminData] = useState(null);
  const [activeTab, setActiveTab] = useState('dashboard');
  const [restockProductId, setRestockProductId] = useState(null);
  const [refreshing, setRefreshing] = useState(false);

  const loadAdminData = async (pinToUse, silent = false) => {
    if (!silent) setRefreshing(true);
    try {
      const res = await getAdminData(pinToUse);
      if (res && res.status === 'sucesso') {
        setAdminData({
          config: res.config || {},
          pedidos: res.pedidos || [],
          produtos: res.produtos || [],
          categorias: res.categorias || [],
          bairros: res.bairros || [],
          cupons: res.cupons || [],
          clientes: res.clientes || [],
        });
        return true;
      }
      setAuthError(res?.mensagem || 'PIN incorreto.');
      return false;
    } catch (err) {
      setAuthError(err.message || 'Erro ao conectar com o servidor.');
      return false;
    } finally {
      if (!silent) setRefreshing(false);
    }
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    if (!pinInput.trim()) return;
    setAuthLoading(true);
    setAuthError('');
    try {
      const ok = await loadAdminData(pinInput.trim(), true);
      if (ok) {
        setActivePin(pinInput.trim());
        onShowToast('Bem-vinda ao Painel da Jane!', 'success');
      }
    } finally {
      setAuthLoading(false);
    }
  };

  const runAdminMutation = async (
    action,
    dados,
    successMsg,
    newPin = null,
    extraRootFields = {}
  ) => {
    try {
      const res = await adminAction(action, activePin, dados, extraRootFields);
      if (res && res.status === 'erro') {
        console.error('[AdminPanel] Erro na ação:', action, res);
        onShowToast(res.mensagem || 'Erro ao salvar alteração.', 'error');
        return false;
      }
      const pinToRefresh = newPin || activePin;
      if (newPin) setActivePin(newPin);
      onShowToast(successMsg, 'success');
      await loadAdminData(pinToRefresh);
      onCatalogChanged();
      return true;
    } catch (err) {
      onShowToast(err.message || 'Erro de conexão ao salvar.', 'error');
      return false;
    }
  };

  // Tela de PIN
  if (!adminData) {
    return (
      <div
        className="fixed inset-0 z-[100] flex items-center justify-center bg-[#4A2518]/55 backdrop-blur-xs p-4 animate-fade-in"
        onClick={onClose}
      >
        <div
          className="w-full max-w-sm rounded-3xl bg-white border border-[#F3DFDD] shadow-float p-6 text-center animate-scale-in"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex justify-end">
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-full text-[#8C6E63] hover:bg-[#FDF4F3] hover:text-[#4A2518]"
              aria-label="Fechar"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#FDF4F3] text-[#D66D69] mb-3">
            <Lock className="w-6 h-6" />
          </div>

          <h2 className="font-display text-2xl font-bold text-[#4A2518]">
            Área da Jane
          </h2>
          <p className="mt-1 text-xs text-[#8C6E63]">
            Digite o PIN administrativo para acessar o painel gerencial.
          </p>

          <form onSubmit={handleLogin} className="mt-5 space-y-3.5">
            <input
              type="password"
              inputMode="numeric"
              autoFocus
              value={pinInput}
              onChange={(e) => setPinInput(e.target.value)}
              placeholder="••••"
              className="w-full rounded-2xl bg-[#FAF7F5] border border-[#F3DFDD] py-3.5 px-4 text-center text-2xl tracking-[0.45em] font-extrabold text-[#4A2518] focus:bg-white focus:outline-none focus:border-[#E08A87]"
            />

            {authError && (
              <p className="text-xs font-semibold text-rose-600">{authError}</p>
            )}

            <button
              type="submit"
              disabled={authLoading || !pinInput.trim()}
              className="w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-[#D66D69] hover:bg-[#c25b57] disabled:opacity-50 text-white font-bold py-3.5 text-sm shadow-sm transition"
            >
              {authLoading && <Loader2 className="w-4 h-4 animate-spin" />}
              Entrar no Painel
            </button>
          </form>
        </div>
      </div>
    );
  }

  // Painel Administrativo Completo (Fullscreen Responsivo)
  return (
    <div className="fixed inset-0 z-[95] bg-[#FAF7F5] flex flex-col overflow-hidden animate-fade-in">
      {/* Header Admin */}
      <header className="bg-white border-b border-[#F3DFDD] px-4 sm:px-6 py-3.5 flex items-center justify-between gap-3 shrink-0 shadow-xs">
        <div className="flex items-center gap-3 min-w-0">
          <img
            src="/logo.png"
            alt="Delícias da Jane"
            className="h-10 w-auto shrink-0"
          />
          <div className="min-w-0">
            <h1 className="font-display text-lg font-bold text-[#4A2518] truncate">
              Painel da Jane
            </h1>
            <p className="text-[11px] text-[#8C6E63]">
              Gestão de pedidos, estoque e cardápio
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={refreshing}
            onClick={() => loadAdminData(activePin)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#FDF4F3] hover:bg-[#F3DFDD] text-[#4A2518] text-xs font-bold px-3 py-2 transition"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
            <span className="hidden sm:inline">Atualizar</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#4A2518] hover:bg-[#3b1c12] text-white text-xs font-bold px-3.5 py-2 transition"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Voltar à Loja</span>
          </button>
        </div>
      </header>

      {/* Navegação das 5 abas */}
      <nav className="bg-white/90 border-b border-[#F3DFDD] px-4 sm:px-6 py-2 flex gap-2 overflow-x-auto no-scrollbar shrink-0">
        {TABS.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-2 rounded-2xl px-4 py-2.5 text-xs font-bold shrink-0 transition ${
                active
                  ? 'bg-[#E08A87] text-white shadow-sm'
                  : 'bg-[#FAF7F5] text-[#4A2518] hover:bg-[#FDF4F3]'
              }`}
            >
              <Icon className="w-4 h-4" />
              {tab.label}
            </button>
          );
        })}
      </nav>

      {/* Conteúdo da Aba */}
      <main className="flex-1 overflow-y-auto p-4 sm:p-6">
        <div className="max-w-7xl mx-auto pb-8">
          {activeTab === 'dashboard' && (
            <AdminDashboardTab
              pedidos={adminData.pedidos}
              produtos={adminData.produtos}
              clientes={adminData.clientes}
              onShowToast={onShowToast}
              onGoToRestock={(idProduto) => {
                setRestockProductId(idProduto);
                setActiveTab('products');
              }}
            />
          )}

          {activeTab === 'orders' && (
            <AdminOrdersTab
              pedidos={adminData.pedidos}
              onUpdateStatus={async (idPedido, novoStatus) => {
                const cleanId = String(idPedido || '').trim();
                const cleanStatus = String(novoStatus || '').trim();
                if (!cleanId) {
                  onShowToast('ID do pedido não encontrado.', 'error');
                  return false;
                }

                // Atualização otimista funcional preservando demais pedidos já alterados
                const targetNorm = cleanId.toLowerCase();
                const previousPedidos = adminData.pedidos || [];
                setAdminData((prev) =>
                  prev
                    ? {
                        ...prev,
                        pedidos: (prev.pedidos || []).map((p) => {
                          const pId = String(
                            p.ID_Pedido || p.idPedido || p.id || p.codigo || ''
                          )
                            .trim()
                            .toLowerCase();
                          return pId === targetNorm
                            ? {
                                ...p,
                                Status_Pedido: cleanStatus,
                                Status: cleanStatus,
                                status: cleanStatus,
                              }
                            : p;
                        }),
                      }
                    : prev
                );

                // Aguarda a confirmação do POST antes de disparar o GET de recarregamento
                const ok = await runAdminMutation(
                  'atualizarStatusPedido',
                  {
                    idPedido: cleanId,
                    ID_Pedido: cleanId,
                    novoStatus: cleanStatus,
                    Status_Pedido: cleanStatus,
                    status: cleanStatus,
                    Status: cleanStatus,
                  },
                  `Pedido #${cleanId} atualizado para ${cleanStatus}.`,
                  null,
                  { idPedido: cleanId, novoStatus: cleanStatus }
                );

                if (!ok) {
                  // Reverte se a API retornou erro
                  setAdminData((prev) =>
                    prev ? { ...prev, pedidos: previousPedidos } : prev
                  );
                }
                return ok;
              }}
            />
          )}

          {activeTab === 'pdv' && (
            <AdminPdvTab
              produtos={adminData.produtos}
              categorias={adminData.categorias}
              bairros={adminData.bairros}
              config={adminData.config}
              onShowToast={onShowToast}
              onOrderSaved={async () => {
                await loadAdminData(activePin);
                onCatalogChanged();
              }}
            />
          )}

          {activeTab === 'products' && (
            <AdminProductsTab
              produtos={adminData.produtos}
              categorias={adminData.categorias}
              productToEditId={restockProductId}
              onClearEditRequest={() => setRestockProductId(null)}
              onToggleStatus={(idProduto, ativo) =>
                runAdminMutation(
                  'alternarStatusProduto',
                  { idProduto, ID_Produto: idProduto, ativo, Ativo: ativo },
                  ativo === 'SIM' ? 'Produto ativado no cardápio.' : 'Produto desativado.'
                )
              }
              onSaveProduct={(dados) =>
                runAdminMutation(
                  'salvarProduto',
                  dados,
                  dados.ID_Produto
                    ? 'Produto atualizado com sucesso!'
                    : 'Novo produto cadastrado!'
                )
              }
              onDeleteProduct={(idProduto) => {
                const cleanId = String(idProduto || '').trim();
                return runAdminMutation(
                  'excluirProduto',
                  { id: cleanId, idProduto: cleanId, ID_Produto: cleanId },
                  'Produto excluído.',
                  null,
                  { id: cleanId }
                );
              }}
            />
          )}

          {activeTab === 'categories' && (
            <AdminCategoriesTab
              categorias={adminData.categorias}
              onSaveCategory={(dados) =>
                runAdminMutation(
                  'salvarCategoria',
                  dados,
                  'Categoria salva com sucesso!'
                )
              }
              onDeleteCategory={(idCategoria) => {
                const cleanId = String(idCategoria || '').trim();
                return runAdminMutation(
                  'excluirCategoria',
                  { id: cleanId, idCategoria: cleanId, ID_Categoria: cleanId },
                  'Categoria excluída.',
                  null,
                  { id: cleanId }
                );
              }}
            />
          )}

          {activeTab === 'delivery' && (
            <AdminDeliveryCouponsTab
              bairros={adminData.bairros}
              cupons={adminData.cupons}
              onSaveBairro={(dados) =>
                runAdminMutation('salvarBairro', dados, 'Bairro salvo com sucesso!')
              }
              onDeleteBairro={(idBairro) => {
                const cleanId = String(idBairro || '').trim();
                return runAdminMutation(
                  'excluirBairro',
                  { id: cleanId, idBairro: cleanId, ID_Bairro: cleanId },
                  'Bairro excluído.',
                  null,
                  { id: cleanId }
                );
              }}
              onSaveCupom={(dados) =>
                runAdminMutation('salvarCupom', dados, 'Cupom salvo com sucesso!')
              }
              onDeleteCupom={(cupomOrCode) => {
                const codigoClean = String(
                  typeof cupomOrCode === 'object' && cupomOrCode !== null
                    ? cupomOrCode.Codigo_Cupom ||
                        cupomOrCode.Codigo ||
                        cupomOrCode.codigo ||
                        cupomOrCode.ID_Cupom ||
                        cupomOrCode.id ||
                        ''
                    : cupomOrCode || ''
                ).trim();
                if (!codigoClean) {
                  onShowToast('Código do cupom não identificado.', 'error');
                  return Promise.resolve(false);
                }
                const idCupom =
                  typeof cupomOrCode === 'object' && cupomOrCode !== null
                    ? String(cupomOrCode.ID_Cupom || codigoClean).trim()
                    : codigoClean;
                return runAdminMutation(
                  'excluirCupom',
                  {
                    codigo: codigoClean,
                    Codigo_Cupom: codigoClean,
                    idCupom,
                    ID_Cupom: idCupom,
                  },
                  'Cupom excluído.',
                  null,
                  { codigo: codigoClean }
                );
              }}
            />
          )}

          {activeTab === 'settings' && (
            <AdminSettingsTab
              config={adminData.config}
              onSaveSettings={(dados) =>
                runAdminMutation(
                  'atualizarConfiguracoes',
                  dados,
                  'Configurações da loja atualizadas!',
                  dados.PIN_Admin || null
                )
              }
              onReloadCatalog={onCatalogChanged}
              onShowToast={onShowToast}
            />
          )}
        </div>
      </main>
    </div>
  );
}
