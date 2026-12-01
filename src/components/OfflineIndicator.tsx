import React, { useEffect, useState } from 'react';
import { WifiOff, RefreshCw, CheckCircle2 } from 'lucide-react';

export function useOnlineStatus() {
  const [isOnline, setIsOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  return isOnline;
}

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();
  const [syncState, setSyncState] = useState<'idle' | 'syncing' | 'synced'>('idle');

  useEffect(() => {
    let hideTimer: ReturnType<typeof setTimeout> | null = null;

    const handleSyncEvent = (e: Event) => {
      const detail = (e as CustomEvent<{ status: 'idle' | 'syncing' | 'synced' }>).detail;
      if (!detail) return;
      setSyncState(detail.status);
      if (hideTimer) clearTimeout(hideTimer);
      if (detail.status === 'synced') {
        hideTimer = setTimeout(() => setSyncState('idle'), 3500);
      }
    };

    window.addEventListener('momel-sync-status', handleSyncEvent);
    return () => {
      window.removeEventListener('momel-sync-status', handleSyncEvent);
      if (hideTimer) clearTimeout(hideTimer);
    };
  }, []);

  if (!isOnline) {
    return (
      <div className="fixed bottom-6 left-6 z-[100] flex items-center gap-3 rounded-2xl bg-amber-600 px-4 py-2.5 text-xs font-black text-white shadow-2xl border border-amber-500">
        <WifiOff className="w-4 h-4 shrink-0" />
        <span className="uppercase tracking-tight">Mode Hors-Ligne — Sauvegarde locale active</span>
      </div>
    );
  }

  if (syncState === 'syncing') {
    return (
      <div className="fixed bottom-6 left-6 z-[100] flex items-center gap-3 rounded-2xl bg-zinc-900 px-4 py-2.5 text-xs font-black text-white shadow-2xl border border-zinc-700">
        <RefreshCw className="w-4 h-4 text-red-500 animate-spin shrink-0" />
        <span className="uppercase tracking-tight">Connexion rétablie — Sauvegarde Cloud...</span>
      </div>
    );
  }

  if (syncState === 'synced') {
    return (
      <div className="fixed bottom-6 left-6 z-[100] flex items-center gap-3 rounded-2xl bg-emerald-600 px-4 py-2.5 text-xs font-black text-white shadow-2xl border border-emerald-500 animate-fadeIn">
        <CheckCircle2 className="w-4 h-4 shrink-0" />
        <span className="uppercase tracking-tight">Sauvegarde Cloud synchronisée</span>
      </div>
    );
  }

  return null;
};
