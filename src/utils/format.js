export function formatCurrency(value) {
  const num = parseNumber(value);
  return num.toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  });
}

export function parseNumber(value, fallback = 0) {
  if (typeof value === 'number' && !Number.isNaN(value)) return value;
  if (value === null || value === undefined || value === '') return fallback;
  const cleaned = String(value)
    .replace(/R\$/gi, '')
    .replace(/\s/g, '')
    .replace(/\.(?=\d{3}(?:\D|$))/g, '')
    .replace(',', '.');
  const parsed = Number(cleaned);
  return Number.isNaN(parsed) ? fallback : parsed;
}

export function isSim(val) {
  if (val === true) return true;
  if (val === false || val === null || val === undefined) return false;
  const s = String(val).trim().toUpperCase();
  return s === 'SIM' || s === 'TRUE' || s === '1' || s === 'ATIVO' || s === 'S';
}

export function getEffectivePrice(produto) {
  const preco = parseNumber(produto?.Preco);
  const promo = parseNumber(produto?.Preco_Promocional);
  if (promo > 0 && promo < preco) {
    return promo;
  }
  return preco;
}

export function hasPromo(produto) {
  const preco = parseNumber(produto?.Preco);
  const promo = parseNumber(produto?.Preco_Promocional);
  return promo > 0 && promo < preco;
}

export function isProdutoEsgotado(produto) {
  const status = String(produto?.Status_Disponibilidade || '').trim().toUpperCase();
  if (status === 'ESGOTADO') return true;
  if (isSim(produto?.Controlar_Estoque)) {
    const est = parseNumber(produto?.Estoque_Atual, 0);
    if (est <= 0) return true;
  }
  return false;
}

export function isProdutoInativo(produto) {
  const status = String(produto?.Status_Disponibilidade || '').trim().toUpperCase();
  if (status === 'INATIVO') return true;
  if (produto?.Ativo !== undefined && produto?.Ativo !== '' && !isSim(produto?.Ativo)) {
    return true;
  }
  return false;
}

export function onlyDigits(str) {
  return String(str || '').replace(/\D/g, '');
}

export function formatPhoneBR(value) {
  const digits = onlyDigits(value).slice(0, 11);
  if (digits.length <= 2) return digits;
  if (digits.length <= 6) return `(${digits.slice(0, 2)}) ${digits.slice(2)}`;
  if (digits.length <= 10) {
    return `(${digits.slice(0, 2)}) ${digits.slice(2, 6)}-${digits.slice(6)}`;
  }
  return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`;
}

export function normalizeWhatsAppNumber(phone) {
  let digits = onlyDigits(phone);
  if (!digits) return '';
  if (digits.length === 10 || digits.length === 11) {
    digits = '55' + digits;
  }
  return digits;
}

export function buildWhatsAppOrderMessage(pedido, config) {
  const nomeLoja = config?.Nome_Loja || 'Delícias da Jane';
  const lines = [];
  lines.push(`🍰 *NOVO PEDIDO — ${nomeLoja}*`);
  if (pedido.idPedido) {
    lines.push(`🧾 *Pedido:* #${pedido.idPedido}`);
  }
  lines.push('');
  lines.push(`👤 *Cliente:* ${pedido.nomeCliente}`);
  lines.push(`📱 *WhatsApp:* ${pedido.whatsapp}`);
  lines.push('');
  lines.push(`🛍️ *ITENS DO PEDIDO:*`);
  (pedido.itens || []).forEach((item) => {
    const subtotalItem = parseNumber(item.preco) * parseNumber(item.qtd, 1);
    lines.push(`• ${item.qtd}x ${item.nome} — ${formatCurrency(subtotalItem)}`);
  });
  lines.push('');
  lines.push(`💰 *RESUMO DE VALORES:*`);
  lines.push(`• Subtotal: ${formatCurrency(pedido.subtotal)}`);
  if (pedido.tipoEntrega === 'ENTREGA') {
    lines.push(`• Taxa de entrega (${pedido.bairro}): ${formatCurrency(pedido.taxaEntrega)}`);
  } else {
    lines.push(`• Retirada no local: Grátis`);
  }
  if (parseNumber(pedido.desconto) > 0) {
    lines.push(
      `• Desconto${pedido.cupom ? ` (${pedido.cupom})` : ''}: -${formatCurrency(pedido.desconto)}`
    );
  }
  lines.push(`✨ *TOTAL FINAL: ${formatCurrency(pedido.totalFinal)}*`);
  lines.push('');
  if (pedido.tipoEntrega === 'ENTREGA') {
    lines.push(`🛵 *ENTREGA:*`);
    lines.push(`• Bairro: ${pedido.bairro}`);
    lines.push(`• Endereço: ${pedido.endereco}`);
    if (pedido.referencia) {
      lines.push(`• Referência: ${pedido.referencia}`);
    }
  } else {
    lines.push(`🏪 *RETIRADA NO LOCAL*`);
    if (config?.Endereco_Retirada) {
      lines.push(`• Endereço: ${config.Endereco_Retirada}`);
    }
  }
  lines.push('');
  lines.push(`💳 *PAGAMENTO:* ${pedido.formaPagamento}`);
  if (pedido.formaPagamento === 'Dinheiro' && pedido.trocoPara) {
    lines.push(`💵 *Troco para:* ${pedido.trocoPara}`);
  }
  if (pedido.observacoes) {
    lines.push('');
    lines.push(`📝 *Observações:* ${pedido.observacoes}`);
  }
  lines.push('');
  lines.push('Aguardo a confirmação! 🍓');
  return lines.join('\n');
}

export function buildWhatsAppUrl(phone, text) {
  const num = normalizeWhatsAppNumber(phone);
  return `https://wa.me/${num}?text=${encodeURIComponent(text)}`;
}

export function formatDateTimeBR(dateInput) {
  if (!dateInput) return '—';
  const d = new Date(dateInput);
  if (Number.isNaN(d.getTime())) return String(dateInput);
  return d.toLocaleString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function getGreeting() {
  const hour = new Date().getHours();
  if (hour < 12) return 'Bom dia! Que tal um doce hoje?';
  if (hour < 18) return 'Boa tarde! Que tal um doce hoje?';
  return 'Boa noite! Que tal um doce hoje?';
}
