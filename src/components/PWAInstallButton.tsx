import React, { useState } from 'react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { Download, Monitor, Smartphone, X } from 'lucide-react';

export const PWAInstallButton: React.FC = () => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  // If already running as an installed PWA, hide the button
  if (isInstalled) {
    return null;
  }

  // Chromium / Android / Desktop flow
  if (isInstallable) {
    return (
      <button
        onClick={install}
        className="flex items-center gap-2 rounded-xl bg-red-600 hover:bg-red-700 px-4 py-2 text-xs font-black text-white shadow-lg transition active:scale-95"
      >
        <Download className="w-4 h-4" />
        <span>INSTALLER LA CAISSE PC</span>
      </button>
    );
  }

  // iOS Safari flow (beforeinstallprompt is not supported by WebKit)
  if (isIOS) {
    return (
      <>
        <button
          onClick={() => setShowIOSGuide(true)}
          className="flex items-center gap-2 rounded-xl border border-zinc-700 bg-zinc-800/50 px-4 py-2 text-xs font-bold text-zinc-200 hover:bg-zinc-800 transition"
        >
          <Smartphone className="w-4 h-4 text-red-500" />
          <span>INSTALLER SUR IPHONE</span>
        </button>

        {showIOSGuide && (
          <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/90 backdrop-blur-sm p-4 animate-fadeIn">
            <div className="w-full max-w-sm rounded-3xl border border-zinc-800 bg-zinc-900 p-6 shadow-2xl relative">
              <button 
                onClick={() => setShowIOSGuide(false)}
                className="absolute top-4 right-4 text-zinc-500 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
              
              <div className="flex flex-col items-center text-center space-y-4">
                <div className="w-16 h-16 rounded-2xl bg-red-500/10 flex items-center justify-center border border-red-500/20">
                  <Smartphone className="w-8 h-8 text-red-500" />
                </div>
                <div>
                  <h3 className="text-lg font-black text-white">Installer sur iPhone / iPad</h3>
                  <p className="mt-2 text-sm text-zinc-400 leading-relaxed">
                    1. Appuyez sur le bouton <strong>Partager</strong> <span className="inline-block px-1.5 py-0.5 bg-zinc-800 rounded mx-0.5 border border-zinc-700">↑</span> dans la barre Safari.<br />
                    2. Faites défiler et appuyez sur <strong>Sur l'écran d'accueil</strong>.
                  </p>
                </div>
                <button
                  onClick={() => setShowIOSGuide(false)}
                  className="w-full rounded-xl bg-zinc-800 py-3 text-sm font-bold text-white hover:bg-zinc-700 transition"
                >
                  Fermer
                </button>
              </div>
            </div>
          </div>
        )}
      </>
    );
  }

  // Fallback for desktop browsers where beforeinstallprompt didn't fire yet or is not supported
  return (
    <div className="hidden lg:flex items-center gap-2 text-zinc-500 text-[10px] uppercase font-bold tracking-widest bg-zinc-900/50 px-3 py-1.5 rounded-lg border border-zinc-800">
      <Monitor className="w-3 h-3" />
      <span>Mode Desktop PC Optimisé</span>
    </div>
  );
};
