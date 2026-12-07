import React, { useMemo, useState } from 'react';
import {
  Search,
  Minus,
  Plus,
  Trash2,
  Package,
  Tag,
  X,
  Bike,
  Store,
  ShoppingBag,
  QrCode,
  CreditCard,
  Banknote,
  CheckCircle2,
  Copy,
  MessageCircle,
  Loader2,
  UserCheck,
} from 'lucide-react';
import {
  buildWhatsAppOrderMessage,
  buildWhatsAppUrl,
  formatCurrency,
  formatPhoneBR,
  getEffectivePrice,
  isProdutoEsgotado,
  isProdutoInativo,
  isSim,
  onlyDigits,
  parseNumber,
} from '../../utils/format';
import { buscarCliente, criarPedido, validarCupom } from '../../services/api';

const ATTENDANCE_TYPES = [
  { id: 'BALCÃO', label: 'Balcão / Direto', icon: ShoppingBag },
  { id: 'RETIRADA', label: 'Retirada', icon: Store },
  { id: 'ENTREGA', label: 'Entrega', icon: Bike },
];

const PAYMENT_OPTIONS = [
  { id: 'PIX', label: 'PIX', icon: QrCode },
  { id: 'Cartão na Entrega', label: 'Cartão', icon: CreditCard },
  { id: 'Dinheiro', label: 'Dinheiro', icon: Banknote },
];

export default function AdminPdvTab({
  produtos = [],
  categorias = [],
  bairros = [],
  config = {},
  onOrderSaved,
  onShowToast,
}) {
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState('');
  const [items, setItems] = useState([]); // [{ id, nome, preco, foto, qtd }]

  const [tipoAtendimento, setTipoAtendimento] = useState('BALCÃO');
  const [whatsapp, setWhatsapp] = useState('');
  const [searchingClient, setSearchingClient] = useState(false);
  const [clientFound, setClientFound] = useState(false);
  const [nomeCliente, setNomeCliente] = useState('');
  const [bairroSelecionado, setBairroSelecionado] = useState('');
  const [endereco, setEndereco] = useState('');
  const [referencia, setReferencia] = useState('');

  const [formaPagamento, setFormaPagamento] = useState('PIX');
  const [trocoPara, setTrocoPara] = useState('');
  const [observacoes, setObservacoes] = useState('');

  const [cupomInput, setCupomInput] = useState('');
  const [cupomLoading, setCupomLoading] = useState(false);
  const [appliedCupom, setAppliedCupom] = useState(null);

  const [submitting, setSubmitting] = useState(false);
  const [lastSavedOrder, setLastSavedOrder] = useState(null);

  const activeBairros = useMemo(
    () => (bairros || []).filter((b) => isSim(b.Ativo)),
    [bairros]
  );

  const activeCategories = useMemo(
    () =>
      [...(categorias || [])]
        .filter((c) => isSim(c.Ativa))
        .sort((a, b) => parseNumber(a.Ordem, 99) - parseNumber(b.Ordem, 99)),
    [categorias]
  );

  const availableProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (produtos || []).filter((p) => {
      if (isProdutoInativo(p)) return false;
      if (catFilter && String(p.ID_Categoria) !== String(catFilter)) return false;
      if (!q) return true;
      return (
        String(p.Nome || '').toLowerCase().includes(q) ||
        String(p.Categoria_Nome || '').toLowerCase().includes(q)
      );
    });
  }, [produtos, catFilter, search]);

  const qtyMap = useMemo(() => {
    const map = {};
    items.forEach((it) => {
      map[it.id] = it.qtd;
    });
    return map;
  }, [items]);

  const subtotal = useMemo(
    () => items.reduce((acc, it) => acc + it.preco * it.qtd, 0),
    [items]
  );

  const bairroObj = activeBairros.find(
    (b) => String(b.Bairro).toLowerCase() === String(bairroSelecionado).toLowerCase()
  );
  const taxaEntrega =
    tipoAtendimento === 'ENTREGA' && bairroObj
      ? parseNumber(bairroObj.Taxa_Entrega, 0)
      : 0;
  const desconto = appliedCupom
    ? Math.min(subtotal, parseNumber(appliedCupom.desconto, 0))
    : 0;
  const totalFinal = Math.max(0, subtotal + taxaEntrega - desconto);

  const handleChangeQty = (produto, delta) => {
    const current = qtyMap[produto.ID_Produto] || 0;
    const next = current + delta;

    if (next <= 0) {
      setItems((prev) => prev.filter((i) => i.id !== produto.ID_Produto));
      return;
    }

    if (delta > 0) {
      if (isProdutoEsgotado(produto)) {
        onShowToast?.('Este produto está esgotado.', 'warning');
        return;
      }
      if (isSim(produto.Controlar_Estoque)) {
        const max = parseNumber(produto.Estoque_Atual, 0);
        if (next > max) {
          onShowToast?.(
            `Estoque máximo atingido (${max} ${max === 1 ? 'unidade' : 'unidades'}).`,
            'warning'
          );
          return;
        }
      }
    }

    const preco = getEffectivePrice(produto);
    setItems((prev) => {
      const idx = prev.findIndex((i) => i.id === produto.ID_Produto);
      if (idx >= 0) {
        const copy = [...prev];
        copy[idx] = { ...copy[idx], qtd: next, preco };
        return copy;
      }
      return [
        ...prev,
        {
          id: produto.ID_Produto,
          nome: produto.Nome,
          preco,
          foto: produto.Foto_URL || '',
          qtd: next,
        },
      ];
    });
  };

  const handleWhatsappChange = async (value) => {
    const formatted = formatPhoneBR(value);
    setWhatsapp(formatted);
    setClientFound(false);

    const digits = onlyDigits(formatted);
    if (digits.length === 10 || digits.length === 11) {
      setSearchingClient(true);
      try {
        const res = await buscarCliente(digits);
        if (res && res.status === 'sucesso') {
          const cli = res.cliente || res.dados || res;
          if (cli.Nome) setNomeCliente(cli.Nome);
          if (cli.Bairro) setBairroSelecionado(cli.Bairro);
          if (cli.Endereco_Completo) setEndereco(cli.Endereco_Completo);
          if (cli.Referencia) setReferencia(cli.Referencia);
          setClientFound(true);
          onShowToast?.('Cliente encontrado e preenchido!', 'success');
        }
      } catch {
        // silencioso
      } finally {
        setSearchingClient(false);
      }
    }
  };

  const handleApplyCupom = async () => {
    const code = cupomInput.trim().toUpperCase();
    if (!code) return;
    setCupomLoading(true);
    try {
      const res = await validarCupom(code, subtotal);
      if (res && res.status === 'sucesso') {
        setAppliedCupom({
          codigo: res.codigo || code,
          tipo: res.tipo || 'DESCONTO',
          desconto: parseNumber(res.desconto, 0),
        });
        onShowToast?.(
          `Cupom ${res.codigo || code} aplicado (-${formatCurrency(res.desconto)})!`,
          'success'
        );
      } else {
        setAppliedCupom(null);
        onShowToast?.(res?.mensagem || 'Cupom inválido.', 'warning');
      }
    } catch (err) {
      onShowToast?.(err.message || 'Erro ao validar cupom.', 'error');
    } finally {
      setCupomLoading(false);
    }
  };

  const resetFormForNextOrder = () => {
    setItems([]);
    setTipoAtendimento('BALCÃO');
    setWhatsapp('');
    setClientFound(false);
    setNomeCliente('');
    setBairroSelecionado('');
    setEndereco('');
    setReferencia('');
    setFormaPagamento('PIX');
    setTrocoPara('');
    setObservacoes('');
    setCupomInput('');
    setAppliedCupom(null);
  };

  const handleSubmitOrder = async (e) => {
    e.preventDefault();
    if (items.length === 0) {
      onShowToast?.('Selecione pelo menos um produto para lançar o pedido.', 'warning');
      return;
    }

    if (tipoAtendimento === 'ENTREGA') {
      if (!bairroSelecionado) {
        onShowToast?.('Selecione o bairro para entrega.', 'warning');
        return;
      }
      if (!endereco.trim()) {
        onShowToast?.('Informe o endereço para entrega.', 'warning');
        return;
      }
    }

    const digits = onlyDigits(whatsapp);
    const nomeFinal =
      nomeCliente.trim() ||
      (tipoAtendimento === 'BALCÃO' ? 'Cliente Balcão' : 'Cliente Retirada');

    const dadosPedido = {
      nomeCliente: nomeFinal,
      whatsapp: digits,
      tipoEntrega: tipoAtendimento,
      bairro:
        tipoAtendimento === 'ENTREGA'
          ? bairroSelecionado
          : tipoAtendimento === 'RETIRADA'
          ? 'Retirada no Local'
          : 'Balcão / Direto',
      endereco:
        tipoAtendimento === 'ENTREGA'
          ? endereco.trim()
          : tipoAtendimento === 'RETIRADA'
          ? config?.Endereco_Retirada || 'Retirada no Local'
          : 'Venda no Balcão',
      referencia: tipoAtendimento === 'ENTREGA' ? referencia.trim() : '',
      itens: items.map((it) => ({
        id: it.id,
        nome: it.nome,
        qtd: it.qtd,
        preco: it.preco,
      })),
      subtotal: Number(subtotal.toFixed(2)),
      taxaEntrega: Number(taxaEntrega.toFixed(2)),
      desconto: Number(desconto.toFixed(2)),
      cupom: appliedCupom?.codigo || '',
      totalFinal: Number(totalFinal.toFixed(2)),
      formaPagamento,
      trocoPara: formaPagamento === 'Dinheiro' ? trocoPara.trim() : '',
      observacoes: observacoes.trim(),
    };

    setSubmitting(true);
    try {
      const res = await criarPedido(dadosPedido);
      if (res && res.status === 'sucesso') {
        const idPedido =
          res.idPedido || res.ID_Pedido || `PDV-${Date.now().toString().slice(-4)}`;
        const pedidoCompleto = { ...dadosPedido, idPedido };
        setLastSavedOrder(pedidoCompleto);
        resetFormForNextOrder();
        onShowToast?.(
          `Pedido #${idPedido} gravado e estoque atualizado!`,
          'success'
        );
        await onOrderSaved?.();
      } else {
        onShowToast?.(res?.mensagem || 'Não foi possível lançar o pedido.', 'error');
      }
    } catch (err) {
      onShowToast?.(err.message || 'Erro de conexão ao lançar pedido.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopySummary = async () => {
    if (!lastSavedOrder) return;
    const text = buildWhatsAppOrderMessage(lastSavedOrder, config);
    try {
      await navigator.clipboard.writeText(text);
      onShowToast?.('Resumo do pedido copiado!', 'success');
    } catch {
      onShowToast?.('Não foi possível copiar automaticamente.', 'warning');
    }
  };

  const lastOrderWaUrl = lastSavedOrder
    ? buildWhatsAppUrl(
        lastSavedOrder.whatsapp || config?.WhatsApp_Loja || '',
        buildWhatsAppOrderMessage(lastSavedOrder, config)
      )
    : '#';

  return (
    <div className="space-y-4">
      {/* Banner de confirmação do último pedido lançado no PDV */}
      {lastSavedOrder && (
        <div className="rounded-3xl bg-emerald-50 border border-emerald-200 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 animate-fade-in">
          <div className="flex items-start gap-3">
            <CheckCircle2 className="w-6 h-6 text-emerald-600 shrink-0 mt-0.5" />
            <div>
              <h4 className="text-sm font-extrabold text-emerald-950">
                Pedido #{lastSavedOrder.idPedido} gravado com sucesso!
              </h4>
              <p className="text-xs text-emerald-800 mt-0.5">
                Cliente: <strong>{lastSavedOrder.nomeCliente}</strong> • Total:{' '}
                <strong>{formatCurrency(lastSavedOrder.totalFinal)}</strong> •
                Estoque atualizado.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleCopySummary}
              className="inline-flex items-center gap-1.5 rounded-xl bg-white border border-emerald-200 text-emerald-900 text-xs font-bold px-3.5 py-2 hover:bg-emerald-100/50 transition"
            >
              <Copy className="w-3.5 h-3.5" />
              Copiar Resumo
            </button>

            <a
              href={lastOrderWaUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold px-3.5 py-2 transition"
            >
              <MessageCircle className="w-3.5 h-3.5" />
              Enviar no WhatsApp
            </a>

            <button
              type="button"
              onClick={() => setLastSavedOrder(null)}
              className="p-1.5 rounded-full text-emerald-700 hover:bg-emerald-100"
              aria-label="Fechar confirmação"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* ESQUERDA: Seleção Rápida de Produtos */}
        <div className="lg:col-span-7 space-y-3.5">
          {/* Busca e filtro de categoria */}
          <div className="flex flex-col sm:flex-row gap-2.5">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-[#8C6E63] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Buscar doce para lançar..."
                className="w-full rounded-2xl bg-white border border-[#F3DFDD] pl-10 pr-8 py-2.5 text-sm text-[#4A2518] focus:outline-none focus:border-[#E08A87]"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#8C6E63] p-1"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <select
              value={catFilter}
              onChange={(e) => setCatFilter(e.target.value)}
              className="rounded-2xl bg-white border border-[#F3DFDD] px-3.5 py-2.5 text-sm text-[#4A2518] focus:outline-none focus:border-[#E08A87]"
            >
              <option value="">Todas categorias</option>
              {activeCategories.map((c) => (
                <option key={c.ID_Categoria} value={c.ID_Categoria}>
                  {c.Icone === 'chup-chup' ? '🍧' : c.Icone} {c.Nome}
                </option>
              ))}
            </select>
          </div>

          {/* Lista de Produtos */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {availableProducts.map((prod) => {
              const esgotado = isProdutoEsgotado(prod);
              const controlaEstoque = isSim(prod.Controlar_Estoque);
              const estoque = parseNumber(prod.Estoque_Atual, 0);
              const qtdNoPdv = qtyMap[prod.ID_Produto] || 0;
              const preco = getEffectivePrice(prod);

              return (
                <div
                  key={prod.ID_Produto}
                  className={`rounded-2xl bg-white border p-3 shadow-soft flex items-center gap-3 transition ${
                    qtdNoPdv > 0
                      ? 'border-[#E08A87] ring-2 ring-[#E08A87]/20'
                      : 'border-[#F3DFDD]'
                  } ${esgotado ? 'opacity-55' : ''}`}
                >
                  <div className="h-14 w-14 rounded-xl overflow-hidden bg-[#FDF4F3] shrink-0">
                    {prod.Foto_URL ? (
                      <img
                        src={prod.Foto_URL}
                        alt={prod.Nome}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="h-full w-full flex items-center justify-center text-xl">
                        🍰
                      </div>
                    )}
                  </div>

                  <div className="flex-1 min-w-0">
                    <h4 className="text-xs sm:text-sm font-bold text-[#4A2518] line-clamp-1">
                      {prod.Nome}
                    </h4>
                    <div className="flex items-center gap-2 mt-0.5 flex-wrap">
                      <span className="text-xs font-extrabold text-[#D66D69]">
                        {formatCurrency(preco)}
                      </span>
                      {controlaEstoque && (
                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                            estoque <= 0
                              ? 'bg-rose-100 text-rose-700'
                              : estoque <= 3
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-emerald-50 text-emerald-700'
                          }`}
                        >
                          <Package className="w-2.5 h-2.5" />
                          {estoque <= 0 ? 'Esgotado' : `Est: ${estoque}`}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Controles - / + */}
                  <div className="flex items-center gap-1 rounded-xl bg-[#FAF7F5] border border-[#F3DFDD] p-1 shrink-0">
                    <button
                      type="button"
                      disabled={qtdNoPdv <= 0}
                      onClick={() => handleChangeQty(prod, -1)}
                      className="flex h-7 w-7 items-center justify-center rounded-lg text-[#4A2518] hover:bg-white disabled:opacity-30 transition"
                      aria-label={`Remover ${prod.Nome}`}
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <span className="w-6 text-center text-xs font-extrabold text-[#4A2518]">
                      {qtdNoPdv}
                    </span>
                    <button
                      type="button"
                      disabled={
                        esgotado || (controlaEstoque && qtdNoPdv >= estoque)
                      }
                      onClick={() => handleChangeQty(prod, 1)}
                      className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#D66D69] text-white hover:bg-[#c25b57] disabled:bg-[#EAE0DC] disabled:text-[#8C6E63] transition"
                      aria-label={`Adicionar ${prod.Nome}`}
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* DIREITA: Resumo & Dados do Pedido Manual */}
        <form
          onSubmit={handleSubmitOrder}
          className="lg:col-span-5 rounded-3xl bg-white border border-[#F3DFDD] shadow-soft p-4 sm:p-5 space-y-4 lg:sticky lg:top-4"
        >
          <div className="flex items-center justify-between border-b border-[#F3DFDD] pb-3">
            <div>
              <h3 className="font-display text-lg font-bold text-[#4A2518]">
                Resumo do Pedido (PDV)
              </h3>
              <p className="text-[11px] text-[#8C6E63]">
                {items.reduce((s, i) => s + i.qtd, 0)} itens selecionados
              </p>
            </div>
            {items.length > 0 && (
              <button
                type="button"
                onClick={() => setItems([])}
                className="inline-flex items-center gap-1 text-xs font-semibold text-rose-600 hover:underline"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Limpar
              </button>
            )}
          </div>

          {/* Lista compacta de itens selecionados */}
          {items.length > 0 && (
            <div className="max-h-40 overflow-y-auto divide-y divide-[#F3DFDD]/70 rounded-2xl bg-[#FAF7F5] px-3">
              {items.map((it) => (
                <div
                  key={it.id}
                  className="py-2 flex items-center justify-between gap-2 text-xs"
                >
                  <span className="text-[#4A2518] truncate">
                    <strong>{it.qtd}x</strong> {it.nome}
                  </span>
                  <span className="font-bold text-[#4A2518] shrink-0">
                    {formatCurrency(it.preco * it.qtd)}
                  </span>
                </div>
              ))}
            </div>
          )}

          {/* Tipo de Atendimento */}
          <div>
            <label className="block text-xs font-bold text-[#4A2518] mb-1.5">
              Tipo de Atendimento
            </label>
            <div className="grid grid-cols-3 gap-2">
              {ATTENDANCE_TYPES.map((opt) => {
                const Icon = opt.icon;
                const active = tipoAtendimento === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setTipoAtendimento(opt.id)}
                    className={`flex flex-col items-center justify-center gap-1 rounded-xl border py-2 px-2 text-[11px] font-bold transition text-center ${
                      active
                        ? 'bg-[#FDF4F3] border-[#E08A87] text-[#4A2518]'
                        : 'bg-white border-[#F3DFDD] text-[#8C6E63]'
                    }`}
                  >
                    <Icon className="w-4 h-4 text-[#D66D69]" />
                    <span className="leading-tight">{opt.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Cliente rápido */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div>
              <label className="block text-xs font-bold text-[#4A2518] mb-1">
                WhatsApp (opcional)
              </label>
              <div className="relative">
                <input
                  type="tel"
                  value={whatsapp}
                  onChange={(e) => handleWhatsappChange(e.target.value)}
                  placeholder="(11) 99999-9999"
                  className="w-full rounded-xl bg-[#FAF7F5] border border-[#F3DFDD] px-3 py-2 text-xs text-[#4A2518] focus:bg-white focus:outline-none focus:border-[#E08A87]"
                />
                {searchingClient && (
                  <Loader2 className="w-3.5 h-3.5 text-[#E08A87] animate-spin absolute right-2.5 top-1/2 -translate-y-1/2" />
                )}
                {clientFound && !searchingClient && (
                  <UserCheck className="w-3.5 h-3.5 text-emerald-600 absolute right-2.5 top-1/2 -translate-y-1/2" />
                )}
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#4A2518] mb-1">
                Nome do Cliente
              </label>
              <input
                type="text"
                value={nomeCliente}
                onChange={(e) => setNomeCliente(e.target.value)}
                placeholder={
                  tipoAtendimento === 'BALCÃO' ? 'Cliente Balcão' : 'Nome'
                }
                className="w-full rounded-xl bg-[#FAF7F5] border border-[#F3DFDD] px-3 py-2 text-xs text-[#4A2518] focus:bg-white focus:outline-none focus:border-[#E08A87]"
              />
            </div>
          </div>

          {/* Endereço se for Entrega */}
          {tipoAtendimento === 'ENTREGA' && (
            <div className="space-y-2.5 rounded-2xl bg-[#FAF7F5] border border-[#F3DFDD] p-3">
              <div>
                <label className="block text-xs font-bold text-[#4A2518] mb-1">
                  Bairro *
                </label>
                <select
                  required
                  value={bairroSelecionado}
                  onChange={(e) => setBairroSelecionado(e.target.value)}
                  className="w-full rounded-xl bg-white border border-[#F3DFDD] px-3 py-2 text-xs text-[#4A2518] focus:outline-none focus:border-[#E08A87]"
                >
                  <option value="">Selecione o bairro...</option>
                  {activeBairros.map((b) => (
                    <option key={b.ID_Bairro || b.Bairro} value={b.Bairro}>
                      {b.Bairro} — {formatCurrency(b.Taxa_Entrega)}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#4A2518] mb-1">
                  Endereço *
                </label>
                <input
                  type="text"
                  required
                  value={endereco}
                  onChange={(e) => setEndereco(e.target.value)}
                  placeholder="Rua, número e complemento"
                  className="w-full rounded-xl bg-white border border-[#F3DFDD] px-3 py-2 text-xs text-[#4A2518] focus:outline-none focus:border-[#E08A87]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#4A2518] mb-1">
                  Referência (opcional)
                </label>
                <input
                  type="text"
                  value={referencia}
                  onChange={(e) => setReferencia(e.target.value)}
                  placeholder="Ponto de referência"
                  className="w-full rounded-xl bg-white border border-[#F3DFDD] px-3 py-2 text-xs text-[#4A2518] focus:outline-none focus:border-[#E08A87]"
                />
              </div>
            </div>
          )}

          {/* Pagamento */}
          <div>
            <label className="block text-xs font-bold text-[#4A2518] mb-1.5">
              Forma de Pagamento
            </label>
            <div className="grid grid-cols-3 gap-2">
              {PAYMENT_OPTIONS.map((opt) => {
                const Icon = opt.icon;
                const active = formaPagamento === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setFormaPagamento(opt.id)}
                    className={`flex items-center justify-center gap-1.5 rounded-xl border py-2 px-2 text-xs font-bold transition ${
                      active
                        ? 'bg-[#FDF4F3] border-[#E08A87] text-[#4A2518]'
                        : 'bg-white border-[#F3DFDD] text-[#8C6E63]'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5 text-[#D66D69]" />
                    {opt.label}
                  </button>
                );
              })}
            </div>

            {formaPagamento === 'Dinheiro' && (
              <input
                type="text"
                value={trocoPara}
                onChange={(e) => setTrocoPara(e.target.value)}
                placeholder="Troco para quanto? (ex: R$ 50,00)"
                className="mt-2 w-full rounded-xl bg-[#FAF7F5] border border-[#F3DFDD] px-3 py-2 text-xs text-[#4A2518] focus:bg-white focus:outline-none focus:border-[#E08A87]"
              />
            )}
          </div>

          {/* Cupom + Observações */}
          {appliedCupom ? (
            <div className="flex items-center justify-between rounded-xl bg-emerald-50 border border-emerald-200 px-3 py-2 text-xs">
              <span className="font-bold text-emerald-800 inline-flex items-center gap-1.5">
                <Tag className="w-3.5 h-3.5" />
                {appliedCupom.codigo} (-{formatCurrency(desconto)})
              </span>
              <button
                type="button"
                onClick={() => {
                  setAppliedCupom(null);
                  setCupomInput('');
                }}
                className="text-emerald-700"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <div className="flex gap-2">
              <input
                type="text"
                value={cupomInput}
                onChange={(e) => setCupomInput(e.target.value.toUpperCase())}
                placeholder="Cupom (opcional)"
                className="flex-1 rounded-xl bg-[#FAF7F5] border border-[#F3DFDD] px-3 py-2 text-xs uppercase text-[#4A2518] placeholder:normal-case focus:bg-white focus:outline-none focus:border-[#E08A87]"
              />
              <button
                type="button"
                disabled={cupomLoading || !cupomInput.trim() || items.length === 0}
                onClick={handleApplyCupom}
                className="rounded-xl bg-[#4A2518] text-white text-xs font-bold px-3.5 py-2 disabled:opacity-50"
              >
                {cupomLoading ? '...' : 'Aplicar'}
              </button>
            </div>
          )}

          <input
            type="text"
            value={observacoes}
            onChange={(e) => setObservacoes(e.target.value)}
            placeholder="Observações (opcional)"
            className="w-full rounded-xl bg-[#FAF7F5] border border-[#F3DFDD] px-3 py-2 text-xs text-[#4A2518] focus:bg-white focus:outline-none focus:border-[#E08A87]"
          />

          {/* Totais */}
          <div className="rounded-2xl bg-[#FAF7F5] border border-[#F3DFDD] p-3.5 space-y-1 text-xs">
            <div className="flex justify-between text-[#8C6E63]">
              <span>Subtotal</span>
              <span className="font-semibold text-[#4A2518]">
                {formatCurrency(subtotal)}
              </span>
            </div>
            {tipoAtendimento === 'ENTREGA' && (
              <div className="flex justify-between text-[#8C6E63]">
                <span>Taxa de Entrega</span>
                <span className="font-semibold text-[#4A2518]">
                  {formatCurrency(taxaEntrega)}
                </span>
              </div>
            )}
            {desconto > 0 && (
              <div className="flex justify-between text-emerald-700">
                <span>Desconto</span>
                <span className="font-bold">-{formatCurrency(desconto)}</span>
              </div>
            )}
            <div className="flex justify-between text-base font-extrabold text-[#4A2518] pt-1.5 border-t border-[#F3DFDD]">
              <span>Total Final</span>
              <span>{formatCurrency(totalFinal)}</span>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting || items.length === 0}
            className="w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-[#D66D69] hover:bg-[#c25b57] disabled:opacity-50 text-white font-bold py-3.5 text-sm shadow-sm transition active:scale-[0.98]"
          >
            {submitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Lançando Pedido...
              </>
            ) : (
              'Confirmar e Lançar Pedido'
            )}
          </button>
        </form>
      </div>
    </div>
  );
}
