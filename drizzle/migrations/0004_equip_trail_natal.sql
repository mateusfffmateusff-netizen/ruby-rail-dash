create or replace function public.equip_trail(_trail text)
returns void
language plpgsql
security definer
set search_path to 'public'
as $$
declare _t text := nullif(trim(coalesce(_trail, '')), '');
begin
  if auth.uid() is null then raise exception 'Entre na sua conta'; end if;
  if _t is not null and _t not in ('money', 'natal') then raise exception 'Trilha não encontrada'; end if;
  update public.profiles set equipped_trail = _t where id = auth.uid();
end $$;