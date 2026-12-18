-- LOVESICK | M001_rollback.sql
-- Executar somente se M001 foi aplicada e houver decisão explícita de rollback.
-- Restaura os privilégios registrados no inventário anterior à M001.

BEGIN;

-- 1. Restaurar privilégios estruturais nas tabelas legadas.
GRANT TRUNCATE, REFERENCES, TRIGGER, MAINTAIN
ON TABLE
  public.profiles,
  public.posts,
  public.likes,
  public.comments,
  public.follows,
  public.saved_posts,
  public.communities,
  public.community_members,
  public.channels,
  public.messages,
  public.notifications,
  public.lists,
  public.list_items
TO anon, authenticated, service_role;

-- 2. Restaurar privilégios padrão de tabelas futuras em public.
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public
  GRANT TRUNCATE, REFERENCES, TRIGGER, MAINTAIN
  ON TABLES TO anon, authenticated, service_role;

-- 3. Restaurar privilégios padrão de sequências futuras em public.
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public
  GRANT SELECT, UPDATE, USAGE
  ON SEQUENCES TO anon, authenticated, service_role;

-- 4. Restaurar EXECUTE padrão para funções futuras em public.
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public
  GRANT EXECUTE ON FUNCTIONS TO anon, authenticated, service_role;

-- 5. Restaurar ACLs das funções atuais.
GRANT EXECUTE ON FUNCTION public.handle_new_user()
  TO PUBLIC, anon, authenticated, service_role;

GRANT EXECUTE ON FUNCTION public.protect_profile_role()
  TO PUBLIC, anon, authenticated, service_role;

GRANT EXECUTE ON FUNCTION public.is_admin()
  TO PUBLIC, anon, authenticated, service_role;

COMMIT;
