import React, { useMemo, useState } from 'react';
import {
  MessageCircle,
  Clock,
  MapPin,
  CreditCard,
  Loader2,
  ChefHat,
  CheckCircle2,
  Truck,
  XCircle,
  Sparkles,
} from 'lucide-react';
import {
  buildWhatsAppUrl,
  formatCurrency,
  formatDateTimeBR,
  formatPhoneBR,
} from '../../utils/format';

const STATUS_LIST = [
  'NOVO',
  'EM PREPARO',
  'SAIU PARA ENTREGA',
  'ENTREGUE',
  'CANCELADO',
];

const STATUS_META = {
  NOVO: {
    badge: 'bg-sky-50 text-sky-700 border-sky-200',
    next: 'EM PREPARO',
    nextLabel: 'Iniciar Preparo',
    icon: Sparkles,
  },
  'EM PREPARO': {
    badge: 'bg-amber-50 text-amber-800 border-amber-200',
    next: 'SAIU PARA ENTREGA',
    nextLabel: 'Saiu p/ Entrega',
    icon: ChefHat,
  },
  'SAIU PARA ENTREGA': {
    badge: 'bg-purple-50 text-purple-700 border-purple-200',
    next: 'ENTREGUE',
    nextLabel: 'Marcar Entregue',
    icon: Truck,
  },
  ENTREGUE: {
    badge: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    next: null,
    nextLabel: null,
    icon: CheckCircle2,
  },
  CANCELADO: {
    badge: 'bg-rose-50 text-rose-700 border-rose-200',
    next: null,
    nextLabel: null,
    icon: XCircle,
  },
};

function getOrderStatus(pedido) {
  const raw =
    pedido?.Status_Pedido ??
    pedido?.Status ??
    pedido?.status_pedido ??
    pedido?.status ??
    '';
  const normalized = String(raw).trim().toUpperCase();
  return normalized || 'NOVO';
}

function parseOrderItems(pedido) {
  if (Array.isArray(pedido.Itens)) return pedido.Itens;
  if (Array.isArray(pedido.itens)) return pedido.itens;
  const raw = pedido.Itens_JSON || pedido.Itens_Resumo || pedido.itensJson || '';
  if (!raw) return [];
  if (typeof raw === 'string') {
    try {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    } catch {
      return [{ nome: raw, qtd: 1, preco: 0, _raw: true }];
    }
  }
  return [];
}

export default function AdminOrdersTab({ pedidos = [], onUpdateStatus }) {
  const [filterStatus, setFilterStatus] = useState('TODOS');
  const [updatingId, setUpdatingId] = useState(null);

  const sortedOrders = useMemo(() => {
    const list = [...pedidos].sort((a, b) => {
      const da = new Date(a.Data_Hora || a.Data || 0).getTime();
      const db = new Date(b.Data_Hora || b.Data || 0).getTime();
      if (!Number.isNaN(db) && !Number.isNaN(da) && db !== da) return db - da;
      return String(b.ID_Pedido || '').localeCompare(String(a.ID_Pedido || ''));
    });

    if (filterStatus === 'TODOS') return list;
    return list.filter((p) => getOrderStatus(p) === filterStatus);
  }, [pedidos, filterStatus]);

  const counts = useMemo(() => {
    const map = { TODOS: pedidos.length };
    STATUS_LIST.forEach((st) => {
      map[st] = pedidos.filter((p) => getOrderStatus(p) === st).length;
    });
    return map;
  }, [pedidos]);

  const handleStatusChange = async (idPedido, novoStatus) => {
    const cleanId = String(idPedido || '').trim();
    const cleanStatus = String(novoStatus || '').trim();
    if (!cleanId) return;
    setUpdatingId(cleanId);
    try {
      await onUpdateStatus(cleanId, cleanStatus);
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <div className="space-y-4">
      {/* Filtros por Status */}
      <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
        {['TODOS', ...STATUS_LIST].map((st) => {
          const active = filterStatus === st;
          return (
            <button
              key={st}
              type="button"
              onClick={() => setFilterStatus(st)}
              className={`shrink-0 rounded-full px-3.5 py-2 text-xs font-bold border transition ${
                active
                  ? 'bg-[#4A2518] text-white border-[#4A2518]'
                  : 'bg-white text-[#4A2518] border-[#F3DFDD] hover:bg-[#FDF4F3]'
              }`}
            >
              {st} ({counts[st] || 0})
            </button>
          );
        })}
      </div>

      {/* Lista de pedidos */}
      {sortedOrders.length === 0 ? (
        <div className="rounded-3xl bg-white border border-[#F3DFDD] p-10 text-center">
          <p className="text-3xl mb-2">📋</p>
          <h3 className="font-display text-lg font-bold text-[#4A2518]">
            Nenhum pedido neste filtro
          </h3>
          <p className="text-xs text-[#8C6E63] mt-1">
            Quando novos pedidos chegarem, eles aparecerão aqui em tempo real.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {sortedOrders.map((pedido) => {
            const id = String(
              pedido.ID_Pedido || pedido.idPedido || pedido.id || pedido.codigo || ''
            ).trim();
            const status = getOrderStatus(pedido);
            const meta =
              STATUS_META[status] ||
              (status === 'PREPARANDO' ? STATUS_META['EM PREPARO'] : STATUS_META.NOVO);
            const items = parseOrderItems(pedido);
            const whatsappCli = pedido.WhatsApp || pedido.Whatsapp || pedido.whatsapp || '';
            const nomeCli = pedido.Nome_Cliente || pedido.nomeCliente || 'Cliente';
            const tipoEntrega = String(pedido.Tipo_Entrega || pedido.tipoEntrega || 'ENTREGA').toUpperCase();
            const isUpdating = updatingId === id;

            const waMessage = `Olá ${nomeCli}! Aqui é da Delícias da Jane 🍰\nSobre o seu pedido #${id} (status: ${status}): `;

            return (
              <div
                key={id}
                className="rounded-3xl bg-white border border-[#F3DFDD] shadow-soft p-5 flex flex-col gap-3.5"
              >
                {/* Cabeçalho */}
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-sm font-extrabold text-[#4A2518]">
                        #{id}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${meta.badge}`}
                      >
                        {status}
                      </span>
                    </div>
                    <p className="mt-1 text-xs font-bold text-[#4A2518]">
                      {nomeCli}
                      {whatsappCli ? ` • ${formatPhoneBR(whatsappCli)}` : ''}
                    </p>
                    <p className="text-[11px] text-[#8C6E63] inline-flex items-center gap-1 mt-0.5">
                      <Clock className="w-3 h-3" />
                      {formatDateTimeBR(pedido.Data_Hora || pedido.Data)}
                    </p>
                  </div>

                  <div className="text-right">
                    <span className="text-lg font-extrabold text-[#4A2518]">
                      {formatCurrency(pedido.Total_Final ?? pedido.totalFinal)}
                    </span>
                    <p className="text-[11px] text-[#8C6E63] inline-flex items-center justify-end gap-1">
                      <CreditCard className="w-3 h-3" />
                      {pedido.Forma_Pagamento || pedido.formaPagamento || '—'}
                    </p>
                  </div>
                </div>

                {/* Itens */}
                <div className="rounded-2xl bg-[#FAF7F5] border border-[#F3DFDD]/80 p-3 space-y-1 text-xs">
                  {items.length > 0 ? (
                    items.map((it, i) => (
                      <div key={i} className="flex justify-between gap-2 text-[#4A2518]">
                        <span>
                          {it._raw ? (
                            it.nome
                          ) : (
                            <>
                              <strong>{it.qtd}x</strong> {it.nome}
                            </>
                          )}
                        </span>
                        {!it._raw && (
                          <span className="text-[#8C6E63] font-medium">
                            {formatCurrency((it.preco || 0) * (it.qtd || 1))}
                          </span>
                        )}
                      </div>
                    ))
                  ) : (
                    <p className="text-[#8C6E63]">
                      {pedido.Itens_Resumo || 'Itens registrados na planilha.'}
                    </p>
                  )}

                  {pedido.Observacoes && (
                    <p className="pt-2 mt-1.5 border-t border-[#F3DFDD] text-[11px] text-[#D66D69] font-semibold">
                      Obs: {pedido.Observacoes}
                    </p>
                  )}
                  {pedido.Troco_Para && (
                    <p className="text-[11px] text-amber-700 font-semibold">
                      Troco para: {pedido.Troco_Para}
                    </p>
                  )}
                </div>

                {/* Entrega */}
                <div className="text-xs text-[#8C6E63] flex items-start gap-2">
                  <MapPin className="w-4 h-4 text-[#E08A87] shrink-0 mt-0.5" />
                  <div>
                    <span className="font-bold text-[#4A2518]">{tipoEntrega}</span>
                    {tipoEntrega === 'ENTREGA' ? (
                      <>
                        {' — '}
                        {pedido.Bairro || ''}, {pedido.Endereco || ''}
                        {pedido.Referencia ? ` (${pedido.Referencia})` : ''}
                      </>
                    ) : (
                      ' — Retirada na loja'
                    )}
                  </div>
                </div>

                {/* Ações */}
                <div className="pt-2 border-t border-[#F3DFDD] flex flex-wrap items-center gap-2 mt-auto">
                  {meta.next && (
                    <button
                      type="button"
                      disabled={isUpdating}
                      onClick={() => handleStatusChange(id, meta.next)}
                      className="flex-1 min-w-[140px] inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#D66D69] hover:bg-[#c25b57] disabled:opacity-50 text-white text-xs font-bold py-2.5 px-3 transition"
                    >
                      {isUpdating ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        meta.nextLabel
                      )}
                    </button>
                  )}

                  <select
                    disabled={isUpdating}
                    value={status}
                    onChange={(e) => handleStatusChange(id, e.target.value)}
                    aria-label="Alterar status do pedido"
                    className="rounded-xl bg-[#FAF7F5] border border-[#F3DFDD] px-2.5 py-2 text-xs font-bold text-[#4A2518] focus:outline-none focus:border-[#E08A87]"
                  >
                    {!STATUS_LIST.includes(status) && (
                      <option value={status}>{status}</option>
                    )}
                    {STATUS_LIST.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>

                  {whatsappCli && (
                    <a
                      href={buildWhatsAppUrl(whatsappCli, waMessage)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-800 text-xs font-bold px-3 py-2 transition"
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                      WhatsApp
                    </a>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
