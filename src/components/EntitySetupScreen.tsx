import { useEffect, useState } from 'react';
import { Store, Mail, Building, Phone, ArrowRight, ShieldCheck } from 'lucide-react';
import { supabase } from '../supabase';

interface EntitySetupScreenProps {
  onCompleteSetup: (entityName: string, email: string, phone: string, entityId: string) => void;
}

function slugifyEntityId(name: string): string {
  return name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
}

export function EntitySetupScreen({ onCompleteSetup }: EntitySetupScreenProps) {
  const [entityName, setEntityName] = useState('');
  const [email, setEmail] = useState(() => localStorage.getItem('momel_auth_user') || '');
  const [phone, setPhone] = useState('');
  const [entityId, setEntityId] = useState('');
  const [entityIdEdited, setEntityIdEdited] = useState(false);

  useEffect(() => {
    let mounted = true;

    const loadRegistrationProfile = async () => {
      try {
        const { data: sessionData } = await supabase.auth.getSession();
        const user = sessionData.session?.user;
        if (!user || !mounted) return;

        const { data: boutique } = await supabase
          .from('boutiques')
          .select('nom_boutique, email, telephone')
          .eq('id', user.id)
          .maybeSingle();

        if (!mounted) return;

        const resolvedName =
          boutique?.nom_boutique ||
          user.user_metadata?.nom_boutique ||
          '';
        const resolvedEmail =
          boutique?.email ||
          user.email ||
          localStorage.getItem('momel_auth_user') ||
          '';
        const resolvedPhone =
          boutique?.telephone ||
          user.user_metadata?.telephone ||
          user.phone ||
          '';

        if (resolvedName) {
          setEntityName((prev) => prev || resolvedName);
          const generatedSlug = slugifyEntityId(resolvedName);
          if (generatedSlug) {
            setEntityId((prev) => prev || generatedSlug);
          }
        }
        if (resolvedEmail) {
          setEmail((prev) => prev || resolvedEmail);
        }
        if (resolvedPhone) {
          setPhone((prev) => prev || resolvedPhone);
        }
      } catch (err) {
        console.warn('Impossible de préremplir le profil boutique:', err);
      }
    };

    loadRegistrationProfile();
    return () => {
      mounted = false;
    };
  }, []);

  const handleEntityNameChange = (value: string) => {
    setEntityName(value);
    if (!entityIdEdited) {
      setEntityId(slugifyEntityId(value));
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!entityName.trim() || !email.trim()) return;
    const finalId = entityId.trim() || slugifyEntityId(entityName) || `boutique_${Date.now()}`;
    onCompleteSetup(entityName.trim(), email.trim(), phone.trim(), finalId);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-zinc-950 via-zinc-900 to-red-950 text-white flex items-center justify-center p-4 select-none">
      <div className="bg-zinc-900 border border-zinc-800 rounded-3xl max-w-lg w-full p-8 shadow-2xl space-y-6 relative overflow-hidden">
        <div className="absolute -top-12 -right-12 w-36 h-36 bg-red-600/20 rounded-full blur-2xl pointer-events-none" />

        <div className="text-center space-y-2">
          <div className="w-16 h-16 bg-red-600/20 border border-red-500/40 text-red-500 rounded-2xl flex items-center justify-center mx-auto mb-3 shadow-inner">
            <Store className="w-8 h-8" />
          </div>
          <span className="text-xs uppercase font-bold tracking-widest text-red-400 bg-red-950/60 px-3 py-1 rounded-full border border-red-900/50">
            Étape 1 sur 2 - Configuration Initiale
          </span>
          <h2 className="text-2xl font-black text-white">Profil de l'Entité</h2>
          <p className="text-xs text-zinc-400">
            Vérifiez ou complétez les informations de votre établissement issues de votre inscription.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="text-xs font-semibold text-zinc-300 block mb-1">Nom de l'Entité / Établissement</label>
            <div className="relative">
              <Building className="w-4 h-4 text-zinc-400 absolute left-3.5 top-3.5" />
              <input
                type="text"
                required
                value={entityName}
                onChange={(e) => handleEntityNameChange(e.target.value)}
                placeholder="Ex: Momël Dibiterie Almadies"
                className="w-full bg-zinc-950 border border-zinc-800 rounded-xl pl-11 pr-4 py-3 text-sm text-white focus:outline-none focus:border-red-600"
              />
            </div>
          </div>

          <div>
            <label className="text-xs font-semibold text-zinc-300 block mb-1">Identifiant Unique (ID Boutique / Restaurant)</label>
            <div className="relative">
              <ShieldCheck className="w-4 h-4 text-zinc-400 absolute left-3.5 top-3.5" />
              <input
                type="text"
                required
                value={entityId}
                onChange={(e) => {
                  setEntityIdEdited(true);
                  setEntityId(e.target.value);
                }}
                placeholder="Ex: restaurant_almadies"
                className="w-full bg-zinc-950 border border-zinc-800 rounded-xl pl-11 pr-4 py-3 text-sm font-mono text-red-400 focus:outline-none focus:border-red-600"
              />
            </div>
          </div>

          <div>
            <label className="text-xs font-semibold text-zinc-300 block mb-1">Email de Connexion</label>
            <div className="relative">
              <Mail className="w-4 h-4 text-zinc-400 absolute left-3.5 top-3.5" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="manager@etablissement.sn"
                className="w-full bg-zinc-950 border border-zinc-800 rounded-xl pl-11 pr-4 py-3 text-sm text-white focus:outline-none focus:border-red-600"
              />
            </div>
          </div>

          <div>
            <label className="text-xs font-semibold text-zinc-300 block mb-1">Téléphone Professionnel</label>
            <div className="relative">
              <Phone className="w-4 h-4 text-zinc-400 absolute left-3.5 top-3.5" />
              <input
                type="text"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+221 77..."
                className="w-full bg-zinc-950 border border-zinc-800 rounded-xl pl-11 pr-4 py-3 text-sm text-white focus:outline-none focus:border-red-600"
              />
            </div>
          </div>

          <button
            type="submit"
            className="w-full bg-red-600 hover:bg-red-700 text-white font-black py-4 rounded-2xl flex items-center justify-center gap-2 shadow-xl shadow-red-950 transition active:scale-98 mt-2"
          >
            <span>CONTINUER VERS LE CHOIX D'ACTIVITÉ</span>
            <ArrowRight className="w-5 h-5 ml-1" />
          </button>
        </form>
      </div>
    </div>
  );
}
