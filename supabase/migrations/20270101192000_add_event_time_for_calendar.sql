ALTER TABLE public.events ADD COLUMN IF NOT EXISTS event_time time without time zone;
COMMENT ON COLUMN public.events.event_time IS 'Hora local de inicio de la juntada en America/Argentina/Buenos_Aires.';
