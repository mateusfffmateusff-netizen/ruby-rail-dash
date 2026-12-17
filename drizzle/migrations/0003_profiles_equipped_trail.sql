alter table public.profiles add column equipped_trail text;

create or replace function public.equip_trail(_trail text)
returns void
language plpgsql
security definer
set search_path to 'public'
as $$
begin
  if auth.uid() is null then raise exception 'Entre na sua conta'; end if;
  if _trail is not null and _trail not in ('money') then raise exception 'Trilha não encontrada'; end if;
  update public.profiles set equipped_trail = _trail where id = auth.uid();
end $$;

revoke execute on function public.equip_trail(text) from public, anon;
grant execute on function public.equip_trail(text) to authenticated, service_role;