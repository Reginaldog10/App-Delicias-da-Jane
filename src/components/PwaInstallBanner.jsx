import React, { useEffect, useState } from 'react';
import { X, Download, Share, PlusSquare, Smartphone } from 'lucide-react';

const SESSION_DISMISS_KEY = 'delicias_jane_pwa_dismissed_session';

function isRunningStandalone() {
  if (typeof window === 'undefined') return false;
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    window.navigator.standalone === true
  );
}

function isIosDevice() {
  if (typeof window === 'undefined') return false;
  const ua = window.navigator.userAgent.toLowerCase();
  return /iphone|ipad|ipod/.test(ua);
}

export default function PwaInstallBanner({
  deferredPrompt,
  onInstall,
  ready = false,
}) {
  const [visible, setVisible] = useState(false);
  const [standalone, setStandalone] = useState(() => isRunningStandalone());
  const [dismissedInSession, setDismissedInSession] = useState(() => {
    try {
      return sessionStorage.getItem(SESSION_DISMISS_KEY) === '1';
    } catch {
      return false;
    }
  });

  const isIos = isIosDevice();
  const canShowAndroidOrDesktop = Boolean(deferredPrompt);
  const canShowIos = isIos && !standalone;

  // Escuta mudanças no modo standalone e evento appinstalled
  useEffect(() => {
    const media = window.matchMedia('(display-mode: standalone)');
    const handleMediaChange = (e) => {
      if (e.matches) {
        setStandalone(true);
        setVisible(false);
      }
    };

    const handleAppInstalled = () => {
      setStandalone(true);
      setVisible(false);
    };

    media.addEventListener?.('change', handleMediaChange);
    window.addEventListener('appinstalled', handleAppInstalled);

    return () => {
      media.removeEventListener?.('change', handleMediaChange);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, []);

  // Exibe suavemente 2,5s após o carregamento inicial do cardápio
  useEffect(() => {
    if (!ready || standalone || dismissedInSession) {
      setVisible(false);
      return;
    }

    if (!canShowAndroidOrDesktop && !canShowIos) {
      setVisible(false);
      return;
    }

    const timer = setTimeout(() => {
      setVisible(true);
    }, 2500);

    return () => clearTimeout(timer);
  }, [ready, standalone, dismissedInSession, canShowAndroidOrDesktop, canShowIos]);

  const handleDismiss = () => {
    try {
      sessionStorage.setItem(SESSION_DISMISS_KEY, '1');
    } catch {
      // ignore
    }
    setDismissedInSession(true);
    setVisible(false);
  };

  const handleInstallClick = async () => {
    const accepted = await onInstall?.();
    if (accepted) {
      setVisible(false);
    }
  };

  if (!visible || standalone) return null;

  return (
    <div
      role="dialog"
      aria-label="Instalar aplicativo Delícias da Jane"
      className="fixed z-[75] bottom-20 left-3 right-3 sm:left-auto sm:right-6 sm:bottom-6 sm:w-[400px] animate-slide-up"
    >
      <div className="relative rounded-3xl bg-white border-2 border-[#E08A87]/80 shadow-float overflow-hidden">
        {/* Faixa superior decorativa */}
        <div className="h-1.5 w-full bg-gradient-to-r from-[#E08A87] via-[#D66D69] to-[#4A2518]" />

        <div className="p-4 sm:p-5">
          {/* Botão fechar X */}
          <button
            type="button"
            onClick={handleDismiss}
            aria-label="Fechar aviso de instalação"
            className="absolute top-3.5 right-3.5 flex h-7 w-7 items-center justify-center rounded-full bg-[#FAF7F5] text-[#8C6E63] hover:bg-[#FDF4F3] hover:text-[#4A2518] transition"
          >
            <X className="w-4 h-4" />
          </button>

          {/* Cabeçalho com ícone/logomarca */}
          <div className="flex items-start gap-3.5 pr-6">
            <div className="h-14 w-14 rounded-2xl overflow-hidden bg-[#FDF4F3] border border-[#E08A87]/40 shadow-xs shrink-0 flex items-center justify-center">
              <img
                src="/icons/icon-192.png"
                alt="Delícias da Jane"
                className="h-full w-full object-cover"
              />
            </div>

            <div className="min-w-0">
              <h3 className="font-display text-base sm:text-[17px] font-bold text-[#4A2518] leading-snug">
                Instale o App Delícias da Jane 🍰
              </h3>
              <p className="mt-1 text-xs text-[#8C6E63] leading-relaxed">
                Peça seus doces favoritos mais rápido, direto da tela inicial do
                seu celular, sem ocupar memória!
              </p>
            </div>
          </div>

          {/* Conteúdo específico por plataforma */}
          {canShowAndroidOrDesktop ? (
            <div className="mt-4 flex items-center gap-2.5">
              <button
                type="button"
                onClick={handleInstallClick}
                className="flex-1 inline-flex items-center justify-center gap-2 rounded-2xl bg-[#D66D69] hover:bg-[#c25b57] text-white text-xs sm:text-sm font-bold py-3 px-4 shadow-sm transition active:scale-[0.98]"
              >
                <Download className="w-4 h-4" />
                Baixar App Agora
              </button>
              <button
                type="button"
                onClick={handleDismiss}
                className="rounded-2xl bg-[#FAF7F5] hover:bg-[#FDF4F3] text-[#8C6E63] hover:text-[#4A2518] text-xs font-semibold py-3 px-3.5 transition"
              >
                Agora não
              </button>
            </div>
          ) : (
            /* Mini tutorial visual iOS (Safari) */
            <div className="mt-4 space-y-2.5">
              <div className="rounded-2xl bg-[#FAF7F5] border border-[#F3DFDD] p-3 space-y-2 text-xs text-[#4A2518]">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#E08A87] text-white text-[11px] font-extrabold shrink-0">
                    1
                  </span>
                  <p className="flex-1 leading-snug">
                    Toque no ícone{' '}
                    <span className="inline-flex items-center gap-1 font-bold text-[#D66D69]">
                      Compartilhar <Share className="w-3.5 h-3.5 inline" />
                    </span>{' '}
                    na barra do navegador.
                  </p>
                </div>

                <div className="flex items-center gap-2.5">
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#E08A87] text-white text-[11px] font-extrabold shrink-0">
                    2
                  </span>
                  <p className="flex-1 leading-snug">
                    Role para baixo e toque em{' '}
                    <span className="inline-flex items-center gap-1 font-bold text-[#4A2518]">
                      <PlusSquare className="w-3.5 h-3.5 inline text-[#D66D69]" />{' '}
                      &ldquo;Adicionar à Tela de Início&rdquo;
                    </span>
                    .
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={handleDismiss}
                className="w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-[#4A2518] hover:bg-[#3b1c12] text-white text-xs font-bold py-2.5 px-4 transition"
              >
                <Smartphone className="w-3.5 h-3.5" />
                Entendi
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
