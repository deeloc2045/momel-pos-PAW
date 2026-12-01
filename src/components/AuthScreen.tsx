import React, { useState } from 'react';
import { supabase } from '../supabase';
import {
  ShieldCheck,
  Mail,
  Lock as LockIcon,
  LogIn,
  Eye,
  EyeOff,
  KeyRound,
  CheckCircle2,
  ShoppingCart,
  Store,
  Smartphone,
  CreditCard,
  TrendingUp,
  WifiOff,
  ArrowRight,
  Sparkles,
} from 'lucide-react';

interface AuthScreenProps {
  onAuthSuccess: () => void;
}

export function AuthScreen({ onAuthSuccess }: AuthScreenProps) {
  const [showLogin, setShowLogin] = useState(false);
  const [step, setStep] = useState<'credentials' | 'verify_code'>('credentials');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [otpCode, setOtpCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const handleEmailAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanEmail = email.trim().toLowerCase();

    if (!cleanEmail || !cleanEmail.includes('@')) {
      setErrorMsg("Veuillez saisir une adresse email valide.");
      return;
    }
    if (!password) {
      setErrorMsg("Veuillez saisir votre mot de passe.");
      return;
    }

    setLoading(true);
    setErrorMsg(null);
    setSuccessMsg(null);

    try {
      // 1. Authenticate credentials with Supabase Auth
      const { data: authData, error: signInError } = await supabase.auth.signInWithPassword({
        email: cleanEmail,
        password,
      });

      if (signInError) {
        if (signInError.message.toLowerCase().includes('invalid login credentials')) {
          throw new Error("Identifiants invalides ou mot de passe incorrect.");
        }
        throw signInError;
      }

      const identifier = authData.user?.email || cleanEmail;
      localStorage.setItem('momel_auth_user', identifier);

      // 2. Optional 2FA code via Spacemail SMTP if SMTP is configured
      try {
        const statusRes = await fetch('/api/auth/smtp-status');
        const statusJson = await statusRes.json();
        if (statusJson?.configured) {
          const res = await fetch('/api/auth/send-code', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email: cleanEmail }),
          });
          if (res.ok) {
            setStep('verify_code');
            setSuccessMsg(`Un code de validation à 6 chiffres a été envoyé par Spacemail à ${cleanEmail}.`);
            return;
          }
        }
      } catch {
        // If SMTP endpoint is unavailable in static deployment, proceed with Supabase Auth session
      }

      setSuccessMsg("Connexion réussie ! Chargement de votre caisse...");
      setTimeout(() => {
        onAuthSuccess();
      }, 300);
    } catch (error: any) {
      console.error("Auth error:", error);
      let message = "Une erreur est survenue lors de la connexion.";
      if (error.message) {
        message = error.message;
      }
      setErrorMsg(message);
    } finally {
      setLoading(false);
    }
  };

  const handleResendCode = async () => {
    const cleanEmail = email.trim();
    setLoading(true);
    setErrorMsg(null);
    setSuccessMsg(null);

    try {
      const res = await fetch('/api/auth/send-code', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: cleanEmail }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Échec de l'envoi du code.");
      }
      setSuccessMsg(`Nouveau code envoyé avec succès par Spacemail à ${cleanEmail}.`);
    } catch (err: any) {
      console.error("Erreur send-code:", err);
      setErrorMsg(err.message || "Erreur lors du renvoi du code.");
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyCode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!otpCode.trim() || otpCode.trim().length !== 6) {
      setErrorMsg("Veuillez saisir le code à 6 chiffres reçu par email.");
      return;
    }
    setLoading(true);
    setErrorMsg(null);

    try {
      const cleanEmail = email.trim().toLowerCase();
      const res = await fetch('/api/auth/verify-code', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: cleanEmail, code: otpCode.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Code invalide.");
      }

      localStorage.setItem('momel_auth_user', cleanEmail);

      // Ensure Supabase active session matches current email
      const { data: sessionData } = await supabase.auth.getSession();
      if (!sessionData.session || sessionData.session.user.email?.toLowerCase().trim() !== cleanEmail) {
        await supabase.auth.signInWithPassword({ email: cleanEmail, password });
      }

      setSuccessMsg("Code vérifié avec succès ! Connexion en cours...");
      setTimeout(() => {
        onAuthSuccess();
      }, 400);
    } catch (err: any) {
      console.error("Erreur verify-code:", err);
      setErrorMsg(err.message || "Code incorrect ou expiré.");
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: window.location.origin,
        },
      });
      if (error) throw error;
    } catch (error: any) {
      console.error("Login failed:", error);
      setErrorMsg("Échec de la connexion Google. Veuillez réessayer.");
    }
  };

  if (!showLogin) {
    const marketplaceModules = [
      {
        icon: ShoppingCart,
        title: 'Caisse Tactile',
        desc: 'Encaissement ultra-rapide & tickets thermiques 80mm',
        badge: 'POS LIVE',
      },
      {
        icon: Store,
        title: 'Marketplace & Stocks',
        desc: 'Catalogue multi-secteurs, alertes rupture & marges',
        badge: 'INVENTAIRE',
      },
      {
        icon: Smartphone,
        title: 'Wave & Orange Money',
        desc: 'Paiements mobiles & espèces intégrés en un clic',
        badge: 'MOBILE MONEY',
      },
      {
        icon: CreditCard,
        title: 'Crédit Borom & Rapports',
        desc: 'Suivi des dettes clients & bilan temps réel',
        badge: 'COMPTABILITÉ',
      },
    ];

    return (
      <div
        role="button"
        tabIndex={0}
        onClick={() => setShowLogin(true)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            setShowLogin(true);
          }
        }}
        className="min-h-screen bg-zinc-950 text-white relative overflow-hidden flex flex-col justify-between p-6 md:p-10 cursor-pointer select-none group"
      >
        {/* Ambient animated background glows */}
        <div className="pointer-events-none absolute -top-32 -left-32 w-96 h-96 rounded-full bg-red-600/20 blur-[120px] animate-pulse" />
        <div className="pointer-events-none absolute -bottom-32 -right-32 w-[28rem] h-[28rem] rounded-full bg-red-600/15 blur-[130px] animate-pulse" />

        {/* Top Bar */}
        <header className="relative z-10 max-w-6xl w-full mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <img
              src="/logo.jpg"
              alt="Momël POS"
              className="w-11 h-11 rounded-2xl object-cover border border-white/15 shadow-lg"
            />
            <div>
              <span className="text-lg font-black tracking-tight uppercase block leading-none">
                MOMËL <span className="text-red-500">POS</span>
              </span>
              <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-zinc-400">
                Caisse & Marketplace
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 bg-zinc-900/90 border border-zinc-800 px-3.5 py-2 rounded-full">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping" />
            <WifiOff className="w-3.5 h-3.5 text-zinc-400" />
            <span className="text-[10px] font-black uppercase tracking-widest text-zinc-300">
              Hors-Ligne & Cloud Ready
            </span>
          </div>
        </header>

        {/* Center Marketplace & POS Showcase */}
        <main className="relative z-10 max-w-6xl w-full mx-auto my-auto py-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center animate-fadeIn">
          {/* Left Hero */}
          <div className="lg:col-span-6 space-y-6 text-center lg:text-left">
            <div className="inline-flex items-center gap-2 bg-red-600/15 border border-red-500/30 text-red-400 px-4 py-1.5 rounded-full text-[11px] font-black uppercase tracking-widest">
              <Sparkles className="w-3.5 h-3.5" />
              Terminal de Vente & Marketplace
            </div>

            <div className="flex flex-col lg:flex-row items-center gap-5">
              <img
                src="/logo.jpg"
                alt="Momël POS"
                className="w-24 h-24 rounded-3xl object-cover shadow-2xl shadow-red-950/50 border border-white/15 animate-float shrink-0"
              />
              <h1 className="text-3xl sm:text-5xl font-black tracking-tight leading-[1.05]">
                Votre Caisse <span className="text-red-500">Intelligente</span> & Marketplace
              </h1>
            </div>

            <p className="text-zinc-400 text-sm sm:text-base max-w-xl mx-auto lg:mx-0 leading-relaxed">
              Encaissez vos clients, gérez vos stocks et suivez vos crédits même sans connexion internet. Synchronisation automatique dès le retour en ligne.
            </p>

            {/* Animated Quick Metrics Strip */}
            <div className="grid grid-cols-3 gap-3 pt-2 max-w-lg mx-auto lg:mx-0">
              <div className="bg-zinc-900/80 border border-zinc-800 rounded-2xl p-3.5 text-left">
                <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-500 block">Vitesse</span>
                <span className="text-lg font-black text-white">1 Clic</span>
              </div>
              <div className="bg-zinc-900/80 border border-zinc-800 rounded-2xl p-3.5 text-left">
                <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-500 block">Mode</span>
                <span className="text-lg font-black text-emerald-400">Hors-Ligne</span>
              </div>
              <div className="bg-zinc-900/80 border border-zinc-800 rounded-2xl p-3.5 text-left">
                <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-500 block">Devise</span>
                <span className="text-lg font-black text-red-400">FCFA</span>
              </div>
            </div>
          </div>

          {/* Right Animated Marketplace Cards */}
          <div className="lg:col-span-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
            {marketplaceModules.map((mod, idx) => {
              const Icon = mod.icon;
              return (
                <div
                  key={mod.title}
                  style={{ animationDelay: `${idx * 90}ms` }}
                  className="bg-zinc-900/85 backdrop-blur-md border border-zinc-800 group-hover:border-red-500/40 rounded-3xl p-5 shadow-xl transition-all duration-300 hover:-translate-y-1 text-left space-y-3 animate-fadeIn"
                >
                  <div className="flex items-center justify-between">
                    <div className="w-11 h-11 rounded-2xl bg-red-600/15 border border-red-500/30 text-red-400 flex items-center justify-center">
                      <Icon className="w-5 h-5" />
                    </div>
                    <span className="text-[9px] font-black uppercase tracking-widest px-2.5 py-1 rounded-full bg-zinc-950 border border-zinc-800 text-zinc-400">
                      {mod.badge}
                    </span>
                  </div>
                  <div>
                    <h3 className="text-sm font-black text-white">{mod.title}</h3>
                    <p className="text-xs text-zinc-400 mt-1 leading-relaxed">{mod.desc}</p>
                  </div>
                </div>
              );
            })}

            {/* Live POS Ticker Card */}
            <div className="sm:col-span-2 bg-gradient-to-r from-red-600/20 via-zinc-900/90 to-zinc-900/90 border border-red-500/30 rounded-3xl p-4 flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-red-600 text-white flex items-center justify-center shadow-lg shadow-red-950/60 shrink-0">
                  <TrendingUp className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-xs font-black uppercase tracking-wider text-white">Prêt pour l'ouverture de caisse</p>
                  <p className="text-[11px] text-zinc-400">Restaurant · Dibiterie · Boutique · Salon · Commerce</p>
                </div>
              </div>
              <span className="hidden sm:inline-flex items-center gap-1.5 text-[10px] font-black uppercase tracking-widest text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-3 py-1.5 rounded-full">
                ● En ligne
              </span>
            </div>
          </div>
        </main>

        {/* Bottom Click-Anywhere CTA */}
        <footer className="relative z-10 max-w-6xl w-full mx-auto flex flex-col items-center gap-3 pt-2">
          <div className="inline-flex items-center gap-3 bg-red-600 group-hover:bg-red-500 text-white font-black text-xs sm:text-sm uppercase tracking-wider px-7 py-4 rounded-2xl shadow-2xl shadow-red-950/60 transition-all group-hover:scale-[1.03]">
            <span>Cliquez n'importe où pour vous connecter</span>
            <ArrowRight className="w-4 h-4 animate-pulse" />
          </div>
          <p className="text-[10px] text-zinc-500 uppercase font-black tracking-[0.2em]">
            Momël POS • Tonss Production • Dakar, Sénégal
          </p>
        </footer>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-zinc-950 flex flex-col items-center justify-center p-4">
      <div className="max-w-md w-full bg-zinc-900 border border-zinc-800 rounded-[2.5rem] p-8 shadow-2xl text-center space-y-6 animate-fadeIn">
        <div className="flex flex-col items-center space-y-3">
          <img
            src="/logo.jpg"
            alt="Momël POS"
            className="w-20 h-20 rounded-3xl object-cover shadow-xl border border-white/10"
          />
          <div>
            <h1 className="text-2xl font-black text-white tracking-tighter uppercase">MOMËL <span className="text-red-500">POS</span></h1>
            <p className="text-zinc-500 text-[10px] font-black uppercase tracking-[0.2em] mt-1">Système de Caisse Intelligent</p>
          </div>
        </div>

        <div className="space-y-4">
          <div className="bg-zinc-950/50 border border-zinc-800/50 p-5 rounded-3xl text-left">
            <h2 className="text-white font-bold text-base flex items-center gap-2 mb-1.5 uppercase tracking-tight">
              <ShieldCheck className="w-4 h-4 text-emerald-500" />
              Accès Sécurisé
            </h2>
            <p className="text-zinc-400 text-[11px] leading-relaxed">
              Connectez-vous pour accéder à votre caisse. L'accès est réservé aux comptes possédant une licence active.
            </p>
          </div>

          {errorMsg && (
            <div className="bg-red-500/10 border border-red-500/20 p-3 rounded-2xl text-red-500 text-[11px] font-bold animate-shake text-left">
              {errorMsg}
            </div>
          )}

          {successMsg && (
            <div className="bg-emerald-500/10 border border-emerald-500/20 p-3 rounded-2xl text-emerald-400 text-[11px] font-bold flex items-start gap-2 text-left">
              <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400 mt-0.5" />
              <span>{successMsg}</span>
            </div>
          )}

          {step === 'credentials' ? (
            <form onSubmit={handleEmailAuth} className="space-y-3">
              <div className="relative group">
                <Mail className="w-4 h-4 text-zinc-500 absolute left-4 top-1/2 -translate-y-1/2 group-focus-within:text-red-500 transition-colors" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Adresse Email"
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-2xl pl-11 pr-4 py-3.5 text-sm text-white placeholder-zinc-600 focus:outline-none focus:border-red-600 focus:ring-1 focus:ring-red-600/20 transition-all"
                />
              </div>
              <div className="relative group">
                <LockIcon className="w-4 h-4 text-zinc-500 absolute left-4 top-1/2 -translate-y-1/2 group-focus-within:text-red-500 transition-colors" />
                <input
                  type={showPassword ? "text" : "password"}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Mot de passe"
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-2xl pl-11 pr-12 py-3.5 text-sm text-white placeholder-zinc-600 focus:outline-none focus:border-red-600 focus:ring-1 focus:ring-red-600/20 transition-all"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-zinc-300 transition-colors focus:outline-none cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full bg-red-600 hover:bg-red-700 disabled:bg-zinc-800 disabled:text-zinc-500 text-white font-black py-4 rounded-2xl flex items-center justify-center gap-2 transition-all active:scale-95 shadow-lg shadow-red-950/20 mt-2 cursor-pointer"
              >
                {loading ? (
                  <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                ) : (
                  <>
                    <LogIn className="w-4 h-4" />
                    <span className="uppercase tracking-tight">Se Connecter</span>
                  </>
                )}
              </button>
            </form>
          ) : (
            <form onSubmit={handleVerifyCode} className="space-y-3 animate-fadeIn">
              <div className="bg-zinc-950/70 border border-zinc-800 rounded-2xl p-3 text-center">
                <p className="text-[11px] text-zinc-400">Code secret envoyé à :</p>
                <p className="text-xs font-mono font-bold text-red-400 mt-0.5">{email}</p>
              </div>

              <div className="relative group">
                <KeyRound className="w-4 h-4 text-zinc-500 absolute left-4 top-1/2 -translate-y-1/2 group-focus-within:text-red-500 transition-colors" />
                <input
                  type="text"
                  maxLength={6}
                  autoFocus
                  required
                  value={otpCode}
                  onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ''))}
                  placeholder="Code à 6 chiffres"
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-2xl pl-11 pr-4 py-3.5 text-center font-mono tracking-widest text-lg font-bold text-red-400 placeholder-zinc-600 focus:outline-none focus:border-red-600 focus:ring-1 focus:ring-red-600/20 transition-all"
                />
              </div>

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={handleResendCode}
                  disabled={loading}
                  className="px-4 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 font-bold py-3.5 rounded-2xl text-xs transition cursor-pointer"
                >
                  Renvoyer
                </button>
                <button
                  type="submit"
                  disabled={loading || otpCode.length !== 6}
                  className="flex-1 bg-red-600 hover:bg-red-700 disabled:bg-zinc-800 disabled:text-zinc-500 text-white font-black py-3.5 rounded-2xl flex items-center justify-center gap-2 transition-all active:scale-95 shadow-lg shadow-red-950/20 cursor-pointer"
                >
                  {loading ? (
                    <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  ) : (
                    <span className="uppercase tracking-tight text-xs">Valider le code</span>
                  )}
                </button>
              </div>

              <button
                type="button"
                onClick={() => {
                  setStep('credentials');
                  setOtpCode('');
                  setErrorMsg(null);
                  setSuccessMsg(null);
                }}
                className="w-full text-zinc-500 hover:text-zinc-300 text-xs font-semibold py-1 transition cursor-pointer"
              >
                ← Modifier l'email ou le mot de passe
              </button>
            </form>
          )}

          {step === 'credentials' && (
            <>
              <div className="flex items-center gap-3 py-1">
                <div className="h-px flex-1 bg-zinc-800" />
                <span className="text-[10px] font-black text-zinc-600 uppercase tracking-widest">OU</span>
                <div className="h-px flex-1 bg-zinc-800" />
              </div>

              <button
                onClick={handleGoogleLogin}
                disabled={loading}
                className="w-full bg-white hover:bg-zinc-100 disabled:bg-zinc-800 disabled:text-zinc-500 text-zinc-950 font-black py-3.5 rounded-2xl flex items-center justify-center gap-3 transition-all active:scale-95 border border-zinc-200 cursor-pointer"
              >
                <img src="https://www.google.com/favicon.ico" alt="Google" className="w-4 h-4" />
                <span className="text-xs uppercase tracking-tight">Continuer avec Google</span>
              </button>
            </>
          )}
        </div>

        <div className="pt-4 border-t border-zinc-800/50">
          <p className="text-[10px] text-zinc-600 uppercase font-black tracking-[0.2em] leading-relaxed">
            Momël POS • Tonss Production<br />
            © 2026 Dakar, Sénégal • Tous droits réservés
          </p>
        </div>
      </div>
    </div>
  );
}

