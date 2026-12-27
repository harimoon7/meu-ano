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
