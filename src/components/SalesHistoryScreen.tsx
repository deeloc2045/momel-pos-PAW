import { useState } from 'react';
import { Search, Clock, Printer, Download } from 'lucide-react';
import { Sale } from '../types';
import { formatFCFA, formatDate } from '../utils/format';

interface SalesHistoryScreenProps {
  sales: Sale[];
  onSelectSaleForReceipt: (sale: Sale) => void;
}

export function SalesHistoryScreen({ sales, onSelectSaleForReceipt }: SalesHistoryScreenProps) {
  const [searchQuery, setSearchQuery] = useState('');

  const filteredSales = sales.filter(
    (s) =>
      s.id.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.paymentMethod.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.clientName?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.items.some((i) => i.productName.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  const handleExportCSV = () => {
    if (sales.length === 0) return;

    const headers = ['ID Vente', 'Date', 'Méthode Paiement', 'Client', 'Articles', 'Total (FCFA)', 'Marge (FCFA)'];
    const rows = sales.map((sale) => [
      sale.id,
      new Date(sale.date).toISOString(),
      sale.paymentMethod,
      sale.clientName || 'Comptant',
      `"${sale.items.map((i) => `${i.quantity}x ${i.productName}`).join(', ')}"`,
      sale.totalAmount,
      sale.netMargin,
    ]);

    const csvContent = [headers.join(';'), ...rows.map((r) => r.join(';'))].join('\n');
    const blob = new Blob([new Uint8Array([0xef, 0xbb, 0xbf]), csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `historique_ventes_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 py-6 space-y-6 select-none pb-28">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-zinc-900 border border-zinc-800 p-6 rounded-3xl shadow-xl">
        <div>
          <span className="text-xs uppercase font-bold tracking-wider text-red-500 bg-red-950/60 px-3 py-1 rounded-full border border-red-900/50">
            Journalier
          </span>
          <h2 className="text-2xl font-black text-white mt-2">Historique des Ventes</h2>
          <p className="text-xs text-zinc-400 mt-1">Consultez, réimprimez ou téléchargez vos tickets de caisse en CSV.</p>
        </div>

        <div className="flex flex-col sm:flex-row items-center gap-3 w-full md:w-auto">
          <button
            onClick={handleExportCSV}
            className="w-full sm:w-auto bg-red-600 hover:bg-red-500 text-white px-5 py-3 rounded-2xl flex items-center justify-center gap-2 text-xs font-bold transition shadow-lg shadow-red-900/20"
          >
            <Download className="w-4 h-4" />
            <span>Exporter en CSV</span>
          </button>

          <div className="relative w-full sm:w-72">
            <Search className="w-5 h-5 text-zinc-400 absolute left-3.5 top-3.5" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Rechercher par ID, client..."
              className="w-full bg-zinc-950 border border-zinc-800 rounded-2xl pl-11 pr-4 py-3 text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-red-600"
            />
          </div>
        </div>
      </div>

      <div className="space-y-3">
        {filteredSales.map((sale) => (
          <div
            key={sale.id}
            className="bg-zinc-900 border border-zinc-800 p-5 rounded-3xl flex flex-col md:flex-row items-start md:items-center justify-between gap-4 hover:border-zinc-700 transition shadow-md"
          >
            <div className="space-y-1.5">
              <div className="flex items-center gap-2">
                <span className="text-xs font-mono font-bold text-red-400 bg-red-950/60 px-2.5 py-0.5 rounded-full border border-red-900/50">
                  #{sale.id.slice(-6).toUpperCase()}
                </span>
                <span className="text-xs text-zinc-400 flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5" />
                  {formatDate(sale.date)}
                </span>
                <span className="text-[10px] uppercase font-bold px-2.5 py-0.5 rounded-full bg-zinc-800 text-zinc-300">
                  {sale.paymentMethod}
                </span>
                {sale.clientName && (
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-950/60 text-amber-400 border border-amber-900/40">
                    Crédit: {sale.clientName}
                  </span>
                )}
              </div>

              <div className="text-sm font-bold text-white">
                {sale.items.map((i) => `${i.quantity}x ${i.productName}`).join(', ')}
              </div>

              <div className="text-xs text-zinc-400 flex items-center gap-4">
                <span>Coût d'achat: {formatFCFA(sale.totalCost)}</span>
                <span className="text-red-400 font-semibold">Marge: +{formatFCFA(sale.netMargin)}</span>
              </div>
            </div>

            <div className="flex items-center gap-4 w-full md:w-auto justify-between md:justify-end pt-3 md:pt-0 border-t md:border-t-0 border-zinc-800">
              <div className="text-right">
                <span className="text-xs text-zinc-400 block">Total</span>
                <span className="text-lg font-black text-red-500">{formatFCFA(sale.totalAmount)}</span>
              </div>

              <button
                onClick={() => onSelectSaleForReceipt(sale)}
                className="bg-zinc-800 hover:bg-zinc-700 text-white p-3 rounded-2xl flex items-center gap-2 text-xs font-bold transition shadow"
              >
                <Printer className="w-4 h-4" />
                <span>Ticket / WhatsApp</span>
              </button>
            </div>
          </div>
        ))}

        {filteredSales.length === 0 && (
          <div className="py-16 text-center text-zinc-500 bg-zinc-900 rounded-3xl border border-zinc-800">
            Aucune vente enregistrée pour le moment.
          </div>
        )}
      </div>
    </div>
  );
}
