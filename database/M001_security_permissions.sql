-- LOVESICK | M001_security_permissions.sql
-- REVIEW DRAFT ONLY. Do not execute until explicitly approved.
-- Scope: privileges in public; no table/data/policy/trigger/function-definition changes.
-- Run as the database owner (postgres) in a controlled maintenance window.

BEGIN;

DO $$
DECLARE
  expected_tables text[] := ARRAY[
    'profiles', 'posts', 'likes', 'comments', 'follows',
    'saved_posts', 'communities', 'community_members',
    'channels', 'messages', 'notifications', 'lists', 'list_items'
  ];
  missing_tables text[];
BEGIN
  SELECT array_agg(x.table_name)
    INTO missing_tables
  FROM unnest(expected_tables) AS x(table_name)
  WHERE to_regclass(format('public.%I', x.table_name)) IS NULL;

  IF missing_tables IS NOT NULL THEN
    RAISE EXCEPTION 'M001 abortada. Tabelas ausentes: %', missing_tables;
  END IF;

  IF to_regprocedure('public.handle_new_user()') IS NULL
     OR to_regprocedure('public.is_admin()') IS NULL
     OR to_regprocedure('public.protect_profile_role()') IS NULL THEN
    RAISE EXCEPTION 'M001 abortada: uma ou mais funções esperadas não existem.';
  END IF;
END
$$;

-- A. Remover privilégios estruturais das tabelas legadas.
-- DML (SELECT/INSERT/UPDATE/DELETE) é preservado nesta fase.
REVOKE TRUNCATE, REFERENCES, TRIGGER, MAINTAIN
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
FROM anon, authenticated, service_role;

-- B. Aplicar a mesma restrição a futuras tabelas criadas por postgres em public.
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public
  REVOKE TRUNCATE, REFERENCES, TRIGGER, MAINTAIN
  ON TABLES FROM anon, authenticated, service_role;

-- C. A arquitetura LOVESICK usa UUIDs; não conceder acesso padrão
-- a sequências futuras em public. Se um módulo vier a usar sequences,
-- conceder somente o privilégio estritamente necessário nesse módulo.
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public
  REVOKE SELECT, UPDATE, USAGE
  ON SEQUENCES FROM anon, authenticated, service_role;

-- D. Reduzir EXECUTE nas funções atuais.
-- Trigger functions não precisam de EXECUTE dos usuários da aplicação
-- para que os triggers já criados continuem disparando.
REVOKE EXECUTE ON FUNCTION public.handle_new_user()
  FROM PUBLIC, anon, authenticated, service_role;

REVOKE EXECUTE ON FUNCTION public.protect_profile_role()
  FROM PUBLIC, anon, authenticated, service_role;

-- is_admin() é chamada pelas políticas RLS autenticadas.
REVOKE EXECUTE ON FUNCTION public.is_admin()
  FROM PUBLIC, anon;

GRANT EXECUTE ON FUNCTION public.is_admin()
  TO authenticated, service_role;

-- E. Reduzir os privilégios padrão de funções futuras em public.
-- Observação: o EXECUTE implícito de PUBLIC no PostgreSQL não é removido
-- aqui, pois isso exigiria uma alteração GLOBAL para todas as schemas
-- nas funções criadas por postgres. Cada nova função deve receber
-- REVOKE EXECUTE FROM PUBLIC explicitamente na sua própria migration.

ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public
  REVOKE EXECUTE ON FUNCTIONS FROM anon, authenticated, service_role;

COMMIT;
