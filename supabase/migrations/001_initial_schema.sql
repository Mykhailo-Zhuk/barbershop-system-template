-- =============================================================================
-- barbershop-system-template: Initial Supabase PostgreSQL Schema
-- White-label salon & barbershop client service platform (multi-branch)
-- =============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- -----------------------------------------------------------------------------
-- 1. Branches (Філії салону / перукарні)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.branches (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text UNIQUE NOT NULL,
  name text NOT NULL,
  street text NOT NULL,
  district text NOT NULL,
  city text NOT NULL,
  timezone text NOT NULL DEFAULT 'Europe/Kyiv',
  hours_json jsonb NOT NULL DEFAULT '{}'::jsonb,
  google_maps_review_url text,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- -----------------------------------------------------------------------------
-- 2. Profiles (Клієнти, Майстри, Адміністратори)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.profiles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  auth_user_id uuid UNIQUE REFERENCES auth.users(id) ON DELETE SET NULL,
  role text NOT NULL DEFAULT 'client' CHECK (role IN ('client', 'master', 'admin')),
  full_name text NOT NULL,
  phone text,
  email text,
  telegram_chat_id text,
  telegram_link_token text UNIQUE,
  preferred_branch_id uuid REFERENCES public.branches(id) ON DELETE SET NULL,
  district_label text,
  is_nearby_branch boolean NOT NULL DEFAULT false,
  hot_slots_opt_in boolean NOT NULL DEFAULT true,
  loyalty_tier text NOT NULL DEFAULT 'newcomer' CHECK (loyalty_tier IN ('newcomer', 'regular', 'vip')),
  visits_count integer NOT NULL DEFAULT 0 CHECK (visits_count >= 0),
  bonus_points integer NOT NULL DEFAULT 0 CHECK (bonus_points >= 0),
  avg_visit_cycle_days integer NOT NULL DEFAULT 28 CHECK (avg_visit_cycle_days BETWEEN 7 AND 120),
  last_visit_at timestamptz,
  birthday date,
  referral_code text UNIQUE NOT NULL,
  referred_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  auto_confirm_eligible boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT profiles_contact_required CHECK (phone IS NOT NULL OR email IS NOT NULL)
);

CREATE INDEX IF NOT EXISTS idx_profiles_branch_hot_slots
  ON public.profiles (preferred_branch_id, hot_slots_opt_in, is_nearby_branch)
  WHERE role = 'client';

-- -----------------------------------------------------------------------------
-- 3. Masters & Schedules (Майстри та їхні графіки)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.masters (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id uuid UNIQUE REFERENCES public.profiles(id) ON DELETE SET NULL,
  branch_id uuid NOT NULL REFERENCES public.branches(id) ON DELETE CASCADE,
  slug text UNIQUE NOT NULL,
  display_name text NOT NULL,
  specialization text NOT NULL,
  experience_years integer NOT NULL DEFAULT 3 CHECK (experience_years >= 0),
  bio text NOT NULL DEFAULT '',
  photo_url text,
  is_accepting_bookings boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS preferred_master_id uuid REFERENCES public.masters(id) ON DELETE SET NULL;

CREATE TABLE IF NOT EXISTS public.master_schedules (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  master_id uuid NOT NULL REFERENCES public.masters(id) ON DELETE CASCADE,
  branch_id uuid NOT NULL REFERENCES public.branches(id) ON DELETE CASCADE,
  day_of_week smallint NOT NULL CHECK (day_of_week BETWEEN 0 AND 6),
  start_time time NOT NULL,
  end_time time NOT NULL,
  break_start time,
  break_end time,
  UNIQUE (master_id, day_of_week)
);

-- -----------------------------------------------------------------------------
-- 4. Services (Послуги та прайс)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.services (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text UNIQUE NOT NULL,
  category text NOT NULL,
  name text NOT NULL,
  description text NOT NULL DEFAULT '',
  duration_min integer NOT NULL CHECK (duration_min > 0),
  price_uah integer NOT NULL CHECK (price_uah >= 0),
  is_active boolean NOT NULL DEFAULT true,
  sort_order integer NOT NULL DEFAULT 0
);

-- -----------------------------------------------------------------------------
-- 5. Haircut Passports & Master Technical Notes («Паспорт зачіски»)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.haircut_passports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id uuid UNIQUE NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  style_chips text[] NOT NULL DEFAULT '{}',
  comfort_mode text NOT NULL DEFAULT 'depends' CHECK (comfort_mode IN ('chat', 'quiet', 'depends')),
  favorite_drink text NOT NULL DEFAULT 'Вода',
  client_notes text NOT NULL DEFAULT '',
  reference_photo_url text,
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- -----------------------------------------------------------------------------
-- 6. Gallery Works («До / Після»)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.gallery_works (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  master_id uuid NOT NULL REFERENCES public.masters(id) ON DELETE CASCADE,
  service_id uuid REFERENCES public.services(id) ON DELETE SET NULL,
  title text NOT NULL,
  hair_type text NOT NULL,
  style_tag text NOT NULL,
  before_url text NOT NULL,
  after_url text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- -----------------------------------------------------------------------------
-- 7. Appointments (Записи та заявки)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.appointments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  branch_id uuid NOT NULL REFERENCES public.branches(id) ON DELETE RESTRICT,
  master_id uuid NOT NULL REFERENCES public.masters(id) ON DELETE RESTRICT,
  client_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  service_id uuid NOT NULL REFERENCES public.services(id) ON DELETE RESTRICT,
  starts_at timestamptz NOT NULL,
  ends_at timestamptz NOT NULL,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'confirmed', 'completed', 'cancelled', 'no_show')),
  price_uah integer NOT NULL CHECK (price_uah >= 0),
  discount_percent smallint NOT NULL DEFAULT 0 CHECK (discount_percent BETWEEN 0 AND 100),
  reference_work_id uuid REFERENCES public.gallery_works(id) ON DELETE SET NULL,
  client_comment text NOT NULL DEFAULT '',
  confirmed_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  reminder_24h_sent boolean NOT NULL DEFAULT false,
  reminder_2h_sent boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT appointments_time_valid CHECK (ends_at > starts_at)
);

CREATE INDEX IF NOT EXISTS idx_appointments_master_time
  ON public.appointments (master_id, starts_at)
  WHERE status IN ('pending', 'confirmed');

CREATE INDEX IF NOT EXISTS idx_appointments_client
  ON public.appointments (client_id, starts_at DESC);

CREATE TABLE IF NOT EXISTS public.master_notes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  master_id uuid NOT NULL REFERENCES public.masters(id) ON DELETE CASCADE,
  appointment_id uuid REFERENCES public.appointments(id) ON DELETE SET NULL,
  guard_sizes text NOT NULL DEFAULT '',
  dye_formula text NOT NULL DEFAULT '',
  hair_growth_notes text NOT NULL DEFAULT '',
  result_photo_url text,
  is_visible_to_client boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_master_notes_client ON public.master_notes (client_id, created_at DESC);

-- -----------------------------------------------------------------------------
-- 8. Hot Slot Offers («Гарячі вікна» -15%) & Waitlist
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.hot_slot_offers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  source_appointment_id uuid REFERENCES public.appointments(id) ON DELETE SET NULL,
  branch_id uuid NOT NULL REFERENCES public.branches(id) ON DELETE CASCADE,
  master_id uuid NOT NULL REFERENCES public.masters(id) ON DELETE CASCADE,
  service_id uuid REFERENCES public.services(id) ON DELETE SET NULL,
  starts_at timestamptz NOT NULL,
  ends_at timestamptz NOT NULL,
  discount_percent smallint NOT NULL DEFAULT 15 CHECK (discount_percent BETWEEN 5 AND 80),
  status text NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'claimed', 'expired')),
  claimed_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  claimed_at timestamptz,
  expires_at timestamptz NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_hot_slots_open
  ON public.hot_slot_offers (branch_id, status, expires_at)
  WHERE status = 'open';

CREATE TABLE IF NOT EXISTS public.waitlist_entries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  branch_id uuid NOT NULL REFERENCES public.branches(id) ON DELETE CASCADE,
  master_id uuid REFERENCES public.masters(id) ON DELETE SET NULL,
  desired_date date NOT NULL,
  time_window text NOT NULL DEFAULT 'any',
  status text NOT NULL DEFAULT 'waiting' CHECK (status IN ('waiting', 'notified', 'booked', 'cancelled')),
  created_at timestamptz NOT NULL DEFAULT now()
);

-- -----------------------------------------------------------------------------
-- 9. Smart Reviews, Care Recipes, Promos, Socials, Expert Hub, Masterclasses
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.reviews (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  appointment_id uuid UNIQUE REFERENCES public.appointments(id) ON DELETE SET NULL,
  client_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  master_id uuid NOT NULL REFERENCES public.masters(id) ON DELETE CASCADE,
  rating smallint NOT NULL CHECK (rating BETWEEN 1 AND 5),
  comment text NOT NULL DEFAULT '',
  is_public boolean NOT NULL DEFAULT false,
  admin_alert_resolved boolean NOT NULL DEFAULT false,
  google_maps_bonus_claimed boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.care_recipes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  master_id uuid NOT NULL REFERENCES public.masters(id) ON DELETE CASCADE,
  appointment_id uuid REFERENCES public.appointments(id) ON DELETE SET NULL,
  product_name text NOT NULL,
  usage_instructions text NOT NULL,
  price_uah integer NOT NULL CHECK (price_uah >= 0),
  reserved_at_reception boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.promotions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  description text NOT NULL,
  promo_code text,
  discount_label text NOT NULL,
  valid_until date,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.social_posts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  platform text NOT NULL CHECK (platform IN ('instagram', 'tiktok', 'youtube', 'facebook')),
  title text NOT NULL,
  url text NOT NULL,
  cover_url text,
  published_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.expert_posts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  master_id uuid NOT NULL REFERENCES public.masters(id) ON DELETE CASCADE,
  title text NOT NULL,
  topic text NOT NULL,
  format text NOT NULL CHECK (format IN ('video', 'guide')),
  video_url text,
  summary text NOT NULL,
  body text NOT NULL DEFAULT '',
  recommended_service_id uuid REFERENCES public.services(id) ON DELETE SET NULL,
  published_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.masterclasses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  master_id uuid NOT NULL REFERENCES public.masters(id) ON DELETE CASCADE,
  branch_id uuid NOT NULL REFERENCES public.branches(id) ON DELETE CASCADE,
  title text NOT NULL,
  description text NOT NULL,
  starts_at timestamptz NOT NULL,
  capacity integer NOT NULL CHECK (capacity > 0),
  booked_count integer NOT NULL DEFAULT 0 CHECK (booked_count >= 0),
  price_uah integer NOT NULL DEFAULT 0 CHECK (price_uah >= 0),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.gift_certificates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text UNIQUE NOT NULL,
  purchaser_name text NOT NULL,
  purchaser_contact text NOT NULL,
  recipient_name text NOT NULL,
  amount_uah integer NOT NULL CHECK (amount_uah > 0),
  payment_provider text NOT NULL DEFAULT 'pay_at_salon' CHECK (payment_provider IN ('pay_at_salon', 'monobank', 'liqpay', 'wayforpay')),
  status text NOT NULL DEFAULT 'pending_payment' CHECK (status IN ('pending_payment', 'active', 'redeemed', 'expired')),
  expires_at date NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.subscriptions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  plan_name text NOT NULL,
  total_credits integer NOT NULL CHECK (total_credits > 0),
  remaining_credits integer NOT NULL CHECK (remaining_credits >= 0),
  valid_until date NOT NULL,
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('pending_payment', 'active', 'exhausted', 'expired')),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.notification_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  channel text NOT NULL CHECK (channel IN ('email', 'telegram', 'sms', 'viber')),
  event_type text NOT NULL,
  payload jsonb NOT NULL DEFAULT '{}'::jsonb,
  status text NOT NULL DEFAULT 'queued' CHECK (status IN ('queued', 'sent', 'failed')),
  created_at timestamptz NOT NULL DEFAULT now()
);

-- -----------------------------------------------------------------------------
-- 10. Atomic Hot-Slot Claiming RPC (First-Come-First-Served, Zero Double-Booking)
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.claim_hot_slot(
  p_offer_id uuid,
  p_client_id uuid,
  p_service_id uuid
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_offer public.hot_slot_offers%ROWTYPE;
  v_service_price integer;
  v_appointment_id uuid;
BEGIN
  SELECT * INTO v_offer
  FROM public.hot_slot_offers
  WHERE id = p_offer_id
    AND status = 'open'
    AND expires_at > now()
  FOR UPDATE SKIP LOCKED;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'HOT_SLOT_UNAVAILABLE';
  END IF;

  SELECT price_uah INTO v_service_price
  FROM public.services
  WHERE id = COALESCE(p_service_id, v_offer.service_id);

  IF v_service_price IS NULL THEN
    v_service_price := 0;
  END IF;

  UPDATE public.hot_slot_offers
  SET status = 'claimed',
      claimed_by = p_client_id,
      claimed_at = now()
  WHERE id = v_offer.id;

  INSERT INTO public.appointments (
    branch_id,
    master_id,
    client_id,
    service_id,
    starts_at,
    ends_at,
    status,
    price_uah,
    discount_percent,
    client_comment
  ) VALUES (
    v_offer.branch_id,
    v_offer.master_id,
    p_client_id,
    COALESCE(p_service_id, v_offer.service_id),
    v_offer.starts_at,
    v_offer.ends_at,
    'confirmed',
    ROUND(v_service_price * (100 - v_offer.discount_percent) / 100.0),
    v_offer.discount_percent,
    'Заброньовано через «Гаряче вікно»'
  )
  RETURNING id INTO v_appointment_id;

  RETURN v_appointment_id;
END;
$$;

-- -----------------------------------------------------------------------------
-- 11. Row Level Security (RLS) Baseline
-- -----------------------------------------------------------------------------
ALTER TABLE public.branches ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.services ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.masters ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.promotions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.social_posts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.expert_posts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.masterclasses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gallery_works ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.haircut_passports ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.master_notes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.appointments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.hot_slot_offers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.care_recipes ENABLE ROW LEVEL SECURITY;

-- Public read policies for storefront catalog tables
CREATE POLICY "Public read branches" ON public.branches FOR SELECT USING (is_active = true);
CREATE POLICY "Public read services" ON public.services FOR SELECT USING (is_active = true);
CREATE POLICY "Public read masters" ON public.masters FOR SELECT USING (true);
CREATE POLICY "Public read promotions" ON public.promotions FOR SELECT USING (is_active = true);
CREATE POLICY "Public read social_posts" ON public.social_posts FOR SELECT USING (true);
CREATE POLICY "Public read expert_posts" ON public.expert_posts FOR SELECT USING (true);
CREATE POLICY "Public read masterclasses" ON public.masterclasses FOR SELECT USING (true);
CREATE POLICY "Public read gallery_works" ON public.gallery_works FOR SELECT USING (true);
CREATE POLICY "Public read approved reviews" ON public.reviews FOR SELECT USING (is_public = true);

-- Authenticated owner policies
CREATE POLICY "Users read own profile" ON public.profiles
  FOR SELECT USING (auth.uid() = auth_user_id);
CREATE POLICY "Users update own profile" ON public.profiles
  FOR UPDATE USING (auth.uid() = auth_user_id);
CREATE POLICY "Clients manage own passport" ON public.haircut_passports
  FOR ALL USING (
    client_id IN (SELECT id FROM public.profiles WHERE auth_user_id = auth.uid())
  );
CREATE POLICY "Clients read visible master notes" ON public.master_notes
  FOR SELECT USING (
    is_visible_to_client = true AND
    client_id IN (SELECT id FROM public.profiles WHERE auth_user_id = auth.uid())
  );
CREATE POLICY "Clients read own appointments" ON public.appointments
  FOR SELECT USING (
    client_id IN (SELECT id FROM public.profiles WHERE auth_user_id = auth.uid())
  );
CREATE POLICY "Clients read open hot slots" ON public.hot_slot_offers
  FOR SELECT USING (status = 'open' AND expires_at > now());
CREATE POLICY "Clients read own care recipes" ON public.care_recipes
  FOR SELECT USING (
    client_id IN (SELECT id FROM public.profiles WHERE auth_user_id = auth.uid())
  );
