
create type public.app_role as enum ('admin', 'user');
create type public.badge_kind as enum ('verified', 'creator', 'admin');

-- roles
create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  role public.app_role not null,
  unique (user_id, role)
);
grant select on public.user_roles to authenticated;
grant all on public.user_roles to service_role;
alter table public.user_roles enable row level security;
create policy "Users read own roles" on public.user_roles for select to authenticated
  using (user_id = (select auth.uid()));

create or replace function public.has_role(_user_id uuid, _role public.app_role)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.user_roles where user_id = _user_id and role = _role)
$$;
revoke execute on function public.has_role(uuid, public.app_role) from public, anon;
grant execute on function public.has_role(uuid, public.app_role) to authenticated, service_role;

-- skins catalogue
create table public.skins (
  id text primary key,
  name text not null,
  price integer not null default 0,
  sort integer not null default 0
);
grant select on public.skins to anon, authenticated;
grant all on public.skins to service_role;
alter table public.skins enable row level security;
create policy "Anyone reads skins" on public.skins for select to anon, authenticated using (true);
insert into public.skins (id, name, price, sort) values
  ('volt', 'Volt', 0, 1),
  ('byte', 'Byte', 500, 2),
  ('kage', 'Kage', 1200, 3),
  ('nova', 'Nova', 2500, 4),
  ('rex', 'Rex Dourado', 5000, 5);

-- maps
create table public.maps (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  sky_color text not null default '#07061a',
  fog_color text not null default '#120a35',
  ground_color text not null default '#15122b',
  accent_color text not null default '#7c3aed',
  train_color text not null default '#2563eb',
  speed_mul numeric not null default 1,
  is_free boolean not null default true,
  published boolean not null default false,
  created_at timestamptz not null default now()
);
grant select on public.maps to anon;
grant select, insert, update, delete on public.maps to authenticated;
grant all on public.maps to service_role;
alter table public.maps enable row level security;
create policy "Guests read published maps" on public.maps for select to anon using (published);
create policy "Players read published maps" on public.maps for select to authenticated
  using (published or (select public.has_role((select auth.uid()), 'admin')));
create policy "Admins insert maps" on public.maps for insert to authenticated
  with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admins update maps" on public.maps for update to authenticated
  using ((select public.has_role((select auth.uid()), 'admin')))
  with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admins delete maps" on public.maps for delete to authenticated
  using ((select public.has_role((select auth.uid()), 'admin')));
insert into public.maps (id, name, published) values
  ('00000000-0000-0000-0000-000000000001', 'Estação Central', true);

-- profiles
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null,
  coins integer not null default 0,
  best_time_ms integer not null default 0,
  runs_count integer not null default 0,
  equipped_skin text not null default 'volt' references public.skins(id),
  equipped_map uuid references public.maps(id) on delete set null,
  created_at timestamptz not null default now()
);
create index profiles_best_time_idx on public.profiles (best_time_ms desc);
create index profiles_equipped_map_idx on public.profiles (equipped_map);
grant select on public.profiles to anon, authenticated;
grant all on public.profiles to service_role;
alter table public.profiles enable row level security;
create policy "Anyone reads profiles" on public.profiles for select to anon, authenticated using (true);

-- badges
create table public.player_badges (
  user_id uuid not null references public.profiles(id) on delete cascade,
  badge public.badge_kind not null,
  created_at timestamptz not null default now(),
  primary key (user_id, badge)
);
grant select on public.player_badges to anon;
grant select, insert, delete on public.player_badges to authenticated;
grant all on public.player_badges to service_role;
alter table public.player_badges enable row level security;
create policy "Guests read badges" on public.player_badges for select to anon using (true);
create policy "Players read badges" on public.player_badges for select to authenticated using (true);
create policy "Admins give badges" on public.player_badges for insert to authenticated
  with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admins remove badges" on public.player_badges for delete to authenticated
  using ((select public.has_role((select auth.uid()), 'admin')));

-- owned skins
create table public.owned_skins (
  user_id uuid not null references public.profiles(id) on delete cascade,
  skin_id text not null references public.skins(id),
  acquired_at timestamptz not null default now(),
  primary key (user_id, skin_id)
);
create index owned_skins_skin_idx on public.owned_skins (skin_id);
grant select on public.owned_skins to authenticated;
grant all on public.owned_skins to service_role;
alter table public.owned_skins enable row level security;
create policy "Read own skins or admin" on public.owned_skins for select to authenticated
  using (user_id = (select auth.uid()) or (select public.has_role((select auth.uid()), 'admin')));

-- owned maps
create table public.owned_maps (
  user_id uuid not null references public.profiles(id) on delete cascade,
  map_id uuid not null references public.maps(id) on delete cascade,
  acquired_at timestamptz not null default now(),
  primary key (user_id, map_id)
);
create index owned_maps_map_idx on public.owned_maps (map_id);
grant select on public.owned_maps to authenticated;
grant all on public.owned_maps to service_role;
alter table public.owned_maps enable row level security;
create policy "Read own maps or admin" on public.owned_maps for select to authenticated
  using (user_id = (select auth.uid()) or (select public.has_role((select auth.uid()), 'admin')));

-- codes
create table public.codes (
  id uuid primary key default gen_random_uuid(),
  code text not null,
  reward_coins integer not null default 0,
  reward_skin text references public.skins(id),
  reward_map uuid references public.maps(id) on delete set null,
  expires_at timestamptz,
  max_uses integer,
  uses integer not null default 0,
  active boolean not null default true,
  created_at timestamptz not null default now()
);
create unique index codes_code_upper_idx on public.codes (upper(code));
create index codes_reward_skin_idx on public.codes (reward_skin);
create index codes_reward_map_idx on public.codes (reward_map);
grant select, insert, update, delete on public.codes to authenticated;
grant all on public.codes to service_role;
alter table public.codes enable row level security;
create policy "Admins read codes" on public.codes for select to authenticated
  using ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admins insert codes" on public.codes for insert to authenticated
  with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admins update codes" on public.codes for update to authenticated
  using ((select public.has_role((select auth.uid()), 'admin')))
  with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admins delete codes" on public.codes for delete to authenticated
  using ((select public.has_role((select auth.uid()), 'admin')));

create table public.code_redemptions (
  code_id uuid not null references public.codes(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  redeemed_at timestamptz not null default now(),
  primary key (code_id, user_id)
);
create index code_redemptions_user_idx on public.code_redemptions (user_id);
grant select on public.code_redemptions to authenticated;
grant all on public.code_redemptions to service_role;
alter table public.code_redemptions enable row level security;
create policy "Read own redemptions or admin" on public.code_redemptions for select to authenticated
  using (user_id = (select auth.uid()) or (select public.has_role((select auth.uid()), 'admin')));

-- announcements
create table public.announcements (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  body text not null default '',
  active boolean not null default true,
  created_at timestamptz not null default now()
);
create index announcements_created_idx on public.announcements (created_at desc);
grant select on public.announcements to anon;
grant select, insert, update, delete on public.announcements to authenticated;
grant all on public.announcements to service_role;
alter table public.announcements enable row level security;
create policy "Guests read active announcements" on public.announcements for select to anon using (active);
create policy "Players read announcements" on public.announcements for select to authenticated
  using (active or (select public.has_role((select auth.uid()), 'admin')));
create policy "Admins insert announcements" on public.announcements for insert to authenticated
  with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admins update announcements" on public.announcements for update to authenticated
  using ((select public.has_role((select auth.uid()), 'admin')))
  with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admins delete announcements" on public.announcements for delete to authenticated
  using ((select public.has_role((select auth.uid()), 'admin')));

-- runs
create table public.runs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  started_at timestamptz not null default now(),
  finished_at timestamptz,
  duration_ms integer,
  reward integer
);
create index runs_user_started_idx on public.runs (user_id, started_at desc);
grant select on public.runs to authenticated;
grant all on public.runs to service_role;
alter table public.runs enable row level security;
create policy "Read own runs or admin" on public.runs for select to authenticated
  using (user_id = (select auth.uid()) or (select public.has_role((select auth.uid()), 'admin')));

-- signup: profile + starter skin
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
declare _name text;
begin
  _name := left(coalesce(
    nullif(trim(new.raw_user_meta_data->>'display_name'), ''),
    nullif(trim(new.raw_user_meta_data->>'full_name'), ''),
    nullif(split_part(coalesce(new.email, ''), '@', 1), ''),
    'Jogador'), 24);
  insert into public.profiles (id, display_name) values (new.id, _name) on conflict do nothing;
  insert into public.owned_skins (user_id, skin_id) values (new.id, 'volt') on conflict do nothing;
  if new.email_confirmed_at is not null and lower(new.email) = 'mateuslindo123mateus155@gmail.com' then
    insert into public.user_roles (user_id, role) values (new.id, 'admin') on conflict do nothing;
    insert into public.player_badges (user_id, badge) values (new.id, 'admin') on conflict do nothing;
  end if;
  return new;
end $$;

create or replace function public.handle_user_confirmed()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.email_confirmed_at is not null and lower(new.email) = 'mateuslindo123mateus155@gmail.com' then
    insert into public.user_roles (user_id, role) values (new.id, 'admin') on conflict do nothing;
    insert into public.player_badges (user_id, badge)
      select new.id, 'admin' where exists (select 1 from public.profiles where id = new.id)
      on conflict do nothing;
  end if;
  return new;
end $$;
revoke execute on function public.handle_new_user() from public, anon, authenticated;
revoke execute on function public.handle_user_confirmed() from public, anon, authenticated;

create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();
create trigger on_auth_user_confirmed after update of email_confirmed_at, email on auth.users
  for each row execute function public.handle_user_confirmed();

-- player actions
create or replace function public.start_run()
returns uuid language plpgsql security definer set search_path = public as $$
declare _id uuid;
begin
  if auth.uid() is null then raise exception 'Entre na sua conta'; end if;
  insert into public.runs (user_id) values (auth.uid()) returning id into _id;
  return _id;
end $$;

create or replace function public.finish_run(_run uuid, _duration_ms integer)
returns jsonb language plpgsql security definer set search_path = public as $$
declare r public.runs; _max integer; _d integer; _s integer; _mult numeric; _reward integer;
  _old_best integer; _coins integer; _best integer;
begin
  if auth.uid() is null then raise exception 'Entre na sua conta'; end if;
  select * into r from public.runs where id = _run and user_id = auth.uid() and finished_at is null for update;
  if not found then raise exception 'Partida não encontrada'; end if;
  _max := least(extract(epoch from (now() - r.started_at)) * 1000 + 3000, 2000000000)::integer;
  _d := greatest(0, least(coalesce(_duration_ms, 0), _max));
  _s := _d / 1000;
  _mult := least(10, 1 + floor(_s / 10.0) * 0.5);
  _reward := floor(_s * _mult)::integer;
  update public.runs set finished_at = now(), duration_ms = _d, reward = _reward where id = _run;
  select best_time_ms into _old_best from public.profiles where id = auth.uid() for update;
  update public.profiles
    set coins = coins + _reward, runs_count = runs_count + 1, best_time_ms = greatest(best_time_ms, _d)
    where id = auth.uid() returning coins, best_time_ms into _coins, _best;
  return jsonb_build_object('reward', _reward, 'coins', _coins, 'best_time_ms', _best,
    'duration_ms', _d, 'new_record', _d > coalesce(_old_best, 0));
end $$;

create or replace function public.buy_skin(_skin text)
returns integer language plpgsql security definer set search_path = public as $$
declare _price integer; _coins integer;
begin
  if auth.uid() is null then raise exception 'Entre na sua conta'; end if;
  select price into _price from public.skins where id = _skin;
  if not found then raise exception 'Personagem não encontrado'; end if;
  if exists (select 1 from public.owned_skins where user_id = auth.uid() and skin_id = _skin) then
    raise exception 'Você já tem este personagem';
  end if;
  update public.profiles set coins = coins - _price where id = auth.uid() and coins >= _price returning coins into _coins;
  if not found then raise exception 'Moedas insuficientes'; end if;
  insert into public.owned_skins (user_id, skin_id) values (auth.uid(), _skin);
  return _coins;
end $$;

create or replace function public.equip_skin(_skin text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'Entre na sua conta'; end if;
  if not exists (select 1 from public.owned_skins where user_id = auth.uid() and skin_id = _skin) then
    raise exception 'Você ainda não tem este personagem';
  end if;
  update public.profiles set equipped_skin = _skin where id = auth.uid();
end $$;

create or replace function public.equip_map(_map uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'Entre na sua conta'; end if;
  if not exists (
    select 1 from public.maps m where m.id = _map and m.published and (
      m.is_free or exists (select 1 from public.owned_maps o where o.user_id = auth.uid() and o.map_id = m.id))
  ) then raise exception 'Mapa não disponível'; end if;
  update public.profiles set equipped_map = _map where id = auth.uid();
end $$;

create or replace function public.set_display_name(_name text)
returns void language plpgsql security definer set search_path = public as $$
declare _n text := trim(coalesce(_name, ''));
begin
  if auth.uid() is null then raise exception 'Entre na sua conta'; end if;
  if char_length(_n) < 3 or char_length(_n) > 24 then raise exception 'O nome precisa ter de 3 a 24 caracteres'; end if;
  update public.profiles set display_name = _n where id = auth.uid();
end $$;

create or replace function public.redeem_code(_code text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare c public.codes; _map_name text; _skin_name text;
begin
  if auth.uid() is null then raise exception 'Entre na sua conta'; end if;
  select * into c from public.codes where upper(code) = upper(trim(coalesce(_code, ''))) for update;
  if not found then raise exception 'Código inválido'; end if;
  if not c.active then raise exception 'Código desativado'; end if;
  if c.expires_at is not null and c.expires_at <= now() then raise exception 'Código expirado'; end if;
  if exists (select 1 from public.code_redemptions where code_id = c.id and user_id = auth.uid()) then
    raise exception 'Você já resgatou este código';
  end if;
  if c.max_uses is not null and c.uses >= c.max_uses then raise exception 'Código esgotado'; end if;
  insert into public.code_redemptions (code_id, user_id) values (c.id, auth.uid());
  update public.codes set uses = uses + 1 where id = c.id;
  if c.reward_coins > 0 then
    update public.profiles set coins = coins + c.reward_coins where id = auth.uid();
  end if;
  if c.reward_skin is not null then
    insert into public.owned_skins (user_id, skin_id) values (auth.uid(), c.reward_skin) on conflict do nothing;
    select name into _skin_name from public.skins where id = c.reward_skin;
  end if;
  if c.reward_map is not null then
    insert into public.owned_maps (user_id, map_id) values (auth.uid(), c.reward_map) on conflict do nothing;
    select name into _map_name from public.maps where id = c.reward_map;
  end if;
  return jsonb_build_object('coins', c.reward_coins, 'skin', _skin_name, 'map', _map_name);
end $$;

-- admin actions
create or replace function public.admin_grant_coins(_user uuid, _amount integer)
returns integer language plpgsql security definer set search_path = public as $$
declare _coins integer;
begin
  if not public.has_role(auth.uid(), 'admin') then raise exception 'Acesso negado'; end if;
  update public.profiles set coins = greatest(0, coins + _amount) where id = _user returning coins into _coins;
  if not found then raise exception 'Jogador não encontrado'; end if;
  return _coins;
end $$;

create or replace function public.admin_grant_skin(_user uuid, _skin text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.has_role(auth.uid(), 'admin') then raise exception 'Acesso negado'; end if;
  insert into public.owned_skins (user_id, skin_id) values (_user, _skin) on conflict do nothing;
end $$;

create or replace function public.admin_grant_map(_user uuid, _map uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.has_role(auth.uid(), 'admin') then raise exception 'Acesso negado'; end if;
  insert into public.owned_maps (user_id, map_id) values (_user, _map) on conflict do nothing;
end $$;

create or replace function public.admin_search_players(_q text)
returns table (id uuid, display_name text, email text, coins integer, best_time_ms integer,
  runs_count integer, created_at timestamptz, badges text[], skins text[])
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.has_role(auth.uid(), 'admin') then raise exception 'Acesso negado'; end if;
  return query
    select p.id, p.display_name, u.email::text, p.coins, p.best_time_ms, p.runs_count, p.created_at,
      coalesce((select array_agg(b.badge::text) from public.player_badges b where b.user_id = p.id), '{}'),
      coalesce((select array_agg(s.skin_id) from public.owned_skins s where s.user_id = p.id), '{}')
    from public.profiles p join auth.users u on u.id = p.id
    where coalesce(trim(_q), '') = '' or p.display_name ilike '%' || trim(_q) || '%' or u.email ilike '%' || trim(_q) || '%'
    order by p.best_time_ms desc, p.created_at desc
    limit 50;
end $$;

revoke execute on function public.start_run() from public, anon;
revoke execute on function public.finish_run(uuid, integer) from public, anon;
revoke execute on function public.buy_skin(text) from public, anon;
revoke execute on function public.equip_skin(text) from public, anon;
revoke execute on function public.equip_map(uuid) from public, anon;
revoke execute on function public.set_display_name(text) from public, anon;
revoke execute on function public.redeem_code(text) from public, anon;
revoke execute on function public.admin_grant_coins(uuid, integer) from public, anon;
revoke execute on function public.admin_grant_skin(uuid, text) from public, anon;
revoke execute on function public.admin_grant_map(uuid, uuid) from public, anon;
revoke execute on function public.admin_search_players(text) from public, anon;
grant execute on function public.start_run() to authenticated;
grant execute on function public.finish_run(uuid, integer) to authenticated;
grant execute on function public.buy_skin(text) to authenticated;
grant execute on function public.equip_skin(text) to authenticated;
grant execute on function public.equip_map(uuid) to authenticated;
grant execute on function public.set_display_name(text) to authenticated;
grant execute on function public.redeem_code(text) to authenticated;
grant execute on function public.admin_grant_coins(uuid, integer) to authenticated;
grant execute on function public.admin_grant_skin(uuid, text) to authenticated;
grant execute on function public.admin_grant_map(uuid, uuid) to authenticated;
grant execute on function public.admin_search_players(text) to authenticated;
