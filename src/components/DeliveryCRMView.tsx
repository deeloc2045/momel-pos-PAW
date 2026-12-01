import { useState } from 'react';
import { Truck, Phone, Search, User, MapPin, AlertCircle, Plus, CheckCircle2, Clock } from 'lucide-react';
import { DeliveryOrder, Product, ClientCredit } from '../types';
import { formatFCFA, formatDate } from '../utils/format';

interface DeliveryCRMViewProps {
  deliveryOrders: DeliveryOrder[];
  products: Product[];
  clients: ClientCredit[];
  onUpdateOrderStatus: (orderId: string, status: DeliveryOrder['status']) => void;
  onCreateDeliveryOrder: (order: Omit<DeliveryOrder, 'id' | 'date'>) => void;
}

export function DeliveryCRMView({
  deliveryOrders,
  products,
  clients,
  onUpdateOrderStatus,
  onCreateDeliveryOrder
}: DeliveryCRMViewProps) {
  const [activeSubTab, setActiveSubTab] = useState<'deliveries' | 'callerid'>('deliveries');
  const [searchPhone, setSearchPhone] = useState('');
  const [showNewOrderModal, setShowNewOrderModal] = useState(false);

  // New manual delivery order form state
  const [clientName, setClientName] = useState('');
  const [clientPhone, setClientPhone] = useState('');
  const [clientAddress, setClientAddress] = useState('');
  const [dietaryNotes, setDietaryNotes] = useState('');
  const [platform, setPlatform] = useState<DeliveryOrder['platform']>('appel_telephone');
  const [selectedProductId, setSelectedProductId] = useState(products[0]?.id || '');
  const [quantity, setQuantity] = useState('1');

  const matchingClient = clients.find((c) => c.phone.includes(searchPhone) || c.name.toLowerCase().includes(searchPhone.toLowerCase()));

  const handleCreateOrderSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const prod = products.find((p) => p.id === selectedProductId);
    if (!prod || !clientName) return;

    const qty = parseInt(quantity) || 1;
    const totalAmount = prod.price * qty;

    onCreateDeliveryOrder({
      platform,
      clientName,
      clientPhone: clientPhone || '+221 77 000 00 00',
      clientAddress: clientAddress || 'Dakar Plateau',
      dietaryNotes,
      items: [
        {
          productId: prod.id,
          productName: prod.name,
          quantity: qty,
          unitPrice: prod.price,
          totalPrice: totalAmount,
          unitCost: prod.costPrice
        }
      ],
      totalAmount,
      status: 'nouvelle'
    });

    setClientName('');
    setClientPhone('');
    setClientAddress('');
    setDietaryNotes('');
    setShowNewOrderModal(false);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 py-6 space-y-6 select-none pb-28">
      {/* Header & SubTabs */}
      <div className="bg-zinc-900 border border-zinc-800 p-6 rounded-3xl shadow-xl flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <span className="text-xs uppercase font-bold tracking-wider text-red-500 bg-red-950/60 px-3 py-1 rounded-full border border-red-900/50">
            Livraisons & CRM Appelant
          </span>
          <h2 className="text-2xl font-black text-white mt-2">Intégration Yango Food, Glovo, Paps & Caller ID</h2>
          <p className="text-xs text-zinc-400 mt-1">Gérez vos commandes en ligne et l'historique des clients par téléphone.</p>
        </div>

        <div className="flex items-center gap-2 bg-zinc-950 p-1.5 rounded-2xl border border-zinc-800">
          <button
            onClick={() => setActiveSubTab('deliveries')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition ${
              activeSubTab === 'deliveries' ? 'bg-red-600 text-white shadow' : 'text-zinc-400 hover:text-white'
            }`}
          >
            Commandes Livraisons ({deliveryOrders.length})
          </button>
          <button
            onClick={() => setActiveSubTab('callerid')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition ${
              activeSubTab === 'callerid' ? 'bg-red-600 text-white shadow' : 'text-zinc-400 hover:text-white'
            }`}
          >
            Caller ID & CRM Client
          </button>
        </div>
      </div>

      {activeSubTab === 'deliveries' && (
        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <Truck className="w-5 h-5 text-red-500" />
              <span>Commandes en direct (Yango Food, Glovo, Paps & Appels)</span>
            </h3>
            <button
              onClick={() => setShowNewOrderModal(true)}
              className="bg-red-600 hover:bg-red-700 text-white font-bold px-4 py-2.5 rounded-2xl text-xs flex items-center gap-1.5 shadow transition"
            >
              <Plus className="w-4 h-4" />
              <span>Nouvelle Commande Livraison</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {deliveryOrders.map((order) => (
              <div key={order.id} className="bg-zinc-900 border border-zinc-800 p-5 rounded-3xl space-y-3 shadow-xl flex flex-col justify-between">
                <div className="space-y-2">
                  <div className="flex justify-between items-center">
                    <span className={`text-[10px] font-black uppercase px-2.5 py-1 rounded-full border ${
                      order.platform === 'yango' ? 'bg-red-500/20 text-red-400 border-red-500/30' :
                      order.platform === 'glovo' ? 'bg-amber-500/20 text-amber-400 border-amber-500/30' :
                      order.platform === 'paps' ? 'bg-blue-500/20 text-blue-400 border-blue-500/30' :
                      'bg-cyan-500/20 text-cyan-400 border-cyan-500/30'
                    }`}>
                      {order.platform === 'yango' ? 'Yango Food' : order.platform === 'glovo' ? 'Glovo' : order.platform === 'paps' ? 'Paps Delivery' : 'Appel Téléphonique'}
                    </span>
                    <span className="text-xs text-zinc-400 font-mono">#{order.id.slice(-6)}</span>
                  </div>

                  <div>
                    <h4 className="font-bold text-sm text-white">{order.clientName}</h4>
                    <p className="text-xs text-zinc-400 flex items-center gap-1 mt-0.5">
                      <Phone className="w-3 h-3 text-red-500" /> {order.clientPhone}
                    </p>
                    <p className="text-xs text-zinc-300 flex items-center gap-1 mt-0.5">
                      <MapPin className="w-3 h-3 text-zinc-500" /> {order.clientAddress}
                    </p>
                  </div>

                  {order.dietaryNotes && (
                    <div className="bg-zinc-950 p-2.5 rounded-xl border border-zinc-800 text-[11px] text-amber-300 flex items-start gap-1.5">
                      <AlertCircle className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" />
                      <span>Note: {order.dietaryNotes}</span>
                    </div>
                  )}

                  <div className="bg-zinc-950 p-3 rounded-xl border border-zinc-800 space-y-1 text-xs">
                    {order.items.map((i, idx) => (
                      <div key={idx} className="flex justify-between text-zinc-300">
                        <span>{i.quantity}x {i.productName}</span>
                        <span className="font-bold text-red-400">{formatFCFA(i.totalPrice)}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="pt-3 border-t border-zinc-800 space-y-2">
                  <div className="flex justify-between items-center text-xs">
                    <span className="text-zinc-400">Total</span>
                    <span className="font-black text-white text-base">{formatFCFA(order.totalAmount)}</span>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <select
                      value={order.status}
                      onChange={(e) => onUpdateOrderStatus(order.id, e.target.value as DeliveryOrder['status'])}
                      className="bg-zinc-950 border border-zinc-700 rounded-xl px-2.5 py-2 text-xs text-white font-bold focus:outline-none focus:border-red-600 col-span-2"
                    >
                      <option value="nouvelle">🟢 Nouvelle Commande</option>
                      <option value="en_preparation">👨‍🍳 En Préparation</option>
                      <option value="pret_livreur">🛵 Prêt pour Livreur</option>
                      <option value="livre">✅ Livré</option>
                    </select>
                  </div>
                </div>
              </div>
            ))}
            {deliveryOrders.length === 0 && (
              <div className="col-span-full py-12 text-center text-zinc-500 bg-zinc-900 rounded-3xl border border-zinc-800">
                Aucune commande de livraison active pour le moment.
              </div>
            )}
          </div>
        </div>
      )}

      {activeSubTab === 'callerid' && (
        <div className="bg-zinc-900 border border-zinc-800 p-6 rounded-3xl space-y-6 shadow-xl">
          <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
            <div>
              <h3 className="text-lg font-black text-white flex items-center gap-2">
                <Phone className="w-5 h-5 text-red-500" />
                <span>Système d'Identification de l'Appelant (Caller ID & CRM)</span>
              </h3>
              <p className="text-xs text-zinc-400">Recherchez un client par son numéro de téléphone ou nom pour retrouver ses adresses et plats favoris.</p>
            </div>

            <div className="relative w-full md:w-80">
              <Search className="w-4 h-4 text-zinc-400 absolute left-3.5 top-3.5" />
              <input
                type="text"
                value={searchPhone}
                onChange={(e) => setSearchPhone(e.target.value)}
                placeholder="Entrer numéro ou nom client..."
                className="w-full bg-zinc-950 border border-zinc-800 rounded-xl pl-10 pr-4 py-2.5 text-xs text-white focus:outline-none focus:border-red-600"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {clients
              .filter((c) => c.phone.includes(searchPhone) || c.name.toLowerCase().includes(searchPhone.toLowerCase()))
              .map((client) => (
                <div key={client.id} className="bg-zinc-950 border border-zinc-800 p-5 rounded-3xl space-y-3 shadow-inner">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-2xl bg-red-600/20 text-red-400 border border-red-500/30 flex items-center justify-center font-bold">
                      <User className="w-5 h-5" />
                    </div>
                    <div>
                      <h4 className="font-bold text-sm text-white">{client.name}</h4>
                      <p className="text-xs text-zinc-400 font-mono">{client.phone}</p>
                    </div>
                  </div>

                  <div className="text-xs text-zinc-300 space-y-1.5 pt-2 border-t border-zinc-800">
                    <div className="flex justify-between">
                      <span>Solde Dû (Crédit Borom):</span>
                      <strong className="text-red-400">{formatFCFA(client.balance)}</strong>
                    </div>
                    <div className="flex justify-between">
                      <span>Commandes historiques:</span>
                      <span className="text-white">{client.history.length} commandes</span>
                    </div>
                  </div>

                  <div className="pt-2 border-t border-zinc-800">
                    <button
                      onClick={() => {
                        setClientName(client.name);
                        setClientPhone(client.phone);
                        setClientAddress('Adresse enregistrée client');
                        setShowNewOrderModal(true);
                        setActiveSubTab('deliveries');
                      }}
                      className="w-full bg-red-600 hover:bg-red-700 text-white font-bold py-2 rounded-xl text-xs transition shadow"
                    >
                      Prendre Commande (Caller ID)
                    </button>
                  </div>
                </div>
              ))}
          </div>
        </div>
      )}

      {/* New Delivery / Phone Order Modal */}
      {showNewOrderModal && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-zinc-900 border border-zinc-800 rounded-3xl max-w-lg w-full p-6 shadow-2xl relative space-y-4">
            <h3 className="text-xl font-black text-white">Nouvelle Commande Livraison / Appel</h3>
            <form onSubmit={handleCreateOrderSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs text-zinc-400 block mb-1">Plateforme / Source</label>
                  <select
                    value={platform}
                    onChange={(e) => setPlatform(e.target.value as DeliveryOrder['platform'])}
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2.5 text-xs text-white focus:outline-none focus:border-red-600"
                  >
                    <option value="appel_telephone">📞 Appel Téléphonique (Caller ID)</option>
                    <option value="yango">🚗 Yango Food</option>
                    <option value="glovo">🛵 Glovo Sénégal</option>
                    <option value="paps">📦 Paps Delivery</option>
                  </select>
                </div>

                <div>
                  <label className="text-xs text-zinc-400 block mb-1">Produit ou Plat</label>
                  <select
                    value={selectedProductId}
                    onChange={(e) => setSelectedProductId(e.target.value)}
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2.5 text-xs text-white focus:outline-none focus:border-red-600"
                  >
                    {products.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.emoji} {p.name} ({formatFCFA(p.price)})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="text-xs text-zinc-400 block mb-1">Nom du Client</label>
                <input
                  type="text"
                  required
                  value={clientName}
                  onChange={(e) => setClientName(e.target.value)}
                  placeholder="Ex: Awa Ndiaye"
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none focus:border-red-600"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs text-zinc-400 block mb-1">Téléphone</label>
                  <input
                    type="text"
                    value={clientPhone}
                    onChange={(e) => setClientPhone(e.target.value)}
                    placeholder="+221 77..."
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2.5 text-xs text-white focus:outline-none focus:border-red-600"
                  />
                </div>
                <div>
                  <label className="text-xs text-zinc-400 block mb-1">Quantité</label>
                  <input
                    type="number"
                    min="1"
                    value={quantity}
                    onChange={(e) => setQuantity(e.target.value)}
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2.5 text-xs text-white focus:outline-none focus:border-red-600"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs text-zinc-400 block mb-1">Adresse de Livraison</label>
                <input
                  type="text"
                  value={clientAddress}
                  onChange={(e) => setClientAddress(e.target.value)}
                  placeholder="Ex: Almadies Route de Ngor..."
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none focus:border-red-600"
                />
              </div>

              <div>
                <label className="text-xs text-zinc-400 block mb-1">Exigences alimentaires / Notes</label>
                <input
                  type="text"
                  value={dietaryNotes}
                  onChange={(e) => setDietaryNotes(e.target.value)}
                  placeholder="Ex: Sans oignon, bien cuit..."
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none focus:border-red-600"
                />
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowNewOrderModal(false)}
                  className="flex-1 bg-zinc-800 hover:bg-zinc-700 text-white font-bold py-3 rounded-xl text-xs transition"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  className="flex-1 bg-red-600 hover:bg-red-700 text-white font-black py-3 rounded-xl text-xs transition shadow"
                >
                  Créer la Commande
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
