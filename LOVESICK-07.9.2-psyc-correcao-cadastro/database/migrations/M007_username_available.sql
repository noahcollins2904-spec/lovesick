-- M007: checagem de disponibilidade de @usuário para visitantes (cadastro).
-- A política "Perfis visíveis" só vale para usuários logados; quem está
-- se cadastrando ainda é anônimo e não pode ler a tabela profiles.
-- Esta função devolve apenas verdadeiro/falso, sem expor nenhum dado do perfil.
create or replace function public.username_available(p_username text)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select not exists (
    select 1 from public.profiles where username = lower(trim(p_username))
  );
$$;

revoke all on function public.username_available(text) from public;
grant execute on function public.username_available(text) to anon, authenticated;
