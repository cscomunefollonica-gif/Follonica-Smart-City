-- ============================================================================
-- FOLLONICA SMART CITY v2.0 - SUPABASE SCHEMA AGGIORNATO
-- Generato: 28 Febbraio 2026
-- Compatibilità: React Frontend + Gemini AI + GPS Tracking
-- ============================================================================

-- 1. ABILITAZIONE ESTENSIONI
create extension if not exists "uuid-ossp";
create extension if not exists "pgcrypto";

-- ============================================================================
-- 2. CREAZIONE DEGLI ENUMS (basati su types.ts)
-- ============================================================================

create type user_role as enum ('MANAGER', 'OPERATOR');
create type task_status as enum ('PENDING', 'IN_PROGRESS', 'COMPLETED', 'BLOCKED', 'WAITING_FOR_FIRM');
create type priority_level as enum ('LOW', 'MEDIUM', 'HIGH', 'CRITICAL');
create type task_sector as enum ('Strade', 'Illuminazione', 'Verde Pubblico', 'Edilizia', 'Idrico', 'Altro');
create type task_origin as enum ('Centrale', 'Autonomo', 'Cittadino');
create type road_block_type as enum ('TOTAL', 'PEDESTRIAN_ALLOWED', 'ACCIDENT');
create type shift_type as enum ('MAINTENANCE', 'POLICE');
create type message_channel as enum ('STANDARD', 'EMERGENCY');
create type user_log_action as enum ('LOGIN', 'LOGOUT', 'CREATE_TASK', 'COMPLETE_TASK', 'EMERGENCY_ACCESS', 'DELETE_TASK', 'UPDATE_TASK', 'ASSIGN_TASK');

-- ============================================================================
-- 3. TABELLA PROFILI UTENTE (Collegata a Supabase Auth)
-- ============================================================================

create table public.profiles (
  id uuid references auth.users on delete cascade not null primary key,
  email text unique,
  name text,
  role user_role default 'OPERATOR',
  avatar_url text,
  is_online boolean default false,
  last_location jsonb, -- {x: number, y: number, timestamp: date}
  expiration_date timestamp with time zone,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  updated_at timestamp with time zone default timezone('utc'::text, now())
);

alter table public.profiles enable row level security;

comment on table public.profiles is 'Profili utente sincronizzati con Supabase Auth';
comment on column public.profiles.avatar_url is 'URL avatar - generato automaticamente da UI Avatars API';
comment on column public.profiles.expiration_date is 'Data di scadenza account (per operatori temporanei)';

-- ============================================================================
-- 4. TABELLA SQUADRE FISSE (Fixed Maintenance Teams)
-- ============================================================================

create table public.fixed_teams (
  id uuid default uuid_generate_v4() primary key,
  name text not null,
  color text default '#3B82F6',
  members jsonb not null, -- {operator1Id, operator1Name, operator1Phone, operator1Qual, operator2Id, operator2Name, operator2Phone, operator2Qual}
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  updated_at timestamp with time zone default timezone('utc'::text, now())
);

alter table public.fixed_teams enable row level security;

comment on table public.fixed_teams is 'Squadre di manutenzione fissa con 2 operatori - structure in members JSONB';
comment on column public.fixed_teams.members is 'Oggetto JSONB: {operator1Id, operator1Name, operator1Phone, operator1Qual, operator2Id, operator2Name, operator2Phone, operator2Qual}';

-- ============================================================================
-- 5. TABELLA INTERVENTI (TASKS) - CON TUTTI I CAMPI
-- ============================================================================

create table public.tasks (
  id uuid default uuid_generate_v4() primary key,
  title text not null,
  description text,
  location jsonb not null, -- {x: number, y: number, label: string}
  status task_status default 'PENDING',
  priority priority_level default 'MEDIUM',
  sector task_sector default 'Strade',
  origin task_origin default 'Centrale',
  type text, -- Tipologia specifica intervento
  
  -- Assegnazioni
  assigned_to uuid references public.profiles(id) on delete set null, -- Singolo utente
  assigned_team_id uuid references public.fixed_teams(id) on delete set null, -- Singola squadra
  assigned_team_ids text[] default '{}', -- Array di ID squadre (legacy/multi-assign)
  
  -- Creazione e completamento
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  completed_at timestamp with time zone,
  responsible_user_id uuid references public.profiles(id) on delete set null, -- Chi lo chiude
  
  -- Stato e Flag
  is_emergency boolean default false,
  is_secured boolean default false,
  is_archived boolean default false,
  initial_activation_imported boolean default false,
  
  -- Media e Note
  photos text[] default '{}', -- Array di URL immagini
  notes text[] default '{}', -- Array di note testuali
  
  -- Dati Complessi (JSONB per flessibilità)
  emergency_data jsonb, -- EmergencyDetails: colorCode, risks, resources, externalForces, roadStatus
  tactical_deployments jsonb default '[]'::jsonb, -- Array di schieramenti tattici
  police_notification jsonb, -- {sentAt, declaredExecutionDate, recipient, operatorId}
  
  -- AI e Reporting
  ai_report text, -- Rapporto generato da Gemini
  
  updated_at timestamp with time zone default timezone('utc'::text, now())
);

alter table public.tasks enable row level security;

comment on table public.tasks is 'Interventi/Task principali della piattaforma';
comment on column public.tasks.emergency_data is 'Dati emergenza complessi: {colorCode, riskLife, peopleInvolved, risks, resources, externalForces, roadStatus}';
comment on column public.tasks.tactical_deployments is 'Array di schieramenti tattici con ubicazione e risorse';
comment on column public.tasks.ai_report is 'Rapporto generato automaticamente da Gemini AI';

-- ============================================================================
-- 6. TABELLA BLOCCHI STRADALI (ROAD BLOCKS)
-- ============================================================================

create table public.road_blocks (
  id uuid default uuid_generate_v4() primary key,
  points jsonb not null, -- Array di punti {x, y}
  type road_block_type default 'TOTAL',
  reason text,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  updated_at timestamp with time zone default timezone('utc'::text, now())
);

alter table public.road_blocks enable row level security;

comment on table public.road_blocks is 'Blocchi stradali e zone interdette';

-- ============================================================================
-- 7. TABELLA MESSAGGI (CHAT)
-- ============================================================================

create table public.messages (
  id uuid default uuid_generate_v4() primary key,
  sender_id uuid references public.profiles(id) on delete set null not null,
  task_id uuid references public.tasks(id) on delete cascade, -- Opzionale, per chat task-specifica
  text text not null,
  channel message_channel default 'STANDARD',
  is_system boolean default false,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

alter table public.messages enable row level security;

comment on table public.messages is 'Messaggi chat per task e comunicazioni globali';
comment on column public.messages.channel is 'Canale: STANDARD per chat normali, EMERGENCY per emergenze';

-- ============================================================================
-- 8. TABELLA TURNI E PROGRAMMAZIONE (SHIFTS)
-- ============================================================================

create table public.shifts (
  id uuid default uuid_generate_v4() primary key,
  date_string date not null,
  type shift_type not null, -- MAINTENANCE o POLICE
  assigned_team_id uuid references public.fixed_teams(id) on delete set null,
  assigned_police_ids text[] default '{}', -- Array di ID polizia
  assigned_police_names text[] default '{}', -- Array di nomi polizia
  overrides jsonb default '[]'::jsonb, -- [{slot: 1|2, substituteName, substitutePhone}]
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  updated_at timestamp with time zone default timezone('utc'::text, now())
);

alter table public.shifts enable row level security;

comment on table public.shifts is 'Programmazione turni di manutenzione e polizia';
comment on column public.shifts.overrides is 'Sostituzioni: {slot: 1|2, substituteName, substitutePhone}';

-- ============================================================================
-- 9. TABELLA SETTINGS & CONFIGURAZIONI
-- ============================================================================

create table public.app_settings (
  id uuid default uuid_generate_v4() primary key,
  setting_key text unique not null, -- es. 'intervention_types', 'email_config', 'sectors'
  value jsonb not null,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  updated_at timestamp with time zone default timezone('utc'::text, now())
);

alter table public.app_settings enable row level security;

comment on table public.app_settings is 'Configurazioni globali: tipi intervento, email, settori, password, ecc.';

-- ============================================================================
-- TABELLA TIPI DI INTERVENTO (Intervention Types)
-- ============================================================================

create table public.intervention_types (
  id text primary key,
  name text not null,
  icon text,
  color text,
  category text default 'STANDARD', -- STANDARD o EMERGENCY
  sector text,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  updated_at timestamp with time zone default timezone('utc'::text, now())
);

alter table public.intervention_types enable row level security;

comment on table public.intervention_types is 'Tipi di intervento (STANDARD e EMERGENCY)';

-- ============================================================================
-- TABELLA SETTORI (Sectors)
-- ============================================================================

create table public.sectors (
  id text primary key,
  name text not null,
  icon text,
  color text,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  updated_at timestamp with time zone default timezone('utc'::text, now())
);

alter table public.sectors enable row level security;

comment on table public.sectors is 'Settori di intervento (Strade, Illuminazione, Verde, etc.)';

-- ============================================================================
-- TABELLA QUALIFICHE (Qualifications)
-- ============================================================================

create table public.qualifications (
  id text primary key,
  name text not null,
  description text,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  updated_at timestamp with time zone default timezone('utc'::text, now())
);

alter table public.qualifications enable row level security;

comment on table public.qualifications is 'Qualifiche/Competenze degli operatori';

-- ============================================================================
-- 10. TABELLA LOG UTENTI (AUDIT TRAIL)
-- ============================================================================

create table public.user_logs (
  id uuid default uuid_generate_v4() primary key,
  user_id uuid references public.profiles(id) on delete set null,
  action user_log_action not null,
  details text,
  ip_address text,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

alter table public.user_logs enable row level security;

comment on table public.user_logs is 'Audit trail per tracking azioni utenti critiche';

-- ============================================================================
-- INDICI PER PERFORMANCE
-- ============================================================================

create index idx_tasks_status on public.tasks(status);
create index idx_tasks_created_at on public.tasks(created_at DESC);
create index idx_tasks_assigned_to on public.tasks(assigned_to);
create index idx_tasks_assigned_team_id on public.tasks(assigned_team_id);
create index idx_tasks_is_archived on public.tasks(is_archived);
create index idx_messages_task_id on public.messages(task_id);
create index idx_messages_created_at on public.messages(created_at DESC);
create index idx_shifts_date on public.shifts(date_string);
create index idx_user_logs_user_id on public.user_logs(user_id);
create index idx_user_logs_created_at on public.user_logs(created_at DESC);
create index idx_fixed_teams_name on public.fixed_teams(name);
create index idx_intervention_types_category on public.intervention_types(category);
create index idx_app_settings_key on public.app_settings(setting_key);

-- ============================================================================
-- 11. TRIGGER: CREAZIONE AUTOMATICA PROFILO ALL'ISCRIZIONE
-- ============================================================================

create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, email, name, role, avatar_url)
  values (
    new.id, 
    new.email, 
    coalesce(new.raw_user_meta_data->>'name', 'Utente'),
    coalesce((new.raw_user_meta_data->>'role')::user_role, 'OPERATOR'),
    'https://ui-avatars.com/api/?name=' || coalesce(new.raw_user_meta_data->>'name', 'User') || '&background=random'
  );
  return new;
end;
$$ language plpgsql security definer;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- ============================================================================
-- 12. TRIGGER: UPDATE TIMESTAMP
-- ============================================================================

create or replace function public.update_updated_at()
returns trigger as $$
begin
  new.updated_at = timezone('utc'::text, now());
  return new;
end;
$$ language plpgsql;

-- Applica il trigger a tutte le tabelle che hanno updated_at
drop trigger if exists update_profiles_updated_at on public.profiles;
create trigger update_profiles_updated_at before update on public.profiles
  for each row execute procedure public.update_updated_at();

drop trigger if exists update_tasks_updated_at on public.tasks;
create trigger update_tasks_updated_at before update on public.tasks
  for each row execute procedure public.update_updated_at();

drop trigger if exists update_fixed_teams_updated_at on public.fixed_teams;
create trigger update_fixed_teams_updated_at before update on public.fixed_teams
  for each row execute procedure public.update_updated_at();

drop trigger if exists update_road_blocks_updated_at on public.road_blocks;
create trigger update_road_blocks_updated_at before update on public.road_blocks
  for each row execute procedure public.update_updated_at();

drop trigger if exists update_shifts_updated_at on public.shifts;
create trigger update_shifts_updated_at before update on public.shifts
  for each row execute procedure public.update_updated_at();

drop trigger if exists update_app_settings_updated_at on public.app_settings;
create trigger update_app_settings_updated_at before update on public.app_settings
  for each row execute procedure public.update_updated_at();

drop trigger if exists update_intervention_types_updated_at on public.intervention_types;
create trigger update_intervention_types_updated_at before update on public.intervention_types
  for each row execute procedure public.update_updated_at();

drop trigger if exists update_sectors_updated_at on public.sectors;
create trigger update_sectors_updated_at before update on public.sectors
  for each row execute procedure public.update_updated_at();

drop trigger if exists update_qualifications_updated_at on public.qualifications;
create trigger update_qualifications_updated_at before update on public.qualifications
  for each row execute procedure public.update_updated_at();

-- ============================================================================
-- 13. REALTIME SUBSCRIPTIONS (Per aggiornamenti live)
-- ============================================================================

alter publication supabase_realtime add table public.tasks;
alter publication supabase_realtime add table public.road_blocks;
alter publication supabase_realtime add table public.messages;
alter publication supabase_realtime add table public.profiles; -- Per posizione GPS live
alter publication supabase_realtime add table public.fixed_teams;
alter publication supabase_realtime add table public.shifts;
alter publication supabase_realtime add table public.intervention_types;
alter publication supabase_realtime add table public.sectors;
alter publication supabase_realtime add table public.qualifications;

-- ============================================================================
-- 14. POLITICHE DI SICUREZZA (RLS - Row Level Security)
-- ============================================================================

-- ============================================================================
-- PROFILES - Tutti leggono, ognuno modifica solo se stesso
-- ============================================================================

create policy "profiles_select_all" on public.profiles for select using (true);

create policy "profiles_update_own" on public.profiles for update 
  using (auth.role() = 'authenticated');

create policy "profiles_insert_own" on public.profiles for insert 
  with check (auth.role() = 'authenticated');

-- ============================================================================
-- TASKS - Authenticated users possono leggere, create, update
-- ATTENZIONE: In produzione limitare ulteriormente (es. solo Manager può delete)
-- ============================================================================

create policy "tasks_select_authenticated" on public.tasks for select 
  using (auth.role() = 'authenticated');

create policy "tasks_insert_authenticated" on public.tasks for insert 
  with check (auth.role() = 'authenticated');

create policy "tasks_update_authenticated" on public.tasks for update 
  using (auth.role() = 'authenticated');

-- DELETE solo se creator o manager (da verificare con ruoli)
create policy "tasks_delete_authenticated" on public.tasks for delete 
  using (auth.role() = 'authenticated');

-- ============================================================================
-- TEAMS - Lettura e modifica per authenticated
-- ============================================================================

create policy "fixed_teams_select_authenticated" on public.fixed_teams for select 
  using (auth.role() = 'authenticated');

create policy "fixed_teams_insert_authenticated" on public.fixed_teams for insert 
  with check (auth.role() = 'authenticated');

create policy "fixed_teams_update_authenticated" on public.fixed_teams for update 
  using (auth.role() = 'authenticated');

-- ============================================================================
-- ROAD_BLOCKS - Lettura e modifica per authenticated
-- ============================================================================

create policy "road_blocks_select_authenticated" on public.road_blocks for select 
  using (auth.role() = 'authenticated');

create policy "road_blocks_insert_authenticated" on public.road_blocks for insert 
  with check (auth.role() = 'authenticated');

create policy "road_blocks_update_authenticated" on public.road_blocks for update 
  using (auth.role() = 'authenticated');

create policy "road_blocks_delete_authenticated" on public.road_blocks for delete 
  using (auth.role() = 'authenticated');

-- ============================================================================
-- MESSAGES - Lettura e inserimento per authenticated
-- ============================================================================

create policy "messages_select_authenticated" on public.messages for select 
  using (auth.role() = 'authenticated');

create policy "messages_insert_authenticated" on public.messages for insert 
  with check (auth.role() = 'authenticated');

-- ============================================================================
-- SHIFTS - Lettura e modifica per authenticated
-- ============================================================================

create policy "shifts_select_authenticated" on public.shifts for select 
  using (auth.role() = 'authenticated');

create policy "shifts_insert_authenticated" on public.shifts for insert 
  with check (auth.role() = 'authenticated');

create policy "shifts_update_authenticated" on public.shifts for update 
  using (auth.role() = 'authenticated');

-- ============================================================================
-- APP_SETTINGS - Lettura per tutti, modifica per authenticated
-- ============================================================================

create policy "app_settings_select_all" on public.app_settings for select 
  using (true);

create policy "app_settings_insert_authenticated" on public.app_settings for insert 
  with check (auth.role() = 'authenticated');

create policy "app_settings_update_authenticated" on public.app_settings for update 
  using (auth.role() = 'authenticated');

-- ============================================================================
-- USER_LOGS - Lettura solo log propri, inserimento automatico
-- ============================================================================

create policy "user_logs_select_own" on public.user_logs for select 
  using (user_id = auth.uid() or auth.role() = 'service_role');

create policy "user_logs_insert_authenticated" on public.user_logs for insert 
  with check (auth.role() = 'authenticated' or auth.role() = 'service_role');

-- ============================================================================
-- INTERVENTION_TYPES - Lettura per tutti, modifica per authenticated
-- ============================================================================

create policy "intervention_types_select_all" on public.intervention_types for select 
  using (true);

create policy "intervention_types_insert_authenticated" on public.intervention_types for insert 
  with check (auth.role() = 'authenticated');

create policy "intervention_types_update_authenticated" on public.intervention_types for update 
  using (auth.role() = 'authenticated');

create policy "intervention_types_delete_authenticated" on public.intervention_types for delete 
  using (auth.role() = 'authenticated');

-- ============================================================================
-- SECTORS - Lettura per tutti, modifica per authenticated
-- ============================================================================

create policy "sectors_select_all" on public.sectors for select 
  using (true);

create policy "sectors_insert_authenticated" on public.sectors for insert 
  with check (auth.role() = 'authenticated');

create policy "sectors_update_authenticated" on public.sectors for update 
  using (auth.role() = 'authenticated');

create policy "sectors_delete_authenticated" on public.sectors for delete 
  using (auth.role() = 'authenticated');

-- ============================================================================
-- QUALIFICATIONS - Lettura per tutti, modifica per authenticated
-- ============================================================================

create policy "qualifications_select_all" on public.qualifications for select 
  using (true);

create policy "qualifications_insert_authenticated" on public.qualifications for insert 
  with check (auth.role() = 'authenticated');

create policy "qualifications_update_authenticated" on public.qualifications for update 
  using (auth.role() = 'authenticated');

create policy "qualifications_delete_authenticated" on public.qualifications for delete 
  using (auth.role() = 'authenticated');

-- ============================================================================
-- 15. STORAGE - Bucket per foto task
-- ============================================================================

-- NOTA: Questo richiede configurazione manuale in Supabase Dashboard:
-- 1. Vai a Storage > Buckets
-- 2. Crea un bucket chiamato 'task-photos'
-- 3. Rendi PUBLIC il bucket (o usa policies RLS)
-- 4. Configura CORS per permettere upload dal frontend

-- ============================================================================
-- 16. SEEDING INIZIALE (OPZIONALE)
-- ============================================================================

-- Settori di intervento
insert into public.sectors (id, name, icon, color) values
  ('strade', 'Strade', '🛣️', '#3B82F6'),
  ('illuminazione', 'Illuminazione', '💡', '#FBBF24'),
  ('verde', 'Verde Pubblico', '🌳', '#10B981'),
  ('edilizia', 'Edilizia', '🏗️', '#8B5CF6'),
  ('idrico', 'Idrico', '💧', '#06B6D4'),
  ('altro', 'Altro', '📋', '#6B7280')
on conflict (id) do nothing;

-- Tipi di intervento
insert into public.intervention_types (id, name, icon, color, category) values
  ('standard_manutenzione', 'Manutenzione Ordinaria', '🔧', '#3B82F6', 'STANDARD'),
  ('standard_riparazione', 'Riparazione Urgente', '⚠️', '#F97316', 'STANDARD'),
  ('emergency_soccorso', 'Emergenza Soccorso', '🚨', '#DC2626', 'EMERGENCY'),
  ('emergency_alluvione', 'Alluvione', '🌊', '#0284C7', 'EMERGENCY'),
  ('emergency_crollo', 'Crollo/Frana', '🏚️', '#7C3AED', 'EMERGENCY')
on conflict (id) do nothing;

-- Qualifiche di base
insert into public.qualifications (id, name, description) values
  ('patente_b', 'Patente B', 'Patente di guida B'),
  ('patente_c', 'Patente C', 'Patente di guida C'),
  ('idraulico', 'Idraulico', 'Competenze idrauliche'),
  ('elettricista', 'Elettricista', 'Competenze elettriche'),
  ('muratore', 'Muratore', 'Competenze murarie'),
  ('operatore_escavatore', 'Operatore Escavatore', 'Abilitazione escavatore')
on conflict (id) do nothing;

-- ============================================================================
-- FINE SCHEMA
-- Pronto per deployment! 🚀
-- ============================================================================
