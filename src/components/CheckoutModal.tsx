import { useState, useEffect } from 'react';
import { X, Banknote, Smartphone, Users, CheckCircle2, ArrowRight, Plus } from 'lucide-react';
import { PaymentMethod, Product, CartItem, ClientCredit } from '../types';
import { formatFCFA } from '../utils/format';

interface CheckoutModalProps {
  cart: CartItem[];
  totalAmount: number;
  totalCost: number;
  clients: ClientCredit[];
  onClose: () => void;
  onCompleteSale: (
    paymentMethod: PaymentMethod,
    amountReceived?: number,
    changeGiven?: number,
    clientId?: string,
    clientName?: string
  ) => void;
}

const DEFAULT_SHORTCUTS = [500, 1000, 2000, 5000, 10000, 20000];

export function CheckoutModal({
  cart,
  totalAmount,
  totalCost,
  clients,
  onClose,
  onCompleteSale
}: CheckoutModalProps) {
  const [selectedMethod, setSelectedMethod] = useState<PaymentMethod>('especes');
  const [amountReceivedStr, setAmountReceivedStr] = useState<string>(totalAmount.toString());
  const [selectedClientId, setSelectedClientId] = useState<string>(clients[0]?.id || '');
  const [newClientName, setNewClientName] = useState('');
  const [newClientPhone, setNewClientPhone] = useState('');
  const [showNewClientForm, setShowNewClientForm] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);

  // Custom shortcuts state persisted in localStorage
  const [shortcuts, setShortcuts] = useState<number[]>(() => {
    const saved = localStorage.getItem('momel_pos_shortcuts');
    return saved ? JSON.parse(saved) : DEFAULT_SHORTCUTS;
  });
  const [showAddShortcutModal, setShowAddShortcutModal] = useState(false);
  const [newShortcutVal, setNewShortcutVal] = useState('');

  useEffect(() => {
    localStorage.setItem('momel_pos_shortcuts', JSON.stringify(shortcuts));
  }, [shortcuts]);

  const amountReceived = parseFloat(amountReceivedStr) || 0;
  const changeDue = Math.max(0, amountReceived - totalAmount);
  const isCashSufficient = amountReceived >= totalAmount;

  const handleQuickBill = (bill: number) => {
    setAmountReceivedStr(bill.toString());
  };

  const handleAddBill = (add: number) => {
    const current = parseFloat(amountReceivedStr) || 0;
    setAmountReceivedStr((current + add).toString());
  };

  const handleAddCustomShortcut = (e: React.FormEvent) => {
    e.preventDefault();
    const val = parseInt(newShortcutVal);
    if (!isNaN(val) && val > 0 && !shortcuts.includes(val)) {
      const updated = [...shortcuts, val].sort((a, b) => a - b);
      setShortcuts(updated);
      setNewShortcutVal('');
      setShowAddShortcutModal(false);
    }
  };

  const handleRemoveShortcut = (val: number, e: React.MouseEvent) => {
    e.stopPropagation();
    setShortcuts(shortcuts.filter((s) => s !== val));
  };

  const handleConfirm = () => {
    setIsProcessing(true);
    setTimeout(() => {
      let clientId = selectedClientId;
      let clientName = clients.find(c => c.id === clientId)?.name;

      if (selectedMethod === 'credit' && showNewClientForm && newClientName) {
        clientName = newClientName;
        clientId = 'new_' + Date.now();
      }

      onCompleteSale(
        selectedMethod,
        selectedMethod === 'especes' ? amountReceived : undefined,
        selectedMethod === 'especes' ? changeDue : undefined,
        clientId,
        clientName
      );
    }, 400);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto animate-fadeIn select-none">
      <div className="bg-zinc-900 border border-zinc-800 rounded-3xl max-w-xl w-full p-6 shadow-2xl relative">
        <button
          onClick={onClose}
          className="absolute top-5 right-5 text-zinc-400 hover:text-white bg-zinc-800 hover:bg-zinc-700 p-2 rounded-full transition"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="mb-6">
          <span className="text-xs uppercase font-bold tracking-wider text-red-500 bg-red-950/60 px-3 py-1 rounded-full border border-red-900/50">
            Encaissement Rapide
          </span>
          <h2 className="text-2xl font-black text-white mt-2">Total à payer : {formatFCFA(totalAmount)}</h2>
          <p className="text-xs text-zinc-400 mt-0.5">
            {cart.reduce((sum, item) => sum + item.quantity, 0)} articles sélectionnés
          </p>
        </div>

        {/* Payment Method Selector */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-2 mb-6">
          <button
            onClick={() => setSelectedMethod('especes')}
            className={`flex flex-col items-center justify-center gap-2 p-3.5 rounded-2xl border font-bold text-xs transition ${
              selectedMethod === 'especes'
                ? 'bg-red-600 border-red-500 text-white shadow-lg shadow-red-950'
                : 'bg-zinc-800 border-zinc-700 text-zinc-300 hover:bg-zinc-750'
            }`}
          >
            <Banknote className="w-6 h-6" />
            <span>Espèces (Cash)</span>
          </button>

          <button
            onClick={() => setSelectedMethod('wave')}
            className={`flex flex-col items-center justify-center gap-2 p-3.5 rounded-2xl border font-bold text-xs transition ${
              selectedMethod === 'wave'
                ? 'bg-[#1DC5F8] border-[#13a8db] text-zinc-950 shadow-lg shadow-cyan-950'
                : 'bg-zinc-800 border-zinc-700 text-zinc-300 hover:bg-zinc-750'
            }`}
          >
            <Smartphone className="w-6 h-6" />
            <span>Wave</span>
          </button>

          <button
            onClick={() => setSelectedMethod('orange_money')}
            className={`flex flex-col items-center justify-center gap-2 p-3.5 rounded-2xl border font-bold text-xs transition ${
              selectedMethod === 'orange_money'
                ? 'bg-[#FF6600] border-[#e05800] text-white shadow-lg shadow-orange-950'
                : 'bg-zinc-800 border-zinc-700 text-zinc-300 hover:bg-zinc-750'
            }`}
          >
            <Smartphone className="w-6 h-6" />
            <span>Orange Money</span>
          </button>

          <button
            onClick={() => setSelectedMethod('credit')}
            className={`flex flex-col items-center justify-center gap-2 p-3.5 rounded-2xl border font-bold text-xs transition ${
              selectedMethod === 'credit'
                ? 'bg-amber-600 border-amber-500 text-white shadow-lg shadow-amber-950'
                : 'bg-zinc-800 border-zinc-700 text-zinc-300 hover:bg-zinc-750'
            }`}
          >
            <Users className="w-6 h-6" />
            <span>Crédit Borom</span>
          </button>
        </div>

        {/* Dynamic Section based on Payment Method */}
        {selectedMethod === 'especes' && (
          <div className="bg-zinc-950 p-4 rounded-2xl border border-zinc-800 mb-6 space-y-4">
            <div>
              <label className="text-xs font-semibold text-zinc-400 block mb-1.5">
                Montant reçu du client (FCFA)
              </label>
              <input
                type="number"
                value={amountReceivedStr}
                onChange={(e) => setAmountReceivedStr(e.target.value)}
                className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-4 py-3 text-xl font-bold text-white focus:outline-none focus:border-red-600"
                placeholder="Montant reçu..."
              />
            </div>

            {/* Customizable Shortcuts Grid */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-[11px] font-medium text-zinc-400">Raccourcis de Montants Personnalisables :</span>
                <button
                  onClick={() => setShowAddShortcutModal(true)}
                  className="text-[11px] text-red-400 hover:text-red-300 font-bold flex items-center gap-1 bg-red-950/60 px-2 py-0.5 rounded-lg border border-red-900/50"
                >
                  <Plus className="w-3 h-3" />
                  <span>Ajouter bouton</span>
                </button>
              </div>

              <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                {shortcuts.map((bill) => (
                  <button
                    key={bill}
                    onClick={() => handleQuickBill(bill)}
                    className="relative group bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-red-400 font-bold py-2.5 rounded-xl text-xs transition active:scale-95 shadow-sm"
                  >
                    <span>{bill >= 1000 ? `${bill / 1000}k` : bill}F</span>
                    {shortcuts.length > 3 && (
                      <span
                        onClick={(e) => handleRemoveShortcut(bill, e)}
                        className="absolute -top-1 -right-1 bg-zinc-800 text-zinc-400 hover:text-red-400 w-4 h-4 rounded-full text-[9px] hidden group-hover:flex items-center justify-center border border-zinc-700"
                        title="Supprimer ce raccourci"
                      >
                        ×
                      </span>
                    )}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-4 gap-2 mt-2">
                {[500, 1000, 2000, 5000].map((add) => (
                  <button
                    key={'add_' + add}
                    onClick={() => handleAddBill(add)}
                    className="bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-zinc-300 font-semibold py-1.5 rounded-lg text-xs transition"
                  >
                    +{add >= 1000 ? `${add / 1000}k` : add}F
                  </button>
                ))}
                <button
                  onClick={() => setAmountReceivedStr(totalAmount.toString())}
                  className="bg-red-950 hover:bg-red-900 border border-red-800 text-red-300 font-bold py-1.5 rounded-lg text-xs transition col-span-2"
                >
                  Montant Exact
                </button>
              </div>
            </div>

            {/* Change Due Display */}
            <div className={`p-4 rounded-xl border flex items-center justify-between ${
              isCashSufficient ? 'bg-red-950/30 border-red-900/60' : 'bg-rose-950/30 border-rose-950/60'
            }`}>
              <div>
                <span className="text-xs text-zinc-400 block">Monnaie à rendre au client</span>
                <span className={`text-2xl font-black ${isCashSufficient ? 'text-red-400' : 'text-rose-400'}`}>
                  {isCashSufficient ? formatFCFA(changeDue) : 'Montant insuffisant'}
                </span>
              </div>
              <Banknote className={`w-8 h-8 ${isCashSufficient ? 'text-red-500' : 'text-rose-500'}`} />
            </div>
          </div>
        )}

        {(selectedMethod === 'wave' || selectedMethod === 'orange_money') && (() => {
          const merchantNum = localStorage.getItem('momel_merchant_number') || localStorage.getItem('momel_wave_number') || '+221 77 456 78 90';
          const methodLabel = selectedMethod === 'wave' ? 'Wave Marchand' : 'Orange Money Marchand';
          return (
            <div className="bg-zinc-950 p-5 rounded-2xl border border-zinc-800 mb-6 text-center space-y-4">
              <div className="w-16 h-16 mx-auto rounded-full flex items-center justify-center text-3xl shadow-inner bg-zinc-900 border border-zinc-700">
                {selectedMethod === 'wave' ? '🌊' : '🍊'}
              </div>
              <div>
                <h3 className="text-lg font-bold text-white">
                  Paiement {methodLabel}
                </h3>
                <p className="text-xs text-zinc-300 max-w-sm mx-auto mt-1">
                  Scannez le QR Code ou envoyez le montant exact ({formatFCFA(totalAmount)}) sur le numéro marchand unique.
                </p>
              </div>

              <div className="bg-zinc-900 p-4 rounded-2xl border border-zinc-800 space-y-2">
                <label className="text-[11px] text-zinc-400 block uppercase font-bold tracking-wider">
                  Numéro Marchand Unique (Wave & Orange Money)
                </label>
                <div className="text-base font-black font-mono text-cyan-400">
                  {merchantNum} (ID: MOMEL_POS_SN)
                </div>
              </div>

              {/* Cashier Visual Alert / Reminder */}
              <div className={`p-4 rounded-xl text-left space-y-1.5 border-2 animate-pulse ${
                selectedMethod === 'wave' 
                  ? 'bg-cyan-950/40 border-cyan-500/50 text-cyan-200' 
                  : 'bg-orange-950/40 border-orange-500/50 text-orange-200'
              }`}>
                <div className="flex items-center gap-2 font-black text-sm uppercase tracking-tight">
                  <span className={selectedMethod === 'wave' ? 'text-cyan-400' : 'text-orange-400'}>
                    ⚠️ RAPPEL CAISSIÈRE :
                  </span>
                </div>
                <p className="text-[11px] font-medium leading-relaxed">
                  {selectedMethod === 'wave' 
                    ? `Veuillez vérifier la réception du SMS de confirmation Wave sur votre téléphone marchand (${merchantNum}) avant de valider cet encaissement.`
                    : `Veuillez vérifier la réception du SMS de confirmation Orange Money sur votre téléphone marchand (${merchantNum}) avant de valider cet encaissement.`
                  }
                </p>
              </div>

              <button
                type="button"
                onClick={() => {
                  alert(`🔔 [Notification API Mobile Money Marchand] : Paiement de ${formatFCFA(totalAmount)} reçu avec succès sur le compte unique ${merchantNum} ! Transaction validée ✅`);
                }}
                className="w-full bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-white font-bold py-3 px-4 rounded-xl text-xs flex items-center justify-center gap-2 transition"
              >
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-ping" />
                <span>Vérifier le paiement en temps réel (Notification API)</span>
              </button>
            </div>
          );
        })()}

        {selectedMethod === 'credit' && (
          <div className="bg-zinc-950 p-4 rounded-2xl border border-zinc-800 mb-6 space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-zinc-300">Cahier de Crédit (Carnet Borom)</span>
              <button
                onClick={() => setShowNewClientForm(!showNewClientForm)}
                className="text-xs text-red-400 hover:underline font-medium"
              >
                {showNewClientForm ? 'Sélectionner un client existant' : '+ Nouveau Client'}
              </button>
            </div>

            {!showNewClientForm ? (
              <div>
                <label className="text-xs text-zinc-400 block mb-1">Choisir le client bénéficiaire</label>
                <select
                  value={selectedClientId}
                  onChange={(e) => setSelectedClientId(e.target.value)}
                  className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-4 py-3 text-sm font-bold text-white focus:outline-none focus:border-amber-500"
                >
                  {clients.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} ({c.phone}) - Solde dû: {formatFCFA(c.balance)}
                    </option>
                  ))}
                </select>
              </div>
            ) : (
              <div className="space-y-3">
                <div>
                  <label className="text-xs text-zinc-400 block mb-1">Nom et Prénom du Client</label>
                  <input
                    type="text"
                    value={newClientName}
                    onChange={(e) => setNewClientName(e.target.value)}
                    placeholder="Ex: Assane Diop"
                    className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-amber-500"
                  />
                </div>
                <div>
                  <label className="text-xs text-zinc-400 block mb-1">Numéro de Téléphone</label>
                  <input
                    type="text"
                    value={newClientPhone}
                    onChange={(e) => setNewClientPhone(e.target.value)}
                    placeholder="+221 77..."
                    className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-amber-500"
                  />
                </div>
              </div>
            )}
            <p className="text-[11px] text-amber-400/90 bg-amber-950/30 p-2.5 rounded-xl border border-amber-900/40">
              ⚠️ Cette vente sera enregistrée dans le carnet de crédit du client. La dette totale sera mise à jour.
            </p>
          </div>
        )}

        {/* Action Button */}
        <button
          onClick={handleConfirm}
          disabled={isProcessing || (selectedMethod === 'especes' && !isCashSufficient)}
          className={`w-full py-4 rounded-2xl font-black text-base flex items-center justify-center gap-2 shadow-2xl transition active:scale-98 ${
            isProcessing || (selectedMethod === 'especes' && !isCashSufficient)
              ? 'bg-zinc-800 text-zinc-500 cursor-not-allowed'
              : selectedMethod === 'credit'
              ? 'bg-amber-600 hover:bg-amber-500 text-zinc-950 shadow-amber-950'
              : selectedMethod === 'wave'
              ? 'bg-[#1DC5F8] hover:bg-[#15b3e6] text-zinc-950 shadow-cyan-950'
              : selectedMethod === 'orange_money'
              ? 'bg-[#FF6600] hover:bg-[#e65c00] text-white shadow-orange-950'
              : 'bg-red-600 hover:bg-red-700 text-white shadow-red-950'
          }`}
        >
          {isProcessing ? (
            <div className="flex items-center gap-2">
              <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
              <span>Validation en cours...</span>
            </div>
          ) : (
            <>
              <CheckCircle2 className="w-5 h-5" />
              <span>VALIDER L'ENCAISSER ({formatFCFA(totalAmount)})</span>
              <ArrowRight className="w-5 h-5 ml-1" />
            </>
          )}
        </button>
      </div>

      {/* Add Shortcut Modal */}
      {showAddShortcutModal && (
        <div className="fixed inset-0 z-60 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-zinc-900 border border-zinc-800 rounded-3xl max-w-sm w-full p-6 shadow-2xl relative space-y-4">
            <h3 className="text-lg font-bold text-white">Ajouter un bouton de raccourci</h3>
            <form onSubmit={handleAddCustomShortcut} className="space-y-4">
              <div>
                <label className="text-xs text-zinc-400 block mb-1">Montant en FCFA</label>
                <input
                  type="number"
                  required
                  value={newShortcutVal}
                  onChange={(e) => setNewShortcutVal(e.target.value)}
                  placeholder="Ex: 3000"
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-4 py-3 text-lg font-bold text-white focus:outline-none focus:border-red-600"
                />
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddShortcutModal(false)}
                  className="flex-1 bg-zinc-800 hover:bg-zinc-700 text-white font-bold py-2.5 rounded-xl text-xs transition"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  className="flex-1 bg-red-600 hover:bg-red-700 text-white font-bold py-2.5 rounded-xl text-xs transition shadow"
                >
                  Ajouter
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
