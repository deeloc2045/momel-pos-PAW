import { useState, useEffect } from 'react';
import { Search, Plus, Minus, Trash2, ShoppingBag, ArrowRight, Send, Bell, Check, Camera, X } from 'lucide-react';
import { Product, CartItem, Category, PendingOrder, BusinessSector } from '../types';
import { formatFCFA, formatDate } from '../utils/format';
import { supabase } from '../supabase';

interface POSScreenProps {
  products: Product[];
  cart: CartItem[];
  sector?: BusinessSector;
  isWaitress?: boolean;
  pendingOrders?: PendingOrder[];
  onAddToCart: (product: Product) => void;
  onUpdateQuantity: (productId: string, delta: number) => void;
  onRemoveItem: (productId: string) => void;
  onClearCart: () => void;
  onOpenCheckout: () => void;
  onSendToCashier?: (tableNumber?: string) => void;
  onLoadPendingOrder?: (order: PendingOrder) => void;
  onDeletePendingOrder?: (orderId: string) => void;
  onUpdateOrderStatus?: (orderId: string, status: PendingOrder['status']) => void;
}

const DEFAULT_CATEGORIES: Record<BusinessSector, string[]> = {
  restaurant: ['Tous', 'Plats', 'Fast-Food', 'Boissons', 'Dibiterie', 'Desserts/Sombi'],
  boutique: ['Tous', 'Vêtements / Wax', 'Chaussures', 'Parfums & Cosmétiques', 'Accessoires', 'Sacs'],
  salon: ['Tous', 'Tresses & Nattes', 'Coupes & Brushing', 'Soins Capillaires', 'Manucure / Pédicure', 'Produits / Vente'],
  autre: ['Tous', 'Alimentation Générale', 'Boissons', 'Entretien & Maison', 'Divers']
};

export function POSScreen({
  products,
  cart,
  sector = 'restaurant',
  isWaitress,
  pendingOrders = [],
  onAddToCart,
  onUpdateQuantity,
  onRemoveItem,
  onClearCart,
  onOpenCheckout,
  onSendToCashier,
  onLoadPendingOrder,
  onDeletePendingOrder,
  onUpdateOrderStatus
}: POSScreenProps) {
  const [selectedCategory, setSelectedCategory] = useState<Category | 'Tous'>('Tous');
  const [searchQuery, setSearchQuery] = useState('');
  const [showPendingOrdersModal, setShowPendingOrdersModal] = useState(false);
  const [tableNumber, setTableNumber] = useState('Table 1');
  const [showAddCatModal, setShowAddCatModal] = useState(false);
  const [newCatName, setNewCatName] = useState('');
  const [renameOldName, setRenameOldName] = useState<string | null>(null);
  const [renameNewName, setRenameNewName] = useState('');
  const [showScannerModal, setShowScannerModal] = useState(false);
  const [manualBarcode, setManualBarcode] = useState('');

  // Sector categories stored in localStorage or default
  const [categories, setCategories] = useState<string[]>(() => {
    const saved = localStorage.getItem(`momel_cats_${sector}`);
    const sectorDefaults = DEFAULT_CATEGORIES[sector] || DEFAULT_CATEGORIES.restaurant;
    
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        // Robust mismatch detection: if not restaurant but has restaurant keywords, or if empty
        const hasRestaurantKeywords = parsed.includes('Plats') || parsed.includes('Dibiterie') || parsed.includes('sombi') || parsed.includes('Fast-Food');
        const isMismatched = sector !== 'restaurant' && hasRestaurantKeywords;
        
        if (isMismatched || !parsed || parsed.length <= 1) {
          return sectorDefaults;
        }
        return parsed;
      } catch {
        return sectorDefaults;
      }
    }
    return sectorDefaults;
  });

  // Reset selected category and load correct categories when sector changes
  useEffect(() => {
    const saved = localStorage.getItem(`momel_cats_${sector}`);
    const sectorDefaults = DEFAULT_CATEGORIES[sector] || DEFAULT_CATEGORIES.restaurant;
    let cats = sectorDefaults;

    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        const hasRestaurantKeywords = parsed.includes('Plats') || parsed.includes('Dibiterie') || parsed.includes('sombi') || parsed.includes('Fast-Food');
        const isMismatched = sector !== 'restaurant' && hasRestaurantKeywords;
        
        if (!isMismatched && parsed && parsed.length > 1) {
          cats = parsed;
        }
      } catch {
        // use default
      }
    }
    setCategories(cats);
    setSelectedCategory('Tous');
  }, [sector]);

  useEffect(() => {
    localStorage.setItem(`momel_cats_${sector}`, JSON.stringify(categories));
  }, [categories, sector]);

  const handleAddCategory = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newCatName.trim();
    if (!trimmed) return;
    if (!categories.includes(trimmed)) {
      const updated = [...categories, trimmed];
      setCategories(updated);
      supabase.auth.getSession().then(({ data }) => {
        const uid = data.session?.user?.id;
        if (uid) {
          supabase
            .from('categories')
            .upsert(
              { boutique_id: uid, sector, name: trimmed, sort_order: updated.length - 1 },
              { onConflict: 'boutique_id,sector,name' }
            )
            .then(() => {});
        }
      });
    }
    setNewCatName('');
    setShowAddCatModal(false);
  };

  const handleRenameCategory = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = renameNewName.trim();
    if (renameOldName && trimmed && !categories.includes(trimmed)) {
      const updated = categories.map((c) => (c === renameOldName ? trimmed : c));
      setCategories(updated);
      if (selectedCategory === renameOldName) setSelectedCategory(trimmed);
      const oldName = renameOldName;
      supabase.auth.getSession().then(({ data }) => {
        const uid = data.session?.user?.id;
        if (uid) {
          supabase
            .from('categories')
            .update({ name: trimmed })
            .eq('boutique_id', uid)
            .eq('sector', sector)
            .eq('name', oldName)
            .then(() => {});
        }
      });
      setRenameOldName(null);
    }
  };

  const handleDeleteCategory = (catName: string) => {
    if (window.confirm(`Êtes-vous sûr de vouloir supprimer la catégorie "${catName}" ?`)) {
      const updated = categories.filter((c) => c !== catName);
      setCategories(updated);
      if (selectedCategory === catName) setSelectedCategory('Tous');
      supabase.auth.getSession().then(({ data }) => {
        const uid = data.session?.user?.id;
        if (uid) {
          supabase
            .from('categories')
            .delete()
            .eq('boutique_id', uid)
            .eq('sector', sector)
            .eq('name', catName)
            .then(() => {});
        }
      });
      setRenameOldName(null);
    }
  };

  const filteredProducts = products.filter((p) => {
    const matchesCat = selectedCategory === 'Tous' || p.category === selectedCategory;
    const matchesSearch = p.name.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCat && matchesSearch;
  });

  const totalAmount = cart.reduce((sum, item) => sum + item.product.price * item.quantity, 0);
  const totalItemsCount = cart.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <div className="max-w-[1600px] mx-auto px-4 py-4 grid grid-cols-1 lg:grid-cols-12 gap-6 select-none pb-28">
      {/* Left / Center: Products Catalog */}
      <div className="lg:col-span-7 xl:col-span-8 space-y-4">
        {/* Search Bar & Dynamic Categories */}
        <div className="bg-zinc-900 border border-zinc-800 p-4 rounded-3xl space-y-3 shadow-lg">
          <div className="flex items-center gap-3">
            <div className="relative flex-1">
              <Search className="w-5 h-5 text-zinc-400 absolute left-3.5 top-3.5" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Rechercher un produit ou service..."
                className="w-full bg-zinc-950 border border-zinc-800 rounded-2xl pl-11 pr-4 py-3 text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-red-600"
              />
            </div>

            <button
              onClick={() => setShowScannerModal(true)}
              className="bg-zinc-800 hover:bg-zinc-700 text-zinc-200 font-bold px-4 py-3 rounded-2xl flex items-center gap-2 border border-zinc-700 text-xs whitespace-nowrap transition shadow"
              title="Scanner un code-barres par caméra"
            >
              <Camera className="w-4 h-4 text-red-500" />
              <span className="hidden sm:inline">Scanner Caméra</span>
            </button>

            {!isWaitress && pendingOrders.length > 0 && (
              <button
                onClick={() => setShowPendingOrdersModal(true)}
                className="bg-red-600 hover:bg-red-700 text-white font-bold px-4 py-3 rounded-2xl flex items-center gap-2 shadow-lg shadow-red-950 text-xs whitespace-nowrap animate-bounce"
              >
                <Bell className="w-4 h-4" />
                <span>Commandes Serveuses ({pendingOrders.length})</span>
              </button>
            )}
          </div>

          {/* Category Pills & Add Button */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
            {categories.map((cat) => (
              <div
                key={cat}
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-2xl text-xs font-bold whitespace-nowrap transition ${
                  selectedCategory === cat
                    ? 'bg-red-600 text-white shadow-lg shadow-red-950'
                    : 'bg-zinc-950 text-zinc-300 hover:bg-zinc-800 border border-zinc-800'
                }`}
              >
                <button onClick={() => setSelectedCategory(cat)} className="text-left">
                  {cat}
                </button>
                {cat !== 'Tous' && !isWaitress && (
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setRenameOldName(cat);
                      setRenameNewName(cat);
                    }}
                    className="opacity-60 hover:opacity-100 text-xs px-1 rounded transition bg-black/20"
                    title="Modifier le nom"
                  >
                    ✏️
                  </button>
                )}
              </div>
            ))}

            {!isWaitress && (
              <button
                onClick={() => setShowAddCatModal(true)}
                className="px-3 py-2 rounded-2xl text-xs font-bold whitespace-nowrap bg-zinc-800 hover:bg-zinc-700 text-red-400 border border-zinc-700 flex items-center gap-1 transition"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>+ Catégorie</span>
              </button>
            )}
          </div>
        </div>

        {/* Product Grid Cards */}
        <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-3">
          {filteredProducts.map((product) => (
            <button
              key={product.id}
              onClick={() => onAddToCart(product)}
              className="bg-zinc-900 hover:bg-zinc-850 border border-zinc-800 hover:border-red-600 p-4 rounded-3xl text-left flex flex-col justify-between transition-all duration-200 shadow-lg group active:scale-95"
            >
              <div>
                <div className="flex items-center justify-between mb-3">
                  {product.image ? (
                    <img src={product.image} alt={product.name} className="w-12 h-12 rounded-2xl object-cover border border-zinc-700" />
                  ) : (
                    <span className="text-3xl p-2 bg-zinc-950 rounded-2xl border border-zinc-800 group-hover:scale-110 transition-transform">
                      {product.emoji}
                    </span>
                  )}
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-zinc-950 text-zinc-400 border border-zinc-800">
                    Stock: {product.stock}
                  </span>
                </div>
                <h3 className="font-bold text-sm text-white line-clamp-2 leading-snug group-hover:text-red-400 transition-colors">
                  {product.name}
                </h3>
              </div>
              <div className="mt-4 pt-2 border-t border-zinc-800 flex items-center justify-between">
                <span className="text-sm font-black text-red-500">
                  {formatFCFA(product.price)}
                </span>
                <span className="w-7 h-7 bg-red-600/20 text-red-400 rounded-xl flex items-center justify-center group-hover:bg-red-600 group-hover:text-white transition">
                  <Plus className="w-4 h-4" />
                </span>
              </div>
            </button>
          ))}
          {filteredProducts.length === 0 && (
            <div className="col-span-full py-12 text-center text-zinc-500 bg-zinc-900 rounded-3xl border border-zinc-800">
              Aucun produit trouvé dans cette catégorie.
            </div>
          )}
        </div>
      </div>

      {/* Right / Sidebar: Live Cart */}
      <div className="lg:col-span-5 xl:col-span-4">
        <div className="bg-zinc-900 border border-zinc-800 rounded-3xl p-5 sticky top-20 shadow-2xl flex flex-col h-[calc(100vh-120px)] max-h-[750px]">
          <div className="flex items-center justify-between pb-4 border-b border-zinc-800">
            <div className="flex items-center gap-2">
              <ShoppingBag className="w-5 h-5 text-red-500" />
              <h2 className="font-bold text-white text-base">
                {isWaitress ? 'Commande Serveuse' : 'Panier Caisse'}
              </h2>
              {totalItemsCount > 0 && (
                <span className="bg-red-600/20 text-red-400 font-bold text-xs px-2 py-0.5 rounded-full border border-red-500/30">
                  {totalItemsCount}
                </span>
              )}
            </div>
            {cart.length > 0 && (
              <button
                onClick={onClearCart}
                className="text-xs text-red-400 hover:text-red-300 font-semibold flex items-center gap-1 bg-red-950/50 px-2.5 py-1 rounded-xl border border-red-900/50"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Vider</span>
              </button>
            )}
          </div>

          {/* Cart Items List */}
          <div className="flex-1 overflow-y-auto py-3 space-y-2.5 scrollbar-thin">
            {cart.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center text-zinc-500 p-6 space-y-3">
                <div className="w-16 h-16 rounded-full bg-zinc-950 border border-zinc-800 flex items-center justify-center text-2xl">
                  🛒
                </div>
                <p className="text-sm font-medium">Votre panier est vide</p>
                <p className="text-xs text-zinc-600">Touchez les produits à gauche pour composer la commande.</p>
              </div>
            ) : (
              cart.map((item) => (
                <div
                  key={item.product.id}
                  className="bg-zinc-950 border border-zinc-800 p-3 rounded-2xl flex items-center justify-between gap-3 shadow-inner"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="text-2xl p-1.5 bg-zinc-900 rounded-xl border border-zinc-800">
                      {item.product.emoji}
                    </span>
                    <div className="min-w-0">
                      <h4 className="font-bold text-xs text-white truncate">{item.product.name}</h4>
                      <span className="text-xs font-black text-red-500">
                        {formatFCFA(item.product.price * item.quantity)}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => onUpdateQuantity(item.product.id, -1)}
                      className="w-7 h-7 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 rounded-xl flex items-center justify-center transition"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <span className="text-xs font-bold text-white w-5 text-center">{item.quantity}</span>
                    <button
                      onClick={() => onUpdateQuantity(item.product.id, 1)}
                      className="w-7 h-7 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 rounded-xl flex items-center justify-center transition"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Cart Summary & Giant Button */}
          <div className="pt-4 border-t border-zinc-800 space-y-3">
            <div className="space-y-1.5 text-xs">
              <div className="flex justify-between text-zinc-400">
                <span>Sous-total articles</span>
                <span>{formatFCFA(totalAmount)}</span>
              </div>
              <div className="flex justify-between text-zinc-400">
                <span>Taxes / TVA (0%)</span>
                <span>0 FCFA</span>
              </div>
              <div className="flex justify-between text-base font-black text-white pt-2 border-t border-zinc-800">
                <span>TOTAL</span>
                <span className="text-red-500">{formatFCFA(totalAmount)}</span>
              </div>
            </div>

            {isWaitress ? (
              <div className="space-y-2">
                <div>
                  <label className="text-[11px] text-zinc-400 block mb-1">Numéro de Table / Client</label>
                  <select
                    value={tableNumber}
                    onChange={(e) => setTableNumber(e.target.value)}
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2.5 text-xs text-white focus:outline-none focus:border-red-600 font-bold"
                  >
                    <option value="Table 1">Table 1 (Salle Principale)</option>
                    <option value="Table 2">Table 2 (Terrasse)</option>
                    <option value="Table 3">Table 3 (VIP)</option>
                    <option value="Table 4">Table 4 (Bar)</option>
                    <option value="Table 5">Table 5 (Jardin)</option>
                    <option value="A emporter">À emporter</option>
                    <option value="Livraison">Livraison</option>
                  </select>
                </div>

                <button
                  onClick={() => {
                    if (onSendToCashier) onSendToCashier(tableNumber);
                  }}
                  disabled={cart.length === 0}
                  className={`w-full py-4 rounded-2xl font-black text-base flex items-center justify-center gap-2 shadow-2xl transition active:scale-98 ${
                    cart.length === 0
                      ? 'bg-zinc-800 text-zinc-500 cursor-not-allowed'
                      : 'bg-red-600 hover:bg-red-700 text-white shadow-red-950 animate-pulse'
                  }`}
                >
                  <Send className="w-5 h-5" />
                  <span>ENVOYER À LA CAISSE ({formatFCFA(totalAmount)})</span>
                </button>
              </div>
            ) : (
              <button
                onClick={onOpenCheckout}
                disabled={cart.length === 0}
                className={`w-full py-4 rounded-2xl font-black text-base flex items-center justify-center gap-2 shadow-2xl transition active:scale-98 ${
                  cart.length === 0
                    ? 'bg-zinc-800 text-zinc-500 cursor-not-allowed'
                    : 'bg-red-600 hover:bg-red-700 text-white shadow-red-950 animate-pulse'
                }`}
              >
                <span>ENCAISSER : {formatFCFA(totalAmount)}</span>
                <ArrowRight className="w-5 h-5 ml-1" />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Add Category Modal */}
      {showAddCatModal && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-zinc-900 border border-zinc-800 rounded-3xl max-w-sm w-full p-6 shadow-2xl relative space-y-4">
            <h3 className="text-lg font-bold text-white">Ajouter une Catégorie ({sector})</h3>
            <form onSubmit={handleAddCategory} className="space-y-4">
              <div>
                <label className="text-xs text-zinc-400 block mb-1">Nom de la catégorie</label>
                <input
                  type="text"
                  required
                  value={newCatName}
                  onChange={(e) => setNewCatName(e.target.value)}
                  placeholder="Ex: Soins de corps..."
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-red-600"
                />
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddCatModal(false)}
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

      {/* Pending Orders Modal for Cashier */}
      {showPendingOrdersModal && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-zinc-900 border border-zinc-800 rounded-3xl max-w-xl w-full p-6 shadow-2xl relative space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-black text-white flex items-center gap-2">
                <Bell className="w-5 h-5 text-red-500" />
                <span>Commandes & Tables Reçues ({pendingOrders.length})</span>
              </h3>
              <button
                onClick={() => setShowPendingOrdersModal(false)}
                className="text-zinc-400 hover:text-white bg-zinc-800 p-2 rounded-full"
              >
                ✕
              </button>
            </div>

            <div className="space-y-3 max-h-[70vh] overflow-y-auto pr-1">
              {pendingOrders.map((order) => {
                const currentStatus = order.status || 'en_attente_caisse';
                return (
                  <div key={order.id} className="bg-zinc-950 border border-zinc-800 p-4 rounded-2xl space-y-3">
                    <div className="flex justify-between items-center text-xs">
                      <div className="flex items-center gap-2">
                        <span className="font-black bg-red-600/20 text-red-400 px-2.5 py-0.5 rounded-full border border-red-500/30">
                          {order.tableNumber || 'Table 1'}
                        </span>
                        <span className="font-bold text-zinc-300">Serveuse: {order.staffName}</span>
                      </div>
                      <span className="text-zinc-500">{formatDate(order.date)}</span>
                    </div>

                    <div className="text-sm font-semibold text-white">
                      {order.items.map((i) => `${i.quantity}x ${i.productName}`).join(', ')}
                    </div>

                    {/* Status Workflow Selector Pills */}
                    <div className="space-y-1.5 pt-2 border-t border-zinc-800/80">
                      <span className="text-[10px] text-zinc-400 font-bold uppercase tracking-wider block">État / Workflow :</span>
                      <div className="flex flex-wrap gap-1.5">
                        {[
                          { id: 'prise_en_charge', label: 'Prise en charge' },
                          { id: 'en_preparation', label: 'En préparation' },
                          { id: 'pret', label: 'Prêt' },
                          { id: 'distribue', label: 'Distribué' },
                          { id: 'en_attente', label: 'En attente' },
                          { id: 'paiement_en_attente', label: 'Paiement en attente' }
                        ].map((st) => (
                          <button
                            key={st.id}
                            onClick={() => {
                              if (onUpdateOrderStatus) onUpdateOrderStatus(order.id, st.id as PendingOrder['status']);
                            }}
                            className={`px-2.5 py-1 rounded-xl text-[10px] font-bold transition ${
                              currentStatus === st.id
                                ? 'bg-red-600 text-white shadow-lg shadow-red-950'
                                : 'bg-zinc-900 text-zinc-400 hover:text-white border border-zinc-800'
                            }`}
                          >
                            {st.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="flex justify-between items-center pt-2 border-t border-zinc-800">
                      <span className="text-sm font-black text-red-500">{formatFCFA(order.totalAmount)}</span>
                      <div className="flex gap-2">
                        <button
                          onClick={() => {
                            if (onDeletePendingOrder) onDeletePendingOrder(order.id);
                          }}
                          className="bg-zinc-800 hover:bg-zinc-700 text-zinc-300 px-3 py-1.5 rounded-xl text-xs font-bold"
                        >
                          Supprimer
                        </button>
                        <button
                          onClick={() => {
                            if (onLoadPendingOrder) onLoadPendingOrder(order);
                            setShowPendingOrdersModal(false);
                          }}
                          className="bg-red-600 hover:bg-red-700 text-white px-4 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1 shadow"
                        >
                          <Check className="w-3.5 h-3.5" />
                          <span>Encaisser définitivement</span>
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Camera Barcode Scanner Modal */}
      {showScannerModal && (
        <div className="fixed inset-0 z-50 bg-black/90 backdrop-blur-md flex items-center justify-center p-4 animate-fadeIn">
          <div className="bg-zinc-900 border border-zinc-800 rounded-3xl max-w-md w-full p-6 shadow-2xl relative space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-black text-white flex items-center gap-2">
                <Camera className="w-5 h-5 text-red-500" />
                <span>Scanner Code-Barres / Caméra</span>
              </h3>
              <button
                onClick={() => setShowScannerModal(false)}
                className="text-zinc-400 hover:text-white bg-zinc-800 p-2 rounded-full"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="bg-zinc-950 border-2 border-dashed border-zinc-700 rounded-2xl p-6 text-center space-y-3 relative overflow-hidden">
              <div className="absolute inset-0 bg-red-600/5 flex items-center justify-center pointer-events-none">
                <div className="w-48 h-24 border border-red-500/40 rounded-xl animate-pulse flex items-center justify-center text-[10px] text-red-400 uppercase tracking-widest">
                  Viseur Code-Barres
                </div>
              </div>
              <Camera className="w-12 h-12 text-zinc-500 mx-auto animate-bounce" />
              <p className="text-xs text-zinc-300 font-medium">
                Pointez la caméra de votre mobile vers le code-barres du produit.
              </p>
              <span className="text-[10px] text-zinc-500 block">
                (Scan caméra ou saisie manuelle ci-dessous)
              </span>
            </div>

            <div className="space-y-3">
              <div>
                <label className="text-xs text-zinc-400 block mb-1">Scanner ou saisir par code-barres :</label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={manualBarcode}
                    onChange={(e) => setManualBarcode(e.target.value)}
                    placeholder="Entrez ou scannez l'ID/Nom..."
                    className="flex-1 bg-zinc-950 border border-zinc-800 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-red-600"
                    autoFocus
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && manualBarcode.trim()) {
                        const matched = products.find(
                          (p) =>
                            p.name.toLowerCase().includes(manualBarcode.toLowerCase()) ||
                            p.id.toLowerCase() === manualBarcode.toLowerCase()
                        );
                        if (matched) {
                          onAddToCart(matched);
                          setManualBarcode('');
                          setShowScannerModal(false);
                          alert(`✅ Produit ajouté : ${matched.name}`);
                        } else {
                          alert('❌ Aucun produit ne correspond à ce code.');
                        }
                      }
                    }}
                  />
                  <button
                    onClick={() => {
                      if (!manualBarcode.trim()) return;
                      const matched = products.find(
                        (p) =>
                          p.name.toLowerCase().includes(manualBarcode.toLowerCase()) ||
                          p.id.toLowerCase() === manualBarcode.toLowerCase()
                      );
                      if (matched) {
                        onAddToCart(matched);
                        setManualBarcode('');
                        setShowScannerModal(false);
                        alert(`✅ Produit ajouté : ${matched.name}`);
                      } else {
                        alert('❌ Aucun produit ne correspond à ce code.');
                      }
                    }}
                    className="bg-red-600 hover:bg-red-700 text-white px-4 py-2.5 rounded-xl text-xs font-bold transition shadow"
                  >
                    Ajouter
                  </button>
                </div>
              </div>

              {/* Quick test buttons for items */}
              <div className="pt-2">
                <span className="text-[10px] text-zinc-500 block mb-1 font-bold uppercase">Produits disponibles :</span>
                <div className="flex flex-wrap gap-1 max-h-32 overflow-y-auto">
                  {products.slice(0, 8).map((p) => (
                    <button
                      key={p.id}
                      onClick={() => {
                        onAddToCart(p);
                        setShowScannerModal(false);
                        alert(`✅ Ajouté au panier : ${p.name}`);
                      }}
                      className="bg-zinc-800 hover:bg-zinc-700 text-zinc-300 px-2.5 py-1 rounded-lg text-xs font-semibold flex items-center gap-1 border border-zinc-700"
                    >
                      <span>{p.emoji}</span>
                      <span className="truncate max-w-[120px]">{p.name}</span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Rename Category Modal */}
      {renameOldName && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-zinc-900 border border-zinc-800 rounded-3xl max-w-sm w-full p-6 shadow-2xl relative space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-white">Gérer la catégorie</h3>
              <button
                onClick={() => setRenameOldName(null)}
                className="text-zinc-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            
            <form onSubmit={handleRenameCategory} className="space-y-4">
              <div>
                <label className="text-xs text-zinc-400 block mb-1">Nom de la catégorie</label>
                <input
                  type="text"
                  required
                  value={renameNewName}
                  onChange={(e) => setRenameNewName(e.target.value)}
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-red-600"
                  autoFocus
                />
              </div>
              
              <div className="flex flex-col gap-2">
                <button
                  type="submit"
                  className="w-full bg-red-600 hover:bg-red-700 text-white font-bold py-2.5 rounded-xl text-xs transition shadow"
                >
                  Enregistrer les modifications
                </button>
                
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setRenameOldName(null)}
                    className="flex-1 bg-zinc-800 hover:bg-zinc-700 text-white font-bold py-2.5 rounded-xl text-xs transition"
                  >
                    Annuler
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteCategory(renameOldName)}
                    className="flex-1 bg-red-950/40 hover:bg-red-900/60 text-red-400 border border-red-900/40 font-bold py-2.5 rounded-xl text-xs transition"
                  >
                    Supprimer
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
