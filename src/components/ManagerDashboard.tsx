import { useState, useEffect } from 'react';
import { ArrowLeft, ShieldAlert, Users, Printer, Store, Clock, Settings, Check, Package, Percent, Download, FileText, AlertTriangle, Plus, Minus, TrendingUp, Lock, X } from 'lucide-react';
import { Sale, ClientCredit, BusinessSector, StaffSession, Product } from '../types';
import { formatFCFA, formatDate } from '../utils/format';

interface ManagerDashboardProps {
  sales: Sale[];
  clients: ClientCredit[];
  staffSessions: StaffSession[];
  products: Product[];
  entityProfile: { entityName: string; email: string; phone: string; entityId: string };
  activeSector?: BusinessSector;
  onBackToLanding: () => void;
  onSelectSaleForReceipt: (sale: Sale) => void;
  onUpdateEntityProfile: (profile: { entityName: string; email: string; phone: string; entityId: string }) => void;
  onUpdateProduct: (product: Product) => void;
  onForceCloseSession?: (sessionId: string) => void;
  managerPin?: string | null;
  onUpdateManagerPin?: (newPin: string) => void;
}

export function ManagerDashboard({
  sales,
  clients,
  staffSessions,
  products,
  entityProfile,
  activeSector,
  onBackToLanding,
  onSelectSaleForReceipt,
  onUpdateEntityProfile,
  onUpdateProduct,
  onForceCloseSession,
  managerPin,
  onUpdateManagerPin
}: ManagerDashboardProps) {
  const [selectedSectorFilter, setSelectedSectorFilter] = useState<BusinessSector | 'all'>(activeSector || 'all');
  const [showConfigModal, setShowConfigModal] = useState(false);
  const [editingStockProduct, setEditingStockProduct] = useState<Product | null>(null);
  const [stockInputValue, setStockInputValue] = useState('');
  const [name, setName] = useState(entityProfile.entityName);
  const [idBoutique, setIdBoutique] = useState(entityProfile.entityId);
  const [email, setEmail] = useState(entityProfile.email);
  const [phone, setPhone] = useState(entityProfile.phone);
  const [newPinCode, setNewPinCode] = useState('');

  // TVA state
  const [tvaRate, setTvaRate] = useState<number>(() => {
    return parseFloat(localStorage.getItem('momel_tva_rate') || '18');
  });

  useEffect(() => {
    localStorage.setItem('momel_tva_rate', tvaRate.toString());
  }, [tvaRate]);

  const filteredSales = sales.filter(
    (s) => selectedSectorFilter === 'all' || s.sector === selectedSectorFilter
  );

  const filteredProducts = products.filter(
    (p) => selectedSectorFilter === 'all' || p.sector === selectedSectorFilter
  );

  const totalCA = filteredSales.reduce((sum, s) => sum + s.totalAmount, 0);
  const totalCost = filteredSales.reduce((sum, s) => sum + s.totalCost, 0);
  const netMargin = totalCA - totalCost;
  const totalCreditDue = clients.reduce((sum, c) => sum + c.balance, 0);

  const filteredSessions = staffSessions.filter(
    (sess) => selectedSectorFilter === 'all' || sess.sector === selectedSectorFilter
  );

  // Time-based stats calculations
  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const sevenDaysAgo = now.getTime() - (7 * 24 * 60 * 60 * 1000);

  const dailySalesList = filteredSales.filter(s => new Date(s.date).getTime() >= startOfToday);
  const weeklySalesList = filteredSales.filter(s => new Date(s.date).getTime() >= sevenDaysAgo);

  // Get list of all staff members mentioned in sales or sessions
  const allStaffNames = Array.from(new Set([
    ...filteredSales.map(s => s.staffName),
    ...filteredSessions.map(s => s.staffName)
  ]));

  const staffStats = allStaffNames.map(staffName => {
    const staffDaily = dailySalesList.filter(s => s.staffName === staffName);
    const staffWeekly = weeklySalesList.filter(s => s.staffName === staffName);
    
    const dailyTotal = staffDaily.reduce((sum, s) => sum + s.totalAmount, 0);
    const weeklyTotal = staffWeekly.reduce((sum, s) => sum + s.totalAmount, 0);
    const dailyCount = staffDaily.length;
    const weeklyCount = staffWeekly.length;
    
    const activeSession = staffSessions.find(s => s.staffName === staffName && s.active);
    
    return {
      staffName,
      dailyTotal,
      weeklyTotal,
      dailyCount,
      weeklyCount,
      isActive: !!activeSession,
      role: activeSession?.staffRole || staffSessions.find(s => s.staffName === staffName)?.staffRole || 'N/A'
    };
  }).sort((a, b) => (a.isActive === b.isActive ? 0 : a.isActive ? -1 : 1));

  const lowStockProducts = filteredProducts.filter(p => p.stock < 5);

  const handleSaveConfig = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateEntityProfile({
      entityName: name,
      entityId: idBoutique,
      email,
      phone
    });
    if (newPinCode && newPinCode.length === 4 && onUpdateManagerPin) {
      onUpdateManagerPin(newPinCode);
      setNewPinCode('');
    }
    setShowConfigModal(false);
  };

  const handleExportCSV = () => {
    const headers = ['ID Vente', 'Date', 'Secteur', 'Employe', 'Role', 'Mode Paiement', 'Total (FCFA)', 'Marge Nette (FCFA)'];
    const rows = filteredSales.map(s => [
      s.id,
      new Date(s.date).toLocaleString('fr-FR'),
      s.sector,
      s.staffName,
      s.staffRole,
      s.paymentMethod,
      s.totalAmount,
      s.netMargin
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map(e => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `Rapport_Ventes_${entityProfile.entityId}_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleExportPDF = () => {
    const printContent = `
      <html>
        <head>
          <title>Rapport Administratif - ${entityProfile.entityName}</title>
          <style>
            body { font-family: Arial, sans-serif; padding: 20px; color: #000; }
            h1 { font-size: 20px; text-align: center; color: #990000; }
            h2 { font-size: 14px; border-bottom: 2px solid #990000; padding-bottom: 5px; margin-top: 20px; }
            table { width: 100%; border-collapse: collapse; margin-top: 10px; font-size: 11px; }
            th, td { border: 1px solid #ccc; padding: 6px; text-align: left; }
            th { background: #f2f2f2; }
            .kpi { display: flex; justify-content: space-between; margin-bottom: 10px; font-size: 12px; }
          </style>
        </head>
        <body>
          <h1>RAPPORT ADMINISTRATIF & FINANCIER</h1>
          <p style="text-align: center; font-size: 12px; color: #555;">${entityProfile.entityName} (ID: ${entityProfile.entityId}) — Date: ${new Date().toLocaleString('fr-FR')}</p>
          <hr/>
          <h2>1. Synthèse Financière</h2>
          <p><strong>Chiffre d'Affaires Global :</strong> ${formatFCFA(totalCA)}</p>
          <p><strong>Bénéfice Net Estimé (Marge) :</strong> ${formatFCFA(netMargin)}</p>
          <p><strong>Total Dettes Clients (Crédit Borom) :</strong> ${formatFCFA(totalCreditDue)}</p>
          <p><strong>Nombre total de transactions :</strong> ${filteredSales.length}</p>

          <h2>2. Journal des Ventes</h2>
          <table>
            <thead>
              <tr>
                <th>ID</th>
                <th>Date</th>
                <th>Secteur</th>
                <th>Personnel</th>
                <th>Paiement</th>
                <th>Total</th>
              </tr>
            </thead>
            <tbody>
              ${filteredSales.map(s => `
                <tr>
                  <td>#${s.id.slice(-6)}</td>
                  <td>${new Date(s.date).toLocaleString('fr-FR')}</td>
                  <td>${s.sector}</td>
                  <td>${s.staffName} (${s.staffRole})</td>
                  <td>${s.paymentMethod.toUpperCase()}</td>
                  <td>${formatFCFA(s.totalAmount)}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
          <script>
            window.print();
          </script>
        </body>
      </html>
    `;

    const printWindow = window.open('', '_blank');
    if (printWindow) {
      printWindow.document.write(printContent);
      printWindow.document.close();
    } else {
      window.print();
    }
  };

  return (
    <div className="min-h-screen bg-zinc-950 text-white p-4 md:p-6 select-none pb-28">
      {/* Top Header */}
      <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-start md:items-center justify-between pb-6 border-b border-zinc-800 mb-6 gap-4">
        <div className="flex items-center gap-3">
          <button
            onClick={onBackToLanding}
            className="bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-zinc-300 p-2.5 rounded-2xl transition"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <div className="flex items-center gap-2">
              <ShieldAlert className="w-5 h-5 text-red-500" />
              <h1 className="text-xl font-black text-white">Espace Manager / Admin</h1>
            </div>
            <p className="text-xs text-zinc-400">Supervision globale, configuration entité et sessions du personnel</p>
          </div>
        </div>

        <div className="flex items-center gap-3 w-full md:w-auto justify-between md:justify-end flex-wrap">
          <button
            onClick={handleExportCSV}
            className="bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-zinc-200 font-bold px-4 py-2.5 rounded-2xl text-xs flex items-center gap-2 transition shadow"
            title="Exporter en fichier CSV"
          >
            <Download className="w-4 h-4 text-emerald-400" />
            <span>Exporter CSV</span>
          </button>

          <button
            onClick={handleExportPDF}
            className="bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-zinc-200 font-bold px-4 py-2.5 rounded-2xl text-xs flex items-center gap-2 transition shadow"
            title="Imprimer / Exporter Rapport Document"
          >
            <FileText className="w-4 h-4 text-cyan-400" />
            <span>Rapport PDF</span>
          </button>

          <button
            onClick={() => setShowConfigModal(true)}
            className="bg-red-600 hover:bg-red-700 text-white font-bold px-4 py-2.5 rounded-2xl text-xs flex items-center gap-2 shadow-lg shadow-red-950 transition"
          >
            <Settings className="w-4 h-4" />
            <span>Configurer l'Entité</span>
          </button>

          {/* Sector Filter Pills */}
          {!activeSector && (
            <div className="flex items-center gap-1 bg-zinc-900 p-1.5 rounded-2xl border border-zinc-800 overflow-x-auto">
              {(['all', 'restaurant', 'boutique', 'salon', 'autre'] as const).map((sec) => (
                <button
                  key={sec}
                  onClick={() => setSelectedSectorFilter(sec)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold uppercase transition ${
                    selectedSectorFilter === sec
                      ? 'bg-red-600 text-white shadow-lg shadow-red-950'
                      : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  {sec}
                </button>
              ))}
            </div>
          )}
          
          {activeSector && (
            <div className="bg-zinc-900 px-4 py-2.5 rounded-2xl border border-zinc-800 text-xs font-black text-red-500 uppercase tracking-widest shadow-inner">
              Rapport Sectoriel : {activeSector}
            </div>
          )}
        </div>
      </div>

      <div className="max-w-7xl mx-auto space-y-6">
        {/* KPI Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="bg-zinc-900 border border-zinc-800 p-5 rounded-3xl space-y-2 shadow-lg">
            <span className="text-xs text-zinc-400 block font-medium">Chiffre d'Affaires Global</span>
            <h3 className="text-2xl font-black text-white">{formatFCFA(totalCA)}</h3>
            <p className="text-[11px] text-zinc-500">{filteredSales.length} transactions validées</p>
          </div>

          <div className="bg-zinc-900 border border-zinc-800 p-5 rounded-3xl space-y-2 shadow-lg">
            <span className="text-xs text-zinc-400 block font-medium">Marge Nette Estimée</span>
            <h3 className="text-2xl font-black text-red-400">+{formatFCFA(netMargin)}</h3>
            <p className="text-[11px] text-zinc-500">Bénéfice brut après coûts d'achat</p>
          </div>

          <div className="bg-zinc-900 border border-zinc-800 p-5 rounded-3xl space-y-2 shadow-lg">
            <span className="text-xs text-zinc-400 block font-medium">Total Dettes (Crédit Borom)</span>
            <h3 className="text-2xl font-black text-amber-400">{formatFCFA(totalCreditDue)}</h3>
            <p className="text-[11px] text-zinc-500">Arriérés clients en cours</p>
          </div>

          <div className="bg-zinc-900 border border-zinc-800 p-5 rounded-3xl space-y-2 shadow-lg">
            <span className="text-xs text-zinc-400 block font-medium">Sessions Enregistrées</span>
            <h3 className="text-2xl font-black text-cyan-400">{filteredSessions.length} sessions</h3>
            <p className="text-[11px] text-zinc-500">Historique des connexions personnel</p>
          </div>
        </div>
        
        {/* Staff Performance & Live Status Reports */}
        <div className="bg-zinc-900 border border-zinc-800 p-6 rounded-3xl space-y-4 shadow-xl">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-red-500" />
              <span>Suivi Performance & Sessions en Temps Réel</span>
            </h3>
            <div className="flex items-center gap-2 bg-emerald-500/10 px-3 py-1.5 rounded-xl border border-emerald-500/20">
              <span className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse" />
              <span className="text-[10px] font-bold text-emerald-400 uppercase tracking-tight">Sync Cloud Live</span>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {staffStats.map((staff) => (
              <div key={staff.staffName} className="bg-zinc-950 border border-zinc-800 p-4 rounded-2xl space-y-4 shadow-inner relative overflow-hidden group hover:border-red-600/50 transition-colors">
                <div className="flex items-start justify-between relative z-10">
                  <div className="flex items-center gap-3">
                    <div className={`p-2.5 rounded-xl ${staff.isActive ? 'bg-red-600 text-white' : 'bg-zinc-900 text-zinc-500'} transition-colors`}>
                      <Users className="w-5 h-5" />
                    </div>
                    <div>
                      <h4 className="font-bold text-base text-white">{staff.staffName}</h4>
                      <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest">{staff.role}</span>
                    </div>
                  </div>
                  <div className="flex flex-col items-end gap-1">
                    <span className={`text-[9px] font-black px-2 py-0.5 rounded-full uppercase tracking-tighter ${staff.isActive ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30' : 'bg-zinc-800 text-zinc-600 border border-zinc-700'}`}>
                      {staff.isActive ? '● En Session' : 'Hors Ligne'}
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 relative z-10">
                  <div className="bg-zinc-900/50 p-3 rounded-xl border border-zinc-800/50">
                    <span className="text-[9px] text-zinc-500 font-bold uppercase block mb-0.5">Rapport Jour</span>
                    <div className="text-sm font-black text-white">{formatFCFA(staff.dailyTotal)}</div>
                    <div className="text-[9px] text-zinc-600">{staff.dailyCount} transactions</div>
                  </div>
                  <div className="bg-zinc-900/50 p-3 rounded-xl border border-zinc-800/50">
                    <span className="text-[9px] text-zinc-500 font-bold uppercase block mb-0.5">Rapport Semaine</span>
                    <div className="text-sm font-black text-red-500">{formatFCFA(staff.weeklyTotal)}</div>
                    <div className="text-[9px] text-zinc-600">{staff.weeklyCount} transactions</div>
                  </div>
                </div>

                {staff.isActive && (
                  <div className="absolute top-0 right-0 p-1 opacity-20 group-hover:opacity-40 transition-opacity">
                    <TrendingUp className="w-16 h-16 text-emerald-500 -mr-4 -mt-4 rotate-12" />
                  </div>
                )}
              </div>
            ))}
            {staffStats.length === 0 && (
              <div className="col-span-full py-8 text-center text-zinc-500 text-xs italic">
                Aucune donnée de performance disponible pour le personnel filtré.
              </div>
            )}
          </div>
        </div>

        {/* Low Stock Alert Section */}
        {lowStockProducts.length > 0 && (
          <div className="bg-red-950/20 border border-red-900/40 p-6 rounded-3xl space-y-4 shadow-xl animate-pulse">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <AlertTriangle className="w-5 h-5 text-red-500" />
                <span>Alertes de Stock Critique (&lt; 5 unités)</span>
              </h3>
              <span className="text-xs font-black bg-red-600 text-white px-3 py-1 rounded-full shadow-lg">
                {lowStockProducts.length} ARTICLES EN RUPTURE
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {lowStockProducts.map((p) => (
                <div key={p.id} className="bg-zinc-950 border border-zinc-800 p-4 rounded-2xl flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <span className="text-2xl p-1 bg-zinc-900 rounded-xl border border-zinc-800">{p.emoji}</span>
                    <div>
                      <h4 className="font-bold text-xs text-white">{p.name}</h4>
                      <p className="text-[11px] text-red-400 font-bold">Reste: {p.stock} {p.stock <= 1 ? 'unité' : 'unités'}</p>
                    </div>
                  </div>

                  <button
                    onClick={() => {
                      const amount = 20;
                      onUpdateProduct({ ...p, stock: p.stock + amount });
                      alert(`✅ Réapprovisionnement de +${amount} effectué pour ${p.name}`);
                    }}
                    className="bg-red-600 hover:bg-red-700 text-white px-3 py-2 rounded-xl text-[10px] font-black transition flex items-center gap-1 shadow-lg"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>REAPPRO (+20)</span>
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Staff / Shift & Connection Days Log Section */}
        <div className="bg-zinc-900 border border-zinc-800 p-6 rounded-3xl space-y-4 shadow-xl">
          <h3 className="text-base font-bold text-white flex items-center gap-2">
            <Clock className="w-5 h-5 text-red-500" />
            <span>Journal des Connexions, Horaires (Début & Fin) du Personnel</span>
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredSessions.map((sess) => (
              <div key={sess.id} className="bg-zinc-950 border border-zinc-800 p-4 rounded-2xl space-y-2 shadow-inner">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-red-600/20 text-red-400 border border-red-500/30 uppercase">
                    {sess.staffRole}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <span className={`w-2 h-2 rounded-full ${sess.active ? 'bg-emerald-500 animate-pulse' : 'bg-zinc-600'}`} />
                    <span className="text-[11px] text-zinc-400 uppercase font-mono">{sess.sector}</span>
                  </div>
                </div>

                <h4 className="font-bold text-base text-white">{sess.staffName}</h4>

                <div className="text-xs text-zinc-400 space-y-1.5 pt-2 border-t border-zinc-800">
                  <div className="flex justify-between">
                    <span>Jour de connexion:</span>
                    <strong className="text-white">{sess.connectionDay}</strong>
                  </div>
                  <div className="flex justify-between">
                    <span>Heure de début:</span>
                    <span className="text-emerald-400">{formatDate(sess.startTime)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Heure de fin:</span>
                    <span className={sess.endTime ? 'text-zinc-300' : 'text-amber-400 italic'}>
                      {sess.endTime ? formatDate(sess.endTime) : 'Session en cours...'}
                    </span>
                  </div>
                </div>

                {sess.active && onForceCloseSession && (
                  <button
                    onClick={() => onForceCloseSession(sess.id)}
                    className="w-full mt-3 bg-red-600/10 hover:bg-red-600 text-red-500 hover:text-white border border-red-500/30 font-bold py-2 rounded-xl text-[10px] transition uppercase tracking-widest flex items-center justify-center gap-2 shadow-lg cursor-pointer"
                  >
                    <Lock className="w-3 h-3" />
                    <span>Clôturer la session</span>
                  </button>
                )}
              </div>
            ))}
            {filteredSessions.length === 0 && (
              <div className="col-span-full py-8 text-center text-zinc-500">
                Aucune session de personnel enregistrée pour le moment.
              </div>
            )}
          </div>
        </div>

        {/* VAT & Products Stock / Availability Section */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* VAT Configuration Card */}
          <div className="bg-zinc-900 border border-zinc-800 p-6 rounded-3xl space-y-4 shadow-xl">
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <Percent className="w-5 h-5 text-red-500" />
              <span>Définition de la TVA (%)</span>
            </h3>
            <p className="text-xs text-zinc-400">
              Définissez le taux de Taxe sur la Valeur Ajoutée (TVA) applicable sur les encaissements.
            </p>
            <div className="space-y-3">
              <div>
                <label className="text-xs font-semibold text-zinc-300 block mb-1">Taux de TVA (%)</label>
                <div className="flex gap-2">
                  <input
                    type="number"
                    min="0"
                    max="100"
                    value={tvaRate}
                    onChange={(e) => setTvaRate(parseFloat(e.target.value) || 0)}
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-4 py-3 text-sm font-bold text-white focus:outline-none focus:border-red-600"
                  />
                  <button
                    onClick={() => alert(`✅ Taux de TVA appliqué : ${tvaRate}%`)}
                    className="bg-red-600 hover:bg-red-700 text-white font-bold px-4 py-3 rounded-xl text-xs transition"
                  >
                    OK
                  </button>
                </div>
              </div>
              <div className="p-3 bg-zinc-950 rounded-xl border border-zinc-800 text-[11px] text-zinc-400">
                Note : Standard Sénégal = 18%. Entrez 0% pour exonéré.
              </div>
            </div>
          </div>

          {/* Products Stock & Availability Overview */}
          <div className="lg:col-span-2 bg-zinc-900 border border-zinc-800 p-6 rounded-3xl space-y-4 shadow-xl">
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <Package className="w-5 h-5 text-red-500" />
              <span>Surveillance des Produits, Stocks & Disponibilité</span>
            </h3>

            <div className="space-y-2.5 max-h-72 overflow-y-auto scrollbar-thin">
              {filteredProducts.map((p) => (
                <div key={p.id} className="bg-zinc-950 border border-zinc-800 p-3 rounded-2xl flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <span className="text-2xl p-1.5 bg-zinc-900 rounded-xl border border-zinc-800">{p.emoji}</span>
                    <div>
                      <h4 className="font-bold text-xs text-white">{p.name}</h4>
                      <span className="text-[10px] text-zinc-400 uppercase">{p.category} • {formatFCFA(p.price)}</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-4">
                    <div className="text-right">
                      <span className={`text-xs font-bold px-2.5 py-1 rounded-full ${
                        p.stock > 10 ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30' : p.stock > 0 ? 'bg-amber-500/20 text-amber-400 border border-amber-500/30' : 'bg-red-500/20 text-red-400 border border-red-500/30'
                      }`}>
                        {p.stock > 0 ? `Stock: ${p.stock}` : 'Rupture'}
                      </span>
                    </div>

                    <button
                      onClick={() => {
                        setEditingStockProduct(p);
                        setStockInputValue(p.stock.toString());
                      }}
                      className="bg-zinc-800 hover:bg-zinc-700 text-zinc-300 font-bold px-3 py-1.5 rounded-xl text-xs transition cursor-pointer"
                    >
                      Ajuster Stock
                    </button>
                  </div>
                </div>
              ))}
              {filteredProducts.length === 0 && (
                <div className="py-8 text-center text-zinc-500 text-xs">
                  Aucun produit dans ce filtre.
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Sales & Receipts Table */}
        <div className="bg-zinc-900 border border-zinc-800 p-6 rounded-3xl space-y-4 shadow-xl">
          <h3 className="text-base font-bold text-white flex items-center gap-2">
            <Store className="w-5 h-5 text-red-500" />
            <span>Détail des Ventes & Reçus par Session</span>
          </h3>

          <div className="space-y-3">
            {filteredSales.map((sale) => (
              <div
                key={sale.id}
                className="bg-zinc-950 border border-zinc-800 p-4 rounded-2xl flex flex-col md:flex-row items-start md:items-center justify-between gap-4"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-xs font-mono font-bold text-red-400 bg-red-950/60 px-2.5 py-0.5 rounded-full border border-red-900/50">
                      #{sale.id.slice(-6).toUpperCase()}
                    </span>
                    <span className="text-xs text-zinc-400 uppercase font-bold bg-zinc-900 px-2 py-0.5 rounded">
                      {sale.sector}
                    </span>
                    <span className="text-xs text-zinc-300">
                      Employé(e): <strong>{sale.staffName}</strong> ({sale.staffRole})
                    </span>
                    <span className="text-xs text-zinc-500">{formatDate(sale.date)}</span>
                  </div>

                  <div className="text-sm font-semibold text-white">
                    {sale.items.map((i) => `${i.quantity}x ${i.productName}`).join(', ')}
                  </div>

                  <div className="text-xs text-zinc-400 flex items-center gap-4">
                    <span>Paiement: <strong className="uppercase text-zinc-200">{sale.paymentMethod}</strong></span>
                    {sale.clientName && <span className="text-amber-400">Client Crédit: {sale.clientName}</span>}
                  </div>
                </div>

                <div className="flex items-center gap-4 w-full md:w-auto justify-between md:justify-end pt-3 md:pt-0 border-t md:border-t-0 border-zinc-800">
                  <div className="text-right">
                    <span className="text-xs text-zinc-400 block">Total</span>
                    <span className="text-lg font-black text-red-500">{formatFCFA(sale.totalAmount)}</span>
                  </div>

                  <button
                    onClick={() => onSelectSaleForReceipt(sale)}
                    className="bg-zinc-800 hover:bg-zinc-700 text-white p-3 rounded-xl flex items-center gap-2 text-xs font-bold transition"
                  >
                    <Printer className="w-4 h-4" />
                    <span>Reçu</span>
                  </button>
                </div>
              </div>
            ))}

            {filteredSales.length === 0 && (
              <div className="py-12 text-center text-zinc-500">
                Aucune vente enregistrée pour ce filtre.
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Entity Configuration Modal (Admin Only) */}
      {showConfigModal && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-zinc-900 border border-zinc-800 rounded-3xl max-w-md w-full p-6 shadow-2xl relative space-y-4">
            <h3 className="text-xl font-black text-white">Configuration de l'Entité (Admin)</h3>
            <p className="text-xs text-zinc-400">Modifiez le profil et l'ID de la structure multi-boutique.</p>

            <form onSubmit={handleSaveConfig} className="space-y-3">
              <div>
                <label className="text-xs text-zinc-400 block mb-1">Nom de l'Entité</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-red-600"
                />
              </div>

              <div>
                <label className="text-xs text-zinc-400 block mb-1">ID Boutique / Restaurant</label>
                <input
                  type="text"
                  required
                  value={idBoutique}
                  onChange={(e) => setIdBoutique(e.target.value)}
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-4 py-2.5 text-sm font-mono text-red-400 focus:outline-none focus:border-red-600"
                />
              </div>

              <div>
                <label className="text-xs text-zinc-400 block mb-1">Email de Connexion</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-red-600"
                />
              </div>

              <div>
                <label className="text-xs text-zinc-400 block mb-1">Téléphone</label>
                <input
                  type="text"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-red-600"
                />
              </div>

              <div>
                <label className="text-xs text-zinc-400 block mb-1">
                  Code Secret Manager (4 chiffres) {managerPin ? '(Actuel: défini)' : '(Non défini)'}
                </label>
                <input
                  type="password"
                  maxLength={4}
                  value={newPinCode}
                  onChange={(e) => setNewPinCode(e.target.value.replace(/\D/g, ''))}
                  placeholder={managerPin ? "Entrez 4 chiffres pour modifier le code" : "Définir le code à 4 chiffres"}
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-4 py-2.5 text-sm font-mono tracking-widest text-red-400 placeholder:text-zinc-600 focus:outline-none focus:border-red-600"
                />
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowConfigModal(false)}
                  className="flex-1 bg-zinc-800 hover:bg-zinc-700 text-white font-bold py-3 rounded-xl text-xs transition"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  className="flex-1 bg-red-600 hover:bg-red-700 text-white font-black py-3 rounded-xl text-xs transition shadow-lg flex items-center justify-center gap-1.5"
                >
                  <Check className="w-4 h-4" />
                  <span>Enregistrer</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Custom Stock Adjustment Modal */}
      {editingStockProduct && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 animate-fadeIn">
          <div className="bg-zinc-900 border border-zinc-800 rounded-3xl max-w-sm w-full p-6 shadow-2xl space-y-5 relative">
            <button
              type="button"
              onClick={() => setEditingStockProduct(null)}
              className="absolute top-4 right-4 text-zinc-500 hover:text-white p-1.5 rounded-xl hover:bg-zinc-800 transition cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="flex items-center gap-3 pr-6">
              <div className="w-11 h-11 rounded-2xl bg-red-600/15 border border-red-500/30 text-red-400 flex items-center justify-center shrink-0">
                <Package className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-black text-white">Ajuster le Stock</h3>
                <p className="text-xs text-zinc-400 truncate max-w-[220px]">{editingStockProduct.name}</p>
              </div>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                const parsed = parseInt(stockInputValue, 10);
                if (!isNaN(parsed)) {
                  onUpdateProduct({ ...editingStockProduct, stock: Math.max(0, parsed) });
                }
                setEditingStockProduct(null);
              }}
              className="space-y-4"
            >
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const current = parseInt(stockInputValue, 10) || 0;
                    setStockInputValue(String(Math.max(0, current - 1)));
                  }}
                  className="w-12 h-12 rounded-2xl bg-zinc-950 border border-zinc-800 hover:border-red-600 text-white flex items-center justify-center transition cursor-pointer"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <input
                  type="number"
                  min={0}
                  autoFocus
                  value={stockInputValue}
                  onChange={(e) => setStockInputValue(e.target.value)}
                  className="flex-1 bg-zinc-950 border border-zinc-800 rounded-2xl px-4 py-3 text-center text-xl font-black text-white focus:outline-none focus:border-red-600"
                />
                <button
                  type="button"
                  onClick={() => {
                    const current = parseInt(stockInputValue, 10) || 0;
                    setStockInputValue(String(current + 1));
                  }}
                  className="w-12 h-12 rounded-2xl bg-zinc-950 border border-zinc-800 hover:border-emerald-500 text-white flex items-center justify-center transition cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>

              <div className="flex gap-2">
                {[5, 10, 25, 50].map((delta) => (
                  <button
                    key={delta}
                    type="button"
                    onClick={() => {
                      const current = parseInt(stockInputValue, 10) || 0;
                      setStockInputValue(String(current + delta));
                    }}
                    className="flex-1 py-2 rounded-xl bg-zinc-950 border border-zinc-800 hover:border-zinc-600 text-[11px] font-bold text-zinc-300 transition cursor-pointer"
                  >
                    +{delta}
                  </button>
                ))}
              </div>

              <div className="flex gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setEditingStockProduct(null)}
                  className="flex-1 bg-zinc-800 hover:bg-zinc-700 text-white font-bold py-3 rounded-xl text-xs transition cursor-pointer"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  className="flex-1 bg-red-600 hover:bg-red-700 text-white font-black py-3 rounded-xl text-xs transition shadow-lg flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Check className="w-4 h-4" />
                  <span>Enregistrer</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
