import { ShoppingCart, Clock, Users, BarChart3, Package, Settings, Store, Truck } from 'lucide-react';
import { PWAInstallButton } from './PWAInstallButton';

interface NavbarProps {
  activeTab: 'pos' | 'sales' | 'credit' | 'dashboard' | 'catalog' | 'livraisons' | 'settings';
  setActiveTab: (tab: 'pos' | 'sales' | 'credit' | 'dashboard' | 'catalog' | 'livraisons' | 'settings') => void;
  cartCount: number;
  totalCreditDue: number;
  isWaitress?: boolean;
  deliveryCount?: number;
  lowStockCount?: number;
}

export function Navbar({ activeTab, setActiveTab, cartCount, totalCreditDue, isWaitress, deliveryCount = 0, lowStockCount = 0 }: NavbarProps) {
  return (
    <header className="bg-zinc-950 border-b border-zinc-800 sticky top-0 z-40 select-none shadow-xl">
      <div className="max-w-[1600px] mx-auto px-4 py-2.5 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="bg-red-600 text-white p-2.5 rounded-xl shadow-lg shadow-red-950 flex items-center justify-center font-black">
            <Store className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-lg font-black tracking-tight text-white">MOMËL <span className="text-red-500">POS</span></h1>
              <span className="text-[10px] bg-red-600/20 text-red-400 font-bold px-2 py-0.5 rounded-full border border-red-500/30">
                {isWaitress ? 'Mode Serveuse' : 'Mode Caissière'}
              </span>
            </div>
            <p className="text-xs text-zinc-400">Caisse & Gestion Intelligente</p>
          </div>
          <div className="hidden sm:block ml-2">
            <PWAInstallButton />
          </div>
        </div>

        {/* Navigation Tabs */}
        <nav className="hidden md:flex items-center gap-1 bg-zinc-900 p-1.5 rounded-2xl border border-zinc-800">
          <button
            onClick={() => setActiveTab('pos')}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition-all relative ${
              activeTab === 'pos'
                ? 'bg-red-600 text-white shadow-lg shadow-red-950'
                : 'text-zinc-300 hover:text-white hover:bg-zinc-800'
            }`}
          >
            <ShoppingCart className="w-4 h-4" />
            <span>Caisse / Saisie Commande</span>
            {cartCount > 0 && (
              <span className="absolute -top-1.5 -right-1.5 bg-white text-zinc-950 font-black text-xs w-5 h-5 rounded-full flex items-center justify-center shadow">
                {cartCount}
              </span>
            )}
          </button>

          {!isWaitress && (
            <>
              <button
                onClick={() => setActiveTab('sales')}
                className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition-all ${
                  activeTab === 'sales'
                    ? 'bg-red-600 text-white shadow-lg shadow-red-950'
                    : 'text-zinc-300 hover:text-white hover:bg-zinc-800'
                }`}
              >
                <Clock className="w-4 h-4" />
                <span>Ventes</span>
              </button>

              <button
                onClick={() => setActiveTab('credit')}
                className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition-all relative ${
                  activeTab === 'credit'
                    ? 'bg-red-600 text-white shadow-lg shadow-red-950'
                    : 'text-zinc-300 hover:text-white hover:bg-zinc-800'
                }`}
              >
                <Users className="w-4 h-4" />
                <span>Crédit Borom</span>
                {totalCreditDue > 0 && (
                  <span className="bg-white text-red-600 font-bold text-[10px] px-1.5 py-0.5 rounded-full">
                    {totalCreditDue >= 1000 ? `${Math.round(totalCreditDue / 1000)}k` : totalCreditDue}F
                  </span>
                )}
              </button>

              <button
                onClick={() => setActiveTab('dashboard')}
                className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition-all ${
                  activeTab === 'dashboard'
                    ? 'bg-red-600 text-white shadow-lg shadow-red-950'
                    : 'text-zinc-300 hover:text-white hover:bg-zinc-800'
                }`}
              >
                <BarChart3 className="w-4 h-4" />
                <span>Rapports</span>
              </button>

              <button
                onClick={() => setActiveTab('catalog')}
                className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition-all relative ${
                  activeTab === 'catalog'
                    ? 'bg-red-600 text-white shadow-lg shadow-red-950'
                    : 'text-zinc-300 hover:text-white hover:bg-zinc-800'
                }`}
              >
                <Package className="w-4 h-4" />
                <span>Catalogue</span>
                {lowStockCount > 0 && (
                  <span className="absolute -top-1.5 -right-1.5 bg-amber-500 text-zinc-950 font-black text-xs w-5 h-5 rounded-full flex items-center justify-center shadow">
                    {lowStockCount}
                  </span>
                )}
              </button>

              <button
                onClick={() => setActiveTab('livraisons')}
                className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition-all relative ${
                  activeTab === 'livraisons'
                    ? 'bg-red-600 text-white shadow-lg shadow-red-950'
                    : 'text-zinc-300 hover:text-white hover:bg-zinc-800'
                }`}
              >
                <Truck className="w-4 h-4" />
                <span>Livraisons & Caller ID</span>
                {deliveryCount > 0 && (
                  <span className="absolute -top-1.5 -right-1.5 bg-red-500 text-white font-black text-xs w-5 h-5 rounded-full flex items-center justify-center shadow">
                    {deliveryCount}
                  </span>
                )}
              </button>
            </>
          )}

          <button
            onClick={() => setActiveTab('settings')}
            className={`flex items-center gap-2 px-3 py-2 rounded-xl text-sm font-semibold transition-all ${
              activeTab === 'settings'
                ? 'bg-red-600 text-white shadow-lg shadow-red-950'
                : 'text-zinc-300 hover:text-white hover:bg-zinc-800'
            }`}
          >
            <Settings className="w-4 h-4" />
          </button>
        </nav>
      </div>

      {/* Mobile Bottom Navigation Bar */}
      {!isWaitress && (
        <div className="md:hidden fixed bottom-0 left-0 right-0 bg-zinc-950 border-t border-zinc-800 px-2 py-2 flex items-center justify-around z-50 shadow-2xl">
          <button
            onClick={() => setActiveTab('pos')}
            className={`flex flex-col items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-medium relative ${
              activeTab === 'pos' ? 'text-red-500 bg-red-950/50' : 'text-zinc-400'
            }`}
          >
            <ShoppingCart className="w-5 h-5" />
            <span>Caisse</span>
            {cartCount > 0 && (
              <span className="absolute top-0 right-2 bg-red-600 text-white font-black text-[10px] w-4 h-4 rounded-full flex items-center justify-center">
                {cartCount}
              </span>
            )}
          </button>

          <button
            onClick={() => setActiveTab('sales')}
            className={`flex flex-col items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-medium ${
              activeTab === 'sales' ? 'text-red-500 bg-red-950/50' : 'text-zinc-400'
            }`}
          >
            <Clock className="w-5 h-5" />
            <span>Ventes</span>
          </button>

          <button
            onClick={() => setActiveTab('credit')}
            className={`flex flex-col items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-medium relative ${
              activeTab === 'credit' ? 'text-red-500 bg-red-950/50' : 'text-zinc-400'
            }`}
          >
            <Users className="w-5 h-5" />
            <span>Crédit</span>
            {totalCreditDue > 0 && (
              <span className="absolute top-0 right-1 bg-red-600 text-white font-bold text-[9px] px-1 rounded-full">
                !
              </span>
            )}
          </button>

          <button
            onClick={() => setActiveTab('dashboard')}
            className={`flex flex-col items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-medium ${
              activeTab === 'dashboard' ? 'text-red-500 bg-red-950/50' : 'text-zinc-400'
            }`}
          >
            <BarChart3 className="w-5 h-5" />
            <span>Rapports</span>
          </button>

          <button
            onClick={() => setActiveTab('catalog')}
            className={`flex flex-col items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-medium relative ${
              activeTab === 'catalog' ? 'text-red-500 bg-red-950/50' : 'text-zinc-400'
            }`}
          >
            <Package className="w-5 h-5" />
            <span>Stock</span>
            {lowStockCount > 0 && (
              <span className="absolute top-0 right-1 bg-amber-500 text-zinc-950 font-black text-[9px] w-4 h-4 rounded-full flex items-center justify-center">
                {lowStockCount}
              </span>
            )}
          </button>
        </div>
      )}
    </header>
  );
}
