-- Meu Ano: esquema completo do banco.
-- Rode tudo de uma vez em Supabase > SQL Editor > New query > Run.
-- Pode rodar de novo sem problema (usa "if not exists").

create extension if not exists pgcrypto;

-- ============ PERFIL ============
create table if not exists public.profiles (
  id uuid primary key references auth.users on delete cascade,
  name text,
  username text,
  bio text,
  sign text,
  birthday date,
  avatar_path text,
  cover_path text,
  pins jsonb not null default '[]',
  areas jsonb not null default '["Espiritualidade","Saúde física","Saúde mental","Família","Relacionamento","Amizades","Carreira","Finanças","Lazer","Crescimento pessoal"]',
  widget_token text unique default encode(gen_random_bytes(18), 'hex'),
  onboarded boolean not null default false,
  theme text not null default 'rosa',
  nickname text,
  created_at timestamptz not null default now()
);

create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, name) values (new.id, split_part(new.email, '@', 1))
  on conflict (id) do nothing;
  insert into public.habits (user_id, name, kind, target, unit, position) values
    (new.id, 'Academia', 'check', 1, null, 0),
    (new.id, 'Água', 'count', 8, 'copos', 1),
    (new.id, 'Leitura', 'count', 30, 'páginas', 2);
  return new;
end $$;

-- ============ HÁBITOS / DIA ============
create table if not exists public.habits (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  name text not null,
  kind text not null default 'check' check (kind in ('check','count')),
  target numeric not null default 1,
  unit text,
  position int not null default 0,
  archived boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.habit_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  habit_id uuid not null references public.habits on delete cascade,
  day date not null,
  value numeric not null default 0,
  unique (habit_id, day)
);

create table if not exists public.days (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  day date not null,
  mood int check (mood between 1 and 5),
  note text,
  gratitude text,
  journal text,
  learned text,
  updated_at timestamptz not null default now(),
  unique (user_id, day)
);

create table if not exists public.todos (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  day date not null,
  title text not null,
  done boolean not null default false,
  created_at timestamptz not null default now()
);

-- ============ METAS / ÁREAS ============
create table if not exists public.goals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  year int not null,
  title text not null,
  area text,
  due date,
  why text,
  progress int not null default 0,
  done boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.year_notes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  year int not null,
  word text,
  feel text,
  unique (user_id, year)
);

create table if not exists public.life_ratings (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  month text not null, -- 'YYYY-MM'
  scores jsonb not null default '{}',
  note text,
  unique (user_id, month)
);

-- ============ ESTUDOS ============
create table if not exists public.subjects (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  name text not null,
  color text not null default '#ff8fb1',
  week_goal_min int not null default 300,
  created_at timestamptz not null default now()
);

create table if not exists public.study_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  subject_id uuid references public.subjects on delete cascade,
  day date not null,
  minutes numeric not null,
  note text,
  created_at timestamptz not null default now()
);

create table if not exists public.study_goals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  subject_id uuid references public.subjects on delete cascade,
  title text not null,
  due date,
  done boolean not null default false,
  created_at timestamptz not null default now()
);

-- ============ LIVROS ============
create table if not exists public.book_collections (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  name text not null,
  description text,
  review text,
  rating numeric,
  created_at timestamptz not null default now()
);

create table if not exists public.books (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  title text not null,
  author text,
  cover_path text,
  total_pages int,
  pages_read int not null default 0,
  status text not null default 'quero' check (status in ('quero','lendo','lido','abandonado')),
  rating numeric,
  review text,
  favorite boolean not null default false,
  collection_id uuid references public.book_collections on delete set null,
  series_order int,
  started date,
  finished date,
  created_at timestamptz not null default now()
);

create table if not exists public.reading_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  book_id uuid not null references public.books on delete cascade,
  day date not null,
  pages int not null,
  note text,
  created_at timestamptz not null default now()
);

-- ============ FILMES / SÉRIES / ANIMES ============
create table if not exists public.media (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  title text not null,
  kind text not null default 'filme',
  status text not null default 'quero',
  rating numeric,
  review text,
  scenery text,
  favorite boolean not null default false,
  cover_path text,
  year int,
  platform text,
  created_at timestamptz not null default now()
);

create table if not exists public.media_characters (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  media_id uuid not null references public.media on delete cascade,
  name text not null,
  review text,
  rating numeric,
  favorite boolean not null default false,
  image_path text,
  created_at timestamptz not null default now()
);

create table if not exists public.media_episodes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  media_id uuid not null references public.media on delete cascade,
  season int not null default 1,
  number int not null default 1,
  title text,
  rating numeric,
  review text,
  watched_on date,
  created_at timestamptz not null default now()
);

create table if not exists public.media_images (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  media_id uuid references public.media on delete cascade,
  path text not null,
  caption text,
  created_at timestamptz not null default now()
);

-- ============ POSTAGENS DO PERFIL ============
create table if not exists public.posts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  body text,
  images jsonb not null default '[]',
  created_at timestamptz not null default now()
);

-- O gatilho precisa da tabela habits, então fica depois dela
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- ============ SEGURANÇA: cada pessoa só vê o que é seu ============
alter table public.profiles enable row level security;
drop policy if exists "own profile" on public.profiles;
create policy "own profile" on public.profiles for all
  using (id = auth.uid()) with check (id = auth.uid());

do $$
declare t text;
begin
  foreach t in array array['habits','habit_logs','days','todos','goals','year_notes','life_ratings',
    'subjects','study_sessions','study_goals','book_collections','books','reading_logs',
    'media','media_characters','media_episodes','media_images','posts']
  loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists "own rows" on public.%I', t);
    execute format('create policy "own rows" on public.%I for all using (user_id = auth.uid()) with check (user_id = auth.uid())', t);
    execute format('create index if not exists %I on public.%I (user_id)', t || '_user_idx', t);
  end loop;
end $$;

-- ============ FOTOS E GIFS (privados) ============
insert into storage.buckets (id, name, public) values ('uploads', 'uploads', false)
on conflict (id) do nothing;

drop policy if exists "own uploads read" on storage.objects;
drop policy if exists "own uploads write" on storage.objects;
drop policy if exists "own uploads update" on storage.objects;
drop policy if exists "own uploads delete" on storage.objects;
create policy "own uploads read" on storage.objects for select
  using (bucket_id = 'uploads' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "own uploads write" on storage.objects for insert
  with check (bucket_id = 'uploads' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "own uploads update" on storage.objects for update
  using (bucket_id = 'uploads' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "own uploads delete" on storage.objects for delete
  using (bucket_id = 'uploads' and (storage.foldername(name))[1] = auth.uid()::text);

-- v2: cores/estilo personalizados e área da vida de cada hábito
alter table public.profiles add column if not exists style jsonb;
alter table public.habits add column if not exists area text;

-- v3: telas no estilo MyDramaList, metas detalhadas, lista de desejos, humor completo e senha do diário
alter table public.media
  add column if not exists episodes_total int,
  add column if not exists episodes_watched int not null default 0,
  add column if not exists ep_minutes int,
  add column if not exists started_on date,
  add column if not exists finished_on date,
  add column if not exists rewatches int not null default 0,
  add column if not exists priority text,
  add column if not exists country text,
  add column if not exists genres text,
  add column if not exists notes text;

create table if not exists public.watch_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  media_id uuid not null references public.media on delete cascade,
  day date not null default current_date,
  episodes int not null default 0,
  minutes int not null default 0,
  created_at timestamptz not null default now()
);
create index if not exists watch_logs_day_idx on public.watch_logs (user_id, day);

alter table public.goals
  add column if not exists steps jsonb not null default '[]',
  add column if not exists target numeric,
  add column if not exists current numeric,
  add column if not exists unit text,
  add column if not exists reward text,
  add column if not exists priority text;

create table if not exists public.wishlist (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  title text not null,
  area text,
  kind text not null default 'ter',
  price numeric,
  saved numeric not null default 0,
  link text,
  image_path text,
  priority text not null default 'media',
  status text not null default 'quero',
  target_date date,
  achieved_on date,
  note text,
  created_at timestamptz not null default now()
);

alter table public.days
  add column if not exists emotions text[] not null default '{}',
  add column if not exists energy int,
  add column if not exists factors text[] not null default '{}',
  add column if not exists sleep_hours numeric;

alter table public.profiles add column if not exists diary_lock jsonb;

do $$
declare t text;
begin
  foreach t in array array['watch_logs','wishlist']
  loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists "own rows" on public.%I', t);
    execute format('create policy "own rows" on public.%I for all using (user_id = auth.uid()) with check (user_id = auth.uid())', t);
    execute format('create index if not exists %I on public.%I (user_id)', t || '_user_idx', t);
  end loop;
end $$;

-- v4: planner, água, metas de atividade, alimentação, peso, cronograma capilar, bem-estar, etiquetas, avisos e busca automática.
-- Só acrescenta coisas: não apaga nem altera nenhum registro. Pode rodar de novo sem problema.
alter table public.profiles
  add column if not exists height_cm numeric,
  add column if not exists weight_goal numeric,
  add column if not exists water_goal_ml int not null default 2000,
  add column if not exists hair_plan jsonb,
  add column if not exists widget jsonb,
  add column if not exists auto_move boolean not null default true,
  add column if not exists tz text not null default 'America/Fortaleza';

alter table public.todos alter column day drop not null;
alter table public.todos
  add column if not exists note text,
  add column if not exists priority text,
  add column if not exists list text,
  add column if not exists kind text not null default 'tarefa',
  add column if not exists time text,
  add column if not exists remind boolean not null default false,
  add column if not exists remind_before int not null default 0,
  add column if not exists last_slot text not null default '',
  add column if not exists repeat text,
  add column if not exists orig_day date,
  add column if not exists moved int not null default 0,
  add column if not exists tags text[] not null default '{}';

alter table public.wishlist add column if not exists list text, add column if not exists tags text[] not null default '{}';
alter table public.days add column if not exists wellbeing jsonb not null default '{}', add column if not exists tags text[] not null default '{}';

alter table public.books
  add column if not exists year int,
  add column if not exists tags text[] not null default '{}',
  add column if not exists synopsis text,
  add column if not exists source_ref text;

alter table public.media
  add column if not exists seasons int,
  add column if not exists minutes_in int not null default 0,
  add column if not exists tags text[] not null default '{}',
  add column if not exists synopsis text,
  add column if not exists source_ref text;

create table if not exists public.water_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  day date not null,
  ml int not null check (ml > 0),
  created_at timestamptz not null default now()
);

create table if not exists public.body_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  day date not null,
  weight numeric, waist numeric, hip numeric, chest numeric, arm numeric, thigh numeric,
  note text,
  created_at timestamptz not null default now(),
  unique (user_id, day)
);

create table if not exists public.activity_goals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  kind text not null,
  per_week int not null default 3 check (per_week between 1 and 14),
  created_at timestamptz not null default now(),
  unique (user_id, kind)
);

create table if not exists public.activities (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  day date not null,
  kind text not null,
  minutes numeric,
  distance_km numeric,
  note text,
  tags text[] not null default '{}',
  created_at timestamptz not null default now()
);

create table if not exists public.food_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  day date not null,
  time text,
  kind text not null,
  title text,
  reasons text[] not null default '{}',
  note text,
  tags text[] not null default '{}',
  created_at timestamptz not null default now()
);

create table if not exists public.book_comments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  book_id uuid not null references public.books on delete cascade,
  day date not null,
  page int,
  kind text not null default 'comentario',
  body text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.tags (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  name text not null,
  color text not null default '#b59cff',
  created_at timestamptz not null default now(),
  unique (user_id, name)
);

create table if not exists public.reminders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  kind text not null,
  title text not null,
  mode text not null default 'horarios' check (mode in ('horarios','intervalo')),
  times text[] not null default '{}',
  every_min int check (every_min between 15 and 720),
  start_time text,
  end_time text,
  weekdays int[] not null default '{}',
  enabled boolean not null default true,
  last_slot text not null default '',
  created_at timestamptz not null default now()
);

create table if not exists public.hair_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  day date not null,
  kind text not null,
  products text,
  rating int check (rating between 1 and 5),
  note text,
  photo_path text,
  tags text[] not null default '{}',
  created_at timestamptz not null default now(),
  unique (user_id, day)
);

do $$
declare t text;
begin
  foreach t in array array['water_logs','body_logs','activity_goals','activities','food_logs','book_comments','tags','reminders','hair_logs']
  loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists "own rows" on public.%I', t);
    execute format('create policy "own rows" on public.%I for all using (user_id = auth.uid()) with check (user_id = auth.uid())', t);
    execute format('create index if not exists %I on public.%I (user_id)', t || '_user_idx', t);
  end loop;
end $$;
create index if not exists water_logs_day_idx on public.water_logs (user_id, day);
create index if not exists activities_day_idx on public.activities (user_id, day);
create index if not exists food_logs_day_idx on public.food_logs (user_id, day);

-- Aparelhos que recebem avisos e chaves internas: sem política de acesso, só o servidor do app lê.
create table if not exists public.push_subscriptions (
  endpoint text primary key,
  user_id uuid not null references auth.users on delete cascade,
  p256dh text not null,
  auth text not null,
  created_at timestamptz not null default now()
);
create table if not exists public.app_secrets (key text primary key, value text not null);
alter table public.push_subscriptions enable row level security;
alter table public.app_secrets enable row level security;
insert into public.app_secrets (key, value) values ('cron', encode(gen_random_bytes(16), 'hex')) on conflict (key) do nothing;

-- O nome digitado ao criar o perfil já entra na conta nova.
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, name) values (new.id, coalesce(nullif(left(trim(new.raw_user_meta_data->>'name'), 80), ''), split_part(new.email, '@', 1)))
  on conflict (id) do nothing;
  insert into public.habits (user_id, name, kind, target, unit, position) values
    (new.id, 'Academia', 'check', 1, null, 0),
    (new.id, 'Água', 'count', 8, 'copos', 1),
    (new.id, 'Leitura', 'count', 30, 'páginas', 2);
  return new;
end $$;
