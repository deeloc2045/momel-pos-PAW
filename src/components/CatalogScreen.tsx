import { useState } from 'react';
import { Plus, Search, Edit3, Trash2, Upload, Crop, Image as ImageIcon } from 'lucide-react';
import { Product, Category } from '../types';
import { formatFCFA } from '../utils/format';

interface CatalogScreenProps {
  products: Product[];
  onAddProduct: (product: Omit<Product, 'id'>) => void;
  onUpdateProduct: (product: Product) => void;
  onDeleteProduct: (productId: string) => void;
}

export function CatalogScreen({ products, onAddProduct, onUpdateProduct, onDeleteProduct }: CatalogScreenProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);

  // Dynamic categories from localStorage and products
  const categories: string[] = (() => {
    const sectors = ['restaurant', 'boutique', 'salon', 'autre'];
    const set = new Set<string>(['Plats', 'Fast-Food', 'Boissons', 'Dibiterie', 'Épicerie', 'Divers', 'Soins de corps', 'Soins de visage', 'Coiffure Femme', 'Coiffure Homme', 'Soins Esthétiques']);
    sectors.forEach((sec) => {
      const saved = localStorage.getItem(`momel_cats_${sec}`);
      if (saved) {
        try {
          const parsed = JSON.parse(saved);
          parsed.forEach((c: string) => {
            if (c !== 'Tous') set.add(c);
          });
        } catch {}
      }
    });
    products.forEach((p) => {
      if (p.category) set.add(p.category);
    });
    return Array.from(set);
  })();

  const [name, setName] = useState('');
  const [category, setCategory] = useState<Category>(categories[0] || 'Plats');
  const [price, setPrice] = useState('');
  const [costPrice, setCostPrice] = useState('');
  const [stock, setStock] = useState('20');
  const [emoji, setEmoji] = useState('🍲');
  const [image, setImage] = useState<string>('');
  const [zoomLevel, setZoomLevel] = useState<number>(100); // Resizing / Zoom frame control

  const filteredProducts = products.filter((p) => p.name.toLowerCase().includes(searchQuery.toLowerCase()));

  const handleOpenAdd = () => {
    setEditingProduct(null);
    setName('');
    setCategory('Plats');
    setPrice('');
    setCostPrice('');
    setStock('20');
    setEmoji('🍲');
    setImage('');
    setZoomLevel(100);
    setShowModal(true);
  };

  const handleOpenEdit = (p: Product) => {
    setEditingProduct(p);
    setName(p.name);
    setCategory(p.category);
    setPrice(p.price.toString());
    setCostPrice(p.costPrice.toString());
    setStock(p.stock.toString());
    setEmoji(p.emoji);
    setImage(p.image || '');
    setZoomLevel(100);
    setShowModal(true);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (uploadEvent) => {
        if (uploadEvent.target?.result) {
          const img = new Image();
          img.src = uploadEvent.target.result as string;
          img.onload = () => {
            const canvas = document.createElement('canvas');
            const MAX_WIDTH = 400;
            const MAX_HEIGHT = 400;
            let width = img.width;
            let height = img.height;

            if (width > height) {
              if (width > MAX_WIDTH) {
                height *= MAX_WIDTH / width;
                width = MAX_WIDTH;
              }
            } else {
              if (height > MAX_HEIGHT) {
                width *= MAX_HEIGHT / height;
                height = MAX_HEIGHT;
              }
            }

            canvas.width = width;
            canvas.height = height;
            const ctx = canvas.getContext('2d');
            ctx?.drawImage(img, 0, 0, width, height);
            const dataUrl = canvas.toDataURL('image/jpeg', 0.7);
            setImage(dataUrl);
          };
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const pVal = parseFloat(price);
    const cVal = parseFloat(costPrice);
    const sVal = parseInt(stock) || 0;

    if (!name || isNaN(pVal) || isNaN(cVal)) return;

    if (editingProduct) {
      onUpdateProduct({
        ...editingProduct,
        name,
        category,
        price: pVal,
        costPrice: cVal,
        stock: sVal,
        emoji,
        image
      });
    } else {
      onAddProduct({
        name,
        category,
        price: pVal,
        costPrice: cVal,
        stock: sVal,
        emoji,
        image
      });
    }

    setShowModal(false);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 py-6 space-y-6 select-none pb-28">
      {/* Header */}
      <div className="bg-zinc-900 border border-zinc-800 p-6 rounded-3xl shadow-xl flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <span className="text-xs uppercase font-bold tracking-wider text-red-500 bg-red-950/60 px-3 py-1 rounded-full border border-red-900/50">
            Gestion du Catalogue
          </span>
          <h2 className="text-2xl font-black text-white mt-2">Catalogue & Prix de Vente</h2>
          <p className="text-xs text-zinc-400 mt-1">Ajoutez ou modifiez vos produits, prix d'achat et marges nettes.</p>
        </div>

        <div className="flex items-center gap-3 w-full md:w-auto">
          <div className="relative flex-1 md:w-64">
            <Search className="w-5 h-5 text-zinc-400 absolute left-3.5 top-3.5" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Rechercher produit..."
              className="w-full bg-zinc-950 border border-zinc-800 rounded-2xl pl-11 pr-4 py-3 text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-red-600"
            />
          </div>

          <button
            onClick={handleOpenAdd}
            className="bg-red-600 hover:bg-red-700 text-white font-black px-5 py-3.5 rounded-2xl flex items-center gap-2 shadow-lg shadow-red-950 transition text-sm whitespace-nowrap"
          >
            <Plus className="w-5 h-5" />
            <span>Nouveau Produit</span>
          </button>
        </div>
      </div>

      {/* Products Table / Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredProducts.map((p) => {
          const margin = p.price - p.costPrice;
          const marginPercent = p.price > 0 ? Math.round((margin / p.price) * 100) : 0;
          const isLowStock = p.stock < 5;

          return (
            <div
              key={p.id}
              className={`bg-zinc-900 border p-5 rounded-3xl flex flex-col justify-between space-y-4 shadow-md transition ${
                isLowStock ? 'border-amber-500/80 shadow-amber-950/40' : 'border-zinc-800 hover:border-zinc-700'
              }`}
            >
              <div>
                <div className="flex items-center justify-between mb-3">
                  {p.image ? (
                    <img src={p.image} alt={p.name} className="w-12 h-12 rounded-2xl object-cover border border-zinc-700" />
                  ) : (
                    <span className="text-3xl p-2 bg-zinc-950 rounded-2xl border border-zinc-800">{p.emoji}</span>
                  )}
                  <div className="flex items-center gap-2">
                    {isLowStock && (
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-400 border border-amber-500/40 animate-pulse">
                        Stock critique (&lt;5)
                      </span>
                    )}
                    <span className="text-[10px] font-bold px-2.5 py-1 rounded-full bg-zinc-950 text-zinc-400 border border-zinc-800">
                      {p.category}
                    </span>
                  </div>
                </div>
                <h3 className="text-base font-bold text-white">{p.name}</h3>
              </div>

              <div className="bg-zinc-950 p-3 rounded-2xl border border-zinc-800 space-y-1.5 text-xs">
                <div className="flex justify-between">
                  <span className="text-zinc-400">Prix de vente</span>
                  <span className="font-bold text-red-400">{formatFCFA(p.price)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-zinc-400">Prix d'achat</span>
                  <span className="font-bold text-zinc-300">{formatFCFA(p.costPrice)}</span>
                </div>
                <div className="flex justify-between pt-1 border-t border-zinc-800">
                  <span className="text-zinc-300 font-semibold">Marge nette</span>
                  <span className="font-bold text-red-500">+{formatFCFA(margin)} ({marginPercent}%)</span>
                </div>
                <div className="flex justify-between pt-1 border-t border-zinc-800 items-center">
                  <span className="text-zinc-400">Stock disponible</span>
                  <span className={`font-bold px-2 py-0.5 rounded-lg ${isLowStock ? 'bg-amber-500/20 text-amber-400 border border-amber-500/30' : 'text-white'}`}>
                    {p.stock} unités
                  </span>
                </div>
              </div>

              <div className="flex gap-2 pt-2 border-t border-zinc-800">
                <button
                  onClick={() => handleOpenEdit(p)}
                  className="flex-1 bg-zinc-800 hover:bg-zinc-700 text-white font-bold py-2.5 rounded-xl text-xs flex items-center justify-center gap-1.5 transition"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  <span>Modifier</span>
                </button>
                <button
                  onClick={() => onDeleteProduct(p.id)}
                  className="bg-red-950/40 hover:bg-red-900/60 border border-red-900/40 text-red-400 font-bold px-3 py-2.5 rounded-xl text-xs flex items-center justify-center transition"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Add/Edit Product Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-zinc-900 border border-zinc-800 rounded-3xl max-w-lg w-full p-6 shadow-2xl relative space-y-4">
            <h3 className="text-xl font-black text-white">
              {editingProduct ? 'Modifier le Produit' : 'Ajouter un Nouveau Produit'}
            </h3>

            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Photo Upload & Resizing Frame */}
              <div className="space-y-2">
                <label className="text-xs font-semibold text-zinc-400 block">Photo du Produit & Redimensionnement</label>
                <div className="flex items-center gap-4 bg-zinc-950 p-4 rounded-2xl border border-zinc-800">
                  <div className="w-20 h-20 bg-zinc-900 rounded-2xl border border-zinc-700 flex items-center justify-center overflow-hidden relative group">
                    {image ? (
                      <img
                        src={image}
                        alt="Preview"
                        className="w-full h-full object-cover transition-transform"
                        style={{ transform: `scale(${zoomLevel / 100})` }}
                      />
                    ) : (
                      <ImageIcon className="w-8 h-8 text-zinc-600" />
                    )}
                  </div>

                  <div className="flex-1 space-y-2">
                    <label className="cursor-pointer bg-red-600 hover:bg-red-700 text-white font-bold py-2 px-4 rounded-xl text-xs inline-flex items-center gap-2 shadow transition">
                      <Upload className="w-4 h-4" />
                      <span>Téléverser une photo</span>
                      <input type="file" accept="image/*" onChange={handleFileChange} className="hidden" />
                    </label>

                    {image && (
                      <div className="space-y-1">
                        <div className="flex justify-between text-[11px] text-zinc-400">
                          <span className="flex items-center gap-1"><Crop className="w-3 h-3" /> Zoom / Recadrage</span>
                          <span>{zoomLevel}%</span>
                        </div>
                        <input
                          type="range"
                          min="100"
                          max="200"
                          value={zoomLevel}
                          onChange={(e) => setZoomLevel(Number(e.target.value))}
                          className="w-full accent-red-600 cursor-pointer"
                        />
                      </div>
                    )}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-4 gap-3">
                <div className="col-span-1">
                  <label className="text-xs font-semibold text-zinc-400 block mb-1">Emoji</label>
                  <input
                    type="text"
                    value={emoji}
                    onChange={(e) => setEmoji(e.target.value)}
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-3 text-center text-xl text-white focus:outline-none focus:border-red-600"
                  />
                </div>
                <div className="col-span-3">
                  <label className="text-xs font-semibold text-zinc-400 block mb-1">Nom du Produit</label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Ex: Burger Royal..."
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-red-600"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold text-zinc-400 block mb-1">Catégorie</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as Category)}
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-red-600"
                >
                  {categories.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-zinc-400 block mb-1">Prix de Vente (FCFA)</label>
                  <input
                    type="number"
                    required
                    value={price}
                    onChange={(e) => setPrice(e.target.value)}
                    placeholder="2500"
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-4 py-3 text-sm font-bold text-red-400 focus:outline-none focus:border-red-600"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-zinc-400 block mb-1">Prix d'Achat (FCFA)</label>
                  <input
                    type="number"
                    required
                    value={costPrice}
                    onChange={(e) => setCostPrice(e.target.value)}
                    placeholder="1500"
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-4 py-3 text-sm font-bold text-zinc-300 focus:outline-none focus:border-red-600"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold text-zinc-400 block mb-1">Stock Initial / Actuel</label>
                <input
                  type="number"
                  required
                  value={stock}
                  onChange={(e) => setStock(e.target.value)}
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-red-600"
                />
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="flex-1 bg-zinc-800 hover:bg-zinc-700 text-white font-bold py-3 rounded-xl text-sm transition"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  className="flex-1 bg-red-600 hover:bg-red-700 text-white font-black py-3 rounded-xl text-sm transition shadow-lg shadow-red-950"
                >
                  {editingProduct ? 'Enregistrer' : 'Créer le Produit'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
