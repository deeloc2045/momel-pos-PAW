import { supabase } from '../supabase';
import { Product, Sale, ClientCredit, PendingOrder, StaffSession, BusinessSector } from '../types';

export function mapProductFromRow(row: any): Product {
  return {
    id: row.id,
    name: row.name,
    category: row.category,
    sector: (row.sector as BusinessSector) || 'boutique',
    price: Number(row.price ?? 0),
    costPrice: Number(row.cost_price ?? 0),
    stock: Number(row.stock ?? 0),
    emoji: row.emoji || '📦',
    image: row.image || undefined,
  };
}

export function mapProductToRow(p: Product, boutiqueId: string) {
  return {
    id: p.id,
    boutique_id: boutiqueId,
    name: p.name,
    category: p.category,
    sector: p.sector || 'boutique',
    price: p.price,
    cost_price: p.costPrice ?? 0,
    stock: p.stock ?? 0,
    emoji: p.emoji || '📦',
    image: p.image ?? null,
    updated_at: new Date().toISOString(),
  };
}

export function mapClientFromRow(row: any): ClientCredit {
  return {
    id: row.id,
    name: row.name,
    phone: row.phone || '',
    balance: Number(row.balance ?? 0),
    history: Array.isArray(row.history) ? row.history : [],
  };
}

export function mapClientToRow(c: ClientCredit, boutiqueId: string) {
  return {
    id: c.id,
    boutique_id: boutiqueId,
    name: c.name,
    phone: c.phone || '',
    balance: c.balance ?? 0,
    history: c.history || [],
    updated_at: new Date().toISOString(),
  };
}

export function mapSaleFromRow(row: any): Sale {
  return {
    id: row.id,
    date: row.date,
    sector: (row.sector as BusinessSector) || 'boutique',
    staffName: row.staff_name || '',
    staffRole: row.staff_role || 'caissiere',
    shiftStart: row.shift_start || row.date,
    shiftEnd: row.shift_end || undefined,
    items: Array.isArray(row.items) ? row.items : [],
    totalAmount: Number(row.total_amount ?? 0),
    totalCost: Number(row.total_cost ?? 0),
    netMargin: Number(row.net_margin ?? 0),
    paymentMethod: row.payment_method || 'especes',
    amountReceived: row.amount_received != null ? Number(row.amount_received) : undefined,
    changeGiven: row.change_given != null ? Number(row.change_given) : undefined,
    clientId: row.client_id || undefined,
    clientName: row.client_name || undefined,
  };
}

export function mapSaleToRow(s: Sale, boutiqueId: string) {
  return {
    id: s.id,
    boutique_id: boutiqueId,
    date: s.date,
    sector: s.sector,
    staff_name: s.staffName,
    staff_role: s.staffRole,
    shift_start: s.shiftStart || null,
    shift_end: s.shiftEnd || null,
    items: s.items,
    total_amount: s.totalAmount,
    total_cost: s.totalCost,
    net_margin: s.netMargin,
    payment_method: s.paymentMethod,
    amount_received: s.amountReceived ?? null,
    change_given: s.changeGiven ?? null,
    client_id: s.clientId ?? null,
    client_name: s.clientName ?? null,
  };
}

export function mapPendingOrderFromRow(row: any): PendingOrder {
  return {
    id: row.id,
    date: row.date,
    staffName: row.staff_name,
    tableNumber: row.table_number || undefined,
    items: Array.isArray(row.items) ? row.items : [],
    totalAmount: Number(row.total_amount ?? 0),
    totalCost: Number(row.total_cost ?? 0),
    status: row.status,
  };
}

export function mapPendingOrderToRow(o: PendingOrder, boutiqueId: string) {
  return {
    id: o.id,
    boutique_id: boutiqueId,
    date: o.date,
    staff_name: o.staffName,
    table_number: o.tableNumber ?? null,
    items: o.items,
    total_amount: o.totalAmount,
    total_cost: o.totalCost,
    status: o.status,
  };
}

export function mapSessionFromRow(row: any): StaffSession {
  return {
    id: row.id,
    staffName: row.staff_name,
    staffRole: row.staff_role,
    sector: row.sector as BusinessSector,
    connectionDay: row.connection_day,
    startTime: row.start_time,
    endTime: row.end_time || undefined,
    active: Boolean(row.active),
  };
}

export function mapSessionToRow(s: StaffSession, boutiqueId: string) {
  return {
    id: s.id,
    boutique_id: boutiqueId,
    staff_name: s.staffName,
    staff_role: s.staffRole,
    sector: s.sector,
    connection_day: s.connectionDay,
    start_time: s.startTime,
    end_time: s.endTime ?? null,
    active: s.active,
  };
}

export async function fetchBoutiqueData(boutiqueId: string) {
  const [productsRes, clientsRes, pendingRes, salesRes, sessionsRes, categoriesRes, paramsRes] =
    await Promise.all([
      supabase.from('produits').select('*').eq('boutique_id', boutiqueId),
      supabase.from('clients_credit').select('*').eq('boutique_id', boutiqueId),
      supabase
        .from('commandes_attente')
        .select('*')
        .eq('boutique_id', boutiqueId)
        .order('date', { ascending: false })
        .limit(50),
      supabase
        .from('ventes')
        .select('*')
        .eq('boutique_id', boutiqueId)
        .order('date', { ascending: false })
        .limit(150),
      supabase
        .from('sessions_employes')
        .select('*')
        .eq('boutique_id', boutiqueId)
        .order('start_time', { ascending: false })
        .limit(100),
      supabase
        .from('categories')
        .select('*')
        .eq('boutique_id', boutiqueId)
        .order('sort_order', { ascending: true }),
      supabase
        .from('parametres_boutique')
        .select('*')
        .eq('boutique_id', boutiqueId)
        .maybeSingle(),
    ]);

  return {
    products: (productsRes.data || []).map(mapProductFromRow),
    clients: (clientsRes.data || []).map(mapClientFromRow),
    pendingOrders: (pendingRes.data || []).map(mapPendingOrderFromRow),
    sales: (salesRes.data || []).map(mapSaleFromRow),
    sessions: (sessionsRes.data || []).map(mapSessionFromRow),
    categories: categoriesRes.data || [],
    params: paramsRes.data || null,
  };
}
