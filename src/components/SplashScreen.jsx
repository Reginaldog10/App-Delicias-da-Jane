import React from 'react';

export default function SplashScreen({ visible, storeName }) {
  if (!visible) return null;

  return (
    <div className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-[#FAF7F5] px-6 transition-opacity duration-500">
      <div className="relative flex flex-col items-center animate-scale-in">
        <div className="absolute -inset-6 rounded-full bg-[#E08A87]/15 blur-2xl" />
        <img
          src="/logo.png"
          alt={storeName || 'Delícias da Jane'}
          className="relative w-44 sm:w-52 h-auto drop-shadow-md select-none"
        />
        <div className="mt-6 flex flex-col items-center text-center">
          <p className="font-display text-xl font-bold text-[#4A2518] tracking-tight">
            {storeName || 'Delícias da Jane'}
          </p>
          <p className="mt-1 text-xs font-medium uppercase tracking-[0.2em] text-[#E08A87]">
            Doces &amp; Sobremesas Artesanais
          </p>
        </div>

        <div className="mt-8 flex items-center gap-2">
          <span className="h-2 w-2 rounded-full bg-[#E08A87] animate-bounce [animation-delay:-0.25s]" />
          <span className="h-2 w-2 rounded-full bg-[#D66D69] animate-bounce [animation-delay:-0.12s]" />
          <span className="h-2 w-2 rounded-full bg-[#4A2518] animate-bounce" />
        </div>
      </div>
    </div>
  );
}
