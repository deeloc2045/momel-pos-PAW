import { useState, useEffect } from 'react';
import { X, Printer, Share2, CheckCircle2 } from 'lucide-react';
import { Sale } from '../types';
import { formatFCFA, formatDate } from '../utils/format';

interface ReceiptModalProps {
  sale: Sale;
  onClose: () => void;
}

export function ReceiptModal({ sale, onClose }: ReceiptModalProps) {
  useEffect(() => {
    const timer = setTimeout(() => {
      window.print();
    }, 400);
    return () => clearTimeout(timer);
  }, []);

  const entityProfile = (() => {
    const saved = localStorage.getItem('momel_entity_profile');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch {}
    }
    return { entityName: 'Momël POS', phone: '+221 77 000 00 00' };
  })();

  const handleWhatsAppShare = () => {
    const itemsText = sale.items
      .map((i) => `• ${i.quantity}x ${i.productName} (${formatFCFA(i.totalPrice)})`)
      .join('\n');

    const text = `🧾 *TICKET DE CAISSE - ${entityProfile.entityName.toUpperCase()}*
📅 Date: ${formatDate(sale.date)}
🆔 Ticket: #${sale.id.slice(-6).toUpperCase()}
----------------------------------
${itemsText}
----------------------------------
💰 *TOTAL: ${formatFCFA(sale.totalAmount)}*
💳 Paiement: ${sale.paymentMethod.toUpperCase()}
${sale.amountReceived ? `Espèces reçues: ${formatFCFA(sale.amountReceived)}` : ''}
${sale.changeGiven ? `Monnaie rendue: ${formatFCFA(sale.changeGiven)}` : ''}
${sale.clientName ? `Client (Crédit): ${sale.clientName}` : ''}
----------------------------------
🙏 Merci de votre visite chez ${entityProfile.entityName} ! À très bientôt.`;

    const encoded = encodeURIComponent(text);
    window.open(`https://wa.me/?text=${encoded}`, '_blank');
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto animate-fadeIn select-none">
      <div className="bg-zinc-900 border border-zinc-800 rounded-3xl max-w-md w-full p-6 shadow-2xl relative">
        <button
          onClick={onClose}
          className="absolute top-5 right-5 text-zinc-400 hover:text-white bg-zinc-800 hover:bg-zinc-700 p-2 rounded-full transition"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="text-center mb-6">
          <div className="w-12 h-12 bg-red-600/20 border border-red-500/40 text-red-400 rounded-full flex items-center justify-center mx-auto mb-3">
            <CheckCircle2 className="w-6 h-6" />
          </div>
          <h2 className="text-xl font-black text-white">Vente Enregistrée !</h2>
          <p className="text-xs text-zinc-400">Le reçu est prêt à être partagé ou imprimé.</p>
        </div>

        {/* Thermal Ticket Preview */}
        <div className="receipt-print-area bg-white text-zinc-900 p-5 rounded-2xl font-mono text-xs shadow-xl space-y-3 mb-6 border border-zinc-700">
          <div className="text-center border-b border-dashed border-zinc-300 pb-3">
            <h3 className="font-bold text-sm uppercase">{entityProfile.entityName}</h3>
            <p className="text-[10px] text-zinc-600">Établissement & Commerce</p>
            <p className="text-[10px] text-zinc-600">Tél: {entityProfile.phone || '+221 77 000 00 00'}</p>
          </div>

          <div className="flex justify-between text-[11px] text-zinc-600 border-b border-dashed border-zinc-300 pb-2">
            <span>Ticket: #{sale.id.slice(-6).toUpperCase()}</span>
            <span>{formatDate(sale.date)}</span>
          </div>

          <div className="space-y-1.5 py-1">
            {sale.items.map((item, idx) => (
              <div key={idx} className="flex justify-between">
                <span className="truncate pr-2 max-w-[180px]">
                  {item.quantity}x {item.productName}
                </span>
                <span className="font-bold">{formatFCFA(item.totalPrice)}</span>
              </div>
            ))}
          </div>

          <div className="border-t border-dashed border-zinc-300 pt-2 space-y-1">
            <div className="flex justify-between font-bold text-sm">
              <span>TOTAL</span>
              <span>{formatFCFA(sale.totalAmount)}</span>
            </div>
            <div className="flex justify-between text-[11px] text-zinc-600">
              <span>Mode de paiement</span>
              <span className="uppercase font-semibold">{sale.paymentMethod}</span>
            </div>
            {sale.amountReceived !== undefined && (
              <div className="flex justify-between text-[11px] text-zinc-600">
                <span>Espèces reçues</span>
                <span>{formatFCFA(sale.amountReceived)}</span>
              </div>
            )}
            {sale.changeGiven !== undefined && (
              <div className="flex justify-between text-[11px] text-zinc-600">
                <span>Monnaie rendue</span>
                <span>{formatFCFA(sale.changeGiven)}</span>
              </div>
            )}
            {sale.clientName && (
              <div className="flex justify-between text-[11px] text-red-700 font-bold">
                <span>Client (Crédit)</span>
                <span>{sale.clientName}</span>
              </div>
            )}
          </div>

          <div className="text-center pt-3 border-t border-dashed border-zinc-300 text-[10px] text-zinc-500">
            <p>Jërëjëf ! À bientôt chez {entityProfile.entityName}.</p>
            <p className="mt-0.5">Propulsé par Momël POS</p>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="grid grid-cols-2 gap-3">
          <button
            onClick={handleWhatsAppShare}
            className="bg-red-600 hover:bg-red-700 text-white font-bold py-3.5 px-4 rounded-2xl flex items-center justify-center gap-2 shadow-lg shadow-red-950 transition text-sm"
          >
            <Share2 className="w-4 h-4" />
            <span>WhatsApp</span>
          </button>

          <button
            onClick={handlePrint}
            className="bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 text-white font-bold py-3.5 px-4 rounded-2xl flex items-center justify-center gap-2 transition text-sm"
          >
            <Printer className="w-4 h-4" />
            <span>Imprimer</span>
          </button>
        </div>
      </div>
    </div>
  );
}
