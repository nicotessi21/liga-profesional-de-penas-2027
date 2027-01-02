ALTER TABLE public.events
  ADD COLUMN IF NOT EXISTS event_type text NOT NULL DEFAULT 'gathering';

DO $$ BEGIN
  ALTER TABLE public.events
    ADD CONSTRAINT events_event_type_check CHECK (event_type IN ('gathering','football'));
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

CREATE TABLE IF NOT EXISTS public.lpdp_activity_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  kind text NOT NULL CHECK (kind IN ('gathering','football')),
  name text NOT NULL CHECK (char_length(btrim(name)) BETWEEN 3 AND 120),
  event_date date NOT NULL,
  event_time time NOT NULL,
  location text,
  host text,
  menu text,
  description text,
  created_by uuid NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','approved','rejected')),
  reviewed_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  reviewed_at timestamptz,
  published_event_id uuid REFERENCES public.events(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS lpdp_activity_requests_status_created_idx ON public.lpdp_activity_requests(status, created_at DESC);
CREATE INDEX IF NOT EXISTS lpdp_activity_requests_creator_idx ON public.lpdp_activity_requests(created_by, created_at DESC);
ALTER TABLE public.lpdp_activity_requests ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.lpdp_activity_requests FROM anon, authenticated;
GRANT ALL ON TABLE public.lpdp_activity_requests TO service_role;
