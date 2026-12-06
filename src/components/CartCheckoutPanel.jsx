import React, { useEffect, useState } from 'react';
import {
  ShoppingBag,
  Trash2,
  Minus,
  Plus,
  Tag,
  Check,
  X,
  Bike,
  Store,
  CreditCard,
  Banknote,
  QrCode,
  Send,
  Loader2,
  AlertTriangle,
  ArrowLeft,
  UserCheck,
  MapPin,
  Clock,
} from 'lucide-react';
import {
  buildWhatsAppOrderMessage,
  buildWhatsAppUrl,
  formatCurrency,
  formatPhoneBR,
  isSim,
  onlyDigits,
  parseNumber,
} from '../utils/format';
import { buscarCliente, criarPedido, validarCupom } from '../services/api';

const PAYMENT_OPTIONS = [
  { id: 'PIX', label: 'PIX', icon: QrCode },
  { id: 'Cartão na Entrega', label: 'Cartão na Entrega', icon: CreditCard },
  { id: 'Dinheiro', label: 'Dinheiro', icon: Banknote },
];

export default function CartCheckoutPanel({
  cart,
  config,
  bairros,
  onUpdateQty,
  onRemoveItem,
  onClearCart,
  onOrderCreated,
  onShowToast,
  isSidebar = false,
}) {
  const [step, setStep] = useState('cart'); // 'cart' | 'checkout' | 'success'
  const [cupomInput, setCupomInput] = useState('');
  const [cupomLoading, setCupomLoading] = useState(false);
  const [appliedCupom, setAppliedCupom] = useState(null); // { codigo, tipo, desconto }

  // Dados do cliente
  const [whatsapp, setWhatsapp] = useState('');
  const [searchingClient, setSearchingClient] = useState(false);
  const [clientFound, setClientFound] = useState(false);
  const [nomeCliente, setNomeCliente] = useState('');
  const [tipoEntrega, setTipoEntrega] = useState('ENTREGA');
  const [bairroSelecionado, setBairroSelecionado] = useState('');
  const [endereco, setEndereco] = useState('');
  const [referencia, setReferencia] = useState('');
  const [formaPagamento, setFormaPagamento] = useState('PIX');
  const [trocoPara, setTrocoPara] = useState('');
  const [observacoes, setObservacoes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [lastOrder, setLastOrder] = useState(null);

  const activeBairros = (bairros || []).filter((b) => isSim(b.Ativo));
  const aceitaRetirada = isSim(config?.Aceita_Retirada);
  const lojaFechada = String(config?.Status_Loja || '').toUpperCase() === 'FECHADA';
  const pedidoMinimo = parseNumber(config?.Pedido_Minimo, 0);

  // Carrega dados salvos do cliente no localStorage para agilizar
  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('delicias_jane_cliente') || 'null');
      if (saved) {
        if (saved.whatsapp) setWhatsapp(formatPhoneBR(saved.whatsapp));
        if (saved.nomeCliente) setNomeCliente(saved.nomeCliente);
        if (saved.bairro) setBairroSelecionado(saved.bairro);
        if (saved.endereco) setEndereco(saved.endereco);
        if (saved.referencia) setReferencia(saved.referencia);
      }
    } catch {
      // ignore
    }
  }, []);

  // Volta para a sacola se esvaziar
  useEffect(() => {
    if (cart.length === 0 && step === 'checkout') {
      setStep('cart');
    }
  }, [cart.length, step]);

  const subtotal = cart.reduce((acc, item) => acc + item.preco * item.qtd, 0);
  const bairroObj = activeBairros.find(
    (b) => String(b.Bairro).toLowerCase() === String(bairroSelecionado).toLowerCase()
  );
  const taxaEntrega =
    tipoEntrega === 'ENTREGA' && bairroObj ? parseNumber(bairroObj.Taxa_Entrega, 0) : 0;
  const desconto = appliedCupom ? Math.min(subtotal, parseNumber(appliedCupom.desconto, 0)) : 0;
  const totalFinal = Math.max(0, subtotal + taxaEntrega - desconto);
  const faltaMinimo = Math.max(0, pedidoMinimo - subtotal);

  // Busca automática de cliente recorrente ao digitar WhatsApp com 10-11 dígitos
  const handleWhatsappChange = async (value) => {
    const formatted = formatPhoneBR(value);
    setWhatsapp(formatted);
    setClientFound(false);

    const digits = onlyDigits(formatted);
    if (digits.length === 11 || digits.length === 10) {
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
          onShowToast('Que bom te ver de volta! Seus dados foram preenchidos.', 'success');
        }
      } catch {
        // silencioso se não encontrar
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
        onShowToast(
          `Cupom ${res.codigo || code} aplicado! Desconto de ${formatCurrency(res.desconto)}.`,
          'success'
        );
      } else {
        setAppliedCupom(null);
        onShowToast(res?.mensagem || 'Cupom inválido ou não aplicável.', 'warning');
      }
    } catch (err) {
      onShowToast(err.message || 'Não foi possível validar o cupom.', 'error');
    } finally {
      setCupomLoading(false);
    }
  };

  const handleRemoveCupom = () => {
    setAppliedCupom(null);
    setCupomInput('');
  };

  const handleSubmitOrder = async (e) => {
    e.preventDefault();
    if (cart.length === 0) return;

    if (faltaMinimo > 0) {
      onShowToast(
        `O pedido mínimo é de ${formatCurrency(pedidoMinimo)}. Falta ${formatCurrency(faltaMinimo)}.`,
        'warning'
      );
      return;
    }

    const digits = onlyDigits(whatsapp);
    if (digits.length < 10) {
      onShowToast('Informe um número de WhatsApp válido com DDD.', 'warning');
      return;
    }
    if (!nomeCliente.trim()) {
      onShowToast('Informe seu nome para identificarmos o pedido.', 'warning');
      return;
    }
    if (tipoEntrega === 'ENTREGA') {
      if (!bairroSelecionado) {
        onShowToast('Selecione o bairro para entrega.', 'warning');
        return;
      }
      if (!endereco.trim()) {
        onShowToast('Informe o endereço completo para entrega.', 'warning');
        return;
      }
    }

    const dadosPedido = {
      nomeCliente: nomeCliente.trim(),
      whatsapp: digits,
      tipoEntrega,
      bairro: tipoEntrega === 'ENTREGA' ? bairroSelecionado : 'Retirada no Local',
      endereco:
        tipoEntrega === 'ENTREGA'
          ? endereco.trim()
          : config?.Endereco_Retirada || 'Retirada no Local',
      referencia: tipoEntrega === 'ENTREGA' ? referencia.trim() : '',
      itens: cart.map((item) => ({
        id: item.id,
        nome: item.nome,
        qtd: item.qtd,
        preco: item.preco,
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
        const idPedido = res.idPedido || res.ID_Pedido || `DJ-${Date.now().toString().slice(-4)}`;
        const pedidoCompleto = {
          ...dadosPedido,
          idPedido,
          dataHora: new Date().toISOString(),
          status: 'NOVO',
        };

        // Salva dados do cliente localmente para próximos pedidos
        try {
          localStorage.setItem(
            'delicias_jane_cliente',
            JSON.stringify({
              whatsapp: digits,
              nomeCliente: nomeCliente.trim(),
              bairro: bairroSelecionado,
              endereco: endereco.trim(),
              referencia: referencia.trim(),
            })
          );
        } catch {
          // ignore
        }

        const msg = buildWhatsAppOrderMessage(pedidoCompleto, config);
        const waUrl = buildWhatsAppUrl(config?.WhatsApp_Loja, msg);

        setLastOrder({ ...pedidoCompleto, waUrl });
        onOrderCreated(pedidoCompleto);
        onClearCart();
        setAppliedCupom(null);
        setCupomInput('');
        setObservacoes('');
        setTrocoPara('');
        setStep('success');

        onShowToast(`Pedido #${idPedido} registrado! Abrindo WhatsApp...`, 'success');

        // Abre automaticamente o WhatsApp
        window.open(waUrl, '_blank', 'noopener,noreferrer');
      } else {
        onShowToast(res?.mensagem || 'Não foi possível concluir o pedido.', 'error');
      }
    } catch (err) {
      onShowToast(err.message || 'Erro de conexão ao enviar o pedido.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  // Tela de sucesso após envio do pedido
  if (step === 'success' && lastOrder) {
    return (
      <div
        className={`rounded-3xl bg-white border border-[#F3DFDD] shadow-soft p-6 text-center ${
          isSidebar ? 'sticky top-24' : ''
        }`}
      >
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-50 text-emerald-600 mb-4">
          <Check className="w-8 h-8 stroke-[2.5]" />
        </div>
        <h3 className="font-display text-2xl font-bold text-[#4A2518]">
          Pedido Enviado!
        </h3>
        <p className="mt-1.5 text-sm text-[#8C6E63]">
          Seu pedido <strong className="text-[#4A2518]">#{lastOrder.idPedido}</strong> foi
          registrado com sucesso no valor de{' '}
          <strong className="text-[#4A2518]">{formatCurrency(lastOrder.totalFinal)}</strong>.
        </p>

        <div className="mt-5 rounded-2xl bg-[#FDF4F3] p-4 text-xs text-[#4A2518] text-left space-y-1.5">
          <p className="font-bold">Caso o WhatsApp não tenha aberto automaticamente:</p>
          <p className="text-[#8C6E63]">
            Clique no botão abaixo para enviar o resumo do pedido para a Jane.
          </p>
        </div>

        <a
          href={lastOrder.waUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-5 w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-3.5 px-4 text-sm shadow-sm transition"
        >
          <Send className="w-4 h-4" />
          Abrir Pedido no WhatsApp
        </a>

        <button
          type="button"
          onClick={() => setStep('cart')}
          className="mt-3 w-full rounded-2xl bg-[#FAF7F5] hover:bg-[#FDF4F3] text-[#4A2518] font-semibold py-3 text-sm transition"
        >
          Fazer Novo Pedido
        </button>
      </div>
    );
  }

  return (
    <div
      className={`rounded-3xl bg-white border border-[#F3DFDD] shadow-soft flex flex-col overflow-hidden ${
        isSidebar ? 'sticky top-24 max-h-[calc(100vh-7.5rem)]' : ''
      }`}
    >
      {/* Cabeçalho da Sacola / Checkout */}
      <div className="flex items-center justify-between px-5 py-4 border-b border-[#F3DFDD] bg-[#FDF4F3]/60 shrink-0">
        <div className="flex items-center gap-2.5">
          {step === 'checkout' ? (
            <button
              type="button"
              onClick={() => setStep('cart')}
              className="flex h-8 w-8 items-center justify-center rounded-full bg-white text-[#4A2518] shadow-xs hover:bg-[#FAF7F5] transition"
              aria-label="Voltar para a sacola"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
          ) : (
            <span className="flex h-9 w-9 items-center justify-center rounded-2xl bg-[#E08A87]/20 text-[#D66D69]">
              <ShoppingBag className="w-5 h-5" />
            </span>
          )}
          <div>
            <h2 className="text-base font-extrabold text-[#4A2518] leading-tight">
              {step === 'checkout' ? 'Finalizar Pedido' : 'Sua Sacola'}
            </h2>
            <p className="text-xs text-[#8C6E63]">
              {cart.reduce((s, i) => s + i.qtd, 0)}{' '}
              {cart.reduce((s, i) => s + i.qtd, 0) === 1 ? 'item' : 'itens'}
            </p>
          </div>
        </div>

        {step === 'cart' && cart.length > 0 && (
          <button
            type="button"
            onClick={onClearCart}
            className="text-xs font-semibold text-[#8C6E63] hover:text-rose-600 transition"
          >
            Limpar
          </button>
        )}
      </div>

      {/* Corpo */}
      {cart.length === 0 ? (
        <div className="p-8 text-center">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[#FDF4F3] text-3xl mb-3">
            🛍️
          </div>
          <h3 className="font-display text-lg font-bold text-[#4A2518]">
            Sua sacola está vazia
          </h3>
          <p className="mt-1 text-xs text-[#8C6E63] max-w-[240px] mx-auto leading-relaxed">
            Explore nossos doces artesanais e adicione suas delícias favoritas!
          </p>
        </div>
      ) : step === 'cart' ? (
        <>
          {/* Lista de itens */}
          <div className="flex-1 overflow-y-auto divide-y divide-[#F3DFDD]/70 px-5">
            {cart.map((item) => (
              <div key={item.id} className="py-3.5 flex items-center gap-3">
                <div className="h-14 w-14 rounded-2xl overflow-hidden bg-[#FDF4F3] shrink-0">
                  {item.foto ? (
                    <img
                      src={item.foto}
                      alt={item.nome}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="h-full w-full flex items-center justify-center text-xl">
                      🍰
                    </div>
                  )}
                </div>

                <div className="flex-1 min-w-0">
                  <h4 className="text-sm font-bold text-[#4A2518] truncate">{item.nome}</h4>
                  <p className="text-xs font-semibold text-[#D66D69] mt-0.5">
                    {formatCurrency(item.preco * item.qtd)}
                  </p>
                </div>

                <div className="flex items-center gap-1.5 rounded-xl bg-[#FAF7F5] border border-[#F3DFDD] p-1">
                  <button
                    type="button"
                    onClick={() =>
                      item.qtd <= 1 ? onRemoveItem(item.id) : onUpdateQty(item.id, item.qtd - 1)
                    }
                    className="flex h-7 w-7 items-center justify-center rounded-lg text-[#4A2518] hover:bg-white transition"
                    aria-label="Diminuir quantidade"
                  >
                    {item.qtd <= 1 ? (
                      <Trash2 className="w-3.5 h-3.5 text-rose-500" />
                    ) : (
                      <Minus className="w-3.5 h-3.5" />
                    )}
                  </button>
                  <span className="w-6 text-center text-xs font-extrabold text-[#4A2518]">
                    {item.qtd}
                  </span>
                  <button
                    type="button"
                    onClick={() => onUpdateQty(item.id, item.qtd + 1)}
                    className="flex h-7 w-7 items-center justify-center rounded-lg text-[#4A2518] hover:bg-white transition"
                    aria-label="Aumentar quantidade"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Cupom + Resumo + Botão Continuar */}
          <div className="border-t border-[#F3DFDD] bg-[#FAF7F5]/70 p-5 space-y-4 shrink-0">
            {/* Cupom */}
            {appliedCupom ? (
              <div className="flex items-center justify-between rounded-2xl bg-emerald-50 border border-emerald-200 px-3.5 py-2.5 text-xs">
                <div className="flex items-center gap-2 text-emerald-800 font-bold">
                  <Tag className="w-4 h-4" />
                  <span>
                    Cupom {appliedCupom.codigo} (-{formatCurrency(desconto)})
                  </span>
                </div>
                <button
                  type="button"
                  onClick={handleRemoveCupom}
                  className="text-emerald-700 hover:text-emerald-900 p-0.5"
                  aria-label="Remover cupom"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <Tag className="w-4 h-4 text-[#8C6E63] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={cupomInput}
                    onChange={(e) => setCupomInput(e.target.value.toUpperCase())}
                    placeholder="Cupom de desconto"
                    className="w-full rounded-xl bg-white border border-[#F3DFDD] pl-9 pr-3 py-2.5 text-xs font-semibold uppercase text-[#4A2518] placeholder:normal-case placeholder:font-normal placeholder:text-[#8C6E63]/70 focus:outline-none focus:border-[#E08A87]"
                  />
                </div>
                <button
                  type="button"
                  disabled={cupomLoading || !cupomInput.trim()}
                  onClick={handleApplyCupom}
                  className="rounded-xl bg-[#4A2518] hover:bg-[#3b1c12] disabled:opacity-50 text-white px-4 py-2.5 text-xs font-bold transition"
                >
                  {cupomLoading ? '...' : 'Aplicar'}
                </button>
              </div>
            )}

            {/* Barra de Pedido Mínimo */}
            {faltaMinimo > 0 && (
              <div className="rounded-2xl bg-amber-50 border border-amber-200 px-3.5 py-2.5 text-xs text-amber-900 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                <span>
                  Pedido mínimo de <strong>{formatCurrency(pedidoMinimo)}</strong>. Adicione mais{' '}
                  <strong>{formatCurrency(faltaMinimo)}</strong>.
                </span>
              </div>
            )}

            {/* Totais */}
            <div className="space-y-1.5 text-sm">
              <div className="flex justify-between text-[#8C6E63]">
                <span>Subtotal</span>
                <span className="font-semibold text-[#4A2518]">{formatCurrency(subtotal)}</span>
              </div>
              {desconto > 0 && (
                <div className="flex justify-between text-emerald-700">
                  <span>Desconto</span>
                  <span className="font-bold">-{formatCurrency(desconto)}</span>
                </div>
              )}
              <div className="flex justify-between text-base font-extrabold text-[#4A2518] pt-1.5 border-t border-[#F3DFDD]">
                <span>Total parcial</span>
                <span>{formatCurrency(subtotal - desconto)}</span>
              </div>
            </div>

            <button
              type="button"
              disabled={faltaMinimo > 0}
              onClick={() => setStep('checkout')}
              className="w-full rounded-2xl bg-[#D66D69] hover:bg-[#c25b57] disabled:bg-[#EAE0DC] disabled:text-[#8C6E63] text-white font-bold py-3.5 px-4 text-sm shadow-sm transition active:scale-[0.98]"
            >
              Continuar para Entrega &amp; Pagamento
            </button>
          </div>
        </>
      ) : (
        /* FORMULÁRIO DE CHECKOUT */
        <form onSubmit={handleSubmitOrder} className="flex-1 overflow-y-auto p-5 space-y-4">
          {lojaFechada && (
            <div className="rounded-2xl bg-amber-50 border border-amber-200 p-3.5 text-xs text-amber-900 flex items-start gap-2.5">
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <div>
                <p className="font-bold">Atenção: Loja fechada no momento</p>
                <p className="mt-0.5 opacity-90">
                  {config?.Mensagem_Loja_Fechada ||
                    'Você pode enviar seu pedido para agendamento assim que abrirmos.'}
                </p>
              </div>
            </div>
          )}

          {/* WhatsApp com busca automática */}
          <div>
            <label className="block text-xs font-bold text-[#4A2518] mb-1.5">
              Seu WhatsApp *
            </label>
            <div className="relative">
              <input
                type="tel"
                required
                value={whatsapp}
                onChange={(e) => handleWhatsappChange(e.target.value)}
                placeholder="(11) 99999-9999"
                className="w-full rounded-xl bg-[#FAF7F5] border border-[#F3DFDD] px-3.5 py-2.5 text-sm text-[#4A2518] focus:bg-white focus:outline-none focus:border-[#E08A87]"
              />
              {searchingClient && (
                <Loader2 className="w-4 h-4 text-[#E08A87] animate-spin absolute right-3 top-1/2 -translate-y-1/2" />
              )}
              {clientFound && !searchingClient && (
                <UserCheck className="w-4 h-4 text-emerald-600 absolute right-3 top-1/2 -translate-y-1/2" />
              )}
            </div>
            <p className="mt-1 text-[11px] text-[#8C6E63]">
              Já pediu antes? Seus dados serão preenchidos automaticamente!
            </p>
          </div>

          {/* Nome */}
          <div>
            <label className="block text-xs font-bold text-[#4A2518] mb-1.5">
              Seu Nome *
            </label>
            <input
              type="text"
              required
              value={nomeCliente}
              onChange={(e) => setNomeCliente(e.target.value)}
              placeholder="Como podemos te chamar?"
              className="w-full rounded-xl bg-[#FAF7F5] border border-[#F3DFDD] px-3.5 py-2.5 text-sm text-[#4A2518] focus:bg-white focus:outline-none focus:border-[#E08A87]"
            />
          </div>

          {/* Tipo de Entrega */}
          <div>
            <label className="block text-xs font-bold text-[#4A2518] mb-1.5">
              Como deseja receber?
            </label>
            <div className={`grid gap-2 ${aceitaRetirada ? 'grid-cols-2' : 'grid-cols-1'}`}>
              <button
                type="button"
                onClick={() => setTipoEntrega('ENTREGA')}
                className={`flex items-center justify-center gap-2 rounded-xl border py-2.5 px-3 text-xs font-bold transition ${
                  tipoEntrega === 'ENTREGA'
                    ? 'bg-[#FDF4F3] border-[#E08A87] text-[#4A2518]'
                    : 'bg-white border-[#F3DFDD] text-[#8C6E63]'
                }`}
              >
                <Bike className="w-4 h-4 text-[#D66D69]" />
                Entrega
              </button>

              {aceitaRetirada && (
                <button
                  type="button"
                  onClick={() => setTipoEntrega('RETIRADA')}
                  className={`flex items-center justify-center gap-2 rounded-xl border py-2.5 px-3 text-xs font-bold transition ${
                    tipoEntrega === 'RETIRADA'
                      ? 'bg-[#FDF4F3] border-[#E08A87] text-[#4A2518]'
                      : 'bg-white border-[#F3DFDD] text-[#8C6E63]'
                  }`}
                >
                  <Store className="w-4 h-4 text-[#D66D69]" />
                  Retirar na Loja
                </button>
              )}
            </div>
          </div>

          {/* Campos de Endereço ou Info de Retirada */}
          {tipoEntrega === 'ENTREGA' ? (
            <div className="space-y-3 rounded-2xl bg-[#FAF7F5] p-3.5 border border-[#F3DFDD]">
              <div>
                <label className="block text-xs font-bold text-[#4A2518] mb-1">
                  Bairro *
                </label>
                <select
                  required
                  value={bairroSelecionado}
                  onChange={(e) => setBairroSelecionado(e.target.value)}
                  className="w-full rounded-xl bg-white border border-[#F3DFDD] px-3 py-2.5 text-sm text-[#4A2518] focus:outline-none focus:border-[#E08A87]"
                >
                  <option value="">Selecione seu bairro...</option>
                  {activeBairros.map((b) => (
                    <option key={b.ID_Bairro || b.Bairro} value={b.Bairro}>
                      {b.Bairro} — {formatCurrency(b.Taxa_Entrega)}
                      {b.Tempo_Estimado ? ` (${b.Tempo_Estimado})` : ''}
                    </option>
                  ))}
                </select>
                {bairroObj?.Tempo_Estimado && (
                  <p className="mt-1.5 inline-flex items-center gap-1 text-[11px] font-semibold text-[#D66D69]">
                    <Clock className="w-3 h-3" />
                    Tempo estimado: {bairroObj.Tempo_Estimado}
                  </p>
                )}
              </div>

              <div>
                <label className="block text-xs font-bold text-[#4A2518] mb-1">
                  Endereço Completo (Rua, Número, Apto) *
                </label>
                <input
                  type="text"
                  required
                  value={endereco}
                  onChange={(e) => setEndereco(e.target.value)}
                  placeholder="Ex: Rua das Flores, 120 - Apto 32"
                  className="w-full rounded-xl bg-white border border-[#F3DFDD] px-3 py-2.5 text-sm text-[#4A2518] focus:outline-none focus:border-[#E08A87]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#4A2518] mb-1">
                  Ponto de Referência (opcional)
                </label>
                <input
                  type="text"
                  value={referencia}
                  onChange={(e) => setReferencia(e.target.value)}
                  placeholder="Ex: Próximo à padaria, portão creme"
                  className="w-full rounded-xl bg-white border border-[#F3DFDD] px-3 py-2.5 text-sm text-[#4A2518] focus:outline-none focus:border-[#E08A87]"
                />
              </div>
            </div>
          ) : (
            <div className="rounded-2xl bg-[#FDF4F3] border border-[#F3DFDD] p-3.5 text-xs text-[#4A2518] flex items-start gap-2.5">
              <MapPin className="w-4 h-4 text-[#D66D69] shrink-0 mt-0.5" />
              <div>
                <p className="font-bold">Endereço para Retirada (Grátis)</p>
                <p className="mt-0.5 text-[#8C6E63]">
                  {config?.Endereco_Retirada || 'Consulte o endereço pelo WhatsApp após confirmar.'}
                </p>
              </div>
            </div>
          )}

          {/* Forma de Pagamento */}
          <div>
            <label className="block text-xs font-bold text-[#4A2518] mb-1.5">
              Forma de Pagamento
            </label>
            <div className="grid grid-cols-3 gap-2">
              {PAYMENT_OPTIONS.map((opt) => {
                const Icon = opt.icon;
                const selected = formaPagamento === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setFormaPagamento(opt.id)}
                    className={`flex flex-col items-center justify-center gap-1 rounded-xl border py-2.5 px-2 text-[11px] font-bold transition text-center ${
                      selected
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

            {formaPagamento === 'Dinheiro' && (
              <div className="mt-2.5">
                <label className="block text-xs font-semibold text-[#4A2518] mb-1">
                  Precisa de troco para quanto?
                </label>
                <input
                  type="text"
                  value={trocoPara}
                  onChange={(e) => setTrocoPara(e.target.value)}
                  placeholder="Ex: R$ 50,00 (ou deixe vazio se não precisar)"
                  className="w-full rounded-xl bg-[#FAF7F5] border border-[#F3DFDD] px-3 py-2 text-sm text-[#4A2518] focus:bg-white focus:outline-none focus:border-[#E08A87]"
                />
              </div>
            )}
          </div>

          {/* Observações */}
          <div>
            <label className="block text-xs font-bold text-[#4A2518] mb-1.5">
              Observações (opcional)
            </label>
            <textarea
              rows={2}
              value={observacoes}
              onChange={(e) => setObservacoes(e.target.value)}
              placeholder="Ex: Enviar guardanapo, sem canela, bilhetinho de aniversário..."
              className="w-full rounded-xl bg-[#FAF7F5] border border-[#F3DFDD] px-3.5 py-2.5 text-sm text-[#4A2518] focus:bg-white focus:outline-none focus:border-[#E08A87] resize-none"
            />
          </div>

          {/* Resumo Final */}
          <div className="rounded-2xl bg-[#FAF7F5] border border-[#F3DFDD] p-4 space-y-1.5 text-xs">
            <div className="flex justify-between text-[#8C6E63]">
              <span>Subtotal</span>
              <span className="font-semibold text-[#4A2518]">{formatCurrency(subtotal)}</span>
            </div>
            <div className="flex justify-between text-[#8C6E63]">
              <span>
                {tipoEntrega === 'ENTREGA'
                  ? `Entrega${bairroSelecionado ? ` (${bairroSelecionado})` : ''}`
                  : 'Retirada no local'}
              </span>
              <span className="font-semibold text-[#4A2518]">
                {tipoEntrega === 'RETIRADA' ? 'Grátis' : formatCurrency(taxaEntrega)}
              </span>
            </div>
            {desconto > 0 && (
              <div className="flex justify-between text-emerald-700">
                <span>Desconto ({appliedCupom?.codigo})</span>
                <span className="font-bold">-{formatCurrency(desconto)}</span>
              </div>
            )}
            <div className="flex justify-between text-base font-extrabold text-[#4A2518] pt-2 border-t border-[#F3DFDD]">
              <span>Total Final</span>
              <span>{formatCurrency(totalFinal)}</span>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full flex items-center justify-center gap-2 rounded-2xl bg-[#D66D69] hover:bg-[#c25b57] disabled:opacity-60 text-white font-bold py-3.5 px-4 text-sm shadow-sm transition active:scale-[0.98]"
          >
            {submitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Registrando Pedido...
              </>
            ) : (
              <>
                <Send className="w-4 h-4" />
                Enviar Pedido no WhatsApp
              </>
            )}
          </button>
        </form>
      )}
    </div>
  );
}
