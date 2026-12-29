-- ============================================================================
-- Novel Grimoire — Esquema de Base de Datos para Supabase (PostgreSQL)
-- ============================================================================
-- Instrucciones:
-- 1. Abre tu proyecto en Supabase -> SQL Editor -> New query.
-- 2. Pega y ejecuta este script completo.
-- 3. Verifica que las 6 tablas tengan RLS habilitado en Table Editor / Policies.
-- ============================================================================

-- Extensión para generación de UUIDs (normalmente habilitada por defecto en Supabase)
create extension if not exists pgcrypto;

-- ----------------------------------------------------------------------------
-- Función auxiliar para actualizar automáticamente updated_at
-- ----------------------------------------------------------------------------
create or replace function public.handle_updated_at()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  new.updated_at = timezone('utc', now());
  return new;
end;
$$;

-- ----------------------------------------------------------------------------
-- 1. Tabla: novels (Cuadernos de novelas)
-- ----------------------------------------------------------------------------
create table if not exists public.novels (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null check (char_length(trim(title)) > 0),
  author text default '',
  genre text default '',
  status text not null default 'Leyendo'
    check (status in ('Leyendo', 'En pausa', 'Terminada', 'Abandonada')),
  current_chapter integer not null default 0 check (current_chapter >= 0),
  reading_note text default '',
  synopsis text default '',
  updated_at timestamptz not null default timezone('utc', now()),
  created_at timestamptz not null default timezone('utc', now())
);

drop trigger if exists set_novels_updated_at on public.novels;
create trigger set_novels_updated_at
  before update on public.novels
  for each row
  execute function public.handle_updated_at();

create index if not exists idx_novels_user_id on public.novels(user_id);
create index if not exists idx_novels_user_updated on public.novels(user_id, updated_at desc);

-- ----------------------------------------------------------------------------
-- 2. Tabla: cultivation_categories (Categorías / Planos de Cultivo)
-- ----------------------------------------------------------------------------
create table if not exists public.cultivation_categories (
  id uuid primary key default gen_random_uuid(),
  novel_id uuid not null references public.novels(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null check (char_length(trim(name)) > 0),
  order_index integer not null default 0,
  created_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_cultivation_categories_novel_order
  on public.cultivation_categories(novel_id, order_index asc);
create index if not exists idx_cultivation_categories_user_id
  on public.cultivation_categories(user_id);

-- ----------------------------------------------------------------------------
-- 3. Tabla: cultivation_realms (Reinos de Cultivo, ordenados de menor a mayor)
-- ----------------------------------------------------------------------------
create table if not exists public.cultivation_realms (
  id uuid primary key default gen_random_uuid(),
  novel_id uuid not null references public.novels(id) on delete cascade,
  category_id uuid references public.cultivation_categories(id) on delete set null,
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null check (char_length(trim(name)) > 0),
  sub_stages text default '',
  description text default '',
  order_index integer not null default 0,
  created_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_cultivation_realms_novel_order
  on public.cultivation_realms(novel_id, order_index asc);
create index if not exists idx_cultivation_realms_category_order
  on public.cultivation_realms(category_id, order_index asc);
create index if not exists idx_cultivation_realms_user_id
  on public.cultivation_realms(user_id);

-- ----------------------------------------------------------------------------
-- 4. Tabla: world_entries (El Mundo / Worldbuilding)
-- ----------------------------------------------------------------------------
create table if not exists public.world_entries (
  id uuid primary key default gen_random_uuid(),
  novel_id uuid not null references public.novels(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  category text not null default 'Otros',
  name text not null check (char_length(trim(name)) > 0),
  parent_location text default '',
  description text default '',
  created_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_world_entries_novel_id
  on public.world_entries(novel_id);
create index if not exists idx_world_entries_user_id
  on public.world_entries(user_id);

-- ----------------------------------------------------------------------------
-- 5. Tabla: characters (Personajes)
-- ----------------------------------------------------------------------------
create table if not exists public.characters (
  id uuid primary key default gen_random_uuid(),
  novel_id uuid not null references public.novels(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null check (char_length(trim(name)) > 0),
  alias text default '',
  role text default 'Secundario',
  cultivation_level text default '',
  affiliation text default '',
  status text not null default 'Vivo'
    check (status in ('Vivo', 'Muerto', 'Desaparecido', 'Desconocido')),
  notes text default '',
  created_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_characters_novel_id
  on public.characters(novel_id);
create index if not exists idx_characters_user_id
  on public.characters(user_id);

-- ----------------------------------------------------------------------------
-- 6. Tabla: novel_notes (Notas Libres / Glosario)
-- ----------------------------------------------------------------------------
create table if not exists public.novel_notes (
  id uuid primary key default gen_random_uuid(),
  novel_id uuid not null references public.novels(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null check (char_length(trim(title)) > 0),
  tag text default '',
  content text default '',
  created_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_novel_notes_novel_id
  on public.novel_notes(novel_id);
create index if not exists idx_novel_notes_user_id
  on public.novel_notes(user_id);

-- ============================================================================
-- ROW LEVEL SECURITY (RLS)
-- Políticas estrictas: cada usuario autenticado solo accede a sus propios datos
-- ============================================================================

alter table public.novels enable row level security;
alter table public.cultivation_categories enable row level security;
alter table public.cultivation_realms enable row level security;
alter table public.world_entries enable row level security;
alter table public.characters enable row level security;
alter table public.novel_notes enable row level security;

-- ---- Policies: novels ----
drop policy if exists "novels_select_own" on public.novels;
create policy "novels_select_own" on public.novels
  for select to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "novels_insert_own" on public.novels;
create policy "novels_insert_own" on public.novels
  for insert to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "novels_update_own" on public.novels;
create policy "novels_update_own" on public.novels
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "novels_delete_own" on public.novels;
create policy "novels_delete_own" on public.novels
  for delete to authenticated
  using ((select auth.uid()) = user_id);

-- ---- Policies: cultivation_categories ----
drop policy if exists "cultivation_categories_select_own" on public.cultivation_categories;
create policy "cultivation_categories_select_own" on public.cultivation_categories
  for select to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "cultivation_categories_insert_own" on public.cultivation_categories;
create policy "cultivation_categories_insert_own" on public.cultivation_categories
  for insert to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "cultivation_categories_update_own" on public.cultivation_categories;
create policy "cultivation_categories_update_own" on public.cultivation_categories
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "cultivation_categories_delete_own" on public.cultivation_categories;
create policy "cultivation_categories_delete_own" on public.cultivation_categories
  for delete to authenticated
  using ((select auth.uid()) = user_id);

-- ---- Policies: cultivation_realms ----
drop policy if exists "cultivation_realms_select_own" on public.cultivation_realms;
create policy "cultivation_realms_select_own" on public.cultivation_realms
  for select to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "cultivation_realms_insert_own" on public.cultivation_realms;
create policy "cultivation_realms_insert_own" on public.cultivation_realms
  for insert to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "cultivation_realms_update_own" on public.cultivation_realms;
create policy "cultivation_realms_update_own" on public.cultivation_realms
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "cultivation_realms_delete_own" on public.cultivation_realms;
create policy "cultivation_realms_delete_own" on public.cultivation_realms
  for delete to authenticated
  using ((select auth.uid()) = user_id);

-- ---- Policies: world_entries ----
drop policy if exists "world_entries_select_own" on public.world_entries;
create policy "world_entries_select_own" on public.world_entries
  for select to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "world_entries_insert_own" on public.world_entries;
create policy "world_entries_insert_own" on public.world_entries
  for insert to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "world_entries_update_own" on public.world_entries;
create policy "world_entries_update_own" on public.world_entries
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "world_entries_delete_own" on public.world_entries;
create policy "world_entries_delete_own" on public.world_entries
  for delete to authenticated
  using ((select auth.uid()) = user_id);

-- ---- Policies: characters ----
drop policy if exists "characters_select_own" on public.characters;
create policy "characters_select_own" on public.characters
  for select to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "characters_insert_own" on public.characters;
create policy "characters_insert_own" on public.characters
  for insert to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "characters_update_own" on public.characters;
create policy "characters_update_own" on public.characters
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "characters_delete_own" on public.characters;
create policy "characters_delete_own" on public.characters
  for delete to authenticated
  using ((select auth.uid()) = user_id);

-- ---- Policies: novel_notes ----
drop policy if exists "novel_notes_select_own" on public.novel_notes;
create policy "novel_notes_select_own" on public.novel_notes
  for select to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "novel_notes_insert_own" on public.novel_notes;
create policy "novel_notes_insert_own" on public.novel_notes
  for insert to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "novel_notes_update_own" on public.novel_notes;
create policy "novel_notes_update_own" on public.novel_notes
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "novel_notes_delete_own" on public.novel_notes;
create policy "novel_notes_delete_own" on public.novel_notes
  for delete to authenticated
  using ((select auth.uid()) = user_id);
