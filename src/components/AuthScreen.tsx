import React, { useState } from 'react';
import { supabase } from '../supabase';
import { Store, ShieldCheck, Mail, Phone, Lock as LockIcon, LogIn, Eye, EyeOff, KeyRound, CheckCircle2 } from 'lucide-react';

interface AuthScreenProps {
  onAuthSuccess: () => void;
}

export function AuthScreen({ onAuthSuccess }: AuthScreenProps) {
  const [step, setStep] = useState<'credentials' | 'verify_code'>('credentials');
  const [authMode, setAuthMode] = useState<'email' | 'phone'>('email');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [otpCode, setOtpCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const handleEmailAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanEmail = email.trim().toLowerCase();
    const cleanPhone = phone.trim();

    if (authMode === 'email' && (!cleanEmail || !cleanEmail.includes('@'))) {
      setErrorMsg("Veuillez saisir une adresse email valide.");
      return;
    }
    if (authMode === 'phone' && (!cleanPhone || cleanPhone.length < 8)) {
      setErrorMsg("Veuillez saisir un numéro de téléphone valide (ex: +221771234567).");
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
      const signInPayload =
        authMode === 'email'
          ? { email: cleanEmail, password }
          : { phone: cleanPhone, password };

      const { data: authData, error: signInError } = await supabase.auth.signInWithPassword(signInPayload);

      if (signInError) {
        if (signInError.message.toLowerCase().includes('invalid login credentials')) {
          throw new Error("Identifiants invalides ou mot de passe incorrect.");
        }
        throw signInError;
      }

      const identifier = authData.user?.email || cleanEmail || cleanPhone;
      localStorage.setItem('momel_auth_user', identifier);

      // 2. Optional 2FA code via Spacemail SMTP if email mode and SMTP is configured
      if (authMode === 'email') {
        try {
          const statusRes = await fetch('/api/auth/smtp-status');
          const statusJson = await statusRes.json();
          if (statusJson?.configured) {
            const res = await fetch('/api/auth/send-code', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ email: cleanEmail }),
            });
            const data = await res.json();
            if (res.ok) {
              setStep('verify_code');
              setSuccessMsg(`Un code de validation à 6 chiffres a été envoyé par Spacemail à ${cleanEmail}.`);
              return;
            }
          }
        } catch {
          // If SMTP endpoint is unavailable in static deployment, proceed with Supabase Auth session
        }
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

  return (
    <div className="min-h-screen bg-zinc-950 flex flex-col items-center justify-center p-4">
      <div className="max-w-md w-full bg-zinc-900 border border-zinc-800 rounded-[2.5rem] p-8 shadow-2xl text-center space-y-6 animate-fadeIn">
        <div className="flex flex-col items-center space-y-3">
          <div className="bg-red-600 text-white p-4 rounded-3xl shadow-xl shadow-red-950/50 flex items-center justify-center">
            <Store className="w-10 h-10" />
          </div>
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
              <div className="grid grid-cols-2 gap-2 p-1 bg-zinc-950 border border-zinc-800 rounded-2xl">
                <button
                  type="button"
                  onClick={() => { setAuthMode('email'); setErrorMsg(null); }}
                  className={`py-2 rounded-xl text-[11px] font-black uppercase tracking-wider transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                    authMode === 'email' ? 'bg-red-600 text-white shadow' : 'text-zinc-500 hover:text-zinc-300'
                  }`}
                >
                  <Mail className="w-3.5 h-3.5" />
                  Email
                </button>
                <button
                  type="button"
                  onClick={() => { setAuthMode('phone'); setErrorMsg(null); }}
                  className={`py-2 rounded-xl text-[11px] font-black uppercase tracking-wider transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                    authMode === 'phone' ? 'bg-red-600 text-white shadow' : 'text-zinc-500 hover:text-zinc-300'
                  }`}
                >
                  <Phone className="w-3.5 h-3.5" />
                  Téléphone
                </button>
              </div>

              {authMode === 'email' ? (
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
              ) : (
                <div className="relative group">
                  <Phone className="w-4 h-4 text-zinc-500 absolute left-4 top-1/2 -translate-y-1/2 group-focus-within:text-red-500 transition-colors" />
                  <input
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="Téléphone (+221 77 ...)"
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-2xl pl-11 pr-4 py-3.5 text-sm text-white placeholder-zinc-600 focus:outline-none focus:border-red-600 focus:ring-1 focus:ring-red-600/20 transition-all"
                  />
                </div>
              )}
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
            Propulsé par Momël Technology • Tonss Production<br />
            © 2026 Dakar, Sénégal • Tous droits réservés
          </p>
        </div>
      </div>
    </div>
  );
}

