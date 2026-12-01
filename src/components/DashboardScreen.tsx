import { BarChart3, TrendingUp, DollarSign, Smartphone, Banknote, Users, Award, AlertTriangle, Plus } from 'lucide-react';
import { Sale, ClientCredit, Product } from '../types';
import { formatFCFA } from '../utils/format';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';

interface DashboardScreenProps {
  sales: Sale[];
  clients: ClientCredit[];
  products: Product[];
  onRestockProduct?: (productId: string, amount: number) => void;
}

export function DashboardScreen({ sales, clients, products, onRestockProduct }: DashboardScreenProps) {
  const totalCA = sales.reduce((sum, s) => sum + s.totalAmount, 0);
  const totalCost = sales.reduce((sum, s) => sum + s.totalCost, 0);
  const netMargin = totalCA - totalCost;

  const totalCash = sales
    .filter((s) => s.paymentMethod === 'especes')
    .reduce((sum, s) => sum + s.totalAmount, 0);

  const totalMobileMoney = sales
    .filter((s) => s.paymentMethod === 'wave' || s.paymentMethod === 'orange_money' || s.paymentMethod === 'free_money')
    .reduce((sum, s) => sum + s.totalAmount, 0);

  const totalCredit = clients.reduce((sum, c) => sum + c.balance, 0);

  // Calculate profitability per product from sales history
  const productProfitMap = sales.reduce((acc, sale) => {
    sale.items.forEach((item) => {
      if (!acc[item.productName]) {
        acc[item.productName] = {
          name: item.productName,
          totalQty: 0,
          totalRevenue: 0,
          totalNetMargin: 0
        };
      }
      acc[item.productName].totalQty += item.quantity;
      acc[item.productName].totalRevenue += item.totalPrice;
      acc[item.productName].totalNetMargin += (item.unitPrice - item.unitCost) * item.quantity;
    });
    return acc;
  }, {} as Record<string, { name: string; totalQty: number; totalRevenue: number; totalNetMargin: number }>);

  const productChartData = Object.values(productProfitMap)
    .sort((a, b) => b.totalNetMargin - a.totalNetMargin)
    .slice(0, 5); // Top 5 most profitable products

  return (
    <div className="max-w-7xl mx-auto px-4 py-6 space-y-6 select-none pb-28">
      {/* Header */}
      <div className="bg-zinc-900 border border-zinc-800 p-6 rounded-3xl shadow-xl flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <span className="text-xs uppercase font-bold tracking-wider text-red-500 bg-red-950/60 px-3 py-1 rounded-full border border-red-900/50">
            Analyses & Finances
          </span>
          <h2 className="text-2xl font-black text-white mt-2">Tableau de Bord Journalier</h2>
          <p className="text-xs text-zinc-400 mt-1">Suivi en temps réel du chiffre d'affaires et des marges nettes.</p>
        </div>
        <div className="bg-red-950/40 border border-red-900/60 px-4 py-3 rounded-2xl flex items-center gap-3">
          <Award className="w-8 h-8 text-red-400" />
          <div>
            <span className="text-[10px] text-red-400 font-bold uppercase block">Marge Nette Estimée</span>
            <span className="text-xl font-black text-white">+{formatFCFA(netMargin)}</span>
          </div>
        </div>
      </div>

      {/* Metric Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-zinc-900 border border-zinc-800 p-5 rounded-3xl space-y-3 shadow-md">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-zinc-400">Chiffre d'Affaires Total</span>
            <div className="p-2.5 rounded-2xl bg-red-600/20 text-red-400 border border-red-500/30">
              <TrendingUp className="w-5 h-5" />
            </div>
          </div>
          <h3 className="text-2xl font-black text-white">{formatFCFA(totalCA)}</h3>
          <p className="text-[11px] text-zinc-500">{sales.length} ventes enregistrées aujourd'hui</p>
        </div>

        <div className="bg-zinc-900 border border-zinc-800 p-5 rounded-3xl space-y-3 shadow-md">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-zinc-400">Total Encaissé Espèces</span>
            <div className="p-2.5 rounded-2xl bg-zinc-800 text-red-400 border border-zinc-700">
              <Banknote className="w-5 h-5" />
            </div>
          </div>
          <h3 className="text-2xl font-black text-red-400">{formatFCFA(totalCash)}</h3>
          <p className="text-[11px] text-zinc-500">Encaisses physiques en caisse</p>
        </div>

        <div className="bg-zinc-900 border border-zinc-800 p-5 rounded-3xl space-y-3 shadow-md">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-zinc-400">Total Mobile Money</span>
            <div className="p-2.5 rounded-2xl bg-cyan-500/20 text-cyan-400 border border-cyan-500/30">
              <Smartphone className="w-5 h-5" />
            </div>
          </div>
          <h3 className="text-2xl font-black text-cyan-400">{formatFCFA(totalMobileMoney)}</h3>
          <p className="text-[11px] text-zinc-500">Wave & Orange Money</p>
        </div>

        <div className="bg-zinc-900 border border-zinc-800 p-5 rounded-3xl space-y-3 shadow-md">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-zinc-400">Total Dettes (Crédit Borom)</span>
            <div className="p-2.5 rounded-2xl bg-rose-500/20 text-rose-400 border border-rose-500/30">
              <Users className="w-5 h-5" />
            </div>
          </div>
          <h3 className="text-2xl font-black text-rose-400">{formatFCFA(totalCredit)}</h3>
          <p className="text-[11px] text-zinc-500">Arriérés clients en cours</p>
        </div>
      </div>

      {/* Low Stock Alerts Section */}
      <div className="bg-zinc-900 border border-zinc-800 p-6 rounded-3xl space-y-4 shadow-xl">
        <div className="flex items-center justify-between">
          <h3 className="text-base font-bold text-white flex items-center gap-2">
            <AlertTriangle className="w-5 h-5 text-amber-500 animate-pulse" />
            <span>Alertes Stock Critique (&lt; 5 unités)</span>
          </h3>
          <span className="text-xs font-bold bg-amber-500/20 text-amber-400 border border-amber-500/40 px-3 py-1 rounded-full">
            {products.filter(p => p.stock < 5).length} article(s) en alerte
          </span>
        </div>

        <div className="space-y-2 max-h-64 overflow-y-auto">
          {products.filter(p => p.stock < 5).map(p => (
            <div key={p.id} className="bg-zinc-950 border border-zinc-800 p-3.5 rounded-2xl flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <span className="text-2xl p-1 bg-zinc-900 rounded-xl border border-zinc-800">{p.emoji}</span>
                <div>
                  <h4 className="font-bold text-xs text-white">{p.name}</h4>
                  <p className="text-[11px] text-amber-400 font-semibold">Stock actuel : {p.stock} unités</p>
                </div>
              </div>

              <button
                onClick={() => {
                  if (onRestockProduct) {
                    onRestockProduct(p.id, 20);
                  } else {
                    p.stock += 20;
                    alert(`✅ Réapprovisionnement rapide de 20 unités effectué pour ${p.name} !`);
                  }
                }}
                className="bg-amber-600 hover:bg-amber-500 text-zinc-950 px-3.5 py-2 rounded-xl text-xs font-black transition shadow flex items-center gap-1.5"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>+20 Unités</span>
              </button>
            </div>
          ))}

          {products.filter(p => p.stock < 5).length === 0 && (
            <div className="py-8 text-center text-zinc-500 text-xs">
              🎉 Aucun produit en stock critique pour le moment. Tous les stocks sont suffisants (&gt;= 5).
            </div>
          )}
        </div>
      </div>
      <div className="bg-zinc-900 border border-zinc-800 p-6 rounded-3xl space-y-4 shadow-xl">
        <h3 className="text-base font-bold text-white flex items-center gap-2">
          <BarChart3 className="w-5 h-5 text-red-500" />
          <span>Top Produits les Plus Rentables (Marge Nette en FCFA)</span>
        </h3>

        <div className="w-full h-72 pt-4">
          {productChartData.length === 0 ? (
            <div className="h-full flex items-center justify-center text-zinc-500 text-sm">
              Aucune donnée de vente pour afficher le graphique.
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={productChartData} margin={{ top: 10, right: 30, left: 10, bottom: 25 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#27272a" />
                <XAxis
                  dataKey="name"
                  stroke="#a1a1aa"
                  fontSize={11}
                  interval={0}
                  angle={-15}
                  textAnchor="end"
                />
                <YAxis stroke="#a1a1aa" fontSize={11} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#18181b', borderColor: '#27272a', borderRadius: '1rem', color: '#fff' }}
                  formatter={(value: any) => [formatFCFA(Number(value)), 'Marge Nette']}
                />
                <Bar dataKey="totalNetMargin" fill="#dc2626" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      {/* Performance & Insights */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-zinc-900 border border-zinc-800 p-6 rounded-3xl space-y-4 shadow-xl">
          <h3 className="text-base font-bold text-white flex items-center gap-2">
            <BarChart3 className="w-5 h-5 text-red-500" />
            <span>Répartition des Encaissements</span>
          </h3>

          <div className="space-y-3">
            <div>
              <div className="flex justify-between text-xs font-semibold mb-1">
                <span className="text-zinc-300">Espèces (Cash)</span>
                <span className="text-red-400">{formatFCFA(totalCash)}</span>
              </div>
              <div className="w-full bg-zinc-950 h-3 rounded-full overflow-hidden border border-zinc-800">
                <div
                  className="bg-red-600 h-full rounded-full transition-all"
                  style={{ width: `${totalCA > 0 ? (totalCash / totalCA) * 100 : 0}%` }}
                />
              </div>
            </div>

            <div>
              <div className="flex justify-between text-xs font-semibold mb-1">
                <span className="text-zinc-300">Mobile Money (Wave / Orange)</span>
                <span className="text-cyan-400">{formatFCFA(totalMobileMoney)}</span>
              </div>
              <div className="w-full bg-zinc-950 h-3 rounded-full overflow-hidden border border-zinc-800">
                <div
                  className="bg-cyan-500 h-full rounded-full transition-all"
                  style={{ width: `${totalCA > 0 ? (totalMobileMoney / totalCA) * 100 : 0}%` }}
                />
              </div>
            </div>
          </div>
        </div>

        <div className="bg-zinc-900 border border-zinc-800 p-6 rounded-3xl space-y-4 shadow-xl">
          <h3 className="text-base font-bold text-white flex items-center gap-2">
            <DollarSign className="w-5 h-5 text-red-500" />
            <span>Rentabilité & Marge Commerciale</span>
          </h3>

          <div className="space-y-3 text-xs text-zinc-300">
            <div className="flex justify-between p-3 bg-zinc-950 rounded-2xl border border-zinc-800">
              <span>Chiffre d'Affaires Brut</span>
              <span className="font-bold text-white">{formatFCFA(totalCA)}</span>
            </div>
            <div className="flex justify-between p-3 bg-zinc-950 rounded-2xl border border-zinc-800">
              <span>Coût d'Achat Global des Produits</span>
              <span className="font-bold text-rose-400">-{formatFCFA(totalCost)}</span>
            </div>
            <div className="flex justify-between p-3 bg-red-950/40 rounded-2xl border border-red-900/50 text-sm">
              <span className="font-bold text-red-400">Bénéfice Net Estimé</span>
              <span className="font-black text-red-400">+{formatFCFA(netMargin)}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
