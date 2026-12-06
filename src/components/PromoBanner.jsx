import React from 'react';
import { Sparkles } from 'lucide-react';
import { isSim } from '../utils/format';

export default function PromoBanner({ config }) {
  if (!config || !isSim(config.Banner_Ativo)) return null;
  const titulo = config.Banner_Titulo;
  const subtitulo = config.Banner_Subtitulo;
  const imagem = config.Banner_Imagem_URL;

  if (!titulo && !subtitulo && !imagem) return null;

  return (
    <section className="relative overflow-hidden rounded-3xl bg-[#4A2518] text-white shadow-card min-h-[144px] sm:min-h-[168px] flex items-center">
      {imagem ? (
        <>
          <img
            src={imagem}
            alt={titulo || 'Promoção Delícias da Jane'}
            className="absolute inset-0 h-full w-full object-cover opacity-55"
            loading="lazy"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#4A2518]/95 via-[#4A2518]/75 to-[#E08A87]/35" />
        </>
      ) : (
        <div className="absolute inset-0 bg-gradient-to-r from-[#4A2518] via-[#6B3726] to-[#E08A87]" />
      )}

      <div className="relative z-10 p-5 sm:p-7 max-w-xl">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 backdrop-blur-md px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-[#FDF4F3] mb-2.5 border border-white/15">
          <Sparkles className="w-3.5 h-3.5 text-[#F7C5C3]" />
          Destaque Especial
        </span>
        {titulo && (
          <h2 className="font-display text-xl sm:text-2xl font-bold leading-tight text-white">
            {titulo}
          </h2>
        )}
        {subtitulo && (
          <p className="mt-1.5 text-xs sm:text-sm text-[#FAF7F5]/90 leading-relaxed">
            {subtitulo}
          </p>
        )}
      </div>
    </section>
  );
}
