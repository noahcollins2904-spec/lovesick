-- LOVESICK | M001_validation.sql
-- Somente leitura. Executar depois da M001 para verificar o resultado.

-- 1. Nenhum papel da aplicação deve manter privilégios estruturais
-- nas 13 tabelas legadas. Resultado esperado: zero linhas.
WITH legacy_tables(table_name) AS (
  VALUES
    ('profiles'), ('posts'), ('likes'), ('comments'), ('follows'),
    ('saved_posts'), ('communities'), ('community_members'),
    ('channels'), ('messages'), ('notifications'), ('lists'), ('list_items')
),
app_roles(role_name) AS (
  VALUES ('anon'), ('authenticated'), ('service_role')
),
structural_privileges(privilege_name) AS (
  VALUES ('TRUNCATE'), ('REFERENCES'), ('TRIGGER'), ('MAINTAIN')
)
SELECT
  t.table_name,
  r.role_name,
  p.privilege_name,
  has_table_privilege(
    r.role_name,
    format('public.%I', t.table_name),
    p.privilege_name
  ) AS still_granted
FROM legacy_tables t
CROSS JOIN app_roles r
CROSS JOIN structural_privileges p
WHERE has_table_privilege(
  r.role_name,
  format('public.%I', t.table_name),
  p.privilege_name
)
ORDER BY t.table_name, r.role_name, p.privilege_name;

-- 2. Confirmar que DML foi preservado nas 13 tabelas.
-- Esperado: zero linhas. Qualquer resultado indica privilégio DML ausente.
WITH legacy_tables(table_name) AS (
  VALUES
    ('profiles'), ('posts'), ('likes'), ('comments'), ('follows'),
    ('saved_posts'), ('communities'), ('community_members'),
    ('channels'), ('messages'), ('notifications'), ('lists'), ('list_items')
),
app_roles(role_name) AS (
  VALUES ('anon'), ('authenticated'), ('service_role')
),
dml_privileges(privilege_name) AS (
  VALUES ('SELECT'), ('INSERT'), ('UPDATE'), ('DELETE')
)
SELECT
  t.table_name,
  r.role_name,
  p.privilege_name,
  has_table_privilege(
    r.role_name,
    format('public.%I', t.table_name),
    p.privilege_name
  ) AS granted
FROM legacy_tables t
CROSS JOIN app_roles r
CROSS JOIN dml_privileges p
WHERE NOT has_table_privilege(
  r.role_name,
  format('public.%I', t.table_name),
  p.privilege_name
)
ORDER BY t.table_name, r.role_name, p.privilege_name;

-- Resultado esperado: zero linhas. Se houver linhas, investigar antes de prosseguir.

-- 3. Contagem das tabelas legadas. Esperado: 13.
SELECT count(*) AS legacy_tables
FROM information_schema.tables
WHERE table_schema = 'public'
  AND table_type = 'BASE TABLE'
  AND table_name IN (
    'profiles', 'posts', 'likes', 'comments', 'follows',
    'saved_posts', 'communities', 'community_members',
    'channels', 'messages', 'notifications', 'lists', 'list_items'
  );

-- 4. Contagem das políticas RLS legadas. Inventário informado: 38.
SELECT count(*) AS public_policies
FROM pg_policies
WHERE schemaname = 'public';

-- 5. RLS habilitado nas 13 tabelas. Esperado: 13.
SELECT count(*) AS tables_with_rls
FROM pg_class c
JOIN pg_namespace n ON n.oid = c.relnamespace
WHERE n.nspname = 'public'
  AND c.relkind = 'r'
  AND c.relname IN (
    'profiles', 'posts', 'likes', 'comments', 'follows',
    'saved_posts', 'communities', 'community_members',
    'channels', 'messages', 'notifications', 'lists', 'list_items'
  )
  AND c.relrowsecurity;

-- 6. Índices nas 13 tabelas. Inventário informado: 14.
SELECT count(*) AS legacy_indexes
FROM pg_indexes
WHERE schemaname = 'public'
  AND tablename IN (
    'profiles', 'posts', 'likes', 'comments', 'follows',
    'saved_posts', 'communities', 'community_members',
    'channels', 'messages', 'notifications', 'lists', 'list_items'
  );

-- 7. Os dois triggers esperados devem existir.
SELECT
  n.nspname AS schema_name,
  c.relname AS table_name,
  t.tgname AS trigger_name,
  t.tgenabled AS enabled
FROM pg_trigger t
JOIN pg_class c ON c.oid = t.tgrelid
JOIN pg_namespace n ON n.oid = c.relnamespace
WHERE NOT t.tgisinternal
  AND (
    (n.nspname = 'public' AND c.relname = 'profiles' AND t.tgname = 'protect_role')
    OR
    (n.nspname = 'auth' AND c.relname = 'users' AND t.tgname = 'on_auth_user_created')
  )
  AND t.tgenabled = 'O'
ORDER BY n.nspname, c.relname, t.tgname;

-- 8. Privilégios de execução das três funções.
SELECT
  p.oid::regprocedure AS function_name,
  r.rolname AS role_name,
  has_function_privilege(r.rolname, p.oid, 'EXECUTE') AS can_execute
FROM pg_proc p
JOIN pg_namespace n ON n.oid = p.pronamespace
CROSS JOIN pg_roles r
WHERE n.nspname = 'public'
  AND p.proname IN ('handle_new_user', 'is_admin', 'protect_profile_role')
  AND r.rolname IN ('anon', 'authenticated', 'service_role', 'postgres')
ORDER BY function_name, role_name;

-- Esperado:
-- handle_new_user: anon=false, authenticated=false, service_role=false
-- protect_profile_role: anon=false, authenticated=false, service_role=false
-- is_admin: anon=false, authenticated=true, service_role=true
-- postgres deve manter acesso como proprietário.

-- 9. Inspecionar ACLs padrão registradas para postgres em public.
-- Esta consulta é diagnóstica; não altera nada.
SELECT
  pg_get_userbyid(d.defaclrole) AS owner_name,
  COALESCE(n.nspname, '<GLOBAL>') AS scope_name,
  d.defaclobjtype AS object_type,
  COALESCE(r.rolname, 'PUBLIC') AS grantee,
  a.privilege_type,
  a.is_grantable
FROM pg_default_acl d
LEFT JOIN pg_namespace n ON n.oid = d.defaclnamespace
CROSS JOIN LATERAL aclexplode(d.defaclacl) a
LEFT JOIN pg_roles r ON r.oid = a.grantee
WHERE d.defaclrole = (SELECT oid FROM pg_roles WHERE rolname = 'postgres')
  AND (n.nspname = 'public' OR d.defaclnamespace = 0)
ORDER BY scope_name, object_type, grantee, privilege_type;
