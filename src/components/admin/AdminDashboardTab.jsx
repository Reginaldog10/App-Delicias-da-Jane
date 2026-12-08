import React, { useMemo, useState } from 'react';
import {
  DollarSign,
  ShoppingBag,
  TrendingUp,
  CalendarDays,
  Package,
  Users,
  Download,
  Printer,
  AlertTriangle,
  MessageCircle,
  MapPin,
  Clock,
  Award,
  ArrowRight,
  Ban,
} from 'lucide-react';
import { buildWhatsAppUrl, formatCurrency, parseNumber } from '../../utils/format';
import { computeDashboardMetrics, getLocalYmd } from './dashboardUtils';

const PERIOD_OPTIONS = [
  { id: 'today', label: 'Hoje' },
  { id: '7d', label: 'Últimos 7 dias' },
  { id: 'month', label: 'Este Mês' },
  { id: 'all', label: 'Todo o Período' },
  { id: 'custom', label: 'Personalizado' },
];

const DONUT_COLORS = [
  '#D66D69',
  '#4A2518',
  '#E08A87',
  '#A66E5E',
  '#F0B5B3',
  '#7A493A',
];

function RevenueAreaChart({ series }) {
  const [hoverIdx, setHoverIdx] = useState(null);

  if (!series || series.length === 0) {
    return (
      <div className="h-56 flex items-center justify-center text-xs text-[#8C6E63]">
        Sem pedidos válidos neste período para exibir a evolução.
      </div>
    );
  }

  const width = 640;
  const height = 220;
  const padX = 36;
  const padY = 24;
  const chartW = width - padX * 2;
  const chartH = height - padY * 2;

  const maxRev = Math.max(...series.map((s) => s.revenue), 10);
  const points = series.map((s, idx) => {
    const x =
      series.length === 1
        ? padX + chartW / 2
        : padX + (idx / (series.length - 1)) * chartW;
    const y = padY + chartH - (s.revenue / maxRev) * chartH;
    return { ...s, x, y };
  });

  const linePath = points
    .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`)
    .join(' ');
  const areaPath =
    points.length > 1
      ? `${linePath} L ${points[points.length - 1].x.toFixed(1)} ${(
          padY + chartH
        ).toFixed(1)} L ${points[0].x.toFixed(1)} ${(padY + chartH).toFixed(1)} Z`
      : '';

  const activePoint = hoverIdx !== null ? points[hoverIdx] : null;

  return (
    <div className="relative">
      {/* Tooltip flutuante */}
      {activePoint && (
        <div className="mb-2 inline-flex items-center gap-3 rounded-xl bg-[#4A2518] text-white px-3 py-1.5 text-xs shadow-sm">
          <span className="font-bold">{activePoint.label}</span>
          <span>•</span>
          <span className="font-extrabold text-[#F7C5C3]">
            {formatCurrency(activePoint.revenue)}
          </span>
          <span>•</span>
          <span>
            {activePoint.orders}{' '}
            {activePoint.orders === 1 ? 'pedido' : 'pedidos'}
          </span>
        </div>
      )}

      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-52 sm:h-56 overflow-visible select-none"
      >
        <defs>
          <linearGradient id="janeAreaGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#E08A87" stopOpacity="0.45" />
            <stop offset="100%" stopColor="#E08A87" stopOpacity="0.02" />
          </linearGradient>
        </defs>

        {/* Linhas de grade horizontais */}
        {[0, 0.25, 0.5, 0.75, 1].map((ratio) => {
          const y = padY + chartH - ratio * chartH;
          return (
            <g key={ratio}>
              <line
                x1={padX}
                y1={y}
                x2={width - padX}
                y2={y}
                stroke="#F3DFDD"
                strokeDasharray="4 4"
                strokeWidth="1"
              />
              <text
                x={padX - 6}
                y={y + 3}
                textAnchor="end"
                className="fill-[#8C6E63] text-[9px]"
              >
                {Math.round(maxRev * ratio)}
              </text>
            </g>
          );
        })}

        {/* Área e barras sutis */}
        {areaPath && <path d={areaPath} fill="url(#janeAreaGrad)" />}
        {points.length > 1 && (
          <path
            d={linePath}
            fill="none"
            stroke="#D66D69"
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        )}

        {/* Pontos interativos */}
        {points.map((pt, idx) => {
          const isHovered = hoverIdx === idx;
          return (
            <g
              key={pt.ymd}
              className="cursor-pointer"
              onMouseEnter={() => setHoverIdx(idx)}
              onMouseLeave={() => setHoverIdx(null)}
              onClick={() => setHoverIdx(idx === hoverIdx ? null : idx)}
            >
              {/* Barra sutil de fundo */}
              <rect
                x={pt.x - 10}
                y={padY}
                width="20"
                height={chartH}
                fill="transparent"
              />
              {points.length === 1 && (
                <rect
                  x={pt.x - 18}
                  y={pt.y}
                  width="36"
                  height={padY + chartH - pt.y}
                  rx="8"
                  fill="#E08A87"
                />
              )}
              <circle
                cx={pt.x}
                cy={pt.y}
                r={isHovered ? 6.5 : 4.2}
                fill={isHovered ? '#4A2518' : '#D66D69'}
                stroke="#FFFFFF"
                strokeWidth="2"
              />
              {(points.length <= 10 ||
                idx === 0 ||
                idx === points.length - 1 ||
                idx % Math.ceil(points.length / 6) === 0) && (
                <text
                  x={pt.x}
                  y={height - 4}
                  textAnchor="middle"
                  className="fill-[#8C6E63] text-[10px] font-medium"
                >
                  {pt.label}
                </text>
              )}
            </g>
          );
        })}
      </svg>
    </div>
  );
}

function CategoryDonutChart({ categories }) {
  const [activeIdx, setActiveIdx] = useState(null);
  const total = categories.reduce((acc, c) => acc + c.revenue, 0);

  if (!categories.length || total <= 0) {
    return (
      <div className="h-52 flex items-center justify-center text-xs text-[#8C6E63]">
        Sem vendas categorizadas neste período.
      </div>
    );
  }

  const size = 180;
  const strokeW = 28;
  const radius = (size - strokeW) / 2;
  const circumference = 2 * Math.PI * radius;

  let offsetAcc = 0;
  const slices = categories.slice(0, 6).map((cat, idx) => {
    const pct = cat.revenue / total;
    const dash = pct * circumference;
    const slice = {
      ...cat,
      pct: Math.round(pct * 100),
      color: DONUT_COLORS[idx % DONUT_COLORS.length],
      dashArray: `${dash} ${circumference - dash}`,
      dashOffset: -offsetAcc,
    };
    offsetAcc += dash;
    return slice;
  });

  const highlighted = activeIdx !== null ? slices[activeIdx] : null;

  return (
    <div className="flex flex-col sm:flex-row items-center gap-5">
      <div className="relative shrink-0">
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
          <g transform={`rotate(-90 ${size / 2} ${size / 2})`}>
            {slices.map((sl, idx) => (
              <circle
                key={sl.name}
                cx={size / 2}
                cy={size / 2}
                r={radius}
                fill="transparent"
                stroke={sl.color}
                strokeWidth={activeIdx === idx ? strokeW + 4 : strokeW}
                strokeDasharray={sl.dashArray}
                strokeDashoffset={sl.dashOffset}
                className="cursor-pointer transition-all duration-200"
                onMouseEnter={() => setActiveIdx(idx)}
                onMouseLeave={() => setActiveIdx(null)}
                onClick={() => setActiveIdx(idx === activeIdx ? null : idx)}
              />
            ))}
          </g>
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-5 pointer-events-none">
          <span className="text-[10px] font-bold uppercase text-[#8C6E63] line-clamp-1">
            {highlighted ? highlighted.name : 'Total Itens'}
          </span>
          <span className="text-sm font-extrabold text-[#4A2518]">
            {formatCurrency(highlighted ? highlighted.revenue : total)}
          </span>
        </div>
      </div>

      <div className="flex-1 w-full space-y-2">
        {slices.map((sl, idx) => (
          <div
            key={sl.name}
            onMouseEnter={() => setActiveIdx(idx)}
            onMouseLeave={() => setActiveIdx(null)}
            className={`flex items-center justify-between gap-2 rounded-xl px-2.5 py-1.5 text-xs transition cursor-pointer ${
              activeIdx === idx ? 'bg-[#FDF4F3]' : ''
            }`}
          >
            <div className="flex items-center gap-2 min-w-0">
              <span
                className="h-3 w-3 rounded-full shrink-0"
                style={{ backgroundColor: sl.color }}
              />
              <span className="font-semibold text-[#4A2518] truncate">
                {sl.name}
              </span>
            </div>
            <div className="text-right shrink-0">
              <span className="font-bold text-[#4A2518]">
                {formatCurrency(sl.revenue)}
              </span>
              <span className="ml-1.5 text-[11px] text-[#8C6E63]">
                ({sl.pct}%)
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function AdminDashboardTab({
  pedidos = [],
  produtos = [],
  clientes = [],
  onGoToRestock,
  onShowToast,
}) {
  const [period, setPeriod] = useState('month');
  const [customStart, setCustomStart] = useState(() => {
    const d = new Date();
    d.setDate(1);
    return getLocalYmd(d);
  });
  const [customEnd, setCustomEnd] = useState(() => getLocalYmd(new Date()));

  const metrics = useMemo(
    () =>
      computeDashboardMetrics({
        pedidos,
        produtos,
        clientes,
        period,
        customStart,
        customEnd,
      }),
    [pedidos, produtos, clientes, period, customStart, customEnd]
  );

  const handleExportCsv = () => {
    const lines = [
      ['Indicador', 'Valor'],
      ['Periodo', PERIOD_OPTIONS.find((p) => p.id === period)?.label || period],
      ['Faturamento Liquido Total', metrics.faturamentoTotal.toFixed(2)],
      ['Produtos Vendidos (R$)', metrics.totalProdutos.toFixed(2)],
      ['Taxas de Entrega (R$)', metrics.totalTaxasEntrega.toFixed(2)],
      ['Descontos Concedidos (R$)', metrics.totalDescontos.toFixed(2)],
      ['Pedidos Validos', metrics.validCount],
      ['Pedidos Entregues', metrics.deliveredCount],
      ['Taxa de Conclusao (%)', metrics.completionRate],
      ['Pedidos Cancelados', metrics.canceledCount],
      ['Ticket Medio (R$)', metrics.ticketMedio.toFixed(2)],
      ['Faturamento Hoje (R$)', metrics.faturamentoHoje.toFixed(2)],
      ['Total de Clientes', metrics.totalClientes],
      ['Recorrencia Clientes (%)', metrics.recurrencePct],
      [],
      ['Top 5 Doces', 'Quantidade', 'Faturamento (R$)'],
      ...metrics.topProducts.map((p) => [p.nome, p.qty, p.revenue.toFixed(2)]),
    ];

    const csvContent =
      '\uFEFF' +
      lines
        .map((row) =>
          row.map((cell) => `"${String(cell ?? '').replace(/"/g, '""')}"`).join(';')
        )
        .join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `resumo-delicias-da-jane-${getLocalYmd(new Date())}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    onShowToast?.('Resumo exportado em CSV!', 'success');
  };

  const handlePrint = () => {
    window.print();
  };

  const totalPaymentsRev = metrics.paymentBreakdown.reduce((s, p) => s + p.revenue, 0);
  const totalDeliveryCount = metrics.deliveryBreakdown.reduce((s, d) => s + d.count, 0);
  const maxWeekdayCount = Math.max(...metrics.weekdayCounts.map((w) => w.count), 1);
  const maxTopProductQty = Math.max(...metrics.topProducts.map((p) => p.qty), 1);

  return (
    <div className="space-y-6">
      {/* TOPO: Filtro Global de Período + Exportar/Imprimir */}
      <section className="rounded-3xl bg-white border border-[#F3DFDD] p-4 sm:p-5 shadow-soft flex flex-col gap-3">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            {PERIOD_OPTIONS.map((opt) => {
              const active = period === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setPeriod(opt.id)}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-bold border transition ${
                    active
                      ? 'bg-[#4A2518] text-white border-[#4A2518]'
                      : 'bg-[#FAF7F5] text-[#4A2518] border-[#F3DFDD] hover:bg-[#FDF4F3]'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {metrics.canceledCount > 0 && (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-50 border border-rose-200 px-3 py-1.5 text-[11px] font-bold text-rose-700">
                <Ban className="w-3.5 h-3.5" />
                {metrics.canceledCount}{' '}
                {metrics.canceledCount === 1 ? 'cancelado' : 'cancelados'} (
                {metrics.canceledRate}%)
              </span>
            )}

            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#FDF4F3] hover:bg-[#F3DFDD] border border-[#F3DFDD] text-[#4A2518] text-xs font-bold px-3.5 py-2 transition"
            >
              <Download className="w-3.5 h-3.5 text-[#D66D69]" />
              Exportar CSV
            </button>

            <button
              type="button"
              onClick={handlePrint}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#FAF7F5] hover:bg-[#FDF4F3] border border-[#F3DFDD] text-[#4A2518] text-xs font-bold px-3.5 py-2 transition"
            >
              <Printer className="w-3.5 h-3.5 text-[#8C6E63]" />
              Imprimir
            </button>
          </div>
        </div>

        {period === 'custom' && (
          <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-[#F3DFDD]/80 text-xs">
            <label className="flex items-center gap-2 font-bold text-[#4A2518]">
              De:
              <input
                type="date"
                value={customStart}
                onChange={(e) => setCustomStart(e.target.value)}
                className="rounded-xl bg-[#FAF7F5] border border-[#F3DFDD] px-3 py-1.5 text-xs font-medium"
              />
            </label>
            <label className="flex items-center gap-2 font-bold text-[#4A2518]">
              Até:
              <input
                type="date"
                value={customEnd}
                onChange={(e) => setCustomEnd(e.target.value)}
                className="rounded-xl bg-[#FAF7F5] border border-[#F3DFDD] px-3 py-1.5 text-xs font-medium"
              />
            </label>
          </div>
        )}
      </section>

      {/* BLOCO 1 — 6 CARDS DE KPIs EXECUTIVOS */}
      <section className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3.5">
        {/* 1. Faturamento Líquido */}
        <div className="rounded-3xl bg-white border border-[#F3DFDD] p-4 shadow-soft flex flex-col justify-between">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-bold text-[#8C6E63]">
              Faturamento Líquido
            </span>
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#FDF4F3] text-[#D66D69]">
              <DollarSign className="w-4 h-4" />
            </span>
          </div>
          <div className="mt-2">
            <p className="text-lg sm:text-xl font-extrabold text-[#4A2518]">
              {formatCurrency(metrics.faturamentoTotal)}
            </p>
            <p className="mt-1 text-[10px] text-[#8C6E63] leading-snug">
              Doces: {formatCurrency(metrics.totalProdutos)} • Entregas:{' '}
              {formatCurrency(metrics.totalTaxasEntrega)}
              {metrics.totalDescontos > 0
                ? ` • Desc: -${formatCurrency(metrics.totalDescontos)}`
                : ''}
            </p>
          </div>
        </div>

        {/* 2. Pedidos Válidos */}
        <div className="rounded-3xl bg-white border border-[#F3DFDD] p-4 shadow-soft flex flex-col justify-between">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-bold text-[#8C6E63]">
              Pedidos Válidos
            </span>
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#FDF4F3] text-[#D66D69]">
              <ShoppingBag className="w-4 h-4" />
            </span>
          </div>
          <div className="mt-2">
            <div className="flex items-center gap-2 flex-wrap">
              <p className="text-lg sm:text-xl font-extrabold text-[#4A2518]">
                {metrics.validCount}
              </p>
              <span className="rounded-full bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                {metrics.completionRate}% entregues
              </span>
            </div>
            <p className="mt-1 text-[10px] text-[#8C6E63]">
              {metrics.deliveredCount} concluídos no período
            </p>
          </div>
        </div>

        {/* 3. Ticket Médio */}
        <div className="rounded-3xl bg-white border border-[#F3DFDD] p-4 shadow-soft flex flex-col justify-between">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-bold text-[#8C6E63]">
              Ticket Médio
            </span>
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#FDF4F3] text-[#D66D69]">
              <TrendingUp className="w-4 h-4" />
            </span>
          </div>
          <div className="mt-2">
            <p className="text-lg sm:text-xl font-extrabold text-[#4A2518]">
              {formatCurrency(metrics.ticketMedio)}
            </p>
            <p className="mt-1 text-[10px] text-[#8C6E63]">
              Média por pedido válido
            </p>
          </div>
        </div>

        {/* 4. Faturamento Hoje */}
        <div className="rounded-3xl bg-white border border-[#F3DFDD] p-4 shadow-soft flex flex-col justify-between">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-bold text-[#8C6E63]">
              Vendido Hoje
            </span>
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
              <CalendarDays className="w-4 h-4" />
            </span>
          </div>
          <div className="mt-2">
            <p className="text-lg sm:text-xl font-extrabold text-[#4A2518]">
              {formatCurrency(metrics.faturamentoHoje)}
            </p>
            <p className="mt-1 text-[10px] text-[#8C6E63]">
              {metrics.pedidosHojeCount}{' '}
              {metrics.pedidosHojeCount === 1 ? 'pedido hoje' : 'pedidos hoje'}
            </p>
          </div>
        </div>

        {/* 5. Saúde do Estoque */}
        <div className="rounded-3xl bg-white border border-[#F3DFDD] p-4 shadow-soft flex flex-col justify-between">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-bold text-[#8C6E63]">
              Saúde do Estoque
            </span>
            <span
              className={`flex h-8 w-8 items-center justify-center rounded-xl ${
                metrics.outOfStockCount > 0
                  ? 'bg-rose-50 text-rose-600'
                  : metrics.lowStockCount > 0
                  ? 'bg-amber-50 text-amber-600'
                  : 'bg-emerald-50 text-emerald-600'
              }`}
            >
              <Package className="w-4 h-4" />
            </span>
          </div>
          <div className="mt-2">
            <p className="text-lg sm:text-xl font-extrabold text-[#4A2518]">
              {metrics.activeProductsCount} ativos
            </p>
            <p className="mt-1 text-[10px] font-semibold">
              {metrics.outOfStockCount > 0 || metrics.lowStockCount > 0 ? (
                <span className="text-rose-600">
                  {metrics.outOfStockCount} esgot. • {metrics.lowStockCount} baixo
                </span>
              ) : (
                <span className="text-emerald-700">Estoque em dia</span>
              )}
            </p>
          </div>
        </div>

        {/* 6. Base de Clientes & Recorrência */}
        <div className="rounded-3xl bg-white border border-[#F3DFDD] p-4 shadow-soft flex flex-col justify-between">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-bold text-[#8C6E63]">
              Clientes &amp; Fidelidade
            </span>
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#FDF4F3] text-[#D66D69]">
              <Users className="w-4 h-4" />
            </span>
          </div>
          <div className="mt-2">
            <p className="text-lg sm:text-xl font-extrabold text-[#4A2518]">
              {metrics.totalClientes}
            </p>
            <p className="mt-1 text-[10px] text-[#8C6E63]">
              <strong className="text-[#D66D69]">{metrics.recurrencePct}%</strong>{' '}
              recorrentes ({metrics.recurrentClients})
            </p>
          </div>
        </div>
      </section>

      {/* BLOCO 2 — GRÁFICOS INTERATIVOS */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Evolução Diária */}
        <div className="lg:col-span-7 rounded-3xl bg-white border border-[#F3DFDD] p-5 shadow-soft">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h3 className="font-display text-base sm:text-lg font-bold text-[#4A2518]">
                Evolução de Faturamento e Pedidos
              </h3>
              <p className="text-xs text-[#8C6E63]">
                Passe o mouse ou toque nos pontos para ver o detalhe diário
              </p>
            </div>
          </div>
          <RevenueAreaChart series={metrics.dailySeries} />
        </div>

        {/* Vendas por Categoria (Donut) */}
        <div className="lg:col-span-5 rounded-3xl bg-white border border-[#F3DFDD] p-5 shadow-soft flex flex-col justify-between">
          <div className="mb-3">
            <h3 className="font-display text-base sm:text-lg font-bold text-[#4A2518]">
              Vendas por Categoria
            </h3>
            <p className="text-xs text-[#8C6E63]">
              Participação de cada linha de doces na receita
            </p>
          </div>
          <CategoryDonutChart categories={metrics.categorySales} />
        </div>
      </section>

      {/* Mini-Gráficos: Meios de Pagamento & Entrega vs Retirada */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div className="rounded-3xl bg-white border border-[#F3DFDD] p-5 shadow-soft space-y-3.5">
          <div>
            <h3 className="font-display text-base font-bold text-[#4A2518]">
              Meios de Pagamento
            </h3>
            <p className="text-xs text-[#8C6E63]">
              Previsão de fluxo de caixa e troco
            </p>
          </div>

          {metrics.paymentBreakdown.length === 0 ? (
            <p className="text-xs text-[#8C6E63]">Sem dados no período.</p>
          ) : (
            <div className="space-y-3">
              {metrics.paymentBreakdown.map((pay) => {
                const pct =
                  totalPaymentsRev > 0
                    ? Math.round((pay.revenue / totalPaymentsRev) * 100)
                    : 0;
                return (
                  <div key={pay.name} className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="font-bold text-[#4A2518]">
                        {pay.name} ({pay.count})
                      </span>
                      <span className="font-semibold text-[#8C6E63]">
                        {formatCurrency(pay.revenue)} •{' '}
                        <strong className="text-[#4A2518]">{pct}%</strong>
                      </span>
                    </div>
                    <div className="h-2.5 w-full rounded-full bg-[#FAF7F5] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[#D66D69] transition-all duration-500"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="rounded-3xl bg-white border border-[#F3DFDD] p-5 shadow-soft space-y-3.5">
          <div>
            <h3 className="font-display text-base font-bold text-[#4A2518]">
              Entrega vs. Retirada
            </h3>
            <p className="text-xs text-[#8C6E63]">
              Proporção dos pedidos por modalidade de atendimento
            </p>
          </div>

          {totalDeliveryCount === 0 ? (
            <p className="text-xs text-[#8C6E63]">Sem dados no período.</p>
          ) : (
            <div className="space-y-3">
              {metrics.deliveryBreakdown.map((del) => {
                const pct =
                  totalDeliveryCount > 0
                    ? Math.round((del.count / totalDeliveryCount) * 100)
                    : 0;
                return (
                  <div key={del.name} className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="font-bold text-[#4A2518]">{del.name}</span>
                      <span className="font-semibold text-[#8C6E63]">
                        {del.count} {del.count === 1 ? 'pedido' : 'pedidos'} •{' '}
                        <strong className="text-[#4A2518]">{pct}%</strong>
                      </span>
                    </div>
                    <div className="h-2.5 w-full rounded-full bg-[#FAF7F5] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[#4A2518] transition-all duration-500"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* BLOCO 3 — RANKINGS ESTRATÉGICOS & INTELIGÊNCIA OPERACIONAL */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* 1. Top 5 Doces Mais Vendidos */}
        <div className="rounded-3xl bg-white border border-[#F3DFDD] p-5 shadow-soft space-y-4">
          <div className="flex items-center gap-2">
            <Award className="w-5 h-5 text-[#D66D69]" />
            <div>
              <h3 className="font-display text-base font-bold text-[#4A2518]">
                Top 5 Doces Mais Vendidos (Curva ABC)
              </h3>
              <p className="text-xs text-[#8C6E63]">
                Campeões em quantidade e faturamento no período
              </p>
            </div>
          </div>

          {metrics.topProducts.length === 0 ? (
            <p className="text-xs text-[#8C6E63]">Sem itens vendidos no período.</p>
          ) : (
            <div className="space-y-3">
              {metrics.topProducts.map((prod, idx) => {
                const pctBar = Math.round((prod.qty / maxTopProductQty) * 100);
                return (
                  <div key={prod.id} className="space-y-1.5">
                    <div className="flex items-center gap-3">
                      <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#FDF4F3] text-xs font-extrabold text-[#D66D69] shrink-0">
                        {idx + 1}º
                      </span>
                      <div className="h-9 w-9 rounded-xl overflow-hidden bg-[#FAF7F5] shrink-0">
                        {prod.foto ? (
                          <img
                            src={prod.foto}
                            alt={prod.nome}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <div className="h-full w-full flex items-center justify-center text-sm">
                            🍰
                          </div>
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-bold text-[#4A2518] truncate">
                          {prod.nome}
                        </p>
                        <p className="text-[11px] text-[#8C6E63]">
                          {prod.qty} un. •{' '}
                          <strong className="text-[#4A2518]">
                            {formatCurrency(prod.revenue)}
                          </strong>
                        </p>
                      </div>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-[#FAF7F5] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[#E08A87]"
                        style={{ width: `${pctBar}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* 2. Top Bairros que Mais Compram */}
        <div className="rounded-3xl bg-white border border-[#F3DFDD] p-5 shadow-soft space-y-4">
          <div className="flex items-center gap-2">
            <MapPin className="w-5 h-5 text-[#D66D69]" />
            <div>
              <h3 className="font-display text-base font-bold text-[#4A2518]">
                Top Bairros que Mais Compram
              </h3>
              <p className="text-xs text-[#8C6E63]">
                Ótimo guia para anúncios locais no Instagram e WhatsApp
              </p>
            </div>
          </div>

          {metrics.topBairros.length === 0 ? (
            <p className="text-xs text-[#8C6E63]">
              Nenhuma entrega registrada neste período.
            </p>
          ) : (
            <div className="space-y-2.5">
              {metrics.topBairros.map((b, idx) => (
                <div
                  key={b.bairro}
                  className="flex items-center justify-between gap-3 rounded-2xl bg-[#FAF7F5] border border-[#F3DFDD]/80 px-3.5 py-2.5"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="flex h-6 w-6 items-center justify-center rounded-full bg-white text-xs font-extrabold text-[#4A2518] shadow-xs shrink-0">
                      {idx + 1}º
                    </span>
                    <span className="text-xs font-bold text-[#4A2518] truncate">
                      {b.bairro}
                    </span>
                  </div>
                  <div className="text-right text-xs shrink-0">
                    <span className="font-extrabold text-[#4A2518]">
                      {formatCurrency(b.revenue)}
                    </span>
                    <span className="ml-1.5 text-[11px] text-[#8C6E63]">
                      ({b.orders} {b.orders === 1 ? 'ped.' : 'peds.'})
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* 3. Top Clientes VIP (Fidelidade) */}
        <div className="rounded-3xl bg-white border border-[#F3DFDD] p-5 shadow-soft space-y-4">
          <div className="flex items-center gap-2">
            <Users className="w-5 h-5 text-[#D66D69]" />
            <div>
              <h3 className="font-display text-base font-bold text-[#4A2518]">
                Top Clientes VIP (Fidelidade)
              </h3>
              <p className="text-xs text-[#8C6E63]">
                Chame no WhatsApp para oferecer um cupom exclusivo
              </p>
            </div>
          </div>

          {metrics.topClients.length === 0 ? (
            <p className="text-xs text-[#8C6E63]">
              Ainda não há clientes com histórico suficiente.
            </p>
          ) : (
            <div className="space-y-2.5">
              {metrics.topClients.map((cli, idx) => (
                <div
                  key={`${cli.nome}-${idx}`}
                  className="flex items-center justify-between gap-2 rounded-2xl bg-[#FAF7F5] border border-[#F3DFDD]/80 px-3.5 py-2.5"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-[#4A2518] truncate">
                      {idx + 1}º {cli.nome}
                    </p>
                    <p className="text-[11px] text-[#8C6E63] truncate">
                      {cli.totalPedidos}{' '}
                      {cli.totalPedidos === 1 ? 'pedido' : 'pedidos'} •{' '}
                      <strong className="text-[#4A2518]">
                        {formatCurrency(cli.totalGasto)}
                      </strong>
                      {cli.bairro ? ` • ${cli.bairro}` : ''}
                    </p>
                  </div>

                  {cli.whatsapp && (
                    <a
                      href={buildWhatsAppUrl(
                        cli.whatsapp,
                        `Olá ${cli.nome}! Aqui é a Jane da Delícias da Jane 🍰 Como você é cliente VIP, preparei um mimo especial pra você!`
                      )}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 rounded-xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-800 text-[11px] font-bold px-2.5 py-1.5 shrink-0 transition"
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                      WhatsApp
                    </a>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* 4. Horários e Dias de Pico */}
        <div className="rounded-3xl bg-white border border-[#F3DFDD] p-5 shadow-soft space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Clock className="w-5 h-5 text-[#D66D69]" />
              <div>
                <h3 className="font-display text-base font-bold text-[#4A2518]">
                  Horários e Dias de Pico
                </h3>
                <p className="text-xs text-[#8C6E63]">
                  Planeje sua produção antecipada nos dias mais fortes
                </p>
              </div>
            </div>
            {metrics.peakWeekday && metrics.peakWeekday.count > 0 && (
              <span className="rounded-full bg-[#FDF4F3] border border-[#F3DFDD] px-2.5 py-1 text-[10px] font-bold text-[#D66D69]">
                Pico: {metrics.peakWeekday.label} • {metrics.peakShift?.label.split(' ')[0]}
              </span>
            )}
          </div>

          {/* Dias da Semana */}
          <div className="grid grid-cols-7 gap-2 items-end h-28 pt-3">
            {metrics.weekdayCounts.map((w) => {
              const heightPct = Math.max(8, Math.round((w.count / maxWeekdayCount) * 100));
              const isPeak = metrics.peakWeekday?.idx === w.idx && w.count > 0;
              return (
                <div key={w.label} className="flex flex-col items-center gap-1.5 h-full justify-end">
                  <span className="text-[10px] font-bold text-[#4A2518]">
                    {w.count}
                  </span>
                  <div className="w-full max-w-[28px] flex-1 flex items-end">
                    <div
                      className={`w-full rounded-t-xl transition-all ${
                        isPeak ? 'bg-[#D66D69]' : 'bg-[#E08A87]/50'
                      }`}
                      style={{ height: `${heightPct}%` }}
                    />
                  </div>
                  <span className="text-[10px] font-semibold text-[#8C6E63]">
                    {w.label}
                  </span>
                </div>
              );
            })}
          </div>

          {/* Turnos */}
          <div className="grid grid-cols-3 gap-2 pt-2 border-t border-[#F3DFDD]">
            {metrics.shiftCounts.map((sh) => (
              <div
                key={sh.label}
                className="rounded-2xl bg-[#FAF7F5] border border-[#F3DFDD]/80 p-2.5 text-center"
              >
                <p className="text-[10px] font-semibold text-[#8C6E63]">
                  {sh.label}
                </p>
                <p className="mt-0.5 text-sm font-extrabold text-[#4A2518]">
                  {sh.count}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* BLOCO 4 — PAINEL DE AÇÃO RÁPIDA (ALERTAS DE PRODUÇÃO) */}
      <section className="rounded-3xl bg-white border-2 border-[#E08A87]/40 p-5 shadow-soft space-y-3.5">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-2xl bg-amber-50 text-amber-600">
              <AlertTriangle className="w-5 h-5" />
            </span>
            <div>
              <h3 className="font-display text-base font-bold text-[#4A2518]">
                Alertas de Produção &amp; Reposição de Estoque
              </h3>
              <p className="text-xs text-[#8C6E63]">
                Produtos com controle de estoque ativado que estão esgotados ou com até 3 unidades
              </p>
            </div>
          </div>
        </div>

        {metrics.stockAlerts.length === 0 ? (
          <div className="rounded-2xl bg-emerald-50/70 border border-emerald-200 px-4 py-3 text-xs font-semibold text-emerald-800">
            Tudo certo por aqui! Nenhum produto controlado está com estoque crítico no momento.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {metrics.stockAlerts.map((prod) => {
              const est = parseNumber(prod.Estoque_Atual, 0);
              const esgotado = est <= 0;
              return (
                <div
                  key={prod.ID_Produto}
                  className={`rounded-2xl border p-3.5 flex items-center justify-between gap-3 ${
                    esgotado
                      ? 'bg-rose-50/70 border-rose-200'
                      : 'bg-amber-50/70 border-amber-200'
                  }`}
                >
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-[#4A2518] truncate">
                      {prod.Nome}
                    </p>
                    <p
                      className={`text-[11px] font-bold mt-0.5 ${
                        esgotado ? 'text-rose-700' : 'text-amber-800'
                      }`}
                    >
                      {esgotado
                        ? 'Esgotado (0 unidades)'
                        : `Restam ${est} ${est === 1 ? 'unidade' : 'unidades'}`}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => onGoToRestock?.(prod.ID_Produto)}
                    className="inline-flex items-center gap-1 rounded-xl bg-[#4A2518] hover:bg-[#3b1c12] text-white text-[11px] font-bold px-3 py-2 shrink-0 transition"
                  >
                    Repor Estoque
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
