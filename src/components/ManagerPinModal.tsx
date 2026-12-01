import React, { useState, useEffect } from 'react';
import { Lock, ShieldCheck, X, Delete, ArrowRight, RefreshCw, KeyRound } from 'lucide-react';

interface ManagerPinModalProps {
  isOpen: boolean;
  savedPin: string | null;
  userEmail?: string | null;
  staffName?: string | null;
  staffRole?: string | null;
  roleType?: 'manager' | 'staff';
  onSuccess: (pin: string) => void;
  onClose: () => void;
}

export function ManagerPinModal({
  isOpen,
  savedPin,
  userEmail,
  staffName,
  staffRole,
  roleType = 'manager',
  onSuccess,
  onClose
}: ManagerPinModalProps) {
  // Mode: 'verify' if savedPin exists, otherwise 'create' -> 'confirm'
  const isFirstTime = !savedPin;
  const [step, setStep] = useState<'verify' | 'create' | 'confirm'>(isFirstTime ? 'create' : 'verify');
  const [enteredPin, setEnteredPin] = useState('');
  const [tempCreatedPin, setTempCreatedPin] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isShaking, setIsShaking] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setStep(!savedPin ? 'create' : 'verify');
      setEnteredPin('');
      setTempCreatedPin('');
      setErrorMessage(null);
      setIsShaking(false);
    }
  }, [isOpen, savedPin]);

  // Physical keyboard support
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key >= '0' && e.key <= '9') {
        handleDigit(e.key);
      } else if (e.key === 'Backspace') {
        handleBackspace();
      } else if (e.key === 'Escape') {
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, enteredPin, step, tempCreatedPin, savedPin]);

  if (!isOpen) return null;

  const triggerError = (msg: string) => {
    setErrorMessage(msg);
    setIsShaking(true);
    setTimeout(() => {
      setIsShaking(false);
      setEnteredPin('');
    }, 600);
  };

  const handleDigit = (digit: string) => {
    if (enteredPin.length >= 4) return;
    setErrorMessage(null);
    const newPin = enteredPin + digit;
    setEnteredPin(newPin);

    if (newPin.length === 4) {
      // Evaluate completed PIN
      if (step === 'verify') {
        if (newPin === savedPin) {
          onSuccess(newPin);
        } else {
          triggerError('Code secret incorrect. Réessayez.');
        }
      } else if (step === 'create') {
        setTempCreatedPin(newPin);
        setEnteredPin('');
        setStep('confirm');
      } else if (step === 'confirm') {
        if (newPin === tempCreatedPin) {
          onSuccess(newPin);
        } else {
          triggerError('Les codes ne correspondent pas. Recommencez.');
          setTimeout(() => {
            setStep('create');
            setTempCreatedPin('');
            setEnteredPin('');
          }, 800);
        }
      }
    }
  };

  const handleBackspace = () => {
    setErrorMessage(null);
    setEnteredPin((prev) => prev.slice(0, -1));
  };

  const handleResetCreate = () => {
    setStep('create');
    setTempCreatedPin('');
    setEnteredPin('');
    setErrorMessage(null);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4 animate-fadeIn select-none">
      <div
        className={`bg-zinc-900 border border-zinc-800 rounded-[2.5rem] max-w-sm w-full p-8 shadow-2xl relative space-y-6 ${
          isShaking ? 'animate-shake' : ''
        }`}
      >
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-6 right-6 p-2 text-zinc-500 hover:text-white bg-zinc-950/60 hover:bg-zinc-800 rounded-full transition-all border border-zinc-800 cursor-pointer"
          title="Fermer"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Modal Header */}
        <div className="text-center space-y-2">
          <div className="w-16 h-16 bg-red-600/10 text-red-500 border border-red-500/20 rounded-3xl mx-auto flex items-center justify-center shadow-lg shadow-red-950/30">
            {step === 'verify' ? (
              <Lock className="w-8 h-8" />
            ) : step === 'create' ? (
              <KeyRound className="w-8 h-8" />
            ) : (
              <ShieldCheck className="w-8 h-8 text-emerald-400" />
            )}
          </div>

          <h3 className="text-xl font-black text-white tracking-tight uppercase">
            {roleType === 'staff'
              ? (step === 'verify'
                  ? 'Accès Caisse & Vente'
                  : step === 'create'
                  ? 'Création Code Caisse'
                  : 'Confirmation Code Caisse')
              : (step === 'verify'
                  ? 'Accès Espace Manager'
                  : step === 'create'
                  ? 'Création du Code Secret'
                  : 'Confirmation du Code')}
          </h3>

          <p className="text-xs text-zinc-400 leading-relaxed px-2">
            {roleType === 'staff'
              ? (step === 'verify'
                  ? (staffName
                      ? `Saisissez votre code secret pour continuer en tant que ${staffName}.`
                      : 'Saisissez votre code secret à 4 chiffres pour accéder à la caisse.')
                  : step === 'create'
                  ? (staffName
                      ? `Nouveau nom (${staffName}) : Définissez votre code secret à 4 chiffres.`
                      : 'Première connexion : Définissez votre code secret de caisse à 4 chiffres.')
                  : 'Confirmez à nouveau votre code secret pour valider la configuration.')
              : (step === 'verify'
                  ? 'Saisissez votre code secret à 4 chiffres pour accéder à la gestion.'
                  : step === 'create'
                  ? 'Première connexion : Définissez votre code secret de sécurité à 4 chiffres.'
                  : 'Confirmez à nouveau votre code secret pour valider la configuration.')}
          </p>

          <div className="pt-1 flex flex-wrap items-center justify-center gap-1.5">
            {staffName && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-red-950/60 border border-red-900/50 rounded-full text-[11px] text-red-300 font-bold">
                <span className="w-1.5 h-1.5 rounded-full bg-red-500" />
                <span>{staffName} {staffRole ? `(${staffRole === 'serveuse' ? 'Serveuse' : 'Caissière'})` : ''}</span>
              </span>
            )}
            {userEmail && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-zinc-950 border border-zinc-800 rounded-full text-[11px] text-zinc-400">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                <span className="font-mono text-zinc-300">{userEmail}</span>
              </span>
            )}
          </div>
        </div>

        {/* PIN Dots Indicator */}
        <div className="flex justify-center items-center gap-4 py-2">
          {[0, 1, 2, 3].map((index) => {
            const isFilled = index < enteredPin.length;
            return (
              <div
                key={index}
                className={`w-4 h-4 rounded-full transition-all duration-200 border-2 ${
                  isFilled
                    ? 'bg-red-600 border-red-500 scale-125 shadow-md shadow-red-950'
                    : 'bg-zinc-950 border-zinc-700'
                }`}
              />
            );
          })}
        </div>

        {/* Error message */}
        {errorMessage && (
          <div className="bg-red-950/60 border border-red-900/60 text-red-400 text-xs font-bold text-center py-2 px-3 rounded-xl animate-fadeIn">
            {errorMessage}
          </div>
        )}

        {/* Numeric Keypad */}
        <div className="grid grid-cols-3 gap-2.5 pt-1">
          {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((digit) => (
            <button
              key={digit}
              type="button"
              onClick={() => handleDigit(digit)}
              className="bg-zinc-950 hover:bg-zinc-800 active:bg-red-600 active:text-white border border-zinc-800 text-white font-black text-xl py-3.5 rounded-2xl transition-all active:scale-95 shadow cursor-pointer"
            >
              {digit}
            </button>
          ))}

          {/* Reset / Cancel / Back button on bottom left */}
          {step === 'confirm' ? (
            <button
              type="button"
              onClick={handleResetCreate}
              className="bg-zinc-950 hover:bg-zinc-800 text-zinc-400 hover:text-white border border-zinc-800 font-bold text-xs rounded-2xl flex flex-col items-center justify-center p-2 transition active:scale-95 cursor-pointer"
              title="Recommencer"
            >
              <RefreshCw className="w-4 h-4 mb-0.5 text-zinc-400" />
              <span>Recommencer</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onClose}
              className="bg-zinc-950 hover:bg-zinc-800 text-zinc-400 hover:text-white border border-zinc-800 font-bold text-xs rounded-2xl flex items-center justify-center p-2 transition active:scale-95 cursor-pointer"
            >
              Annuler
            </button>
          )}

          {/* Zero key */}
          <button
            type="button"
            onClick={() => handleDigit('0')}
            className="bg-zinc-950 hover:bg-zinc-800 active:bg-red-600 active:text-white border border-zinc-800 text-white font-black text-xl py-3.5 rounded-2xl transition-all active:scale-95 shadow cursor-pointer"
          >
            0
          </button>

          {/* Backspace / Delete key */}
          <button
            type="button"
            onClick={handleBackspace}
            disabled={enteredPin.length === 0}
            className="bg-zinc-950 hover:bg-zinc-800 disabled:opacity-30 disabled:hover:bg-zinc-950 text-zinc-300 hover:text-white border border-zinc-800 rounded-2xl flex items-center justify-center p-2 transition active:scale-95 cursor-pointer"
            title="Effacer"
          >
            <Delete className="w-5 h-5 text-red-400" />
          </button>
        </div>

        {/* Footer info */}
        <div className="pt-2 text-center border-t border-zinc-800/60">
          <span className="text-[10px] text-zinc-500 uppercase tracking-widest font-black">
            {roleType === 'staff' ? 'Protection Caisse Momël POS' : 'Protection Administrateur Momël POS'}
          </span>
        </div>
      </div>
    </div>
  );
}
