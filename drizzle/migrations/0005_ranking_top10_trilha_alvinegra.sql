create view public.ranking with (security_invoker = true) as
select p.id, p.display_name, p.best_time_ms, p.equipped_skin,
  (row_number() over (order by p.best_time_ms desc, p.created_at, p.id))::integer as position
from public.profiles p
where p.best_time_ms > 0;

grant select on public.ranking to anon, authenticated;

create or replace function public.equip_trail(_trail text)
returns void
language plpgsql
security definer
set search_path to 'public'
as $$
declare _t text := nullif(trim(coalesce(_trail, '')), '');
begin
  if auth.uid() is null then raise exception 'Entre na sua conta'; end if;
  if _t is not null and _t not in ('money', 'natal', 'alvinegra') then raise exception 'Trilha não encontrada'; end if;
  update public.profiles set equipped_trail = _t where id = auth.uid();
end $$;