import React, { useState } from 'react';
import {
  Plus,
  Edit3,
  Trash2,
  MapPin,
  Tag,
  X,
  Loader2,
  Calendar,
  Hash,
} from 'lucide-react';
import { formatCurrency, isSim, parseNumber } from '../../utils/format';

/**
 * Converte data vinda do Google Sheets (YYYY-MM-DD, ISO, DD/MM/YYYY ou Date)
 * para "YYYY-MM-DD" sem deslocamento de fuso horário.
 */
function toDateInputValue(val) {
  if (!val) return '';
  if (val instanceof Date && !Number.isNaN(val.getTime())) {
    const y = val.getFullYear();
    const m = String(val.getMonth() + 1).padStart(2, '0');
    const d = String(val.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }
  const str = String(val).trim();
  if (!str) return '';
  const isoMatch = str.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (isoMatch) return `${isoMatch[1]}-${isoMatch[2]}-${isoMatch[3]}`;
  const brMatch = str.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (brMatch) return `${brMatch[3]}-${brMatch[2]}-${brMatch[1]}`;
  return '';
}

function formatDateBR(val) {
  const ymd = toDateInputValue(val);
  if (!ymd) return '';
  const [y, m, d] = ymd.split('-');
  return `${d}/${m}/${y}`;
}

function isCouponExpired(val) {
  const ymd = toDateInputValue(val);
  if (!ymd) return false;
  const now = new Date();
  const todayYmd = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(
    now.getDate()
  ).padStart(2, '0')}`;
  return ymd < todayYmd;
}

export default function AdminDeliveryCouponsTab({
  bairros = [],
  cupons = [],
  onSaveBairro,
  onDeleteBairro,
  onSaveCupom,
  onDeleteCupom,
}) {
  const [editingBairro, setEditingBairro] = useState(null);
  const [editingCupom, setEditingCupom] = useState(null);
  const [saving, setSaving] = useState(false);

  const handleSubmitBairro = async (e) => {
    e.preventDefault();
    if (!editingBairro.Bairro.trim()) return;
    setSaving(true);
    try {
      await onSaveBairro({
        ...editingBairro,
        Taxa_Entrega: parseNumber(editingBairro.Taxa_Entrega, 0),
      });
      setEditingBairro(null);
    } finally {
      setSaving(false);
    }
  };

  const handleSubmitCupom = async (e) => {
    e.preventDefault();
    const codigoClean = String(editingCupom.Codigo || '')
      .replace(/\s+/g, '')
      .toUpperCase()
      .trim();
    if (!codigoClean) return;
    setSaving(true);
    try {
      const tipoDesconto = editingCupom.Tipo || 'PERCENTUAL';
      const valorDesconto = parseNumber(editingCupom.Valor, 0);
      const pedidoMinimo = parseNumber(editingCupom.Valor_Minimo, 0);
      const usosMaximos = Math.max(0, Math.trunc(parseNumber(editingCupom.Usos_Maximos, 0)));
      const usosAtuais = Math.max(0, Math.trunc(parseNumber(editingCupom.Usos_Atuais, 0)));
      const validade = toDateInputValue(editingCupom.Validade);

      const payload = {
        ID_Cupom: editingCupom.ID_Cupom || '',
        Codigo_Cupom: codigoClean,
        Codigo: codigoClean,
        Tipo_Desconto: tipoDesconto,
        Tipo: tipoDesconto,
        Valor_Desconto: valorDesconto,
        Valor: valorDesconto,
        Pedido_Minimo: pedidoMinimo,
        Valor_Minimo: pedidoMinimo,
        Usos_Maximos: usosMaximos,
        Usos_Atuais: usosAtuais,
        Validade: validade,
        Ativo: editingCupom.Ativo || 'SIM',
      };

      if (editingCupom.codigoOriginal) {
        payload.codigoOriginal = editingCupom.codigoOriginal;
        payload.codigoAntigo = editingCupom.codigoOriginal;
      }

      const ok = await onSaveCupom(payload);
      if (ok !== false) {
        setEditingCupom(null);
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      {/* BAIRROS & TAXAS */}
      <section className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <MapPin className="w-5 h-5 text-[#E08A87]" />
            <h3 className="text-base font-extrabold text-[#4A2518]">
              Bairros &amp; Taxas de Entrega
            </h3>
          </div>
          <button
            type="button"
            onClick={() =>
              setEditingBairro({
                ID_Bairro: '',
                Bairro: '',
                Taxa_Entrega: '',
                Tempo_Estimado: '30-45 min',
                Ativo: 'SIM',
              })
            }
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#D66D69] hover:bg-[#c25b57] text-white text-xs font-bold px-3.5 py-2 transition"
          >
            <Plus className="w-3.5 h-3.5" />
            Novo Bairro
          </button>
        </div>

        <div className="space-y-2.5">
          {bairros.map((b) => {
            const ativo = isSim(b.Ativo);
            return (
              <div
                key={b.ID_Bairro || b.Bairro}
                className={`rounded-2xl bg-white border border-[#F3DFDD] p-3.5 shadow-soft flex items-center justify-between gap-3 ${
                  !ativo ? 'opacity-60' : ''
                }`}
              >
                <div>
                  <h4 className="text-sm font-bold text-[#4A2518]">{b.Bairro}</h4>
                  <p className="text-xs text-[#8C6E63]">
                    Taxa:{' '}
                    <strong className="text-[#4A2518]">
                      {formatCurrency(b.Taxa_Entrega)}
                    </strong>
                    {b.Tempo_Estimado ? ` • ${b.Tempo_Estimado}` : ''}
                    {!ativo ? ' • Inativo' : ''}
                  </p>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      setEditingBairro({
                        ID_Bairro: b.ID_Bairro || '',
                        Bairro: b.Bairro || '',
                        Taxa_Entrega: b.Taxa_Entrega ?? '',
                        Tempo_Estimado: b.Tempo_Estimado || '',
                        Ativo: ativo ? 'SIM' : 'NÃO',
                      })
                    }
                    className="p-2 rounded-xl bg-[#FAF7F5] hover:bg-[#FDF4F3] text-[#4A2518]"
                    aria-label="Editar bairro"
                  >
                    <Edit3 className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (window.confirm(`Excluir o bairro "${b.Bairro}"?`)) {
                        onDeleteBairro(b.ID_Bairro);
                      }
                    }}
                    className="p-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-600"
                    aria-label="Excluir bairro"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* CUPONS PROMOCIONAIS */}
      <section className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Tag className="w-5 h-5 text-[#E08A87]" />
            <h3 className="text-base font-extrabold text-[#4A2518]">
              Cupons de Desconto
            </h3>
          </div>
          <button
            type="button"
            onClick={() =>
              setEditingCupom({
                ID_Cupom: '',
                codigoOriginal: '',
                Codigo: '',
                Tipo: 'PERCENTUAL',
                Valor: '',
                Valor_Minimo: 0,
                Usos_Maximos: 0,
                Usos_Atuais: 0,
                Validade: '',
                Ativo: 'SIM',
              })
            }
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#4A2518] hover:bg-[#3b1c12] text-white text-xs font-bold px-3.5 py-2 transition"
          >
            <Plus className="w-3.5 h-3.5" />
            Novo Cupom
          </button>
        </div>

        <div className="space-y-2.5">
          {cupons.length === 0 ? (
            <div className="rounded-2xl bg-white border border-[#F3DFDD] p-6 text-center text-xs text-[#8C6E63]">
              Nenhum cupom cadastrado ainda.
            </div>
          ) : (
            cupons.map((c) => {
              const ativo = isSim(c.Ativo);
              const codigoCupom = String(
                c.Codigo_Cupom || c.Codigo || c.codigo || ''
              ).trim();
              const tipoCupom = c.Tipo_Desconto || c.Tipo || 'PERCENTUAL';
              const valorCupom = c.Valor_Desconto ?? c.Valor ?? 0;
              const minCupom = c.Pedido_Minimo ?? c.Valor_Minimo ?? 0;
              const usosMax = Math.max(0, Math.trunc(parseNumber(c.Usos_Maximos, 0)));
              const usosAtuais = Math.max(0, Math.trunc(parseNumber(c.Usos_Atuais, 0)));
              const validadeInput = toDateInputValue(c.Validade);
              const validadeBr = formatDateBR(validadeInput);
              const vencido = isCouponExpired(validadeInput);
              const isPct = String(tipoCupom).toUpperCase().includes('PERC');
              return (
                <div
                  key={c.ID_Cupom || codigoCupom}
                  className={`rounded-2xl bg-white border border-[#F3DFDD] p-3.5 shadow-soft flex items-center justify-between gap-3 ${
                    !ativo ? 'opacity-60' : ''
                  }`}
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="rounded-lg bg-[#FDF4F3] border border-[#F3DFDD] px-2.5 py-0.5 text-xs font-extrabold text-[#D66D69]">
                        {codigoCupom}
                      </span>
                      <span className="text-xs font-bold text-[#4A2518]">
                        {isPct ? `${valorCupom}% OFF` : `${formatCurrency(valorCupom)} OFF`}
                      </span>
                      {vencido && (
                        <span className="rounded-full bg-rose-100 text-rose-700 px-2 py-0.5 text-[10px] font-bold">
                          Vencido
                        </span>
                      )}
                      {!ativo && (
                        <span className="rounded-full bg-[#EAE0DC] text-[#8C6E63] px-2 py-0.5 text-[10px] font-bold">
                          Inativo
                        </span>
                      )}
                    </div>
                    <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-[#8C6E63]">
                      <span>Mínimo: {formatCurrency(minCupom)}</span>
                      <span className="inline-flex items-center gap-1">
                        <Hash className="w-3 h-3 text-[#E08A87]" />
                        {usosMax <= 0
                          ? `Usos: ${usosAtuais} (Ilimitado)`
                          : `Usos: ${usosAtuais} / ${usosMax}`}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 ${
                          vencido ? 'text-rose-600 font-semibold' : ''
                        }`}
                      >
                        <Calendar className="w-3 h-3 text-[#E08A87]" />
                        {validadeBr ? `Validade: ${validadeBr}` : 'Sem validade'}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() =>
                        setEditingCupom({
                          ID_Cupom: c.ID_Cupom || '',
                          codigoOriginal: codigoCupom,
                          Codigo: codigoCupom,
                          Tipo: isPct ? 'PERCENTUAL' : 'FIXO',
                          Valor: valorCupom,
                          Valor_Minimo: minCupom,
                          Usos_Maximos: usosMax,
                          Usos_Atuais: usosAtuais,
                          Validade: validadeInput,
                          Ativo: ativo ? 'SIM' : 'NÃO',
                        })
                      }
                      className="p-2 rounded-xl bg-[#FAF7F5] hover:bg-[#FDF4F3] text-[#4A2518]"
                      aria-label="Editar cupom"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (window.confirm(`Excluir o cupom "${codigoCupom}"?`)) {
                          onDeleteCupom(c);
                        }
                      }}
                      className="p-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-600"
                      aria-label="Excluir cupom"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </section>

      {/* Modal Bairro */}
      {editingBairro && (
        <div
          className="fixed inset-0 z-[110] flex items-end sm:items-center justify-center bg-[#4A2518]/50 backdrop-blur-xs p-0 sm:p-4"
          onClick={() => setEditingBairro(null)}
        >
          <div
            className="w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl bg-white shadow-float overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-5 py-4 border-b border-[#F3DFDD] bg-[#FDF4F3]">
              <h3 className="font-display text-lg font-bold text-[#4A2518]">
                {editingBairro.ID_Bairro ? 'Editar Bairro' : 'Novo Bairro'}
              </h3>
              <button
                type="button"
                onClick={() => setEditingBairro(null)}
                className="p-1.5 rounded-full hover:bg-white text-[#4A2518]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSubmitBairro} className="p-5 space-y-3.5">
              <div>
                <label className="block text-xs font-bold text-[#4A2518] mb-1">
                  Nome do Bairro *
                </label>
                <input
                  type="text"
                  required
                  value={editingBairro.Bairro}
                  onChange={(e) =>
                    setEditingBairro({ ...editingBairro, Bairro: e.target.value })
                  }
                  className="w-full rounded-xl bg-[#FAF7F5] border border-[#F3DFDD] px-3.5 py-2.5 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-[#4A2518] mb-1">
                    Taxa de Entrega (R$) *
                  </label>
                  <input
                    type="number"
                    step="0.5"
                    min="0"
                    required
                    value={editingBairro.Taxa_Entrega}
                    onChange={(e) =>
                      setEditingBairro({
                        ...editingBairro,
                        Taxa_Entrega: e.target.value,
                      })
                    }
                    className="w-full rounded-xl bg-[#FAF7F5] border border-[#F3DFDD] px-3.5 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#4A2518] mb-1">
                    Tempo Estimado
                  </label>
                  <input
                    type="text"
                    value={editingBairro.Tempo_Estimado}
                    onChange={(e) =>
                      setEditingBairro({
                        ...editingBairro,
                        Tempo_Estimado: e.target.value,
                      })
                    }
                    placeholder="30-45 min"
                    className="w-full rounded-xl bg-[#FAF7F5] border border-[#F3DFDD] px-3.5 py-2.5 text-sm"
                  />
                </div>
              </div>
              <label className="flex items-center justify-between rounded-xl bg-[#FAF7F5] border border-[#F3DFDD] px-3.5 py-2.5 cursor-pointer">
                <span className="text-xs font-bold text-[#4A2518]">Bairro Ativo</span>
                <input
                  type="checkbox"
                  checked={editingBairro.Ativo === 'SIM'}
                  onChange={(e) =>
                    setEditingBairro({
                      ...editingBairro,
                      Ativo: e.target.checked ? 'SIM' : 'NÃO',
                    })
                  }
                  className="h-4 w-4 accent-[#D66D69]"
                />
              </label>
              <div className="flex gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingBairro(null)}
                  className="flex-1 rounded-2xl bg-[#FAF7F5] text-[#4A2518] font-bold py-3 text-sm"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="flex-1 inline-flex items-center justify-center gap-2 rounded-2xl bg-[#D66D69] text-white font-bold py-3 text-sm"
                >
                  {saving && <Loader2 className="w-4 h-4 animate-spin" />}
                  Salvar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Cupom */}
      {editingCupom && (
        <div
          className="fixed inset-0 z-[110] flex items-end sm:items-center justify-center bg-[#4A2518]/50 backdrop-blur-xs p-0 sm:p-4"
          onClick={() => setEditingCupom(null)}
        >
          <div
            className="w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl bg-white shadow-float overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-5 py-4 border-b border-[#F3DFDD] bg-[#FDF4F3]">
              <h3 className="font-display text-lg font-bold text-[#4A2518]">
                {editingCupom.codigoOriginal || editingCupom.ID_Cupom
                  ? 'Editar Cupom'
                  : 'Novo Cupom'}
              </h3>
              <button
                type="button"
                onClick={() => setEditingCupom(null)}
                className="p-1.5 rounded-full hover:bg-white text-[#4A2518]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form
              onSubmit={handleSubmitCupom}
              className="p-5 space-y-3.5 max-h-[80vh] overflow-y-auto"
            >
              <div>
                <label className="block text-xs font-bold text-[#4A2518] mb-1">
                  Código do Cupom *
                </label>
                <input
                  type="text"
                  required
                  value={editingCupom.Codigo}
                  onChange={(e) =>
                    setEditingCupom({
                      ...editingCupom,
                      Codigo: e.target.value.replace(/\s+/g, '').toUpperCase(),
                    })
                  }
                  placeholder="EX: JANE10"
                  className="w-full rounded-xl bg-[#FAF7F5] border border-[#F3DFDD] px-3.5 py-2.5 text-sm font-bold uppercase"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-[#4A2518] mb-1">
                    Tipo de Desconto
                  </label>
                  <select
                    value={editingCupom.Tipo}
                    onChange={(e) =>
                      setEditingCupom({ ...editingCupom, Tipo: e.target.value })
                    }
                    className="w-full rounded-xl bg-[#FAF7F5] border border-[#F3DFDD] px-3 py-2.5 text-sm"
                  >
                    <option value="PERCENTUAL">Percentual (%)</option>
                    <option value="FIXO">Valor Fixo (R$)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#4A2518] mb-1">
                    Valor ({editingCupom.Tipo === 'PERCENTUAL' ? '%' : 'R$'}) *
                  </label>
                  <input
                    type="number"
                    step="0.5"
                    min="0"
                    required
                    value={editingCupom.Valor}
                    onChange={(e) =>
                      setEditingCupom({ ...editingCupom, Valor: e.target.value })
                    }
                    className="w-full rounded-xl bg-[#FAF7F5] border border-[#F3DFDD] px-3.5 py-2.5 text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-[#4A2518] mb-1">
                    Pedido Mínimo (R$)
                  </label>
                  <input
                    type="number"
                    step="1"
                    min="0"
                    value={editingCupom.Valor_Minimo}
                    onChange={(e) =>
                      setEditingCupom({
                        ...editingCupom,
                        Valor_Minimo: e.target.value,
                      })
                    }
                    className="w-full rounded-xl bg-[#FAF7F5] border border-[#F3DFDD] px-3.5 py-2.5 text-sm"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-xs font-bold text-[#4A2518]">
                      Validade
                    </label>
                    {editingCupom.Validade && (
                      <button
                        type="button"
                        onClick={() =>
                          setEditingCupom({ ...editingCupom, Validade: '' })
                        }
                        className="text-[11px] font-semibold text-[#D66D69] hover:underline"
                      >
                        Limpar
                      </button>
                    )}
                  </div>
                  <input
                    type="date"
                    value={toDateInputValue(editingCupom.Validade)}
                    onChange={(e) =>
                      setEditingCupom({
                        ...editingCupom,
                        Validade: e.target.value,
                      })
                    }
                    className="w-full rounded-xl bg-[#FAF7F5] border border-[#F3DFDD] px-3 py-2.5 text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-xs font-bold text-[#4A2518]">
                      Usos Máximos
                    </label>
                    <button
                      type="button"
                      onClick={() =>
                        setEditingCupom({ ...editingCupom, Usos_Maximos: 0 })
                      }
                      className="text-[11px] font-semibold text-[#D66D69] hover:underline"
                    >
                      Ilimitado (0)
                    </button>
                  </div>
                  <input
                    type="number"
                    step="1"
                    min="0"
                    value={editingCupom.Usos_Maximos}
                    onChange={(e) =>
                      setEditingCupom({
                        ...editingCupom,
                        Usos_Maximos: e.target.value,
                      })
                    }
                    className="w-full rounded-xl bg-[#FAF7F5] border border-[#F3DFDD] px-3.5 py-2.5 text-sm"
                  />
                  <p className="mt-1 text-[10px] text-[#8C6E63]">
                    0 = sem limite de usos
                  </p>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-xs font-bold text-[#4A2518]">
                      Usos Atuais
                    </label>
                    <button
                      type="button"
                      onClick={() =>
                        setEditingCupom({ ...editingCupom, Usos_Atuais: 0 })
                      }
                      className="text-[11px] font-semibold text-[#D66D69] hover:underline"
                    >
                      Zerar
                    </button>
                  </div>
                  <input
                    type="number"
                    step="1"
                    min="0"
                    value={editingCupom.Usos_Atuais}
                    onChange={(e) =>
                      setEditingCupom({
                        ...editingCupom,
                        Usos_Atuais: e.target.value,
                      })
                    }
                    className="w-full rounded-xl bg-[#FAF7F5] border border-[#F3DFDD] px-3.5 py-2.5 text-sm"
                  />
                  <p className="mt-1 text-[10px] text-[#8C6E63]">
                    Contador atual na planilha
                  </p>
                </div>
              </div>

              <label className="flex items-center justify-between rounded-xl bg-[#FAF7F5] border border-[#F3DFDD] px-3.5 py-2.5 cursor-pointer">
                <span className="text-xs font-bold text-[#4A2518]">Cupom Ativo</span>
                <input
                  type="checkbox"
                  checked={editingCupom.Ativo === 'SIM'}
                  onChange={(e) =>
                    setEditingCupom({
                      ...editingCupom,
                      Ativo: e.target.checked ? 'SIM' : 'NÃO',
                    })
                  }
                  className="h-4 w-4 accent-[#D66D69]"
                />
              </label>

              <div className="flex gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingCupom(null)}
                  className="flex-1 rounded-2xl bg-[#FAF7F5] text-[#4A2518] font-bold py-3 text-sm"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="flex-1 inline-flex items-center justify-center gap-2 rounded-2xl bg-[#4A2518] text-white font-bold py-3 text-sm"
                >
                  {saving && <Loader2 className="w-4 h-4 animate-spin" />}
                  Salvar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
