-- ============================================================================
-- DISABILITA RLS PER SINCRONIZZAZIONE ANONIMA (Fase Operativa)
-- Eseguire in Supabase SQL Editor
-- ============================================================================

alter table public.profiles disable row level security;
alter table public.tasks disable row level security;
alter table public.messages disable row level security;
alter table public.road_blocks disable row level security;
alter table public.shifts disable row level security;
alter table public.fixed_teams disable row level security;
alter table public.intervention_types disable row level security;
alter table public.app_settings disable row level security;
alter table public.sectors disable row level security;
alter table public.qualifications disable row level security;
alter table public.user_logs disable row level security;
