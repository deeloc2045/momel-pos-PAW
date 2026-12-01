import React, { useEffect, useState } from 'react';
import { WifiOff } from 'lucide-react';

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

  if (isOnline) return null;

  return (
    <div className="fixed bottom-6 left-6 z-[100] flex items-center gap-3 rounded-2xl bg-amber-600 px-4 py-2.5 text-xs font-black text-white shadow-2xl animate-bounce border border-amber-500">
      <WifiOff className="w-4 h-4" />
      <span className="uppercase tracking-tight">Mode Hors-Ligne — Accès aux données locales</span>
    </div>
  );
};
