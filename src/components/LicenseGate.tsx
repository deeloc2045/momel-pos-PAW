import React, { useEffect, useState } from 'react';
import { supabase } from '../supabase';
import { ShieldAlert, RefreshCw, LogOut, X } from 'lucide-react';

interface LicenseGateProps {
  children: React.ReactNode;
}

const SUPER_ADMIN_EMAIL = 'deeloc2045@gmail.com';
const SUPER_ADMIN_UID = '2d44778c-0d4f-47c3-966b-1d19b236b117';

export function LicenseGate({ children }: LicenseGateProps) {
  const [status, setStatus] = useState<'loading' | 'authorized' | 'unauthorized' | 'expired'>('loading');
  const [userIdentifier, setUserIdentifier] = useState<string | null>(null);

  const checkLicense = async (identifier: string) => {
    setStatus('loading');
    const normalizedEmail = identifier.toLowerCase().trim();

    // Developer / Super Administrator instant authorization
    if (normalizedEmail === SUPER_ADMIN_EMAIL) {
      localStorage.setItem('momel_license_status', 'authorized');
      setStatus('authorized');
      return;
    }

    try {
      let isAuthorized = false;
      let isExpired = false;

      const { data: sessionData } = await supabase.auth.getSession();
      const user = sessionData.session?.user;

      if (user && (user.id === SUPER_ADMIN_UID || user.email?.toLowerCase().trim() === SUPER_ADMIN_EMAIL)) {
        localStorage.setItem('momel_license_status', 'authorized');
        setStatus('authorized');
        return;
      }

      if (user) {
        const { data: boutique, error } = await supabase
          .from('boutiques')
          .select('id, statut_licence, date_expiration, active')
          .eq('id', user.id)
          .maybeSingle();

        if (error) {
          console.warn('Supabase boutique license query error:', error.message);
        }

        if (boutique) {
          const statut = boutique.statut_licence;
          const dateExpiration = boutique.date_expiration ? new Date(boutique.date_expiration) : null;
          const now = new Date();

          if ((statut === 'actif' || statut === 'active') && (!dateExpiration || dateExpiration > now)) {
            isAuthorized = true;
          } else if (statut === 'essai' || statut === 'decouverte') {
            if (dateExpiration && dateExpiration > now) {
              isAuthorized = true;
            } else {
              isExpired = true;
            }
          } else if (statut === 'expire' || (dateExpiration && dateExpiration <= now)) {
            isExpired = true;
          }
        }
      }

      // Check cached offline authorization if network failed to confirm
      if (!isAuthorized && !isExpired) {
        const cached = localStorage.getItem('momel_license_status');
        if (cached === 'authorized' && !navigator.onLine) {
          isAuthorized = true;
        }
      }

      if (isAuthorized) {
        localStorage.setItem('momel_license_status', 'authorized');
        setStatus('authorized');
      } else if (isExpired) {
        localStorage.removeItem('momel_license_status');
        setStatus('expired');
      } else {
        localStorage.removeItem('momel_license_status');
        setStatus('unauthorized');
      }
    } catch (error) {
      console.warn('License check network issue, falling back to cached state:', error);
      const cached = localStorage.getItem('momel_license_status');
      if (cached === 'authorized') {
        setStatus('authorized');
      } else {
        setStatus('unauthorized');
      }
    }
  };

  useEffect(() => {
    const init = async () => {
      const { data } = await supabase.auth.getSession();
      const user = data.session?.user;
      const storedIdentifier = localStorage.getItem('momel_auth_user');
      const activeIdentifier = user?.email || user?.phone || storedIdentifier;
      if (activeIdentifier) {
        setUserIdentifier(activeIdentifier);
        checkLicense(activeIdentifier);
      } else {
        setStatus('unauthorized');
      }
    };
    init();
  }, []);

  const handleLogout = async () => {
    try {
      localStorage.removeItem('momel_auth_user');
      localStorage.removeItem('momel_license_status');
      await supabase.auth.signOut();
      window.location.reload();
    } catch (error) {
      console.error('Logout error:', error);
    }
  };

  if (status === 'loading') {
    return (
      <div className="min-h-screen bg-zinc-950 flex flex-col items-center justify-center p-4">
        <div className="flex flex-col items-center space-y-6">
          <div className="w-16 h-16 border-4 border-red-600 border-t-transparent rounded-full animate-spin" />
          <div className="text-center space-y-2">
            <h2 className="text-xl font-black text-white uppercase tracking-tighter">Vérification de la licence...</h2>
            <p className="text-zinc-500 text-sm">Patientez un instant pendant que nous sécurisons votre session.</p>
          </div>
        </div>
      </div>
    );
  }

  if (status === 'authorized') {
    return <>{children}</>;
  }

  return (
    <div className="min-h-screen bg-zinc-950 flex flex-col items-center justify-center p-4 relative">
      <button
        onClick={handleLogout}
        className="absolute top-6 right-6 p-2 text-zinc-500 hover:text-white hover:bg-zinc-900 rounded-2xl transition-all border border-transparent hover:border-zinc-800"
        title="Fermer et changer de compte"
      >
        <X className="w-6 h-6" />
      </button>
      <div className="max-w-md w-full bg-zinc-900 border border-zinc-800 rounded-[2.5rem] p-10 shadow-2xl text-center space-y-8 animate-fadeIn">
        <div className="flex flex-col items-center space-y-4">
          <div className="bg-amber-500/10 text-amber-500 p-5 rounded-3xl border border-amber-500/20 flex items-center justify-center">
            <ShieldAlert className="w-12 h-12" />
          </div>
          <div className="space-y-2">
            <h2 className="text-2xl font-black text-white uppercase tracking-tight">
              {status === 'expired' ? 'Licence Expirée' : 'Licence introuvable'}
            </h2>
            <p className="text-zinc-400 text-sm leading-relaxed px-4">
              {status === 'expired' 
                ? `Votre licence pour ${userIdentifier} a expiré. Veuillez renouveler votre abonnement sur le site vitrine pour continuer à utiliser la caisse.`
                : `Le compte ${userIdentifier} est bien authentifié, mais aucune licence active n'est rattachée à ce compte. Veuillez vous inscrire ou activer votre licence sur le site vitrine.`
              }
            </p>
          </div>
        </div>

        <div className="space-y-3">
          <button
            onClick={() => userIdentifier && checkLicense(userIdentifier)}
            className="w-full bg-red-600 hover:bg-red-700 text-white font-black py-4 rounded-2xl flex items-center justify-center gap-3 transition-all active:scale-95 shadow-xl shadow-red-950/20"
          >
            <RefreshCw className="w-5 h-5" />
            <span>RÉESSAYER LA VÉRIFICATION</span>
          </button>
          
          <button
            onClick={handleLogout}
            className="w-full bg-zinc-800 hover:bg-zinc-700 text-zinc-300 font-bold py-4 rounded-2xl flex items-center justify-center gap-3 transition-all active:scale-95"
          >
            <LogOut className="w-5 h-5" />
            <span>CHANGER DE COMPTE</span>
          </button>
        </div>

        <div className="pt-4 border-t border-zinc-800/50">
          <p className="text-[10px] text-zinc-600 uppercase font-black tracking-widest">
            Support Technique : support@momelpos.sn
          </p>
        </div>
      </div>
    </div>
  );
}
