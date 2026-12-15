LOVESICK — pacote M001 para revisão

CONTEÚDO
- M001_security_permissions.sql: proposta de migração de permissões.
- M001_validation.sql: consultas somente leitura para validação.
- M001_rollback.sql: restauração dos privilégios informados no inventário.

IMPORTANTE
1. Estes arquivos são rascunhos para revisão, não autorização de execução.
2. Nenhum arquivo foi executado no Supabase.
3. Faça backup/exportação do estado atual antes de qualquer aplicação.
4. Execute a migração somente após revisão e aprovação explícita.
5. Execute a validação após a migração e teste cadastro/login/fluxos existentes.
6. O rollback restaura as permissões descritas no inventário fornecido; se ACLs
   forem alteradas depois da M001, reconcilie-as antes de executar o rollback.

DECISÃO DE ESCOPO
A M001 não altera ACL global de PUBLIC para funções futuras. Essa mudança seria
global para todas as schemas de funções criadas por postgres, não apenas public.
Para funções novas em public, o padrão seguro deve ser incluído em cada migration:
REVOKE EXECUTE ON FUNCTION schema.nome_funcao(...) FROM PUBLIC, anon;
e conceder EXECUTE somente aos papéis necessários.
