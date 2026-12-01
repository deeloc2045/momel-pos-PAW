import { Product, ClientCredit, Sale } from '../types';

export const INITIAL_PRODUCTS: Product[] = [
  // Restaurant
  {
    id: 'r1',
    name: 'Thiéboudienne Rouge (Poisson)',
    category: 'Plats',
    sector: 'restaurant',
    price: 2000,
    costPrice: 1200,
    stock: 25,
    emoji: '🍛'
  },
  {
    id: 'r2',
    name: 'Dibi Poulet (Portion + Oignons)',
    category: 'Dibiterie',
    sector: 'restaurant',
    price: 3500,
    costPrice: 2200,
    stock: 18,
    emoji: '🍗'
  },
  {
    id: 'r3',
    name: 'Burger Poulet Coustillant',
    category: 'Fast-Food',
    sector: 'restaurant',
    price: 2500,
    costPrice: 1400,
    stock: 30,
    emoji: '🍔'
  },
  {
    id: 'r4',
    name: 'Café Touba Épicé',
    category: 'Boissons',
    sector: 'restaurant',
    price: 200,
    costPrice: 75,
    stock: 100,
    emoji: '☕'
  },
  {
    id: 'r5',
    name: 'Jus de Bissap Frais (Bouteille)',
    category: 'Boissons',
    sector: 'restaurant',
    price: 500,
    costPrice: 250,
    stock: 45,
    emoji: '🧃'
  },

  // Boutique
  {
    id: 'b1',
    name: 'Robe Femme Wax Tendance',
    category: 'Vêtements / Wax',
    sector: 'boutique',
    price: 12000,
    costPrice: 7500,
    stock: 10,
    emoji: '👗'
  },
  {
    id: 'b2',
    name: 'Boubou Homme Brodé Luxe',
    category: 'Vêtements / Wax',
    sector: 'boutique',
    price: 25000,
    costPrice: 16000,
    stock: 8,
    emoji: '👘'
  },
  {
    id: 'b3',
    name: 'Parfum Arabesque Concentré',
    category: 'Parfums & Cosmétiques',
    sector: 'boutique',
    price: 7500,
    costPrice: 4000,
    stock: 15,
    emoji: '🌸'
  },
  {
    id: 'b4',
    name: 'Chaussures Sandales Cuir',
    category: 'Chaussures',
    sector: 'boutique',
    price: 8000,
    costPrice: 4800,
    stock: 12,
    emoji: '🩴'
  },

  // Salon de Coiffure
  {
    id: 's1',
    name: 'Tresses Box Braids Longues',
    category: 'Tresses & Nattes',
    sector: 'salon',
    price: 15000,
    costPrice: 3000,
    stock: 99,
    emoji: '💇🏾‍♀️'
  },
  {
    id: 's2',
    name: 'Coupe Dégradé Homme + Soin',
    category: 'Coupes & Brushing',
    sector: 'salon',
    price: 3000,
    costPrice: 500,
    stock: 99,
    emoji: '💈'
  },
  {
    id: 's3',
    name: 'Manucure & Pédicure complète',
    category: 'Manucure / Pédicure',
    sector: 'salon',
    price: 6000,
    costPrice: 1500,
    stock: 99,
    emoji: '💅🏾'
  },
  {
    id: 's4',
    name: 'Shampoing Brushing & Brillance',
    category: 'Coupes & Brushing',
    sector: 'salon',
    price: 5000,
    costPrice: 1000,
    stock: 99,
    emoji: '🧴'
  }
];

export const INITIAL_CLIENTS: ClientCredit[] = [
  {
    id: 'c1',
    name: 'Modou Fall (Voisin)',
    phone: '+221 77 823 45 67',
    balance: 4500,
    history: [
      {
        id: 'h1',
        date: new Date(Date.now() - 86400000 * 2).toISOString(),
        type: 'achat_credit',
        amount: 4500,
        note: 'Dibi Poulet + Boissons'
      }
    ]
  },
  {
    id: 'c2',
    name: 'Awa Ndiaye',
    phone: '+221 70 512 33 89',
    balance: 2000,
    history: []
  }
];

export const INITIAL_SALES: Sale[] = [
  {
    id: 's_rest_1',
    date: new Date(Date.now() - 3600000 * 2).toISOString(),
    sector: 'restaurant',
    staffName: 'Fatou Caisse',
    staffRole: 'caissiere',
    shiftStart: new Date(Date.now() - 3600000 * 4).toISOString(),
    items: [
      {
        productId: 'r1',
        productName: 'Thiéboudienne Rouge (Poisson)',
        quantity: 2,
        unitPrice: 2000,
        totalPrice: 4000,
        unitCost: 1200
      }
    ],
    totalAmount: 4000,
    totalCost: 2400,
    netMargin: 1600,
    paymentMethod: 'wave',
    clientName: 'Awa Ndiaye'
  },
  {
    id: 's_bout_1',
    date: new Date(Date.now() - 3600000 * 1).toISOString(),
    sector: 'boutique',
    staffName: 'Aminata Boutique',
    staffRole: 'caissiere',
    shiftStart: new Date(Date.now() - 3600000 * 5).toISOString(),
    items: [
      {
        productId: 'b1',
        productName: 'Robe Femme Wax Tendance',
        quantity: 1,
        unitPrice: 12000,
        totalPrice: 12000,
        unitCost: 7500
      }
    ],
    totalAmount: 12000,
    totalCost: 7500,
    netMargin: 4500,
    paymentMethod: 'especes',
    amountReceived: 15000,
    changeGiven: 3000
  }
];
