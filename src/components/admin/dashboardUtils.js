import { isProdutoEsgotado, isProdutoInativo, isSim, parseNumber } from '../../utils/format';

export function parseOrderDate(pedido) {
  const raw = pedido?.Data_Hora || pedido?.Data || pedido?.dataHora || pedido?.data;
  if (!raw) return null;
  if (raw instanceof Date && !Number.isNaN(raw.getTime())) return raw;

  const str = String(raw).trim();
  if (!str) return null;

  // Formato brasileiro DD/MM/YYYY [HH:mm[:ss]]
  const brMatch = str.match(
    /^(\d{2})\/(\d{2})\/(\d{4})(?:[,\s]+(\d{2}):(\d{2})(?::(\d{2}))?)?/
  );
  if (brMatch) {
    const [, dd, mm, yyyy, hh = '0', min = '0', ss = '0'] = brMatch;
    const d = new Date(
      Number(yyyy),
      Number(mm) - 1,
      Number(dd),
      Number(hh),
      Number(min),
      Number(ss)
    );
    return Number.isNaN(d.getTime()) ? null : d;
  }

  const parsed = new Date(str);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

export function getLocalYmd(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getOrderStatusNorm(pedido) {
  const raw =
    pedido?.Status_Pedido ??
    pedido?.Status ??
    pedido?.status_pedido ??
    pedido?.status ??
    '';
  return String(raw).trim().toUpperCase() || 'NOVO';
}

export function parseOrderItemsList(pedido) {
  if (Array.isArray(pedido?.Itens)) return pedido.Itens;
  if (Array.isArray(pedido?.itens)) return pedido.itens;
  const raw = pedido?.Itens_JSON || pedido?.itensJson || '';
  if (!raw) return [];
  if (typeof raw === 'string') {
    try {
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }
  return [];
}

export function filterOrdersByPeriod(pedidos, period, customStart, customEnd) {
  const now = new Date();
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);
  const todayEnd = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);

  return (pedidos || []).filter((p) => {
    if (period === 'all') return true;
    const d = parseOrderDate(p);
    if (!d) return false;

    if (period === 'today') {
      return d >= todayStart && d <= todayEnd;
    }
    if (period === '7d') {
      const start7 = new Date(todayStart);
      start7.setDate(start7.getDate() - 6);
      return d >= start7 && d <= todayEnd;
    }
    if (period === 'month') {
      const monthStart = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0);
      return d >= monthStart && d <= todayEnd;
    }
    if (period === 'custom') {
      if (customStart) {
        const [y, m, day] = customStart.split('-').map(Number);
        const s = new Date(y, m - 1, day, 0, 0, 0, 0);
        if (d < s) return false;
      }
      if (customEnd) {
        const [y, m, day] = customEnd.split('-').map(Number);
        const e = new Date(y, m - 1, day, 23, 59, 59, 999);
        if (d > e) return false;
      }
      return true;
    }
    return true;
  });
}

const WEEKDAYS = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];

export function computeDashboardMetrics({
  pedidos = [],
  produtos = [],
  clientes = [],
  period = 'month',
  customStart = '',
  customEnd = '',
}) {
  const productById = {};
  const productByName = {};
  produtos.forEach((pr) => {
    if (pr.ID_Produto) productById[String(pr.ID_Produto).trim()] = pr;
    if (pr.Nome) productByName[String(pr.Nome).trim().toLowerCase()] = pr;
  });

  // Pedidos do dia atual (independente do filtro global)
  const todayYmd = getLocalYmd(new Date());
  const todayValidOrders = pedidos.filter((p) => {
    if (getOrderStatusNorm(p) === 'CANCELADO') return false;
    const d = parseOrderDate(p);
    return d ? getLocalYmd(d) === todayYmd : false;
  });
  const faturamentoHoje = todayValidOrders.reduce(
    (acc, p) => acc + parseNumber(p.Total_Final ?? p.totalFinal, 0),
    0
  );

  // Pedidos filtrados pelo período selecionado
  const periodOrders = filterOrdersByPeriod(pedidos, period, customStart, customEnd);
  const canceledOrders = periodOrders.filter(
    (p) => getOrderStatusNorm(p) === 'CANCELADO'
  );
  const validOrders = periodOrders.filter(
    (p) => getOrderStatusNorm(p) !== 'CANCELADO'
  );

  const faturamentoTotal = validOrders.reduce(
    (acc, p) => acc + parseNumber(p.Total_Final ?? p.totalFinal, 0),
    0
  );
  const totalTaxasEntrega = validOrders.reduce(
    (acc, p) => acc + parseNumber(p.Taxa_Entrega ?? p.taxaEntrega, 0),
    0
  );
  const totalDescontos = validOrders.reduce(
    (acc, p) => acc + parseNumber(p.Desconto ?? p.desconto, 0),
    0
  );
  const totalProdutos = validOrders.reduce((acc, p) => {
    const sub = parseNumber(p.Subtotal ?? p.subtotal, -1);
    if (sub >= 0) return acc + sub;
    const tot = parseNumber(p.Total_Final ?? p.totalFinal, 0);
    const tx = parseNumber(p.Taxa_Entrega ?? p.taxaEntrega, 0);
    const desc = parseNumber(p.Desconto ?? p.desconto, 0);
    return acc + Math.max(0, tot - tx + desc);
  }, 0);

  const deliveredCount = validOrders.filter(
    (p) => getOrderStatusNorm(p) === 'ENTREGUE'
  ).length;
  const completionRate =
    validOrders.length > 0 ? Math.round((deliveredCount / validOrders.length) * 100) : 0;
  const ticketMedio = validOrders.length > 0 ? faturamentoTotal / validOrders.length : 0;
  const canceledRate =
    periodOrders.length > 0
      ? Math.round((canceledOrders.length / periodOrders.length) * 100)
      : 0;

  // Saúde do Estoque
  const activeProducts = produtos.filter((p) => !isProdutoInativo(p));
  const controlledProducts = activeProducts.filter((p) => isSim(p.Controlar_Estoque));
  const stockAlerts = controlledProducts
    .filter((p) => parseNumber(p.Estoque_Atual, 0) <= 3)
    .sort((a, b) => parseNumber(a.Estoque_Atual, 0) - parseNumber(b.Estoque_Atual, 0));
  const outOfStockCount = controlledProducts.filter(
    (p) => isProdutoEsgotado(p) || parseNumber(p.Estoque_Atual, 0) <= 0
  ).length;
  const lowStockCount = stockAlerts.length - outOfStockCount;

  // Base de Clientes & Recorrência
  // Se a aba Clientes vier preenchida, usa ela; senão deriva dos pedidos
  let totalClientes = clientes.length;
  let recurrentClients = 0;
  let topClients = [];

  if (clientes.length > 0) {
    recurrentClients = clientes.filter(
      (c) => parseNumber(c.Total_Pedidos ?? c.totalPedidos, 0) > 1
    ).length;
    topClients = [...clientes]
      .sort(
        (a, b) =>
          parseNumber(b.Valor_Total_Gasto ?? b.Total_Gasto, 0) -
          parseNumber(a.Valor_Total_Gasto ?? a.Total_Gasto, 0)
      )
      .slice(0, 5)
      .map((c) => ({
        nome: c.Nome || c.Nome_Cliente || 'Cliente',
        whatsapp: c.WhatsApp || c.Whatsapp || '',
        bairro: c.Bairro || '',
        totalPedidos: parseNumber(c.Total_Pedidos ?? c.totalPedidos, 0),
        totalGasto: parseNumber(c.Valor_Total_Gasto ?? c.Total_Gasto, 0),
      }));
  } else {
    const clientMap = {};
    pedidos
      .filter((p) => getOrderStatusNorm(p) !== 'CANCELADO')
      .forEach((p) => {
        const key = String(p.WhatsApp || p.Whatsapp || p.Nome_Cliente || 'anon').trim();
        if (!clientMap[key]) {
          clientMap[key] = {
            nome: p.Nome_Cliente || 'Cliente',
            whatsapp: p.WhatsApp || p.Whatsapp || '',
            bairro: p.Bairro || '',
            totalPedidos: 0,
            totalGasto: 0,
          };
        }
        clientMap[key].totalPedidos += 1;
        clientMap[key].totalGasto += parseNumber(p.Total_Final ?? p.totalFinal, 0);
      });
    const list = Object.values(clientMap);
    totalClientes = list.length;
    recurrentClients = list.filter((c) => c.totalPedidos > 1).length;
    topClients = list.sort((a, b) => b.totalGasto - a.totalGasto).slice(0, 5);
  }

  const recurrencePct =
    totalClientes > 0 ? Math.round((recurrentClients / totalClientes) * 100) : 0;

  // Evolução Diária (Faturamento e Pedidos)
  const dailyMap = {};
  validOrders.forEach((p) => {
    const d = parseOrderDate(p);
    if (!d) return;
    const ymd = getLocalYmd(d);
    if (!dailyMap[ymd]) {
      dailyMap[ymd] = {
        ymd,
        label: `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}`,
        revenue: 0,
        orders: 0,
      };
    }
    dailyMap[ymd].revenue += parseNumber(p.Total_Final ?? p.totalFinal, 0);
    dailyMap[ymd].orders += 1;
  });
  const dailySeries = Object.values(dailyMap).sort((a, b) => a.ymd.localeCompare(b.ymd));

  // Itens -> Categorias & Top 5 Doces (Curva ABC)
  const categoryMap = {};
  const productSalesMap = {};

  validOrders.forEach((p) => {
    const items = parseOrderItemsList(p);
    items.forEach((it) => {
      const idKey = String(it.id || it.ID_Produto || '').trim();
      const nameKey = String(it.nome || it.Nome || '').trim().toLowerCase();
      const prod = productById[idKey] || productByName[nameKey] || null;

      const qty = Math.max(1, parseNumber(it.qtd ?? it.quantidade, 1));
      const price = parseNumber(it.preco ?? it.Preco, 0);
      const rev = qty * price;
      const catName = prod?.Categoria_Nome || 'Outros Doces';
      const prodName = it.nome || prod?.Nome || 'Doce Artesanal';

      if (!categoryMap[catName]) {
        categoryMap[catName] = { name: catName, revenue: 0, qty: 0 };
      }
      categoryMap[catName].revenue += rev;
      categoryMap[catName].qty += qty;

      const prodMapKey = prod?.ID_Produto || prodName.toLowerCase();
      if (!productSalesMap[prodMapKey]) {
        productSalesMap[prodMapKey] = {
          id: prod?.ID_Produto || prodMapKey,
          nome: prodName,
          foto: prod?.Foto_URL || '',
          categoria: catName,
          qty: 0,
          revenue: 0,
        };
      }
      productSalesMap[prodMapKey].qty += qty;
      productSalesMap[prodMapKey].revenue += rev;
    });
  });

  const categorySales = Object.values(categoryMap).sort((a, b) => b.revenue - a.revenue);
  const topProducts = Object.values(productSalesMap)
    .sort((a, b) => b.qty - a.qty || b.revenue - a.revenue)
    .slice(0, 5);

  // Meios de Pagamento
  const paymentMap = {};
  validOrders.forEach((p) => {
    const rawPay = String(p.Forma_Pagamento || p.formaPagamento || 'Outro').trim();
    const label = rawPay || 'Outro';
    if (!paymentMap[label]) {
      paymentMap[label] = { name: label, count: 0, revenue: 0 };
    }
    paymentMap[label].count += 1;
    paymentMap[label].revenue += parseNumber(p.Total_Final ?? p.totalFinal, 0);
  });
  const paymentBreakdown = Object.values(paymentMap).sort((a, b) => b.revenue - a.revenue);

  // Tipo de Entrega (Entrega vs Retirada / Balcão)
  const deliveryTypeMap = { ENTREGA: 0, RETIRADA: 0, BALCAO: 0 };
  validOrders.forEach((p) => {
    const tipo = String(p.Tipo_Entrega || p.tipoEntrega || 'ENTREGA')
      .trim()
      .toUpperCase();
    if (tipo.includes('BALC')) {
      deliveryTypeMap.BALCAO += 1;
    } else if (tipo.includes('RETIR')) {
      deliveryTypeMap.RETIRADA += 1;
    } else {
      deliveryTypeMap.ENTREGA += 1;
    }
  });
  const deliveryBreakdown = [
    { name: 'Entrega', count: deliveryTypeMap.ENTREGA },
    { name: 'Retirada', count: deliveryTypeMap.RETIRADA },
    ...(deliveryTypeMap.BALCAO > 0
      ? [{ name: 'Balcão', count: deliveryTypeMap.BALCAO }]
      : []),
  ];

  // Top Bairros
  const bairroMap = {};
  validOrders.forEach((p) => {
    const tipo = String(p.Tipo_Entrega || p.tipoEntrega || 'ENTREGA')
      .trim()
      .toUpperCase();
    if (!tipo.includes('ENTREG')) return;
    const bairro = String(p.Bairro || '').trim();
    if (!bairro || bairro.toLowerCase().includes('retirada')) return;
    if (!bairroMap[bairro]) {
      bairroMap[bairro] = { bairro, orders: 0, revenue: 0 };
    }
    bairroMap[bairro].orders += 1;
    bairroMap[bairro].revenue += parseNumber(p.Total_Final ?? p.totalFinal, 0);
  });
  const topBairros = Object.values(bairroMap)
    .sort((a, b) => b.orders - a.orders || b.revenue - a.revenue)
    .slice(0, 5);

  // Horários e Dias de Pico
  const weekdayCounts = WEEKDAYS.map((label, idx) => ({ label, idx, count: 0 }));
  const shiftCounts = [
    { label: 'Manhã (06h-12h)', count: 0 },
    { label: 'Tarde (12h-18h)', count: 0 },
    { label: 'Noite (18h-00h)', count: 0 },
  ];

  validOrders.forEach((p) => {
    const d = parseOrderDate(p);
    if (!d) return;
    weekdayCounts[d.getDay()].count += 1;
    const h = d.getHours();
    if (h >= 6 && h < 12) shiftCounts[0].count += 1;
    else if (h >= 12 && h < 18) shiftCounts[1].count += 1;
    else shiftCounts[2].count += 1;
  });

  const peakWeekday = [...weekdayCounts].sort((a, b) => b.count - a.count)[0];
  const peakShift = [...shiftCounts].sort((a, b) => b.count - a.count)[0];

  return {
    faturamentoTotal,
    totalProdutos,
    totalTaxasEntrega,
    totalDescontos,
    validCount: validOrders.length,
    deliveredCount,
    completionRate,
    canceledCount: canceledOrders.length,
    canceledRate,
    ticketMedio,
    faturamentoHoje,
    pedidosHojeCount: todayValidOrders.length,
    activeProductsCount: activeProducts.length,
    outOfStockCount,
    lowStockCount,
    stockAlerts,
    totalClientes,
    recurrentClients,
    recurrencePct,
    dailySeries,
    categorySales,
    paymentBreakdown,
    deliveryBreakdown,
    topProducts,
    topBairros,
    topClients,
    weekdayCounts,
    shiftCounts,
    peakWeekday,
    peakShift,
  };
}
