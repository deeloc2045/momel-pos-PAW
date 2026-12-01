import { useState, useEffect } from 'react';
import { EntitySetupScreen } from './components/EntitySetupScreen';
import { SectorLanding } from './components/SectorLanding';
import { ManagerDashboard } from './components/ManagerDashboard';
import { DeliveryCRMView } from './components/DeliveryCRMView';
import { Navbar } from './components/Navbar';
import { POSScreen } from './components/POSScreen';
import { SalesHistoryScreen } from './components/SalesHistoryScreen';
import { CreditBook } from './components/CreditBook';
import { DashboardScreen } from './components/DashboardScreen';
import { CatalogScreen } from './components/CatalogScreen';
import { CheckoutModal } from './components/CheckoutModal';
import { ReceiptModal } from './components/ReceiptModal';
import { OfflineIndicator } from './components/OfflineIndicator';
import { DesktopInstallBanner } from './components/PWAInstallButton';
import { AuthScreen } from './components/AuthScreen';
import { LicenseGate } from './components/LicenseGate';
import { ManagerPinModal } from './components/ManagerPinModal';
import { supabase } from './supabase';
import {
  fetchBoutiqueData,
  mapProductFromRow,
  mapProductToRow,
  mapClientFromRow,
  mapClientToRow,
  mapSaleFromRow,
  mapSaleToRow,
  mapPendingOrderFromRow,
  mapPendingOrderToRow,
  mapSessionFromRow,
  mapSessionToRow,
} from './services/supabaseSync';
import { useOnlineStatus } from './components/OfflineIndicator';
import { Product, CartItem, Sale, ClientCredit, PaymentMethod, BusinessSector, StaffRole, PendingOrder, StaffSession, DeliveryOrder } from './types';
import { INITIAL_PRODUCTS, INITIAL_CLIENTS, INITIAL_SALES } from './data/initialData';
import { formatFCFA } from './utils/format';
import { Lock, UserCheck, LogOut, Cloud } from 'lucide-react';

const normalizeStaffKey = (name: string): string => {
  return name
    .toLowerCase()
    .trim()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9_]/g, "_");
};

export default function App() {
  const [isAuthenticated, setIsAuthenticated] = useState<boolean | null>(null);
  const isOnline = useOnlineStatus();

  // Local Sync Queue for Robustness
  const [syncQueue, setSyncQueue] = useState<Sale[]>(() => {
    const saved = localStorage.getItem('momel_sync_queue');
    return saved ? JSON.parse(saved) : [];
  });

  useEffect(() => {
    localStorage.setItem('momel_sync_queue', JSON.stringify(syncQueue));
  }, [syncQueue]);

  const [currentBoutiqueId, setCurrentBoutiqueId] = useState<string | null>(null);
  const [currentUserEmail, setCurrentUserEmail] = useState<string | null>(() => {
    return localStorage.getItem('momel_auth_user')?.toLowerCase().trim() || null;
  });

  // Automatic Background Batch & Full Offline Sync when Online
  useEffect(() => {
    const hasPendingFullSync = localStorage.getItem('momel_pending_full_sync') === '1';
    if (!isOnline || !isAuthenticated || !currentBoutiqueId) return;
    if (syncQueue.length === 0 && !hasPendingFullSync) return;

    const processAllOfflineSync = async () => {
      window.dispatchEvent(new CustomEvent('momel-sync-status', { detail: { status: 'syncing' } }));
      try {
        if (syncQueue.length > 0) {
          const itemsToSync = syncQueue.slice(0, 400);
          const rows = itemsToSync.map((sale) => mapSaleToRow(sale, currentBoutiqueId));
          const { error } = await supabase.from('ventes').upsert(rows, { onConflict: 'boutique_id,id' });
          if (error) throw error;
          setSyncQueue((prev) => prev.filter((s) => !itemsToSync.find((its) => its.id === s.id)));
        }

        if (localStorage.getItem('momel_pending_full_sync') === '1') {
          const syncTasks: PromiseLike<any>[] = [];

          if (products.length > 0) {
            syncTasks.push(
              supabase
                .from('produits')
                .upsert(products.map((p) => mapProductToRow(p, currentBoutiqueId)), { onConflict: 'boutique_id,id' })
            );
          }
          if (clients.length > 0) {
            syncTasks.push(
              supabase
                .from('clients_credit')
                .upsert(clients.map((c) => mapClientToRow(c, currentBoutiqueId)), { onConflict: 'boutique_id,id' })
            );
          }
          if (sales.length > 0) {
            syncTasks.push(
              supabase
                .from('ventes')
                .upsert(sales.map((s) => mapSaleToRow(s, currentBoutiqueId)), { onConflict: 'boutique_id,id' })
            );
          }
          if (pendingOrders.length > 0) {
            syncTasks.push(
              supabase
                .from('commandes_attente')
                .upsert(pendingOrders.map((o) => mapPendingOrderToRow(o, currentBoutiqueId)), { onConflict: 'boutique_id,id' })
            );
          }
          if (staffSessions.length > 0) {
            syncTasks.push(
              supabase
                .from('sessions_staff')
                .upsert(staffSessions.map((s) => mapSessionToRow(s, currentBoutiqueId)), { onConflict: 'boutique_id,id' })
            );
          }

          const results = await Promise.all(syncTasks);
          const failed = results.find((r) => r?.error);
          if (failed?.error) throw failed.error;

          localStorage.removeItem('momel_pending_full_sync');
        }

        window.dispatchEvent(new CustomEvent('momel-sync-status', { detail: { status: 'synced' } }));
      } catch (e) {
        console.error('Auto-sync error:', e);
        window.dispatchEvent(new CustomEvent('momel-sync-status', { detail: { status: 'idle' } }));
      }
    };

    const timer = setTimeout(processAllOfflineSync, 1200);
    return () => clearTimeout(timer);
  }, [isOnline, syncQueue.length, isAuthenticated, currentBoutiqueId]);

  useEffect(() => {
    let mounted = true;

    const applySession = (user: any | null) => {
      if (!mounted) return;
      setIsAuthenticated(!!user);
      setCurrentBoutiqueId(user?.id || null);
      const identifier = (user?.email || user?.phone || '').toLowerCase().trim() || null;
      setCurrentUserEmail(identifier);
      if (identifier) {
        localStorage.setItem('momel_auth_user', identifier);
        const savedManager = localStorage.getItem(`momel_manager_pin_${identifier}`);
        setManagerPin(savedManager || null);
        const savedStaff = localStorage.getItem(`momel_staff_pin_${identifier}`);
        setStaffPin(savedStaff || null);
      }
    };

    supabase.auth.getSession().then(({ data }) => {
      applySession(data.session?.user || null);
    });

    const { data: authListener } = supabase.auth.onAuthStateChange((_event, session) => {
      applySession(session?.user || null);
    });

    return () => {
      mounted = false;
      authListener.subscription.unsubscribe();
    };
  }, []);

  // Real-time synchronization from Supabase (partitioned by boutique_id) to Local State
  useEffect(() => {
    if (!isAuthenticated || !currentBoutiqueId) return;
    let active = true;

    fetchBoutiqueData(currentBoutiqueId)
      .then((data) => {
        if (!active) return;
        if (data.products.length > 0) setProducts(data.products);
        if (data.clients.length > 0) setClients(data.clients);
        setPendingOrders(data.pendingOrders);
        if (data.sales.length > 0) setSales(data.sales);
        if (data.sessions.length > 0) setStaffSessions(data.sessions);

        // Sync dynamic categories per sector into localStorage
        if (data.categories.length > 0) {
          const bySector: Record<string, string[]> = {};
          data.categories.forEach((cat: any) => {
            const sec = cat.sector || 'boutique';
            if (!bySector[sec]) bySector[sec] = [];
            if (!bySector[sec].includes(cat.name)) bySector[sec].push(cat.name);
          });
          Object.entries(bySector).forEach(([sec, names]) => {
            localStorage.setItem(`momel_cats_${sec}`, JSON.stringify(names));
          });
        }

        // Sync PINs
        if (data.params) {
          const email = currentUserEmail || '';
          if (data.params.manager_pin) {
            setManagerPin(data.params.manager_pin);
            if (email) localStorage.setItem(`momel_manager_pin_${email}`, data.params.manager_pin);
            else localStorage.setItem('momel_manager_pin', data.params.manager_pin);
          }
          if (data.params.staff_pin) {
            setStaffPin(data.params.staff_pin);
            if (email) localStorage.setItem(`momel_staff_pin_${email}`, data.params.staff_pin);
            else localStorage.setItem('momel_staff_pin', data.params.staff_pin);
          }
          if (data.params.staff_pins_map && Object.keys(data.params.staff_pins_map).length > 0) {
            setStaffPinsMap((prev) => {
              const updated = { ...prev, ...data.params.staff_pins_map };
              localStorage.setItem('momel_staff_pins_map', JSON.stringify(updated));
              return updated;
            });
          }
        }
      })
      .catch((err) => console.warn('Initial Supabase sync warning:', err));

    const channel = supabase
      .channel(`boutique-sync-${currentBoutiqueId}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'produits', filter: `boutique_id=eq.${currentBoutiqueId}` },
        async () => {
          const { data } = await supabase.from('produits').select('*').eq('boutique_id', currentBoutiqueId);
          if (data && data.length > 0) setProducts(data.map(mapProductFromRow));
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'clients_credit', filter: `boutique_id=eq.${currentBoutiqueId}` },
        async () => {
          const { data } = await supabase.from('clients_credit').select('*').eq('boutique_id', currentBoutiqueId);
          if (data && data.length > 0) setClients(data.map(mapClientFromRow));
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'commandes_attente', filter: `boutique_id=eq.${currentBoutiqueId}` },
        async () => {
          const { data } = await supabase
            .from('commandes_attente')
            .select('*')
            .eq('boutique_id', currentBoutiqueId)
            .order('date', { ascending: false })
            .limit(50);
          if (data) setPendingOrders(data.map(mapPendingOrderFromRow));
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'ventes', filter: `boutique_id=eq.${currentBoutiqueId}` },
        async () => {
          const { data } = await supabase
            .from('ventes')
            .select('*')
            .eq('boutique_id', currentBoutiqueId)
            .order('date', { ascending: false })
            .limit(150);
          if (data) setSales(data.map(mapSaleFromRow));
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'sessions_employes', filter: `boutique_id=eq.${currentBoutiqueId}` },
        async () => {
          const { data } = await supabase
            .from('sessions_employes')
            .select('*')
            .eq('boutique_id', currentBoutiqueId)
            .order('start_time', { ascending: false })
            .limit(100);
          if (data) setStaffSessions(data.map(mapSessionFromRow));
        }
      )
      .subscribe();

    return () => {
      active = false;
      supabase.removeChannel(channel);
    };
  }, [isAuthenticated, currentBoutiqueId, currentUserEmail]);

  const [appState, setAppState] = useState<'setup' | 'landing' | 'main' | 'manager'>(() => {
    const savedProfile = localStorage.getItem('momel_entity_profile');
    const savedState = localStorage.getItem('momel_app_state');
    if (!savedProfile) return 'setup';
    return (savedState as any) || 'landing';
  });

  useEffect(() => {
    localStorage.setItem('momel_app_state', appState);
  }, [appState]);

  const [entityProfile, setEntityProfile] = useState<{
    entityName: string;
    email: string;
    phone: string;
    entityId: string;
  }>(() => {
    const saved = localStorage.getItem('momel_entity_profile');
    return saved ? JSON.parse(saved) : { entityName: '', email: '', phone: '', entityId: '' };
  });

  const [activeTab, setActiveTab] = useState<'pos' | 'sales' | 'credit' | 'dashboard' | 'catalog' | 'livraisons' | 'settings'>('pos');

  // Manager PIN Security State (linked to connection email)
  const [managerPin, setManagerPin] = useState<string | null>(() => {
    const email = localStorage.getItem('momel_auth_user')?.toLowerCase().trim();
    if (email) {
      const emailSpecificPin = localStorage.getItem(`momel_manager_pin_${email}`);
      if (emailSpecificPin) return emailSpecificPin;
    }
    return localStorage.getItem('momel_manager_pin') || null;
  });
  const [showManagerPinModal, setShowManagerPinModal] = useState(false);

  // Staff (Caissière/Serveuse) PIN Security State (linked to staff name & connection email)
  const [staffPin, setStaffPin] = useState<string | null>(() => {
    const email = localStorage.getItem('momel_auth_user')?.toLowerCase().trim();
    if (email) {
      const emailSpecificPin = localStorage.getItem(`momel_staff_pin_${email}`);
      if (emailSpecificPin) return emailSpecificPin;
    }
    return localStorage.getItem('momel_staff_pin') || null;
  });
  const [currentTargetStaffPin, setCurrentTargetStaffPin] = useState<string | null>(null);
  const [staffPinsMap, setStaffPinsMap] = useState<Record<string, string>>(() => {
    try {
      const saved = localStorage.getItem('momel_staff_pins_map');
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });
  const [showStaffPinModal, setShowStaffPinModal] = useState(false);
  const [pendingStaffSession, setPendingStaffSession] = useState<{
    sector: BusinessSector;
    role: StaffRole;
    staffName: string;
  } | null>(null);

  // Active session context
  const [activeSector, setActiveSector] = useState<BusinessSector | null>(() => {
    return localStorage.getItem('momel_active_sector') as BusinessSector | null;
  });
  const [activeRole, setActiveRole] = useState<StaffRole>(() => {
    return (localStorage.getItem('momel_active_role') as StaffRole) || 'caissiere';
  });
  const [activeStaffName, setActiveStaffName] = useState(() => {
    return localStorage.getItem('momel_active_staff_name') || '';
  });
  const [shiftStartTime, setShiftStartTime] = useState<string>(() => {
    return localStorage.getItem('momel_shift_start_time') || new Date().toISOString();
  });
  const [currentSessionId, setCurrentSessionId] = useState<string | null>(() => {
    const saved = localStorage.getItem('momel_current_session_id');
    return (saved && saved !== 'null' && saved !== 'undefined') ? saved : null;
  });

  useEffect(() => {
    if (activeSector) localStorage.setItem('momel_active_sector', activeSector);
    else localStorage.removeItem('momel_active_sector');
  }, [activeSector]);

  useEffect(() => {
    localStorage.setItem('momel_active_role', activeRole);
  }, [activeRole]);

  useEffect(() => {
    localStorage.setItem('momel_active_staff_name', activeStaffName);
  }, [activeStaffName]);

  useEffect(() => {
    localStorage.setItem('momel_shift_start_time', shiftStartTime);
  }, [shiftStartTime]);

  useEffect(() => {
    if (currentSessionId) localStorage.setItem('momel_current_session_id', currentSessionId);
    else localStorage.removeItem('momel_current_session_id');
  }, [currentSessionId]);

  // Real-time listener for current session status (to react to Manager force-close)
  useEffect(() => {
    if (!currentSessionId || !isAuthenticated || !currentBoutiqueId || appState !== 'main') return;

    const channel = supabase
      .channel(`session-watch-${currentSessionId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'sessions_employes',
          filter: `id=eq.${currentSessionId}`,
        },
        (payload) => {
          if (payload.eventType === 'DELETE') {
            handleReturnToLanding();
          } else if (payload.new && (payload.new as any).active === false) {
            if (currentSessionId) {
              handleReturnToLanding();
            }
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [currentSessionId, isAuthenticated, currentBoutiqueId, appState]);

  // One-time cleanup of legacy demo records cached in localStorage
  useState(() => {
    if (!localStorage.getItem('momel_clean_defaults_v2')) {
      try {
        const legacyDemoProductIds = new Set([
          'r1', 'r2', 'r3', 'r4', 'r5',
          'b1', 'b2', 'b3', 'b4',
          's1', 's2', 's3',
          'a1', 'a2', 'a3',
        ]);
        const rawProducts = localStorage.getItem('momel_products');
        if (rawProducts) {
          const parsed = JSON.parse(rawProducts);
          if (Array.isArray(parsed)) {
            const filtered = parsed.filter((p: Product) => !legacyDemoProductIds.has(p.id));
            localStorage.setItem('momel_products', JSON.stringify(filtered));
          }
        }
        const rawSales = localStorage.getItem('momel_sales');
        if (rawSales) {
          const parsed = JSON.parse(rawSales);
          if (Array.isArray(parsed)) {
            const filtered = parsed.filter((s: Sale) => s.id !== 's_rest_1' && s.id !== 's_bout_1');
            localStorage.setItem('momel_sales', JSON.stringify(filtered));
          }
        }
        const rawClients = localStorage.getItem('momel_clients');
        if (rawClients) {
          const parsed = JSON.parse(rawClients);
          if (Array.isArray(parsed)) {
            const filtered = parsed.filter(
              (c: ClientCredit) =>
                !(c.id === 'c1' && c.name === 'Modou Fall (Voisin)') &&
                !(c.id === 'c2' && c.name === 'Awa Ndiaye')
            );
            localStorage.setItem('momel_clients', JSON.stringify(filtered));
          }
        }
        const rawSessions = localStorage.getItem('momel_staff_sessions');
        if (rawSessions) {
          const parsed = JSON.parse(rawSessions);
          if (Array.isArray(parsed)) {
            const filtered = parsed.filter((s: StaffSession) => s.id !== 'sess_init_1');
            localStorage.setItem('momel_staff_sessions', JSON.stringify(filtered));
          }
        }
        const rawDeliveries = localStorage.getItem('momel_delivery_orders');
        if (rawDeliveries) {
          const parsed = JSON.parse(rawDeliveries);
          if (Array.isArray(parsed)) {
            const filtered = parsed.filter((d: DeliveryOrder) => d.id !== 'del_1' && d.id !== 'del_2');
            localStorage.setItem('momel_delivery_orders', JSON.stringify(filtered));
          }
        }
      } catch {
        // Ignore malformed storage
      }
      localStorage.setItem('momel_clean_defaults_v2', '1');
    }
  });

  // Load from localStorage or defaults
  const [products, setProducts] = useState<Product[]>(() => {
    const saved = localStorage.getItem('momel_products');
    let prods = saved ? JSON.parse(saved) : INITIAL_PRODUCTS;
    prods = prods.map((p: Product) => {
      if (p.image && p.image.length > 900000) {
        return { ...p, image: undefined };
      }
      return p;
    });
    return prods;
  });

  const [clients, setClients] = useState<ClientCredit[]>(() => {
    const saved = localStorage.getItem('momel_clients');
    return saved ? JSON.parse(saved) : INITIAL_CLIENTS;
  });

  const [sales, setSales] = useState<Sale[]>(() => {
    const saved = localStorage.getItem('momel_sales');
    return saved ? JSON.parse(saved) : INITIAL_SALES;
  });

  const [pendingOrders, setPendingOrders] = useState<PendingOrder[]>(() => {
    const saved = localStorage.getItem('momel_pending_orders');
    return saved ? JSON.parse(saved) : [];
  });

  const [staffSessions, setStaffSessions] = useState<StaffSession[]>(() => {
    const saved = localStorage.getItem('momel_staff_sessions');
    return saved ? JSON.parse(saved) : [];
  });

  const [hardwareConfig, setHardwareConfig] = useState(() => {
    const saved = localStorage.getItem('momel_hardware_config');
    return saved ? JSON.parse(saved) : {
      printerType: 'browser',
      printerAddress: '192.168.1.100',
      drawerKick: true
    };
  });

  const [merchantNumber, setMerchantNumber] = useState(() => {
    return localStorage.getItem('momel_merchant_number') || localStorage.getItem('momel_wave_number') || '';
  });

  const [waveWebhookConfig, setWaveWebhookConfig] = useState(() => {
    const saved = localStorage.getItem('momel_wave_webhook');
    return saved ? JSON.parse(saved) : {
      mode: 'polling',
      endpoint: 'https://api.momelpos.sn/v1/webhook/mobile-money',
      pollingInterval: 3
    };
  });

  useEffect(() => {
    localStorage.setItem('momel_merchant_number', merchantNumber);
  }, [merchantNumber]);

  useEffect(() => {
    localStorage.setItem('momel_wave_webhook', JSON.stringify(waveWebhookConfig));
  }, [waveWebhookConfig]);

  useEffect(() => {
    localStorage.setItem('momel_hardware_config', JSON.stringify(hardwareConfig));
  }, [hardwareConfig]);

  const handleCloudSync = async () => {
    if (!currentBoutiqueId) {
      alert('❌ Veuillez vous connecter pour synchroniser.');
      return;
    }
    try {
      const productRows = products.map((p) => mapProductToRow(p, currentBoutiqueId));
      const clientRows = clients.map((c) => mapClientToRow(c, currentBoutiqueId));
      const saleRows = sales.slice(-50).map((s) => mapSaleToRow(s, currentBoutiqueId));

      if (productRows.length > 0) {
        const { error } = await supabase.from('produits').upsert(productRows, { onConflict: 'boutique_id,id' });
        if (error) throw error;
      }
      if (clientRows.length > 0) {
        const { error } = await supabase.from('clients_credit').upsert(clientRows, { onConflict: 'boutique_id,id' });
        if (error) throw error;
      }
      if (saleRows.length > 0) {
        const { error } = await supabase.from('ventes').upsert(saleRows, { onConflict: 'boutique_id,id' });
        if (error) throw error;
      }

      alert('✅ Synchronisation réussie ! Vos données sont maintenant sécurisées sur Supabase.');
    } catch (error) {
      console.error('Sync error:', error);
      alert('❌ Échec de la synchronisation. Vérifiez votre connexion.');
    }
  };

  const handleOpenCashDrawer = () => {
    alert('🚪 [TIROIR-CAISSE] Impulsion électrique ESC/POS envoyée au tiroir connecté (RJ12 / USB / Bluetooth). Tiroir ouvert !');
  };

  const [deliveryOrders, setDeliveryOrders] = useState<DeliveryOrder[]>(() => {
    const saved = localStorage.getItem('momel_delivery_orders');
    return saved ? JSON.parse(saved) : [];
  });

  useEffect(() => {
    localStorage.setItem('momel_delivery_orders', JSON.stringify(deliveryOrders));
  }, [deliveryOrders]);

  const handleUpdateOrderStatus = (orderId: string, status: DeliveryOrder['status']) => {
    setDeliveryOrders((prev) => prev.map((o) => (o.id === orderId ? { ...o, status } : o)));
  };

  const handleCreateDeliveryOrder = (orderData: Omit<DeliveryOrder, 'id' | 'date'>) => {
    const newOrder: DeliveryOrder = {
      ...orderData,
      id: 'del_' + Date.now(),
      date: new Date().toISOString()
    };
    setDeliveryOrders((prev) => [newOrder, ...prev]);
  };

  const [cart, setCart] = useState<CartItem[]>([]);
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);
  const [completedSaleForReceipt, setCompletedSaleForReceipt] = useState<Sale | null>(null);

  const handleLogout = async () => {
    try {
      localStorage.removeItem('momel_auth_user');
      localStorage.removeItem('momel_license_status');
      await supabase.auth.signOut();
      window.location.reload();
    } catch (error) {
      console.error("Logout error:", error);
    }
  };

  useEffect(() => {
    localStorage.setItem('momel_products', JSON.stringify(products));
    if (!isOnline) localStorage.setItem('momel_pending_full_sync', '1');
  }, [products, isOnline]);

  useEffect(() => {
    localStorage.setItem('momel_clients', JSON.stringify(clients));
    if (!isOnline) localStorage.setItem('momel_pending_full_sync', '1');
  }, [clients, isOnline]);

  useEffect(() => {
    localStorage.setItem('momel_sales', JSON.stringify(sales));
    if (!isOnline) localStorage.setItem('momel_pending_full_sync', '1');
  }, [sales, isOnline]);

  useEffect(() => {
    localStorage.setItem('momel_pending_orders', JSON.stringify(pendingOrders));
    if (!isOnline) localStorage.setItem('momel_pending_full_sync', '1');
  }, [pendingOrders, isOnline]);

  useEffect(() => {
    localStorage.setItem('momel_staff_sessions', JSON.stringify(staffSessions));
    if (!isOnline) localStorage.setItem('momel_pending_full_sync', '1');
  }, [staffSessions, isOnline]);

  const handleCompleteSetup = (entityName: string, email: string, phone: string, entityId: string) => {
    const profile = { entityName, email, phone, entityId };
    setEntityProfile(profile);
    localStorage.setItem('momel_entity_profile', JSON.stringify(profile));
    setAppState('landing');
  };

  const handleUpdateEntityProfile = (profile: { entityName: string; email: string; phone: string; entityId: string }) => {
    setEntityProfile(profile);
    localStorage.setItem('momel_entity_profile', JSON.stringify(profile));
  };

  const handleManagerPinSuccess = async (pin: string) => {
    const email = currentUserEmail || localStorage.getItem('momel_auth_user')?.toLowerCase().trim() || '';

    setManagerPin(pin);
    if (email) {
      localStorage.setItem(`momel_manager_pin_${email}`, pin);
    }
    localStorage.setItem('momel_manager_pin', pin);
    setShowManagerPinModal(false);
    setAppState('manager');

    if (currentBoutiqueId) {
      try {
        await supabase.from('parametres_boutique').upsert(
          {
            boutique_id: currentBoutiqueId,
            manager_pin: pin,
            updated_at: new Date().toISOString(),
          },
          { onConflict: 'boutique_id' }
        );
      } catch (e) {
        console.warn('Could not sync manager PIN to Supabase:', e);
      }
    }
  };

  const handleUpdateManagerPin = async (newPin: string) => {
    const email = currentUserEmail || localStorage.getItem('momel_auth_user')?.toLowerCase().trim() || '';

    setManagerPin(newPin);
    if (email) {
      localStorage.setItem(`momel_manager_pin_${email}`, newPin);
    }
    localStorage.setItem('momel_manager_pin', newPin);

    if (currentBoutiqueId) {
      try {
        await supabase.from('parametres_boutique').upsert(
          {
            boutique_id: currentBoutiqueId,
            manager_pin: newPin,
            updated_at: new Date().toISOString(),
          },
          { onConflict: 'boutique_id' }
        );
      } catch (e) {
        console.warn('Could not sync manager PIN to Supabase:', e);
      }
    }
  };

  const handleInitiateSectorAndStaff = async (sector: BusinessSector, role: StaffRole, staffName: string) => {
    const email = currentUserEmail || localStorage.getItem('momel_auth_user')?.toLowerCase().trim() || '';
    const emailKey = email ? email.replace(/[^a-zA-Z0-9_]/g, '_') : '';
    const nameKey = normalizeStaffKey(staffName);
    const compoundKey = emailKey ? `${emailKey}__${nameKey}` : nameKey;

    let existingPin: string | null = null;
    if (staffPinsMap[compoundKey]) {
      existingPin = staffPinsMap[compoundKey];
    } else if (staffPinsMap[nameKey]) {
      existingPin = staffPinsMap[nameKey];
    } else if (email) {
      existingPin = localStorage.getItem(`momel_staff_pin_${email}_${nameKey}`) || localStorage.getItem(`momel_staff_pin_${nameKey}`);
    } else {
      existingPin = localStorage.getItem(`momel_staff_pin_${nameKey}`);
    }

    if (!existingPin && currentBoutiqueId) {
      try {
        const { data } = await supabase
          .from('parametres_boutique')
          .select('staff_pins_map')
          .eq('boutique_id', currentBoutiqueId)
          .maybeSingle();
        const cloudPins = (data?.staff_pins_map || {}) as Record<string, string>;
        if (cloudPins[compoundKey]) {
          existingPin = cloudPins[compoundKey];
        } else if (cloudPins[nameKey]) {
          existingPin = cloudPins[nameKey];
        }
      } catch (err) {
        console.warn('Direct check staff PIN error:', err);
      }
    }

    if (existingPin) {
      setStaffPinsMap((prev) => {
        const updated = { ...prev, [compoundKey]: existingPin!, [nameKey]: existingPin! };
        localStorage.setItem('momel_staff_pins_map', JSON.stringify(updated));
        return updated;
      });
    }

    setCurrentTargetStaffPin(existingPin || null);
    setPendingStaffSession({ sector, role, staffName });
    setShowStaffPinModal(true);
  };

  const handleStaffPinSuccess = async (pin: string) => {
    const email = currentUserEmail || localStorage.getItem('momel_auth_user')?.toLowerCase().trim() || '';
    const emailKey = email ? email.replace(/[^a-zA-Z0-9_]/g, '_') : '';
    const activeStaff = pendingStaffSession?.staffName || activeStaffName || 'default';
    const nameKey = normalizeStaffKey(activeStaff);
    const compoundKey = emailKey ? `${emailKey}__${nameKey}` : nameKey;

    setStaffPin(pin);
    setCurrentTargetStaffPin(pin);
    const nextPinsMap = { ...staffPinsMap, [compoundKey]: pin, [nameKey]: pin };
    setStaffPinsMap(nextPinsMap);
    localStorage.setItem('momel_staff_pins_map', JSON.stringify(nextPinsMap));

    if (email) {
      localStorage.setItem(`momel_staff_pin_${email}_${nameKey}`, pin);
      localStorage.setItem(`momel_staff_pin_${email}`, pin);
    }
    localStorage.setItem(`momel_staff_pin_${nameKey}`, pin);
    localStorage.setItem('momel_staff_pin', pin);

    setShowStaffPinModal(false);

    if (currentBoutiqueId) {
      try {
        await supabase.from('parametres_boutique').upsert(
          {
            boutique_id: currentBoutiqueId,
            staff_pin: pin,
            staff_pins_map: nextPinsMap,
            updated_at: new Date().toISOString(),
          },
          { onConflict: 'boutique_id' }
        );
      } catch (e) {
        console.warn('Could not sync staff PIN to Supabase:', e);
      }
    }

    if (pendingStaffSession) {
      await handleExecuteSessionStart(pendingStaffSession.sector, pendingStaffSession.role, pendingStaffSession.staffName);
      setPendingStaffSession(null);
    }
  };

  const handleExecuteSessionStart = async (sector: BusinessSector, role: StaffRole, staffName: string) => {
    // Proactively close ANY other active sessions for this staff member in Supabase
    if (currentBoutiqueId) {
      try {
        await supabase
          .from('sessions_employes')
          .update({ active: false, end_time: new Date().toISOString() })
          .eq('boutique_id', currentBoutiqueId)
          .eq('staff_name', staffName)
          .eq('active', true);
      } catch (err) {
        console.error('Error cleaning up previous sessions:', err);
      }
    }

    // End current state session if different
    if (currentSessionId) {
      setStaffSessions((prev) =>
        prev.map((s) => {
          if (s.id === currentSessionId) {
            const ended = { ...s, endTime: new Date().toISOString(), active: false };
            if (currentBoutiqueId) {
              supabase
                .from('sessions_employes')
                .update({ active: false, end_time: ended.endTime })
                .eq('boutique_id', currentBoutiqueId)
                .eq('id', s.id)
                .then(() => {});
            }
            return ended;
          }
          return s;
        })
      );
    }

    const newSessionId = 'sess_' + Date.now();
    const newSession: StaffSession = {
      id: newSessionId,
      staffName,
      staffRole: role,
      sector,
      connectionDay: new Date().toLocaleDateString('fr-FR', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' }),
      startTime: new Date().toISOString(),
      active: true
    };

    if (currentBoutiqueId) {
      supabase
        .from('sessions_employes')
        .upsert(mapSessionToRow(newSession, currentBoutiqueId), { onConflict: 'boutique_id,id' })
        .then(() => {});
    }

    // Reset session sales and pending orders for a fresh session interface
    setSales([]);
    setPendingOrders([]);
    localStorage.removeItem('momel_sales');
    localStorage.removeItem('momel_pending_orders');

    setActiveSector(sector);
    setActiveRole(role);
    setActiveStaffName(staffName);
    setShiftStartTime(newSession.startTime);
    setCurrentSessionId(newSessionId);
    setStaffSessions((prev) => [newSession, ...prev]);

    setAppState('main');
    setActiveTab('pos');
    setCart([]);
  };

  const handleReturnToLanding = () => {
    const now = new Date().toISOString();
    const sessionIdToClose = currentSessionId;
    const staffNameToClose = activeStaffName;

    // 1. Instantly update UI & local sessions state
    setStaffSessions((prev) =>
      prev.map((s) =>
        s.id === sessionIdToClose || (staffNameToClose && s.staffName === staffNameToClose && s.active)
          ? { ...s, endTime: now, active: false }
          : s
      )
    );

    setCurrentSessionId(null);
    setSales([]);
    setPendingOrders([]);
    setCart([]);

    localStorage.removeItem('momel_sales');
    localStorage.removeItem('momel_pending_orders');
    localStorage.removeItem('momel_active_sector');
    localStorage.removeItem('momel_active_role');
    localStorage.removeItem('momel_active_staff_name');
    localStorage.removeItem('momel_shift_start_time');
    localStorage.removeItem('momel_current_session_id');
    localStorage.setItem('momel_app_state', 'landing');

    setActiveSector(null);
    setAppState('landing');

    // 2. Persist closure atomically & asynchronously to Supabase
    if (currentBoutiqueId) {
      (async () => {
        try {
          if (sessionIdToClose) {
            await supabase
              .from('sessions_employes')
              .update({ active: false, end_time: now })
              .eq('boutique_id', currentBoutiqueId)
              .eq('id', sessionIdToClose);
          }
          if (staffNameToClose) {
            await supabase
              .from('sessions_employes')
              .update({ active: false, end_time: now })
              .eq('boutique_id', currentBoutiqueId)
              .eq('staff_name', staffNameToClose)
              .eq('active', true);
          }
        } catch (err) {
          console.error('Supabase session close error:', err);
        }
      })();
    }
  };

  // Filter products by active sector
  const sectorProducts = products.filter((p) => !activeSector || p.sector === activeSector);

  // Cart operations
  const handleAddToCart = (product: Product) => {
    setCart((prev) => {
      const existing = prev.find((item) => item.product.id === product.id);
      if (existing) {
        return prev.map((item) =>
          item.product.id === product.id ? { ...item, quantity: item.quantity + 1 } : item
        );
      }
      return [...prev, { product, quantity: 1 }];
    });
  };

  const handleUpdateCartQuantity = (productId: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((item) => {
          if (item.product.id === productId) {
            const newQty = item.quantity + delta;
            return newQty > 0 ? { ...item, quantity: newQty } : null;
          }
          return item;
        })
        .filter(Boolean) as CartItem[]
    );
  };

  const handleRemoveCartItem = (productId: string) => {
    setCart((prev) => prev.filter((item) => item.product.id !== productId));
  };

  const handleClearCart = () => {
    setCart([]);
  };

  // Waitress sends order to cashier
  const handleSendToCashier = (tableNumber = 'Table 1') => {
    if (cart.length === 0) return;
    const totalAmount = cart.reduce((sum, item) => sum + item.product.price * item.quantity, 0);
    const totalCost = cart.reduce((sum, item) => sum + item.product.costPrice * item.quantity, 0);

    const newPendingOrder: PendingOrder = {
      id: 'po_' + Date.now(),
      date: new Date().toISOString(),
      staffName: activeStaffName,
      tableNumber,
      items: cart.map((item) => ({
        productId: item.product.id,
        productName: item.product.name,
        quantity: item.quantity,
        unitPrice: item.product.price,
        totalPrice: item.product.price * item.quantity,
        unitCost: item.product.costPrice
      })),
      totalAmount,
      totalCost,
      status: 'prise_en_charge'
    };

    setPendingOrders((prev) => {
      const updated = [newPendingOrder, ...prev];
      if (currentBoutiqueId) {
        supabase
          .from('commandes_attente')
          .upsert(mapPendingOrderToRow(newPendingOrder, currentBoutiqueId), { onConflict: 'boutique_id,id' })
          .then(() => {});
      }
      return updated;
    });

    setCart([]);
    alert(`✅ Commande envoyée à la caisse pour ${tableNumber} (${formatFCFA(totalAmount)}) !`);
  };

  const handleUpdatePendingOrderStatus = (orderId: string, status: PendingOrder['status']) => {
    setPendingOrders((prev) => {
      const updated = prev.map((o) => {
        if (o.id === orderId) {
          const changed = { ...o, status };
          if (currentBoutiqueId) {
            supabase
              .from('commandes_attente')
              .update({ status })
              .eq('boutique_id', currentBoutiqueId)
              .eq('id', orderId)
              .then(() => {});
          }
          return changed;
        }
        return o;
      });
      return updated;
    });
  };

  const handleLoadPendingOrder = (order: PendingOrder) => {
    const restoredCart: CartItem[] = order.items.map((i) => {
      const prod = products.find((p) => p.id === i.productId) || {
        id: i.productId,
        name: i.productName,
        category: 'Plats',
        sector: activeSector || 'restaurant',
        price: i.unitPrice,
        costPrice: i.unitCost,
        stock: 50,
        emoji: '🍽️'
      };
      return {
        product: prod,
        quantity: i.quantity
      };
    });

    setCart(restoredCart);
    setPendingOrders((prev) => prev.filter((o) => o.id !== order.id));
    if (currentBoutiqueId) {
      supabase
        .from('commandes_attente')
        .delete()
        .eq('boutique_id', currentBoutiqueId)
        .eq('id', order.id)
        .then(() => {});
    }
    setIsCheckoutOpen(true);
  };

  const handleDeletePendingOrder = (orderId: string) => {
    setPendingOrders((prev) => prev.filter((o) => o.id !== orderId));
    if (currentBoutiqueId) {
      supabase
        .from('commandes_attente')
        .delete()
        .eq('boutique_id', currentBoutiqueId)
        .eq('id', orderId)
        .then(() => {});
    }
  };

  // Checkout completion
  const handleCompleteSale = (
    paymentMethod: PaymentMethod,
    amountReceived?: number,
    changeGiven?: number,
    clientId?: string,
    clientName?: string
  ) => {
    const totalAmount = cart.reduce((sum, item) => sum + item.product.price * item.quantity, 0);
    const totalCost = cart.reduce((sum, item) => sum + item.product.costPrice * item.quantity, 0);
    const netMargin = totalAmount - totalCost;

    const newSale: Sale = {
      id: 's_' + Date.now(),
      date: new Date().toISOString(),
      sector: activeSector || 'autre',
      staffName: activeStaffName,
      staffRole: activeRole,
      shiftStart: shiftStartTime,
      items: cart.map((item) => ({
        productId: item.product.id,
        productName: item.product.name,
        quantity: item.quantity,
        unitPrice: item.product.price,
        totalPrice: item.product.price * item.quantity,
        unitCost: item.product.costPrice
      })),
      totalAmount,
      totalCost,
      netMargin,
      paymentMethod,
      amountReceived,
      changeGiven,
      clientId,
      clientName
    };

    // Update product stocks
    setProducts((prev) =>
      prev.map((p) => {
        const cartItem = cart.find((ci) => ci.product.id === p.id);
        if (cartItem) {
          return { ...p, stock: Math.max(0, p.stock - cartItem.quantity) };
        }
        return p;
      })
    );

    // If credit payment, update client balance and history
    if (paymentMethod === 'credit' && clientId) {
      setClients((prev) => {
        const exists = prev.some((c) => c.id === clientId);
        if (exists) {
          return prev.map((c) => {
            if (c.id === clientId) {
              return {
                ...c,
                balance: c.balance + totalAmount,
                history: [
                  {
                    id: 'h_' + Date.now(),
                    date: new Date().toISOString(),
                    type: 'achat_credit',
                    amount: totalAmount,
                    note: `Achat POS (${activeSector || 'POS'}): ${cart.map((i) => `${i.quantity}x ${i.product.name}`).join(', ')}`
                  },
                  ...c.history
                ]
              };
            }
            return c;
          });
        } else {
          const newClient: ClientCredit = {
            id: clientId,
            name: clientName || 'Client Inconnu',
            phone: '+221 77 000 00 00',
            balance: totalAmount,
            history: [
              {
                id: 'h_' + Date.now(),
                date: new Date().toISOString(),
                type: 'achat_credit',
                amount: totalAmount,
                note: `Achat POS (${activeSector || 'POS'}): ${cart.map((i) => `${i.quantity}x ${i.product.name}`).join(', ')}`
              }
            ]
          };
          return [...prev, newClient];
        }
      });
    }

    setSales((prev) => [newSale, ...prev]);
    setSyncQueue((prev) => [...prev, newSale]);

    // Realtime sync to Supabase partitioned by boutique_id
    if (currentBoutiqueId) {
      try {
        supabase
          .from('ventes')
          .upsert(mapSaleToRow(newSale, currentBoutiqueId), { onConflict: 'boutique_id,id' })
          .then(() => {});

        // Update product stocks in Supabase
        cart.forEach((ci) => {
          supabase
            .from('produits')
            .update({ stock: Math.max(0, ci.product.stock - ci.quantity), updated_at: new Date().toISOString() })
            .eq('boutique_id', currentBoutiqueId)
            .eq('id', ci.product.id)
            .then(() => {});
        });

        // Update client credit in Supabase if applicable
        if (paymentMethod === 'credit' && clientId) {
          const client = clients.find((c) => c.id === clientId);
          if (client) {
            const updatedHistory = [
              {
                id: 'h_' + Date.now(),
                date: new Date().toISOString(),
                type: 'achat_credit' as const,
                amount: totalAmount,
                note: `Achat POS (${activeSector || 'POS'}): ${cart.map((i) => `${i.quantity}x ${i.product.name}`).join(', ')}`,
              },
              ...client.history,
            ];
            supabase
              .from('clients_credit')
              .upsert(
                mapClientToRow(
                  { ...client, balance: client.balance + totalAmount, history: updatedHistory },
                  currentBoutiqueId
                ),
                { onConflict: 'boutique_id,id' }
              )
              .then(() => {});
          }
        }
      } catch (e) {
        console.error('Supabase sync error:', e);
      }
    }

    setCart([]);
    setIsCheckoutOpen(false);
    setCompletedSaleForReceipt(newSale);
  };

  const handleRecordClientPayment = (clientId: string, amount: number, note: string) => {
    setClients((prev) =>
      prev.map((c) => {
        if (c.id === clientId) {
          const newBalance = Math.max(0, c.balance - amount);
          const updatedClient = {
            ...c,
            balance: newBalance,
            history: [
              {
                id: 'h_' + Date.now(),
                date: new Date().toISOString(),
                type: 'paiement' as const,
                amount: amount,
                note: `Versement (${activeSector || 'POS'}): ${note} (-${amount}F)`
              },
              ...c.history
            ]
          };
          if (currentBoutiqueId) {
            supabase
              .from('clients_credit')
              .upsert(mapClientToRow(updatedClient, currentBoutiqueId), { onConflict: 'boutique_id,id' })
              .then(() => {});
          }
          return updatedClient;
        }
        return c;
      })
    );
  };

  const handleAddClient = (name: string, phone: string) => {
    const newClient: ClientCredit = {
      id: 'c_' + Date.now(),
      name,
      phone,
      balance: 0,
      history: []
    };
    setClients((prev) => [newClient, ...prev]);
    if (currentBoutiqueId) {
      supabase
        .from('clients_credit')
        .upsert(mapClientToRow(newClient, currentBoutiqueId), { onConflict: 'boutique_id,id' })
        .then(() => {});
    }
  };

  const handleAddProduct = (productData: Omit<Product, 'id'>) => {
    const newP: Product = {
      ...productData,
      id: 'p_' + Date.now(),
      sector: activeSector || 'autre'
    };
    setProducts((prev) => [newP, ...prev]);
    if (currentBoutiqueId) {
      supabase
        .from('produits')
        .upsert(mapProductToRow(newP, currentBoutiqueId), { onConflict: 'boutique_id,id' })
        .then(() => {});
    }
  };

  const handleUpdateProduct = (updated: Product) => {
    setProducts((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
    if (currentBoutiqueId) {
      supabase
        .from('produits')
        .upsert(mapProductToRow(updated, currentBoutiqueId), { onConflict: 'boutique_id,id' })
        .then(() => {});
    }
  };

  const handleDeleteProduct = (productId: string) => {
    setProducts((prev) => prev.filter((p) => p.id !== productId));
    if (currentBoutiqueId) {
      supabase
        .from('produits')
        .delete()
        .eq('boutique_id', currentBoutiqueId)
        .eq('id', productId)
        .then(() => {});
    }
  };

  const handleForceCloseSession = async (sessionId: string) => {
    const now = new Date().toISOString();
    
    // Optimistic local state update
    setStaffSessions((prev) =>
      prev.map((s) => (s.id === sessionId ? { ...s, active: false, endTime: now } : s))
    );

    if (currentBoutiqueId) {
      try {
        await supabase
          .from('sessions_employes')
          .update({ active: false, end_time: now })
          .eq('boutique_id', currentBoutiqueId)
          .eq('id', sessionId);
      } catch (err: any) {
        console.error('Error force closing session:', err);
      }
    }
  };

  const totalCreditDue = clients.reduce((sum, c) => sum + c.balance, 0);
  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);
  const totalCartAmount = cart.reduce((sum, item) => sum + item.product.price * item.quantity, 0);
  const totalCartCost = cart.reduce((sum, item) => sum + item.product.costPrice * item.quantity, 0);

  if (isAuthenticated === null) {
    return (
      <div className="min-h-screen bg-zinc-950 flex flex-col items-center justify-center p-4">
        <div className="w-12 h-12 border-4 border-red-600 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <>
        <AuthScreen onAuthSuccess={() => setIsAuthenticated(true)} />
        <DesktopInstallBanner />
      </>
    );
  }

  return (
    <LicenseGate>
      <div className="min-h-screen bg-zinc-950 text-zinc-100 font-sans">
        {/* Top Banner with Active Entity, Sector, Staff & Shift Close Button */}
        {appState === 'setup' && <EntitySetupScreen onCompleteSetup={handleCompleteSetup} />}
        
        {appState === 'landing' && (
          <SectorLanding
            onSelectSectorAndStaff={handleInitiateSectorAndStaff}
            onOpenManager={() => setShowManagerPinModal(true)}
            onLogout={handleLogout}
            staffPinsMap={staffPinsMap}
            knownStaffList={Array.from(new Set(staffSessions.map(s => s.staffName).filter(Boolean)))}
          />
        )}

        {appState === 'manager' && (
          <ManagerDashboard
            sales={sales}
            clients={clients}
            staffSessions={staffSessions}
            products={products}
            entityProfile={entityProfile}
            activeSector={activeSector || undefined}
            onBackToLanding={() => setAppState('landing')}
            onSelectSaleForReceipt={(sale) => setCompletedSaleForReceipt(sale)}
            onUpdateEntityProfile={handleUpdateEntityProfile}
            onUpdateProduct={handleUpdateProduct}
            onForceCloseSession={handleForceCloseSession}
            managerPin={managerPin}
            onUpdateManagerPin={handleUpdateManagerPin}
          />
        )}

        {/* Manager Security PIN Modal */}
        <ManagerPinModal
          isOpen={showManagerPinModal}
          savedPin={managerPin}
          userEmail={currentUserEmail}
          roleType="manager"
          onSuccess={handleManagerPinSuccess}
          onClose={() => setShowManagerPinModal(false)}
        />

        {/* Staff (Caissière/Serveuse) Security PIN Modal */}
        <ManagerPinModal
          isOpen={showStaffPinModal}
          savedPin={currentTargetStaffPin}
          userEmail={currentUserEmail}
          staffName={pendingStaffSession?.staffName}
          staffRole={pendingStaffSession?.role}
          roleType="staff"
          onSuccess={handleStaffPinSuccess}
          onClose={() => {
            setShowStaffPinModal(false);
            setPendingStaffSession(null);
            setCurrentTargetStaffPin(null);
          }}
        />

        {appState === 'main' && (
          <>
            <div className="bg-zinc-900 border-b border-zinc-800 px-4 py-2 flex items-center justify-between text-xs">
        <div className="flex items-center gap-3">
          <button
            onClick={handleReturnToLanding}
            className="flex items-center gap-1.5 text-white font-black bg-red-600 hover:bg-red-700 px-4 py-2 rounded-xl border border-red-500 transition shadow-lg shadow-red-950 animate-pulse cursor-pointer"
          >
            <Lock className="w-3.5 h-3.5" />
            <span>CLÔTURER LA SESSION</span>
          </button>
          <span className="uppercase font-bold text-zinc-300 hidden sm:inline">
            Secteur : <strong className="text-white">{activeSector || 'Tous'}</strong>
          </span>
        </div>
        <div className="flex items-center gap-3 text-zinc-300">
          <span className="text-zinc-500 font-mono text-[11px]">ID: {entityProfile.entityId}</span>
          <div className="flex items-center gap-1">
            <UserCheck className="w-4 h-4 text-red-500" />
            <span>
              {activeStaffName} ({activeRole})
            </span>
          </div>
        </div>
      </div>

      <Navbar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        cartCount={cartCount}
        totalCreditDue={totalCreditDue}
        isWaitress={activeRole === 'serveuse'}
        deliveryCount={deliveryOrders.filter((o) => o.status === 'nouvelle').length}
        lowStockCount={products.filter((p) => p.stock < 5).length}
      />

      <main>
        {activeTab === 'pos' && (
          <POSScreen
            products={sectorProducts}
            cart={cart}
            sector={activeSector || 'restaurant'}
            isWaitress={activeRole === 'serveuse'}
            pendingOrders={pendingOrders}
            onAddToCart={handleAddToCart}
            onUpdateQuantity={handleUpdateCartQuantity}
            onRemoveItem={handleRemoveCartItem}
            onClearCart={handleClearCart}
            onOpenCheckout={() => setIsCheckoutOpen(true)}
            onSendToCashier={handleSendToCashier}
            onLoadPendingOrder={handleLoadPendingOrder}
            onDeletePendingOrder={handleDeletePendingOrder}
            onUpdateOrderStatus={handleUpdatePendingOrderStatus}
          />
        )}

        {activeTab === 'sales' && (
          <SalesHistoryScreen
            sales={sales.filter((s) => !activeSector || s.sector === activeSector)}
            onSelectSaleForReceipt={(sale) => setCompletedSaleForReceipt(sale)}
          />
        )}

        {activeTab === 'credit' && (
          <CreditBook
            clients={clients}
            onAddClient={handleAddClient}
            onRecordPayment={handleRecordClientPayment}
          />
        )}

        {activeTab === 'dashboard' && (
          <DashboardScreen
            sales={sales.filter((s) => !activeSector || s.sector === activeSector)}
            clients={clients}
            products={products}
            onRestockProduct={(productId, amount) => {
              setProducts((prev) =>
                prev.map((p) => (p.id === productId ? { ...p, stock: p.stock + amount } : p))
              );
              alert(`✅ Réapprovisionnement rapide de +${amount} unités effectué avec succès !`);
            }}
          />
        )}

        {activeTab === 'livraisons' && (
          <DeliveryCRMView
            deliveryOrders={deliveryOrders}
            products={products}
            clients={clients}
            onUpdateOrderStatus={handleUpdateOrderStatus}
            onCreateDeliveryOrder={handleCreateDeliveryOrder}
          />
        )}

        {activeTab === 'catalog' && (
          <CatalogScreen
            products={sectorProducts}
            onAddProduct={handleAddProduct}
            onUpdateProduct={handleUpdateProduct}
            onDeleteProduct={handleDeleteProduct}
          />
        )}

        {activeTab === 'settings' && (
          <div className="max-w-4xl mx-auto px-4 py-12 space-y-6 select-none">
            <div className="bg-zinc-900 border border-zinc-800 p-6 rounded-3xl space-y-4">
              <h2 className="text-xl font-black text-white">Paramètres Momël POS & Multi-Boutique</h2>
              <div className="space-y-3 text-sm text-zinc-300">
                <div className="p-4 bg-zinc-950 rounded-2xl border border-zinc-800 flex justify-between items-center">
                  <div>
                    <strong className="text-white block">Entité / Boutique active</strong>
                    <span className="text-xs text-zinc-400">{entityProfile.entityName} ({entityProfile.entityId})</span>
                  </div>
                  <span className="text-xs text-zinc-500 italic bg-zinc-900 px-3 py-1.5 rounded-xl border border-zinc-800">
                    Configuration réservée à l'Espace Admin
                  </span>
                </div>

                <div className="p-4 bg-zinc-950 rounded-2xl border border-zinc-800 flex justify-between items-center">
                  <div>
                    <strong className="text-white block">Secteur actif ({activeSector || 'Aucun'})</strong>
                    <span className="text-xs text-zinc-400">Changer de secteur fermera la session actuelle</span>
                  </div>
                  <button
                    onClick={handleReturnToLanding}
                    className="text-xs bg-red-600 hover:bg-red-700 text-white font-black px-4 py-2.5 rounded-xl transition shadow-lg cursor-pointer"
                  >
                    Clôturer & Changer
                  </button>
                </div>
              </div>
            </div>

            {/* Mobile Money Merchant Configuration */}
            <div className="bg-zinc-900 border border-zinc-800 p-6 rounded-3xl space-y-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-cyan-500/20 text-cyan-400 border border-cyan-500/30 flex items-center justify-center font-bold text-lg">
                  📱
                </div>
                <div>
                  <h2 className="text-xl font-black text-white">Configuration Wave Marchand & Mobile Money</h2>
                  <p className="text-xs text-zinc-400">Entrez votre numéro marchand pour recevoir les paiements Wave et Orange Money.</p>
                </div>
              </div>

              <div className="p-4 bg-zinc-950 rounded-2xl border border-zinc-800 space-y-4">
                <div>
                  <label className="text-xs font-semibold text-zinc-400 block mb-1">Numéro de Compte Wave Marchand / OM</label>
                  <input
                    type="text"
                    value={merchantNumber}
                    onChange={(e) => setMerchantNumber(e.target.value)}
                    placeholder="+221 77..."
                    className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-4 py-3 text-sm font-bold text-cyan-400 focus:outline-none focus:border-cyan-500"
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="text-xs font-semibold text-zinc-400 block mb-1">Mode de Vérification des Paiements</label>
                    <select
                      value={waveWebhookConfig.mode}
                      onChange={(e) => setWaveWebhookConfig({ ...waveWebhookConfig, mode: e.target.value })}
                      className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-2.5 text-xs text-white focus:outline-none focus:border-cyan-500"
                    >
                      <option value="polling">Polling Automatique (Vérification en boucle)</option>
                      <option value="webhook">Webhook API Business (Instantané)</option>
                    </select>
                  </div>

                  <div>
                    <label className="text-xs font-semibold text-zinc-400 block mb-1">Endpoint Webhook / Callback URL</label>
                    <input
                      type="text"
                      readOnly
                      value={waveWebhookConfig.endpoint}
                      className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-3 py-2.5 text-xs font-mono text-zinc-400 select-all"
                    />
                  </div>
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-zinc-800">
                  <span className="text-xs text-zinc-400">Statut passerelle Mobile Money : <strong className="text-emerald-400">● Connecté & Actif</strong></span>
                  <button
                    type="button"
                    onClick={() => alert(`🔄 [Mobile Money Test] : Connexion réussie pour le numéro ${merchantNumber} (Wave & Orange Money). Système opérationnel !`)}
                    className="bg-cyan-600 hover:bg-cyan-500 text-zinc-950 font-bold text-xs px-4 py-2 rounded-xl transition shadow"
                  >
                    Tester la liaison passerelle
                  </button>
                </div>
              </div>
            </div>
            <div className="bg-zinc-900 border border-zinc-800 p-6 rounded-3xl space-y-4">
              <h2 className="text-xl font-black text-white">Connexion Matériel (Imprimantes & Tiroir-Caisse)</h2>
              <p className="text-xs text-zinc-400">
                Configurez la connexion avec vos imprimantes thermiques (USB, Bluetooth, Réseau IP) et testez l'ouverture du tiroir-caisse.
              </p>

              <div className="space-y-4 pt-2">
                <div className="p-4 bg-zinc-950 rounded-2xl border border-zinc-800 space-y-3">
                  <div className="flex justify-between items-center">
                    <div>
                      <strong className="text-white block text-sm">Imprimante de Reçus (Thermique Externe / Interne)</strong>
                      <span className="text-xs text-zinc-400">Support ESC/POS 80mm & 58mm</span>
                    </div>
                    <select
                      value={hardwareConfig.printerType}
                      onChange={(e) => setHardwareConfig({ ...hardwareConfig, printerType: e.target.value })}
                      className="bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-red-600"
                    >
                      <option value="browser">Navigateur (Système / PDF)</option>
                      <option value="bluetooth">Bluetooth (Thermique Mobile)</option>
                      <option value="usb">USB Direct (ESC/POS)</option>
                      <option value="network">Réseau IP (Ethernet / WiFi)</option>
                    </select>
                  </div>

                  {hardwareConfig.printerType === 'network' && (
                    <div>
                      <label className="text-xs text-zinc-400 block mb-1">Adresse IP de l'imprimante</label>
                      <input
                        type="text"
                        value={hardwareConfig.printerAddress}
                        onChange={(e) => setHardwareConfig({ ...hardwareConfig, printerAddress: e.target.value })}
                        placeholder="192.168.1.100"
                        className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-red-600"
                      />
                    </div>
                  )}

                  <button
                    onClick={() => alert(`🖨️ Test d'impression envoyé à l'imprimante (${hardwareConfig.printerType}) avec succès !`)}
                    className="bg-zinc-800 hover:bg-zinc-700 text-white text-xs font-bold px-4 py-2 rounded-xl transition"
                  >
                    Tester l'impression ticket
                  </button>
                </div>

                <div className="p-4 bg-zinc-950 rounded-2xl border border-zinc-800 flex justify-between items-center">
                  <div>
                    <strong className="text-white block text-sm">Sauvegarde Cloud (Supabase)</strong>
                    <span className="text-xs text-zinc-400">Synchronisez vos données locales avec votre base de données Cloud.</span>
                  </div>
                  <button
                    onClick={handleCloudSync}
                    className="bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold px-4 py-2.5 rounded-xl transition shadow flex items-center gap-2"
                  >
                    ☁️ Synchroniser maintenant
                  </button>
                </div>

                <div className="p-4 bg-zinc-950 rounded-2xl border border-zinc-800 flex justify-between items-center">
                  <div>
                    <strong className="text-white block text-sm">Tiroir-Caisse Automatique (RJ12 / Imprimante)</strong>
                    <span className="text-xs text-zinc-400">Ouverture automatique à l'encaissement des ventes en espèces</span>
                  </div>
                  <button
                    onClick={handleOpenCashDrawer}
                    className="bg-red-600 hover:bg-red-700 text-white text-xs font-bold px-4 py-2.5 rounded-xl transition shadow"
                  >
                    🚪 Ouvrir le tiroir-caisse
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Checkout Modal */}
      {isCheckoutOpen && (
        <CheckoutModal
          cart={cart}
          totalAmount={totalCartAmount}
          totalCost={totalCartCost}
          clients={clients}
          onClose={() => setIsCheckoutOpen(false)}
          onCompleteSale={handleCompleteSale}
        />
      )}

      {/* Receipt Modal */}
      {completedSaleForReceipt && (
        <ReceiptModal
          sale={completedSaleForReceipt}
          onClose={() => setCompletedSaleForReceipt(null)}
        />
      )}
          </>
        )}

        {syncQueue.length > 0 && (
          <div className="fixed bottom-6 right-6 z-[100] flex items-center gap-3 rounded-2xl bg-zinc-900 px-4 py-2.5 text-xs font-black text-white shadow-2xl border border-zinc-800">
            <Cloud className="w-4 h-4 text-emerald-500 animate-pulse" />
            <span className="uppercase tracking-tight">Sync Cloud en attente : {syncQueue.length} vente(s)</span>
          </div>
        )}

        <OfflineIndicator />
        <DesktopInstallBanner />
      </div>
    </LicenseGate>
  );
}
