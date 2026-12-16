-- ============================================================================
-- Momël POS — Schéma PostgreSQL & Politiques RLS pour Supabase Auto-Hébergé
-- Compatible avec :
--   - Site vitrine (momel-pos-site)
--   - Application caisse PWA (app.momelpos.com)
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- ----------------------------------------------------------------------------
-- 1. Fonction utilitaire Admin
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.is_momel_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT coalesce(
    (auth.jwt() -> 'app_metadata' ->> 'role') = 'super_admin'
    OR auth.uid() = '2d44778c-0d4f-47c3-966b-1d19b236b117'::uuid
    OR (auth.jwt() ->> 'email') = 'deeloc2045@gmail.com',
    false
  );
$$;

-- ----------------------------------------------------------------------------
-- 2. Table `boutiques` (liée 1:1 à auth.users.id)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.boutiques (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email text,
  telephone text DEFAULT '',
  nom_boutique text NOT NULL DEFAULT 'Ma Boutique Momël',
  secteur_activite text NOT NULL DEFAULT 'boutique',
  role text NOT NULL DEFAULT 'commercant',
  statut_licence text NOT NULL DEFAULT 'essai',
  plan_type text NOT NULL DEFAULT 'essai',
  plan_name text DEFAULT 'Licence Découverte',
  max_terminaux integer NOT NULL DEFAULT 1,
  date_expiration timestamptz NOT NULL DEFAULT (now() + interval '14 days'),
  active boolean NOT NULL DEFAULT true,
  last_payment_method text,
  last_payment_ref text,
  last_payment_date timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_boutiques_email ON public.boutiques(email);

-- Trigger automatique lors de l'inscription dans Supabase Auth :
-- Crée la ligne dans `boutiques` avec statut_licence = 'essai' et date_expiration = now() + 14 jours
CREATE OR REPLACE FUNCTION public.handle_new_user_boutique()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_plan text := coalesce(new.raw_user_meta_data ->> 'plan_type', 'essai');
  v_statut text := CASE WHEN v_plan = 'essai' THEN 'essai' ELSE 'en_attente_paiement' END;
  v_active boolean := (v_plan = 'essai');
  v_terminals integer := CASE
    WHEN v_plan = 'mensuel' THEN 3
    WHEN v_plan = 'annuel' THEN 6
    WHEN v_plan = 'vie' THEN 15
    ELSE 1
  END;
BEGIN
  INSERT INTO public.boutiques (
    id,
    email,
    telephone,
    nom_boutique,
    secteur_activite,
    role,
    statut_licence,
    plan_type,
    plan_name,
    max_terminaux,
    date_expiration,
    active
  )
  VALUES (
    new.id,
    coalesce(new.email, ''),
    coalesce(new.raw_user_meta_data ->> 'telephone', new.phone, ''),
    coalesce(new.raw_user_meta_data ->> 'nom_boutique', 'Ma Boutique Momël'),
    coalesce(new.raw_user_meta_data ->> 'secteur_activite', 'boutique'),
    'commercant',
    v_statut,
    v_plan,
    CASE WHEN v_plan = 'essai' THEN 'Licence Découverte' ELSE upper(v_plan) END,
    v_terminals,
    now() + interval '14 days',
    v_active
  )
  ON CONFLICT (id) DO NOTHING;

  RETURN new;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created_boutique ON auth.users;
CREATE TRIGGER on_auth_user_created_boutique
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user_boutique();

-- ----------------------------------------------------------------------------
-- 3. Table `categories` (cloisonnée par boutique_id et secteur)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  boutique_id uuid NOT NULL REFERENCES public.boutiques(id) ON DELETE CASCADE DEFAULT auth.uid(),
  sector text NOT NULL DEFAULT 'boutique',
  name text NOT NULL,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (boutique_id, sector, name)
);

CREATE INDEX IF NOT EXISTS idx_categories_boutique_sector ON public.categories(boutique_id, sector);

-- ----------------------------------------------------------------------------
-- 4. Table `produits` (cloisonnée par boutique_id)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.produits (
  id text NOT NULL,
  boutique_id uuid NOT NULL REFERENCES public.boutiques(id) ON DELETE CASCADE DEFAULT auth.uid(),
  name text NOT NULL,
  category text NOT NULL,
  sector text NOT NULL DEFAULT 'boutique',
  price numeric(12,2) NOT NULL DEFAULT 0,
  cost_price numeric(12,2) NOT NULL DEFAULT 0,
  stock integer NOT NULL DEFAULT 0,
  emoji text DEFAULT '📦',
  image text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (boutique_id, id)
);

CREATE INDEX IF NOT EXISTS idx_produits_boutique ON public.produits(boutique_id);
CREATE INDEX IF NOT EXISTS idx_produits_boutique_sector ON public.produits(boutique_id, sector);

-- ----------------------------------------------------------------------------
-- 5. Table `clients_credit` (cloisonnée par boutique_id)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.clients_credit (
  id text NOT NULL,
  boutique_id uuid NOT NULL REFERENCES public.boutiques(id) ON DELETE CASCADE DEFAULT auth.uid(),
  name text NOT NULL,
  phone text NOT NULL DEFAULT '',
  balance numeric(12,2) NOT NULL DEFAULT 0,
  history jsonb NOT NULL DEFAULT '[]'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (boutique_id, id)
);

CREATE INDEX IF NOT EXISTS idx_clients_credit_boutique ON public.clients_credit(boutique_id);

-- ----------------------------------------------------------------------------
-- 6. Table `ventes` (cloisonnée par boutique_id)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.ventes (
  id text NOT NULL,
  boutique_id uuid NOT NULL REFERENCES public.boutiques(id) ON DELETE CASCADE DEFAULT auth.uid(),
  date timestamptz NOT NULL DEFAULT now(),
  sector text NOT NULL,
  staff_name text NOT NULL DEFAULT '',
  staff_role text NOT NULL DEFAULT 'caissiere',
  shift_start timestamptz,
  shift_end timestamptz,
  items jsonb NOT NULL DEFAULT '[]'::jsonb,
  total_amount numeric(12,2) NOT NULL DEFAULT 0,
  total_cost numeric(12,2) NOT NULL DEFAULT 0,
  net_margin numeric(12,2) NOT NULL DEFAULT 0,
  payment_method text NOT NULL DEFAULT 'especes',
  amount_received numeric(12,2),
  change_given numeric(12,2),
  client_id text,
  client_name text,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (boutique_id, id)
);

CREATE INDEX IF NOT EXISTS idx_ventes_boutique_date ON public.ventes(boutique_id, date DESC);

-- ----------------------------------------------------------------------------
-- 7. Tables opérationnelles caisse : `commandes_attente`, `sessions_employes`, `parametres_boutique`
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.commandes_attente (
  id text NOT NULL,
  boutique_id uuid NOT NULL REFERENCES public.boutiques(id) ON DELETE CASCADE DEFAULT auth.uid(),
  date timestamptz NOT NULL DEFAULT now(),
  staff_name text NOT NULL,
  table_number text,
  items jsonb NOT NULL DEFAULT '[]'::jsonb,
  total_amount numeric(12,2) NOT NULL DEFAULT 0,
  total_cost numeric(12,2) NOT NULL DEFAULT 0,
  status text NOT NULL DEFAULT 'en_attente',
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (boutique_id, id)
);

CREATE INDEX IF NOT EXISTS idx_commandes_attente_boutique ON public.commandes_attente(boutique_id, date DESC);

CREATE TABLE IF NOT EXISTS public.sessions_employes (
  id text NOT NULL,
  boutique_id uuid NOT NULL REFERENCES public.boutiques(id) ON DELETE CASCADE DEFAULT auth.uid(),
  staff_name text NOT NULL,
  staff_role text NOT NULL,
  sector text NOT NULL,
  connection_day text NOT NULL,
  start_time timestamptz NOT NULL DEFAULT now(),
  end_time timestamptz,
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (boutique_id, id)
);

CREATE INDEX IF NOT EXISTS idx_sessions_employes_boutique ON public.sessions_employes(boutique_id, start_time DESC);

CREATE TABLE IF NOT EXISTS public.parametres_boutique (
  boutique_id uuid PRIMARY KEY REFERENCES public.boutiques(id) ON DELETE CASCADE DEFAULT auth.uid(),
  manager_pin text,
  staff_pin text,
  staff_pins_map jsonb NOT NULL DEFAULT '{}'::jsonb,
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- ----------------------------------------------------------------------------
-- 8. Table `paiements` (Site vitrine : Option A & PayTech SN)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.paiements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  boutique_id uuid REFERENCES public.boutiques(id) ON DELETE SET NULL DEFAULT auth.uid(),
  boutique_nom text,
  email text,
  telephone text,
  plan text NOT NULL,
  plan_name text,
  montant numeric(12,2) NOT NULL DEFAULT 0,
  methode text NOT NULL,
  operateur text,
  reference text,
  statut text NOT NULL DEFAULT 'en_attente',
  destinataire text,
  validated_at timestamptz,
  validated_by text,
  rejected_at timestamptz,
  rejected_by text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_paiements_boutique ON public.paiements(boutique_id, created_at DESC);

-- ----------------------------------------------------------------------------
-- 9. Row Level Security (RLS)
-- ----------------------------------------------------------------------------
ALTER TABLE public.boutiques ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.produits ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.clients_credit ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ventes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.commandes_attente ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sessions_employes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.parametres_boutique ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.paiements ENABLE ROW LEVEL SECURITY;

-- Boutiques
DROP POLICY IF EXISTS "boutiques_select_own_or_admin" ON public.boutiques;
CREATE POLICY "boutiques_select_own_or_admin" ON public.boutiques
  FOR SELECT USING (id = auth.uid() OR public.is_momel_admin());

DROP POLICY IF EXISTS "boutiques_insert_own_or_admin" ON public.boutiques;
CREATE POLICY "boutiques_insert_own_or_admin" ON public.boutiques
  FOR INSERT WITH CHECK (id = auth.uid() OR public.is_momel_admin());

DROP POLICY IF EXISTS "boutiques_update_own_or_admin" ON public.boutiques;
CREATE POLICY "boutiques_update_own_or_admin" ON public.boutiques
  FOR UPDATE USING (id = auth.uid() OR public.is_momel_admin())
  WITH CHECK (id = auth.uid() OR public.is_momel_admin());

-- Empêcher l'auto-élévation de rôle ou auto-activation de licence côté client
CREATE OR REPLACE FUNCTION public.protect_boutique_sensitive_columns()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT public.is_momel_admin() THEN
    IF TG_OP = 'INSERT' THEN
      NEW.role := 'commercant';
      NEW.statut_licence := CASE WHEN NEW.plan_type = 'essai' THEN 'essai' ELSE 'en_attente_paiement' END;
      NEW.active := (NEW.plan_type = 'essai');
    ELSIF TG_OP = 'UPDATE' THEN
      NEW.role := OLD.role;
      NEW.statut_licence := OLD.statut_licence;
      NEW.plan_type := OLD.plan_type;
      NEW.plan_name := OLD.plan_name;
      NEW.max_terminaux := OLD.max_terminaux;
      NEW.date_expiration := OLD.date_expiration;
      NEW.active := OLD.active;
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_protect_boutique_sensitive_columns ON public.boutiques;
CREATE TRIGGER trg_protect_boutique_sensitive_columns
  BEFORE INSERT OR UPDATE ON public.boutiques
  FOR EACH ROW
  EXECUTE FUNCTION public.protect_boutique_sensitive_columns();

-- Catégories
DROP POLICY IF EXISTS "categories_boutique_isolation" ON public.categories;
CREATE POLICY "categories_boutique_isolation" ON public.categories
  FOR ALL USING (boutique_id = auth.uid())
  WITH CHECK (boutique_id = auth.uid());

-- Produits
DROP POLICY IF EXISTS "produits_boutique_isolation" ON public.produits;
CREATE POLICY "produits_boutique_isolation" ON public.produits
  FOR ALL USING (boutique_id = auth.uid())
  WITH CHECK (boutique_id = auth.uid());

-- Clients crédit
DROP POLICY IF EXISTS "clients_credit_boutique_isolation" ON public.clients_credit;
CREATE POLICY "clients_credit_boutique_isolation" ON public.clients_credit
  FOR ALL USING (boutique_id = auth.uid())
  WITH CHECK (boutique_id = auth.uid());

-- Ventes
DROP POLICY IF EXISTS "ventes_boutique_isolation" ON public.ventes;
CREATE POLICY "ventes_boutique_isolation" ON public.ventes
  FOR ALL USING (boutique_id = auth.uid())
  WITH CHECK (boutique_id = auth.uid());

-- Commandes en attente
DROP POLICY IF EXISTS "commandes_attente_boutique_isolation" ON public.commandes_attente;
CREATE POLICY "commandes_attente_boutique_isolation" ON public.commandes_attente
  FOR ALL USING (boutique_id = auth.uid())
  WITH CHECK (boutique_id = auth.uid());

-- Sessions employés
DROP POLICY IF EXISTS "sessions_employes_boutique_isolation" ON public.sessions_employes;
CREATE POLICY "sessions_employes_boutique_isolation" ON public.sessions_employes
  FOR ALL USING (boutique_id = auth.uid())
  WITH CHECK (boutique_id = auth.uid());

-- Paramètres boutique
DROP POLICY IF EXISTS "parametres_boutique_isolation" ON public.parametres_boutique;
CREATE POLICY "parametres_boutique_isolation" ON public.parametres_boutique
  FOR ALL USING (boutique_id = auth.uid())
  WITH CHECK (boutique_id = auth.uid());

-- Paiements
DROP POLICY IF EXISTS "paiements_select_own_or_admin" ON public.paiements;
CREATE POLICY "paiements_select_own_or_admin" ON public.paiements
  FOR SELECT USING (boutique_id = auth.uid() OR public.is_momel_admin());

DROP POLICY IF EXISTS "paiements_insert_authenticated" ON public.paiements;
CREATE POLICY "paiements_insert_authenticated" ON public.paiements
  FOR INSERT WITH CHECK (boutique_id = auth.uid() OR auth.uid() IS NOT NULL);

DROP POLICY IF EXISTS "paiements_update_admin" ON public.paiements;
CREATE POLICY "paiements_update_admin" ON public.paiements
  FOR UPDATE USING (public.is_momel_admin())
  WITH CHECK (public.is_momel_admin());

-- ----------------------------------------------------------------------------
-- 10. Realtime Publication
-- ----------------------------------------------------------------------------
DO $$
BEGIN
  ALTER PUBLICATION supabase_realtime ADD TABLE public.boutiques;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
DO $$
BEGIN
  ALTER PUBLICATION supabase_realtime ADD TABLE public.categories;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
DO $$
BEGIN
  ALTER PUBLICATION supabase_realtime ADD TABLE public.produits;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
DO $$
BEGIN
  ALTER PUBLICATION supabase_realtime ADD TABLE public.clients_credit;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
DO $$
BEGIN
  ALTER PUBLICATION supabase_realtime ADD TABLE public.ventes;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
DO $$
BEGIN
  ALTER PUBLICATION supabase_realtime ADD TABLE public.commandes_attente;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
DO $$
BEGIN
  ALTER PUBLICATION supabase_realtime ADD TABLE public.sessions_employes;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
DO $$
BEGIN
  ALTER PUBLICATION supabase_realtime ADD TABLE public.parametres_boutique;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
DO $$
BEGIN
  ALTER PUBLICATION supabase_realtime ADD TABLE public.paiements;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- ----------------------------------------------------------------------------
-- Table `audit_logs` (Journal de sécurité & tentatives brute-force / honeypot)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.audit_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  ip_address text,
  event_type text NOT NULL,
  details text,
  email text,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "audit_logs_admin_select" ON public.audit_logs;
CREATE POLICY "audit_logs_admin_select" ON public.audit_logs
  FOR SELECT USING (public.is_momel_admin());

DROP POLICY IF EXISTS "audit_logs_insert_server" ON public.audit_logs;
CREATE POLICY "audit_logs_insert_server" ON public.audit_logs
  FOR INSERT WITH CHECK (true);
