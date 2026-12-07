import React, { useEffect, useState } from 'react';
import {
  Power,
  Save,
  Loader2,
  Sparkles,
  Shield,
  Database,
  CheckCircle2,
  RotateCcw,
} from 'lucide-react';
import { isSim, parseNumber } from '../../utils/format';
import {
  API_URL,
  getActiveApiUrl,
  setCustomApiUrl,
  testApiConnection,
} from '../../services/api';

export default function AdminSettingsTab({
  config = {},
  onSaveSettings,
  onReloadCatalog,
  onShowToast,
}) {
  const [form, setForm] = useState({
    Nome_Loja: '',
    WhatsApp_Loja: '',
    Status_Loja: 'ABERTA',
    Mensagem_Loja_Fechada: '',
    Pedido_Minimo: 0,
    Aceita_Retirada: 'SIM',
    Endereco_Retirada: '',
    Ocultar_Esgotados: 'NÃO',
    Banner_Ativo: 'NÃO',
    Banner_Titulo: '',
    Banner_Subtitulo: '',
    Banner_Imagem_URL: '',
    PIN_Admin: '',
  });
  const [saving, setSaving] = useState(false);
  const [togglingStore, setTogglingStore] = useState(false);
  const [apiUrlInput, setApiUrlInput] = useState(() => getActiveApiUrl());
  const [testingApi, setTestingApi] = useState(false);

  useEffect(() => {
    setForm({
      Nome_Loja: config.Nome_Loja || 'Delícias da Jane - Doces & Sobremesas',
      WhatsApp_Loja: config.WhatsApp_Loja || '',
      Status_Loja:
        String(config.Status_Loja || 'ABERTA').toUpperCase() === 'FECHADA'
          ? 'FECHADA'
          : 'ABERTA',
      Mensagem_Loja_Fechada: config.Mensagem_Loja_Fechada || '',
      Pedido_Minimo: parseNumber(config.Pedido_Minimo, 0),
      Aceita_Retirada: isSim(config.Aceita_Retirada) ? 'SIM' : 'NÃO',
      Endereco_Retirada: config.Endereco_Retirada || '',
      Ocultar_Esgotados: isSim(config.Ocultar_Esgotados) ? 'SIM' : 'NÃO',
      Banner_Ativo: isSim(config.Banner_Ativo) ? 'SIM' : 'NÃO',
      Banner_Titulo: config.Banner_Titulo || '',
      Banner_Subtitulo: config.Banner_Subtitulo || '',
      Banner_Imagem_URL: config.Banner_Imagem_URL || '',
      PIN_Admin: '',
    });
  }, [config]);

  const lojaAberta = form.Status_Loja === 'ABERTA';

  const handleQuickStoreToggle = async () => {
    const nextStatus = lojaAberta ? 'FECHADA' : 'ABERTA';
    setTogglingStore(true);
    try {
      setForm((prev) => ({ ...prev, Status_Loja: nextStatus }));
      await onSaveSettings({ Status_Loja: nextStatus });
    } finally {
      setTogglingStore(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        ...form,
        Pedido_Minimo: parseNumber(form.Pedido_Minimo, 0),
      };
      if (!payload.PIN_Admin.trim()) {
        delete payload.PIN_Admin;
      }
      await onSaveSettings(payload);
      setForm((prev) => ({ ...prev, PIN_Admin: '' }));
    } finally {
      setSaving(false);
    }
  };

  const handleTestAndSaveApi = async () => {
    setTestingApi(true);
    try {
      await testApiConnection(apiUrlInput);
      setCustomApiUrl(apiUrlInput);
      onShowToast?.('Conexão com a planilha validada e salva!', 'success');
      onReloadCatalog?.();
    } catch (err) {
      onShowToast?.(err.message || 'Falha ao conectar na URL informada.', 'error');
    } finally {
      setTestingApi(false);
    }
  };

  const handleResetApi = () => {
    setApiUrlInput(API_URL);
    setCustomApiUrl(API_URL);
    onShowToast?.('URL padrão da loja restaurada.', 'info');
    onReloadCatalog?.();
  };

  return (
    <div className="space-y-6 max-w-3xl">
      <form onSubmit={handleSubmit} className="space-y-6">
      {/* Interruptor Gigante Loja Aberta / Fechada */}
      <div
        className={`rounded-3xl border-2 p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition ${
          lojaAberta
            ? 'bg-emerald-50/70 border-emerald-300'
            : 'bg-rose-50/80 border-rose-300'
        }`}
      >
        <div className="flex items-center gap-3.5">
          <div
            className={`flex h-14 w-14 items-center justify-center rounded-2xl text-white shadow-sm shrink-0 ${
              lojaAberta ? 'bg-emerald-600' : 'bg-rose-600'
            }`}
          >
            <Power className="w-7 h-7" />
          </div>
          <div>
            <h3 className="font-display text-xl font-bold text-[#4A2518]">
              {lojaAberta ? 'Loja ABERTA' : 'Loja FECHADA'}
            </h3>
            <p className="text-xs text-[#8C6E63]">
              {lojaAberta
                ? 'Clientes podem visualizar e enviar pedidos normalmente.'
                : 'Banner de loja fechada ativo no topo do cardápio.'}
            </p>
          </div>
        </div>

        <button
          type="button"
          disabled={togglingStore}
          onClick={handleQuickStoreToggle}
          className={`inline-flex items-center justify-center gap-2 rounded-2xl px-6 py-3.5 text-sm font-extrabold text-white shadow-sm transition active:scale-95 ${
            lojaAberta
              ? 'bg-rose-600 hover:bg-rose-700'
              : 'bg-emerald-600 hover:bg-emerald-700'
          }`}
        >
          {togglingStore && <Loader2 className="w-4 h-4 animate-spin" />}
          {lojaAberta ? 'Fechar Loja Agora' : 'Abrir Loja Agora'}
        </button>
      </div>

      {/* Dados Gerais */}
      <section className="rounded-3xl bg-white border border-[#F3DFDD] p-5 sm:p-6 shadow-soft space-y-4">
        <h4 className="text-base font-extrabold text-[#4A2518]">
          Informações da Confeitaria
        </h4>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="sm:col-span-2">
            <label className="block text-xs font-bold text-[#4A2518] mb-1">
              Nome da Loja
            </label>
            <input
              type="text"
              value={form.Nome_Loja}
              onChange={(e) => setForm({ ...form, Nome_Loja: e.target.value })}
              className="w-full rounded-xl bg-[#FAF7F5] border border-[#F3DFDD] px-3.5 py-2.5 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-[#4A2518] mb-1">
              WhatsApp da Loja (com DDD, ex: 5511999999999)
            </label>
            <input
              type="text"
              value={form.WhatsApp_Loja}
              onChange={(e) =>
                setForm({ ...form, WhatsApp_Loja: e.target.value })
              }
              className="w-full rounded-xl bg-[#FAF7F5] border border-[#F3DFDD] px-3.5 py-2.5 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-[#4A2518] mb-1">
              Pedido Mínimo (R$)
            </label>
            <input
              type="number"
              step="1"
              min="0"
              value={form.Pedido_Minimo}
              onChange={(e) =>
                setForm({ ...form, Pedido_Minimo: e.target.value })
              }
              className="w-full rounded-xl bg-[#FAF7F5] border border-[#F3DFDD] px-3.5 py-2.5 text-sm"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-bold text-[#4A2518] mb-1">
              Endereço para Retirada no Local
            </label>
            <input
              type="text"
              value={form.Endereco_Retirada}
              onChange={(e) =>
                setForm({ ...form, Endereco_Retirada: e.target.value })
              }
              className="w-full rounded-xl bg-[#FAF7F5] border border-[#F3DFDD] px-3.5 py-2.5 text-sm"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-bold text-[#4A2518] mb-1">
              Mensagem quando a Loja estiver Fechada
            </label>
            <textarea
              rows={2}
              value={form.Mensagem_Loja_Fechada}
              onChange={(e) =>
                setForm({ ...form, Mensagem_Loja_Fechada: e.target.value })
              }
              className="w-full rounded-xl bg-[#FAF7F5] border border-[#F3DFDD] px-3.5 py-2.5 text-sm resize-none"
            />
          </div>

          <label className="flex items-center justify-between rounded-2xl bg-[#FAF7F5] border border-[#F3DFDD] px-4 py-3 cursor-pointer">
            <span className="text-xs font-bold text-[#4A2518]">
              Aceitar Retirada no Local
            </span>
            <input
              type="checkbox"
              checked={form.Aceita_Retirada === 'SIM'}
              onChange={(e) =>
                setForm({
                  ...form,
                  Aceita_Retirada: e.target.checked ? 'SIM' : 'NÃO',
                })
              }
              className="h-4 w-4 accent-[#D66D69]"
            />
          </label>

          <label className="flex items-center justify-between rounded-2xl bg-[#FAF7F5] border border-[#F3DFDD] px-4 py-3 cursor-pointer">
            <span className="text-xs font-bold text-[#4A2518]">
              Ocultar Produtos Esgotados
            </span>
            <input
              type="checkbox"
              checked={form.Ocultar_Esgotados === 'SIM'}
              onChange={(e) =>
                setForm({
                  ...form,
                  Ocultar_Esgotados: e.target.checked ? 'SIM' : 'NÃO',
                })
              }
              className="h-4 w-4 accent-[#D66D69]"
            />
          </label>
        </div>
      </section>

      {/* Banner Promocional */}
      <section className="rounded-3xl bg-white border border-[#F3DFDD] p-5 sm:p-6 shadow-soft space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-[#E08A87]" />
            <h4 className="text-base font-extrabold text-[#4A2518]">
              Banner Promocional
            </h4>
          </div>
          <label className="inline-flex items-center gap-2 text-xs font-bold text-[#4A2518] cursor-pointer">
            <input
              type="checkbox"
              checked={form.Banner_Ativo === 'SIM'}
              onChange={(e) =>
                setForm({
                  ...form,
                  Banner_Ativo: e.target.checked ? 'SIM' : 'NÃO',
                })
              }
              className="h-4 w-4 accent-[#D66D69]"
            />
            Exibir Banner
          </label>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold text-[#4A2518] mb-1">
              Título do Banner
            </label>
            <input
              type="text"
              value={form.Banner_Titulo}
              onChange={(e) =>
                setForm({ ...form, Banner_Titulo: e.target.value })
              }
              className="w-full rounded-xl bg-[#FAF7F5] border border-[#F3DFDD] px-3.5 py-2.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-[#4A2518] mb-1">
              URL da Imagem do Banner
            </label>
            <input
              type="url"
              value={form.Banner_Imagem_URL}
              onChange={(e) =>
                setForm({ ...form, Banner_Imagem_URL: e.target.value })
              }
              className="w-full rounded-xl bg-[#FAF7F5] border border-[#F3DFDD] px-3.5 py-2.5 text-sm"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-bold text-[#4A2518] mb-1">
              Subtítulo / Chamada
            </label>
            <input
              type="text"
              value={form.Banner_Subtitulo}
              onChange={(e) =>
                setForm({ ...form, Banner_Subtitulo: e.target.value })
              }
              className="w-full rounded-xl bg-[#FAF7F5] border border-[#F3DFDD] px-3.5 py-2.5 text-sm"
            />
          </div>
        </div>
      </section>

      {/* Segurança (PIN) */}
      <section className="rounded-3xl bg-white border border-[#F3DFDD] p-5 sm:p-6 shadow-soft space-y-3">
        <div className="flex items-center gap-2">
          <Shield className="w-5 h-5 text-[#E08A87]" />
          <h4 className="text-base font-extrabold text-[#4A2518]">
            Alterar PIN de Acesso
          </h4>
        </div>
        <input
          type="password"
          inputMode="numeric"
          value={form.PIN_Admin}
          onChange={(e) => setForm({ ...form, PIN_Admin: e.target.value })}
          placeholder="Deixe em branco para manter o PIN atual"
          className="w-full sm:max-w-xs rounded-xl bg-[#FAF7F5] border border-[#F3DFDD] px-3.5 py-2.5 text-sm"
        />
      </section>

      <button
        type="submit"
        disabled={saving}
        className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-2xl bg-[#D66D69] hover:bg-[#c25b57] disabled:opacity-50 text-white font-bold px-8 py-3.5 text-sm shadow-sm transition"
      >
        {saving ? (
          <Loader2 className="w-4 h-4 animate-spin" />
        ) : (
          <Save className="w-4 h-4" />
        )}
        Salvar Configurações
      </button>
      </form>

      {/* Conexão com Planilha (Exclusivo Painel Admin) */}
      <section className="rounded-3xl bg-white border border-[#F3DFDD] p-5 sm:p-6 shadow-soft space-y-3.5">
        <div className="flex items-center gap-2">
          <Database className="w-5 h-5 text-[#E08A87]" />
          <div>
            <h4 className="text-base font-extrabold text-[#4A2518]">
              Conexão com Planilha (Google Apps Script API)
            </h4>
            <p className="text-xs text-[#8C6E63]">
              Área restrita para testar ou atualizar a URL da API do cardápio e pedidos.
            </p>
          </div>
        </div>

        <div>
          <label className="block text-xs font-bold text-[#4A2518] mb-1.5">
            URL da API (API_URL)
          </label>
          <input
            type="url"
            value={apiUrlInput}
            onChange={(e) => setApiUrlInput(e.target.value)}
            placeholder="https://script.google.com/macros/s/.../exec"
            className="w-full rounded-xl bg-[#FAF7F5] border border-[#F3DFDD] px-3.5 py-2.5 text-xs sm:text-sm text-[#4A2518] focus:bg-white focus:outline-none focus:border-[#E08A87]"
          />
        </div>

        <div className="flex flex-wrap gap-2.5">
          <button
            type="button"
            disabled={testingApi || !apiUrlInput.trim()}
            onClick={handleTestAndSaveApi}
            className="inline-flex items-center gap-2 rounded-2xl bg-[#4A2518] hover:bg-[#3b1c12] disabled:opacity-50 text-white text-xs font-bold px-4 py-2.5 transition"
          >
            {testingApi ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <CheckCircle2 className="w-4 h-4" />
            )}
            Testar e Salvar Conexão
          </button>

          <button
            type="button"
            onClick={handleResetApi}
            className="inline-flex items-center gap-1.5 rounded-2xl bg-[#FAF7F5] hover:bg-[#FDF4F3] border border-[#F3DFDD] text-[#4A2518] text-xs font-semibold px-4 py-2.5 transition"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Restaurar URL Padrão
          </button>
        </div>
      </section>
    </div>
  );
}
