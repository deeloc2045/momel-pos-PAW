import { useState } from 'react';
import { Utensils, ShoppingBag, Scissors, Store, ShieldAlert, ArrowRight, UserCheck, X, Lock, KeyRound } from 'lucide-react';
import { BusinessSector, StaffRole } from '../types';

interface SectorLandingProps {
  onSelectSectorAndStaff: (sector: BusinessSector, role: StaffRole, staffName: string) => void;
  onOpenManager: () => void;
  onLogout: () => void;
  staffPinsMap?: Record<string, string>;
  knownStaffList?: string[];
}

export function SectorLanding({ onSelectSectorAndStaff, onOpenManager, onLogout, staffPinsMap = {}, knownStaffList = [] }: SectorLandingProps) {
  const [activeSectorModal, setActiveSectorModal] = useState<BusinessSector | null>(null);
  const [selectedRole, setSelectedRole] = useState<StaffRole>('caissiere');
  const [staffName, setStaffName] = useState('Fatou Caisse');

  const isNameRegistered = (name: string) => {
    if (!name.trim()) return false;
    const nameKey = name.toLowerCase().trim().replace(/[^a-z0-9]/g, '_');
    if (staffPinsMap) {
      if (staffPinsMap[nameKey]) return true;
      for (const k of Object.keys(staffPinsMap)) {
        if ((k === nameKey || k.endsWith(`__${nameKey}`)) && staffPinsMap[k]) return true;
      }
    }
    const local = localStorage.getItem(`momel_staff_pin_${nameKey}`);
    if (local) return true;
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key && key.startsWith('momel_staff_pin_') && key.endsWith(`_${nameKey}`)) {
        return true;
      }
    }
    return false;
  };

  const handleStartSession = () => {
    if (!activeSectorModal || !staffName.trim()) return;
    onSelectSectorAndStaff(activeSectorModal, selectedRole, staffName.trim());
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-zinc-950 via-zinc-900 to-red-950 text-white flex flex-col justify-between p-6 select-none relative overflow-hidden">
      {/* Logout / Close Button */}
      <button
        onClick={onLogout}
        className="absolute top-6 right-6 z-50 p-2 text-zinc-500 hover:text-white hover:bg-zinc-900 rounded-2xl transition-all border border-transparent hover:border-zinc-800 flex items-center gap-2 group"
        title="Fermer et se déconnecter"
      >
        <span className="text-[10px] font-black uppercase tracking-widest opacity-0 group-hover:opacity-100 transition-opacity">Fermer</span>
        <X className="w-6 h-6" />
      </button>

      {/* Background Decorative Glow */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-red-600/15 rounded-full blur-3xl pointer-events-none" />

      {/* Top Header */}
      <div className="max-w-5xl mx-auto w-full pt-8 text-center space-y-3 z-10">
        <div className="inline-flex items-center gap-2 bg-red-600/20 text-red-400 font-bold px-4 py-1.5 rounded-full border border-red-500/30 text-xs shadow-lg">
          <Store className="w-4 h-4" />
          <span>MOMËL POS - MULTI-ACTIVITÉS SÉNÉGAL</span>
        </div>
        <h1 className="text-4xl md:text-5xl font-black tracking-tight text-white">
          Choisissez votre <span className="text-red-500">Activité</span>
        </h1>
        <p className="text-sm text-zinc-400 max-w-md mx-auto">
          Sélectionnez votre secteur pour lancer l'interface de caisse tactile dédiée et optimisée.
        </p>
      </div>

      {/* Sector Cards Grid */}
      <div className="max-w-4xl mx-auto w-full grid grid-cols-1 sm:grid-cols-2 gap-5 my-auto z-10 py-8">
        {/* Restaurant */}
        <button
          onClick={() => {
            setActiveSectorModal('restaurant');
            setSelectedRole('caissiere');
            setStaffName('Fatou Caisse');
          }}
          className="bg-zinc-900/90 hover:bg-zinc-850 border border-zinc-800 hover:border-red-600 p-6 rounded-3xl text-left flex items-center gap-5 transition-all duration-300 shadow-2xl group active:scale-98"
        >
          <div className="w-16 h-16 bg-red-600/20 border border-red-500/40 text-red-500 rounded-2xl flex items-center justify-center text-3xl group-hover:scale-110 transition-transform">
            <Utensils className="w-8 h-8" />
          </div>
          <div>
            <span className="text-[10px] font-bold text-red-400 uppercase tracking-widest block mb-1">Restauration & Fast-Food</span>
            <h3 className="text-xl font-bold text-white group-hover:text-red-400 transition-colors">Restaurant / Dibi</h3>
            <p className="text-xs text-zinc-400 mt-1">Plats, dibiterie, boissons, caisse & serveuses</p>
          </div>
        </button>

        {/* Boutique */}
        <button
          onClick={() => {
            setActiveSectorModal('boutique');
            setSelectedRole('caissiere');
            setStaffName('Aminata Caisse');
          }}
          className="bg-zinc-900/90 hover:bg-zinc-850 border border-zinc-800 hover:border-red-600 p-6 rounded-3xl text-left flex items-center gap-5 transition-all duration-300 shadow-2xl group active:scale-98"
        >
          <div className="w-16 h-16 bg-red-600/20 border border-red-500/40 text-red-500 rounded-2xl flex items-center justify-center text-3xl group-hover:scale-110 transition-transform">
            <ShoppingBag className="w-8 h-8" />
          </div>
          <div>
            <span className="text-[10px] font-bold text-red-400 uppercase tracking-widest block mb-1">Commerce & Prêt-à-porter</span>
            <h3 className="text-xl font-bold text-white group-hover:text-red-400 transition-colors">Boutique</h3>
            <p className="text-xs text-zinc-400 mt-1">Vêtements wax, chaussures, parfums & accessoires</p>
          </div>
        </button>

        {/* Salon de coiffure */}
        <button
          onClick={() => {
            setActiveSectorModal('salon');
            setSelectedRole('caissiere');
            setStaffName('Khadija Caisse');
          }}
          className="bg-zinc-900/90 hover:bg-zinc-850 border border-zinc-800 hover:border-red-600 p-6 rounded-3xl text-left flex items-center gap-5 transition-all duration-300 shadow-2xl group active:scale-98"
        >
          <div className="w-16 h-16 bg-red-600/20 border border-red-500/40 text-red-500 rounded-2xl flex items-center justify-center text-3xl group-hover:scale-110 transition-transform">
            <Scissors className="w-8 h-8" />
          </div>
          <div>
            <span className="text-[10px] font-bold text-red-400 uppercase tracking-widest block mb-1">Beauté & Soins</span>
            <h3 className="text-xl font-bold text-white group-hover:text-red-400 transition-colors">Salon de Coiffure</h3>
            <p className="text-xs text-zinc-400 mt-1">Tresses, coupes, soins esthétiques & manucure</p>
          </div>
        </button>

        {/* Autre */}
        <button
          onClick={() => {
            setActiveSectorModal('autre');
            setSelectedRole('caissiere');
            setStaffName('Responsable Caisse');
          }}
          className="bg-zinc-900/90 hover:bg-zinc-850 border border-zinc-800 hover:border-red-600 p-6 rounded-3xl text-left flex items-center gap-5 transition-all duration-300 shadow-2xl group active:scale-98"
        >
          <div className="w-16 h-16 bg-red-600/20 border border-red-500/40 text-red-500 rounded-2xl flex items-center justify-center text-3xl group-hover:scale-110 transition-transform">
            <Store className="w-8 h-8" />
          </div>
          <div>
            <span className="text-[10px] font-bold text-red-400 uppercase tracking-widest block mb-1">Commerce Général</span>
            <h3 className="text-xl font-bold text-white group-hover:text-red-400 transition-colors">Autre Commerce</h3>
            <p className="text-xs text-zinc-400 mt-1">Alimentation générale, quincaillerie & divers</p>
          </div>
        </button>
      </div>

      {/* Bottom Manager Button */}
      <div className="max-w-md mx-auto w-0.8 pb-6 text-center z-10">
        <button
          onClick={onOpenManager}
          className="w-full bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-zinc-200 font-bold py-4 px-6 rounded-2xl flex items-center justify-center gap-3 shadow-2xl transition group"
        >
          <ShieldAlert className="w-5 h-5 text-red-500" />
          <span>ESPACE MANAGER / ADMIN</span>
          <ArrowRight className="w-4 h-4 text-zinc-400 group-hover:translate-x-1 transition-transform" />
        </button>
      </div>

      {/* Sector Role Selection Modal */}
      {activeSectorModal && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-zinc-900 border border-zinc-800 rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-5 animate-fadeIn">
            <div className="text-center">
              <span className="text-xs uppercase font-bold text-red-500 bg-red-950/60 px-3 py-1 rounded-full border border-red-900/50">
                Ouverture de Session - {activeSectorModal.toUpperCase()}
              </span>
              <h3 className="text-xl font-black text-white mt-3">Choisissez votre Rôle</h3>
            </div>

            {/* Role Selection */}
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => {
                  setSelectedRole('caissiere');
                  if (staffName === 'Sokhna Serveuse' || !staffName.trim()) {
                    setStaffName('Fatou Caisse');
                  }
                }}
                className={`p-4 rounded-2xl border flex flex-col items-center gap-2 font-bold text-xs transition cursor-pointer ${
                  selectedRole === 'caissiere'
                    ? 'bg-red-600 border-red-500 text-white shadow-lg shadow-red-950'
                    : 'bg-zinc-950 border-zinc-800 text-zinc-300 hover:bg-zinc-850'
                }`}
              >
                <UserCheck className="w-6 h-6" />
                <span>Caissière</span>
              </button>

              {activeSectorModal === 'restaurant' && (
                <button
                  type="button"
                  onClick={() => {
                    setSelectedRole('serveuse');
                    if (staffName === 'Fatou Caisse' || !staffName.trim()) {
                      setStaffName('Sokhna Serveuse');
                    }
                  }}
                  className={`p-4 rounded-2xl border flex flex-col items-center gap-2 font-bold text-xs transition cursor-pointer ${
                    selectedRole === 'serveuse'
                      ? 'bg-red-600 border-red-500 text-white shadow-lg shadow-red-950'
                      : 'bg-zinc-950 border-zinc-800 text-zinc-300 hover:bg-zinc-850'
                  }`}
                >
                  <UserCheck className="w-6 h-6" />
                  <span>Serveuse</span>
                </button>
              )}
            </div>

            {/* Staff Name Input */}
            <div className="space-y-1.5 text-left">
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold text-zinc-400 block">Nom de l'employé(e)</label>
                {staffName.trim() && (
                  <span className="text-[10px] font-bold">
                    {isNameRegistered(staffName) ? (
                      <span className="text-emerald-400 flex items-center gap-1">
                        <Lock className="w-3 h-3" />
                        Code déjà enregistré
                      </span>
                    ) : (
                      <span className="text-amber-400 flex items-center gap-1">
                        <KeyRound className="w-3 h-3" />
                        Nouveau profil (Création de code)
                      </span>
                    )}
                  </span>
                )}
              </div>
              <input
                type="text"
                value={staffName}
                onChange={(e) => setStaffName(e.target.value)}
                placeholder="Ex: Fatou Caisse / Sokhna Serveuse"
                className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-red-600"
              />
              {knownStaffList && knownStaffList.length > 0 && (
                <div className="flex flex-wrap gap-1.5 pt-1">
                  <span className="text-[10px] text-zinc-500 uppercase tracking-wider font-bold mr-1 self-center">Récents :</span>
                  {knownStaffList.slice(0, 4).map((name) => (
                    <button
                      key={name}
                      type="button"
                      onClick={() => setStaffName(name)}
                      className={`text-[11px] px-2.5 py-1 rounded-lg border transition cursor-pointer ${
                        staffName.trim().toLowerCase() === name.toLowerCase()
                          ? 'bg-red-600/30 border-red-500 text-white font-bold'
                          : 'bg-zinc-950 border-zinc-800 text-zinc-400 hover:text-white'
                      }`}
                    >
                      {name}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="flex gap-3 pt-2">
              <button
                onClick={() => setActiveSectorModal(null)}
                className="flex-1 bg-zinc-800 hover:bg-zinc-700 text-white font-bold py-3 rounded-xl text-sm transition"
              >
                Annuler
              </button>
              <button
                onClick={handleStartSession}
                className="flex-1 bg-red-600 hover:bg-red-700 text-white font-black py-3 rounded-xl text-sm transition shadow-lg shadow-red-950 flex items-center justify-center gap-2"
              >
                <span>Accéder à la Caisse</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
