-- Minimal RLS patch for cross-device sync (tasks/messages/profiles)
-- Apply in Supabase SQL Editor

alter table public.profiles enable row level security;
alter table public.tasks enable row level security;
alter table public.messages enable row level security;

drop policy if exists "profiles_update_own" on public.profiles;
drop policy if exists "profiles_insert_own" on public.profiles;
drop policy if exists "tasks_insert_authenticated" on public.tasks;
drop policy if exists "tasks_delete_authenticated" on public.tasks;
drop policy if exists "messages_insert_authenticated" on public.messages;

create policy "profiles_update_own" on public.profiles for update
  using (auth.role() = 'authenticated');

create policy "profiles_insert_own" on public.profiles for insert
  with check (auth.role() = 'authenticated');

create policy "tasks_insert_authenticated" on public.tasks for insert
  with check (auth.role() = 'authenticated');

create policy "tasks_delete_authenticated" on public.tasks for delete
  using (auth.role() = 'authenticated');

create policy "messages_insert_authenticated" on public.messages for insert
  with check (auth.role() = 'authenticated');
