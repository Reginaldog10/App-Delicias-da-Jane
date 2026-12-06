import React, { useState } from 'react';
import {
  RotateCcw,
  MessageCircle,
  MapPin,
  Lock,
  Smartphone,
  Clock,
  Receipt,
  Settings2,
  CheckCircle2,
  Loader2,
} from 'lucide-react';
import {
  buildWhatsAppOrderMessage,
  buildWhatsAppUrl,
  formatCurrency,
  formatDateTimeBR,
  isSim,
} from '../utils/format';
import {
  API_URL,
  getActiveApiUrl,
  setCustomApiUrl,
  testApiConnection,
} from '../services/api';

export default function OrdersInfoView({
  orderHistory,
  config,
  onRepeatOrder,
  onOpenAdmin,
  canInstallPwa,
  onInstallPwa,
  onReloadCatalog,
  onShowToast,
}) {
  const [showApiConfig, setShowApiConfig] = useState(false);
  const [apiUrlInput, setApiUrlInput] = useState(getActiveApiUrl());
  const [testingApi, setTestingApi] = useState(false);

  const lojaAberta = String(config?.Status_Loja || 'ABERTA').toUpperCase() !== 'FECHADA';

  const handleTestAndSaveApi = async () => {
    setTestingApi(true);
    try {
      await testApiConnection(apiUrlInput);
      setCustomApiUrl(apiUrlInput);
      onShowToast('Conexão com o Google Apps Script validada e salva!', 'success');
      onReloadCatalog();
      setShowApiConfig(false);
    } catch (err) {
      onShowToast(err.message || 'Falha ao conectar na URL informada.', 'error');
    } finally {
      setTestingApi(false);
    }
  };

  const handleResetApi = () => {
    setApiUrlInput(API_URL);
    setCustomApiUrl(API_URL);
    onShowToast('URL padrão da loja restaurada.', 'info');
    onReloadCatalog();
  };

  return (
    <div className="space-y-6 pb-8">
      {/* Card de Informações da Confeitaria */}
      <section className="rounded-3xl bg-white border border-[#F3DFDD] shadow-soft p-5 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center gap-4">
          <img
            src="/logo.png"
            alt={config?.Nome_Loja || 'Delícias da Jane'}
            className="w-20 h-auto shrink-0"
          />
          <div className="flex-1">
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="font-display text-xl font-bold text-[#4A2518]">
                {config?.Nome_Loja || 'Delícias da Jane - Doces & Sobremesas'}
              </h2>
              <span
                className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                  lojaAberta
                    ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                    : 'bg-rose-50 text-rose-700 border border-rose-200'
                }`}
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    lojaAberta ? 'bg-emerald-500' : 'bg-rose-500'
                  }`}
                />
                {lojaAberta ? 'ABERTA' : 'FECHADA'}
              </span>
            </div>
            <p className="mt-1 text-xs text-[#8C6E63]">
              Doces e sobremesas artesanais preparados com ingredientes selecionados e muito carinho.
            </p>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          {isSim(config?.Aceita_Retirada) && config?.Endereco_Retirada && (
            <div className="rounded-2xl bg-[#FAF7F5] border border-[#F3DFDD] p-3.5 flex items-start gap-2.5">
              <MapPin className="w-4 h-4 text-[#D66D69] shrink-0 mt-0.5" />
              <div>
                <p className="font-bold text-[#4A2518]">Endereço para Retirada</p>
                <p className="mt-0.5 text-[#8C6E63]">{config.Endereco_Retirada}</p>
              </div>
            </div>
          )}

          <div className="rounded-2xl bg-[#FAF7F5] border border-[#F3DFDD] p-3.5 flex items-start gap-2.5">
            <Clock className="w-4 h-4 text-[#D66D69] shrink-0 mt-0.5" />
            <div>
              <p className="font-bold text-[#4A2518]">Pedido Mínimo</p>
              <p className="mt-0.5 text-[#8C6E63]">
                {Number(config?.Pedido_Minimo || 0) > 0
                  ? formatCurrency(config.Pedido_Minimo)
                  : 'Sem valor mínimo'}
              </p>
            </div>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap gap-2.5">
          {config?.WhatsApp_Loja && (
            <a
              href={buildWhatsAppUrl(
                config.WhatsApp_Loja,
                'Olá Jane! Vim pelo aplicativo Delícias da Jane e gostaria de tirar uma dúvida 🍰'
              )}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-2xl bg-[#FDF4F3] hover:bg-[#F3DFDD] text-[#4A2518] font-bold text-xs px-4 py-2.5 transition"
            >
              <MessageCircle className="w-4 h-4 text-[#D66D69]" />
              Falar no WhatsApp
            </a>
          )}

          {canInstallPwa && (
            <button
              type="button"
              onClick={onInstallPwa}
              className="inline-flex items-center gap-2 rounded-2xl bg-[#4A2518] hover:bg-[#3b1c12] text-white font-bold text-xs px-4 py-2.5 transition"
            >
              <Smartphone className="w-4 h-4" />
              Instalar App no Celular
            </button>
          )}
        </div>
      </section>

      {/* Meus Pedidos Recentes */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Receipt className="w-5 h-5 text-[#E08A87]" />
            <h3 className="text-base sm:text-lg font-extrabold text-[#4A2518]">
              Meus Pedidos
            </h3>
          </div>
          <span className="text-xs text-[#8C6E63]">Salvos neste dispositivo</span>
        </div>

        {orderHistory.length === 0 ? (
          <div className="rounded-3xl bg-white border border-[#F3DFDD] p-8 text-center shadow-soft">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#FDF4F3] text-2xl mb-3">
              🧾
            </div>
            <h4 className="font-display text-base font-bold text-[#4A2518]">
              Nenhum pedido ainda
            </h4>
            <p className="mt-1 text-xs text-[#8C6E63] max-w-xs mx-auto">
              Assim que você finalizar seu primeiro pedido, ele aparecerá aqui para você acompanhar ou repetir com 1 clique!
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {orderHistory.map((order) => {
              const waUrl = buildWhatsAppUrl(
                config?.WhatsApp_Loja,
                buildWhatsAppOrderMessage(order, config)
              );
              return (
                <div
                  key={`${order.idPedido}-${order.dataHora}`}
                  className="rounded-3xl bg-white border border-[#F3DFDD] p-4 sm:p-5 shadow-soft"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <span className="inline-block rounded-full bg-[#FDF4F3] px-2.5 py-0.5 text-[11px] font-extrabold text-[#D66D69]">
                        Pedido #{order.idPedido}
                      </span>
                      <p className="mt-1 text-xs text-[#8C6E63]">
                        {formatDateTimeBR(order.dataHora)} • {order.formaPagamento}
                      </p>
                    </div>
                    <span className="text-base font-extrabold text-[#4A2518]">
                      {formatCurrency(order.totalFinal)}
                    </span>
                  </div>

                  <ul className="mt-3 space-y-1 border-t border-[#F3DFDD]/70 pt-3 text-xs text-[#4A2518]">
                    {(order.itens || []).map((item, idx) => (
                      <li key={`${item.id}-${idx}`} className="flex justify-between gap-2">
                        <span>
                          <strong>{item.qtd}x</strong> {item.nome}
                        </span>
                        <span className="text-[#8C6E63]">
                          {formatCurrency(item.preco * item.qtd)}
                        </span>
                      </li>
                    ))}
                  </ul>

                  <div className="mt-4 flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => onRepeatOrder(order)}
                      className="flex-1 min-w-[140px] inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#D66D69] hover:bg-[#c25b57] text-white text-xs font-bold py-2.5 px-3 transition"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      Repetir Pedido
                    </button>
                    {config?.WhatsApp_Loja && (
                      <a
                        href={waUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#FAF7F5] hover:bg-[#FDF4F3] border border-[#F3DFDD] text-[#4A2518] text-xs font-bold py-2.5 px-3.5 transition"
                      >
                        <MessageCircle className="w-3.5 h-3.5 text-emerald-600" />
                        WhatsApp
                      </a>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Rodapé discreto: Área da Jane + Config API */}
      <section className="rounded-3xl bg-white/70 border border-[#F3DFDD] p-4 space-y-3">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <button
            type="button"
            onClick={onOpenAdmin}
            className="inline-flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold text-[#8C6E63] hover:text-[#4A2518] hover:bg-[#FDF4F3] transition"
          >
            <Lock className="w-3.5 h-3.5 text-[#E08A87]" />
            Área da Jane
          </button>

          <button
            type="button"
            onClick={() => setShowApiConfig((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-medium text-[#8C6E63] hover:text-[#4A2518] hover:bg-[#FDF4F3] transition"
          >
            <Settings2 className="w-3.5 h-3.5" />
            Conexão API
          </button>
        </div>

        {showApiConfig && (
          <div className="border-t border-[#F3DFDD] pt-3 space-y-2.5 animate-fade-in">
            <label className="block text-xs font-bold text-[#4A2518]">
              URL do Google Apps Script (API_URL)
            </label>
            <input
              type="url"
              value={apiUrlInput}
              onChange={(e) => setApiUrlInput(e.target.value)}
              placeholder="https://script.google.com/macros/s/.../exec"
              className="w-full rounded-xl bg-white border border-[#F3DFDD] px-3 py-2 text-xs text-[#4A2518] focus:outline-none focus:border-[#E08A87]"
            />
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={testingApi}
                onClick={handleTestAndSaveApi}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#4A2518] text-white text-xs font-bold px-3.5 py-2 hover:bg-[#3b1c12] disabled:opacity-50 transition"
              >
                {testingApi ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <CheckCircle2 className="w-3.5 h-3.5" />
                )}
                Testar e Salvar
              </button>
              <button
                type="button"
                onClick={handleResetApi}
                className="rounded-xl bg-[#FAF7F5] border border-[#F3DFDD] text-[#4A2518] text-xs font-semibold px-3.5 py-2 hover:bg-[#FDF4F3] transition"
              >
                Restaurar Padrão
              </button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
