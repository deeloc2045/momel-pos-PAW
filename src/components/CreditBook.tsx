import { useState } from 'react';
import { Phone, Plus } from 'lucide-react';
import { ClientCredit } from '../types';
import { formatFCFA } from '../utils/format';

interface CreditBookProps {
  clients: ClientCredit[];
  onAddClient: (name: string, phone: string) => void;
  onRecordPayment: (clientId: string, amount: number, note: string) => void;
}

export function CreditBook({ clients, onAddClient, onRecordPayment }: CreditBookProps) {
  const [showNewClientModal, setShowNewClientModal] = useState(false);
  const [newClientName, setNewClientName] = useState('');
  const [newClientPhone, setNewClientPhone] = useState('');

  const [activeClientForPayment, setActiveClientForPayment] = useState<ClientCredit | null>(null);
  const [paymentAmount, setPaymentAmount] = useState('');
  const [paymentNote, setPaymentNote] = useState('Versement espèces');

  const totalCreditDue = clients.reduce((sum, c) => sum + c.balance, 0);

  const handleCreateClient = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newClientName) return;
    onAddClient(newClientName, newClientPhone || '+221 77 000 00 00');
    setNewClientName('');
    setNewClientPhone('');
    setShowNewClientModal(false);
  };

  const handlePaymentSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeClientForPayment || !paymentAmount) return;
    const amount = parseFloat(paymentAmount);
    if (isNaN(amount) || amount <= 0) return;

    onRecordPayment(activeClientForPayment.id, amount, paymentNote);
    setActiveClientForPayment(null);
    setPaymentAmount('');
  };

  return (
    <div className="max-w-7xl mx-auto px-4 py-6 space-y-6 select-none pb-28">
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-red-950 via-zinc-900 to-zinc-900 border border-red-900/40 p-6 rounded-3xl shadow-xl flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <span className="text-xs uppercase font-bold tracking-wider text-red-400 bg-red-950 px-3 py-1 rounded-full border border-red-900/50">
            Cahier Borom / Carnet de Dette
          </span>
          <h2 className="text-2xl font-black text-white mt-2">Gestion des Crédits Clients</h2>
          <p className="text-xs text-zinc-400 mt-1">Suivez les arriérés de vos clients et enregistrez les remboursements.</p>
        </div>

        <div className="flex items-center gap-4">
          <div className="bg-zinc-950 border border-zinc-800 p-4 rounded-2xl text-right">
            <span className="text-xs text-zinc-400 block">Total Dettes Clients</span>
            <span className="text-2xl font-black text-red-400">{formatFCFA(totalCreditDue)}</span>
          </div>

          <button
            onClick={() => setShowNewClientModal(true)}
            className="bg-red-600 hover:bg-red-700 text-white font-black px-5 py-4 rounded-2xl flex items-center gap-2 shadow-lg shadow-red-950 transition text-sm"
          >
            <Plus className="w-5 h-5" />
            <span>Nouveau Client</span>
          </button>
        </div>
      </div>

      {/* Clients List */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {clients.map((client) => (
          <div
            key={client.id}
            className="bg-zinc-900 border border-zinc-800 p-5 rounded-3xl flex flex-col justify-between space-y-4 shadow-md hover:border-zinc-700 transition"
          >
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-zinc-950 text-zinc-400 border border-zinc-800">
                  ID: #{client.id}
                </span>
                <span
                  className={`text-xs font-black px-2.5 py-0.5 rounded-full ${
                    client.balance > 0
                      ? 'bg-red-950/60 text-red-400 border border-red-900/50'
                      : 'bg-zinc-950 text-zinc-400 border border-zinc-800'
                  }`}
                >
                  Solde dû: {formatFCFA(client.balance)}
                </span>
              </div>

              <h3 className="text-base font-bold text-white">{client.name}</h3>
              <p className="text-xs text-zinc-400 flex items-center gap-1 mt-1">
                <Phone className="w-3.5 h-3.5" />
                {client.phone}
              </p>
            </div>

            {/* History Summary */}
            <div className="bg-zinc-950 p-3 rounded-2xl border border-zinc-800 space-y-2">
              <span className="text-[11px] font-bold text-zinc-400 block">Dernières opérations :</span>
              {client.history.length === 0 ? (
                <p className="text-xs text-zinc-600 italic">Aucune dette enregistrée.</p>
              ) : (
                <div className="space-y-1">
                  {client.history.slice(0, 2).map((h) => (
                    <div key={h.id} className="flex justify-between text-xs">
                      <span className="text-zinc-300 truncate max-w-[140px]">{h.note}</span>
                      <span className="font-bold text-red-400">{formatFCFA(h.amount)}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="grid grid-cols-2 gap-2 pt-2 border-t border-zinc-800">
              <button
                onClick={() => {
                  const text = `Bonjour ${client.name}, vous avez un solde impayé de ${formatFCFA(client.balance)} chez Momël POS. Merci de régulariser.`;
                  window.open(`https://wa.me/${client.phone.replace(/[^0-9]/g, '')}?text=${encodeURIComponent(text)}`, '_blank');
                }}
                className="bg-zinc-800 hover:bg-zinc-700 text-red-400 font-bold py-2.5 rounded-xl text-xs flex items-center justify-center gap-1 transition"
              >
                <span>Relance WhatsApp</span>
              </button>

              <button
                onClick={() => setActiveClientForPayment(client)}
                disabled={client.balance <= 0}
                className={`font-bold py-2.5 rounded-xl text-xs flex items-center justify-center gap-1 transition ${
                  client.balance > 0
                    ? 'bg-red-600 hover:bg-red-700 text-white shadow'
                    : 'bg-zinc-800 text-zinc-500 cursor-not-allowed'
                }`}
              >
                <span>Encaisser</span>
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* New Client Modal */}
      {showNewClientModal && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-zinc-900 border border-zinc-800 rounded-3xl max-w-md w-full p-6 shadow-2xl relative">
            <h3 className="text-xl font-black text-white mb-4">Ajouter un Client au Carnet</h3>
            <form onSubmit={handleCreateClient} className="space-y-4">
              <div>
                <label className="text-xs font-semibold text-zinc-400 block mb-1">Nom et Prénom</label>
                <input
                  type="text"
                  required
                  value={newClientName}
                  onChange={(e) => setNewClientName(e.target.value)}
                  placeholder="Ex: Ibrahima Diallo"
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-red-600"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-zinc-400 block mb-1">Numéro de Téléphone (WhatsApp)</label>
                <input
                  type="text"
                  value={newClientPhone}
                  onChange={(e) => setNewClientPhone(e.target.value)}
                  placeholder="+221 77..."
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-red-600"
                />
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowNewClientModal(false)}
                  className="flex-1 bg-zinc-800 hover:bg-zinc-700 text-white font-bold py-3 rounded-xl text-sm transition"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  className="flex-1 bg-red-600 hover:bg-red-700 text-white font-black py-3 rounded-xl text-sm transition shadow-lg"
                >
                  Enregistrer
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Record Payment Modal */}
      {activeClientForPayment && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-zinc-900 border border-zinc-800 rounded-3xl max-w-md w-full p-6 shadow-2xl relative space-y-4">
            <h3 className="text-xl font-black text-white">Règlement de Crédit</h3>
            <p className="text-xs text-zinc-300">
              Client : <strong className="text-red-400">{activeClientForPayment.name}</strong> (Solde dû:{' '}
              {formatFCFA(activeClientForPayment.balance)})
            </p>

            <form onSubmit={handlePaymentSubmit} className="space-y-4">
              <div>
                <label className="text-xs font-semibold text-zinc-400 block mb-1">Montant Versé (FCFA)</label>
                <input
                  type="number"
                  required
                  max={activeClientForPayment.balance}
                  value={paymentAmount}
                  onChange={(e) => setPaymentAmount(e.target.value)}
                  placeholder="Montant du versement..."
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-4 py-3 text-lg font-bold text-white focus:outline-none focus:border-red-600"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-zinc-400 block mb-1">Note / Mode de versement</label>
                <input
                  type="text"
                  value={paymentNote}
                  onChange={(e) => setPaymentNote(e.target.value)}
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-red-600"
                />
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setActiveClientForPayment(null)}
                  className="flex-1 bg-zinc-800 hover:bg-zinc-700 text-white font-bold py-3 rounded-xl text-sm transition"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  className="flex-1 bg-red-600 hover:bg-red-700 text-white font-black py-3 rounded-xl text-sm transition shadow-lg shadow-red-950"
                >
                  Valider le Versement
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
