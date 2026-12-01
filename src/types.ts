export type BusinessSector = 'restaurant' | 'boutique' | 'salon' | 'autre';
export type StaffRole = 'caissiere' | 'serveuse' | 'manager';
export type Category = string;

export interface Product {
  id: string;
  name: string;
  category: string;
  sector?: BusinessSector;
  price: number;
  costPrice: number;
  stock: number;
  emoji: string;
  image?: string;
}

export interface CartItem {
  product: Product;
  quantity: number;
}

export type PaymentMethod = 'especes' | 'wave' | 'orange_money' | 'free_money' | 'credit';

export interface Sale {
  id: string;
  date: string; // ISO string
  sector: BusinessSector;
  staffName: string;
  staffRole: StaffRole;
  shiftStart: string;
  shiftEnd?: string;
  items: {
    productId: string;
    productName: string;
    quantity: number;
    unitPrice: number;
    totalPrice: number;
    unitCost: number;
  }[];
  totalAmount: number;
  totalCost: number;
  netMargin: number;
  paymentMethod: PaymentMethod;
  amountReceived?: number;
  changeGiven?: number;
  clientId?: string;
  clientName?: string;
}

export interface ClientCredit {
  id: string;
  name: string;
  phone: string;
  balance: number;
  history: {
    id: string;
    date: string;
    type: 'achat_credit' | 'paiement';
    amount: number;
    note: string;
  }[];
}

export type RestaurantOrderStatus = 'prise_en_charge' | 'en_preparation' | 'pret' | 'distribue' | 'en_attente' | 'paiement_en_attente' | 'en_attente_caisse' | 'encaisse';

export interface PendingOrder {
  id: string;
  date: string;
  staffName: string;
  tableNumber?: string;
  items: {
    productId: string;
    productName: string;
    quantity: number;
    unitPrice: number;
    totalPrice: number;
    unitCost: number;
  }[];
  totalAmount: number;
  totalCost: number;
  status: RestaurantOrderStatus;
}

export type DeliveryPlatform = 'yango' | 'glovo' | 'paps' | 'appel_telephone';

export interface DeliveryOrder {
  id: string;
  platform: DeliveryPlatform;
  clientName: string;
  clientPhone: string;
  clientAddress: string;
  dietaryNotes?: string;
  favoriteItems?: string[];
  items: {
    productId: string;
    productName: string;
    quantity: number;
    unitPrice: number;
    totalPrice: number;
    unitCost: number;
  }[];
  totalAmount: number;
  status: 'nouvelle' | 'en_preparation' | 'pret_livreur' | 'livre';
  date: string;
}

export interface StaffSession {
  id: string;
  staffName: string;
  staffRole: StaffRole;
  sector: BusinessSector;
  connectionDay: string;
  startTime: string;
  endTime?: string;
  active: boolean;
}
