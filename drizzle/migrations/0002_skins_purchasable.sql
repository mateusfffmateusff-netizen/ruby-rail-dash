ALTER TABLE public.skins ADD COLUMN purchasable boolean NOT NULL DEFAULT true;

CREATE OR REPLACE FUNCTION public.buy_skin(_skin text)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare _price integer; _coins integer; _purchasable boolean;
begin
  if auth.uid() is null then raise exception 'Entre na sua conta'; end if;
  select price, purchasable into _price, _purchasable from public.skins where id = _skin;
  if not found then raise exception 'Personagem não encontrado'; end if;
  if not _purchasable then raise exception 'Este personagem não está à venda'; end if;
  if exists (select 1 from public.owned_skins where user_id = auth.uid() and skin_id = _skin) then
    raise exception 'Você já tem este personagem';
  end if;
  update public.profiles set coins = coins - _price where id = auth.uid() and coins >= _price returning coins into _coins;
  if not found then raise exception 'Moedas insuficientes'; end if;
  insert into public.owned_skins (user_id, skin_id) values (auth.uid(), _skin);
  return _coins;
end $function$;