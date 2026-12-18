LOVESICK MARKETPLACE — ZIP 4.3

ESCOPO DESTA ENTREGA
Esta versão consolida a primeira etapa do plano: navegação, identidade das áreas de conta, autenticação por e-mail preparada para callback, interação única de favoritos e fundação do modelo de dados. Não representa ainda a plataforma completa em produção.

NAVEGAÇÃO
- Cabeçalho com favoritos, mensagens, notificações, conta e anunciar.
- Menu mobile em tela cheia herdado da 4.1, com links para as áreas principais.
- Central da conta com atalhos para perfil, favoritos, mensagens, notificações, pedidos, configurações e suporte. O atalho do painel de vendedor só aparece se o perfil trouxer role seller/vendor; o schema legado atual ainda não concede esse papel.
- Páginas de módulos futuros apresentam estados vazios informativos; não simulam operações.
- Painel administrativo não é exposto no menu público. A autorização administrativa precisa ser criada/testada no backend antes de habilitar a rota.

INTERAÇÕES
- Um único coração no card representa adicionar/remover dos favoritos. Nesta etapa, favoritos do feed continuam em localStorage, até a camada de dados Supabase ser conectada.
- Comentários existentes na página de publicação continuam locais ao navegador e não são sincronizados. A tabela marketplace_comments foi preparada no SQL de revisão.

AUTENTICAÇÃO
- Cadastro já usa Supabase Auth e solicita confirmação de e-mail.
- O redirecionamento de confirmação aponta para auth-callback.html.
- Login inclui ação para solicitar reenvio do e-mail de confirmação.
- O fluxo real depende da configuração do Supabase: Site URL, Redirect URLs, confirmação por e-mail e SMTP/domínio de envio. Esses passos não podem ser concluídos pelo ZIP.
- A chave no js/supabase.js é uma chave publicável/anon para uso no navegador. Nunca inserir service_role no frontend.

BANCO DE DADOS
- database/schema_legacy_reference.sql: esquema legado original fornecido no projeto.
- database/migrations/M002_marketplace_foundation_REVIEW.sql: proposta aditiva para categorias, anúncios, favoritos, comentários, avaliações, pedidos, denúncias e notificações.
- O SQL é REVIEW ONLY. Não foi executado no Supabase e exige revisão/backup antes de aplicar.
- Políticas RLS estão incluídas como base inicial; transições de pedidos, moderação e papéis administrativos exigem endurecimento antes de produção.
- M001_security_permissions_REVIEW_ONLY.sql também é um rascunho herdado; não executar sem revisão e validação do banco existente.

LIMITAÇÕES HONESTAS
- Não há integração de pagamento.
- Mensagens, notificações, pedidos, painel comercial e suporte ainda não estão conectados ao backend.
- Dados de feed são demonstração; não são anúncios reais enviados por usuários.
- Uploads de imagem ainda usam URL; Storage precisa ser configurado com buckets e políticas.
- Confirmação por e-mail foi implementada no fluxo frontend, mas não foi possível enviar e validar e-mails reais nem confirmar o estado do projeto Supabase a partir deste ambiente.
- O menu de vendedor/admin não concede privilégios. Roles devem ser controladas no banco e nunca no navegador.

EXECUÇÃO LOCAL
Use o preview/servidor do SPCK Editor ou outro servidor HTTP. Módulos ES e callback de autenticação não funcionam corretamente abrindo diretamente por file://.

CHECKLIST SUPABASE ANTES DE TESTAR
1. Conferir o projeto e a chave publicável em js/supabase.js.
2. Authentication > URL Configuration: definir Site URL e Redirect URLs para auth-callback.html, login.html e redefinir-senha.html no domínio de produção e no endereço de preview usado.
3. Authentication > Providers: habilitar Email e exigir confirmação.
4. Configurar SMTP próprio e remetente/domínio verificado para entrega confiável.
5. Revisar templates de confirmação e recuperação; testar em contas reais.
6. Fazer backup; revisar M002 e M001 com o schema real antes de executar.
7. Executar testes de RLS com usuários distintos (anon, comprador, vendedor e admin).

PRÓXIMA ETAPA
Conectar sessão/perfil, storage, favoritos e comentários ao Supabase; depois implementar mensagens, pedidos e painel vendedor com políticas e testes por papel.

Versão: 4.2 | LOVESICK MARKETPLACE


LOVESICK 4.3 — ORGANIZAÇÃO DE EXPERIÊNCIA
- Central da conta redesenhada com áreas de atividade, perfil, pedidos, painel comercial, configurações e suporte.
- Chat ganhou inbox, busca, filtros Vendendo/Comprando, thread e envio local de mensagens demonstrativas. Não é chat entre usuários reais.
- Notificações com marcar como lida, marcar todas e limpar exemplos; persistência local.
- Painel de vendedor com catálogo demonstrativo e métricas identificadas como dados de exemplo. Visualizações reais não são inventadas.
- Pedidos com estados vazios e orientação; nenhum pagamento ou pedido fictício é apresentado como real.
- Suporte com formulário e protocolo local; ainda não envia para uma equipe.
- Configurações de preferência salvas no dispositivo; não sincronizadas entre dispositivos.
- Perfil recebe prévia visual, localização e link de portfólio na interface. A persistência de campos adicionais depende de migração de schema; não são enviados ao banco se não estiverem no schema atual.
- Barra inferior mobile para acesso às cinco áreas principais.

REFERÊNCIAS DE EXPERIÊNCIA (SEM COPIAR IDENTIDADE)
A organização foi inspirada em padrões públicos de classificados e comércio: perfil com informações de confiança e histórico, chat separado em conversas e filtros, e áreas claras para anúncios, vendas e página do vendedor. A implementação não replica marca, textos ou código de OLX/Mercado Livre.

LIMITES DESTA ENTREGA
Os dados de chat, notificações, suporte e preferências desta versão são demonstrações locais em localStorage. Não são compartilhados com outros usuários nem enviados ao Supabase. O painel usa PUBLICACOES de demonstração. A integração real depende do schema e das políticas RLS do projeto Supabase, não acessíveis nesta execução.

Versão: 4.3 | LOVESICK MARKETPLACE


LOVESICK 05 — PAINEL COMERCIAL, CONTATO E ADMINISTRAÇÃO

Novidades desta versão:
- Painel do vendedor redesenhado com KPIs, gráfico de atividade, catálogo e atalhos.
- Painel administrativo restrito com validação da função is_admin(), abas de denúncias, publicações, usuários e auditoria.
- Ação de contato em cada detalhe de publicação, que cria uma intenção de conversa local e encaminha para Mensagens.
- Migração aditiva M003 para conversas, mensagens e auditoria administrativa.
- Edge Function admin-user-action para banir, desbanir ou excluir usuários usando a Admin API no servidor.

IMPORTANTE — O QUE É REAL E O QUE AINDA DEPENDE DE CONFIGURAÇÃO
1. O painel do vendedor tenta ler marketplace_listings, marketplace_orders, marketplace_conversations e marketplace_favorites. Se a migração/dados não existirem, exibe dados de demonstração identificados.
2. O botão de contato cria uma intenção local e abre Mensagens. A conversa ainda não é uma mensagem entregue a outro usuário. Para conversas reais, implementar o envio/leitura usando marketplace_conversations e marketplace_messages após executar M003.
3. O painel ADM valida public.is_admin() e as consultas são protegidas por RLS. Nenhuma conta é promovida automaticamente.
4. Para conceder ADM, identifique o UUID correto do usuário no Supabase Auth e execute manualmente, em sessão segura de administrador do projeto: UPDATE public.profiles SET role='admin' WHERE id='UUID_CONFIRMADO'; Nunca execute isso a partir do navegador.
5. Para banir/desbanir/excluir usuários, publique supabase/functions/admin-user-action e mantenha SUPABASE_SERVICE_ROLE_KEY apenas nos secrets do Supabase. O arquivo não contém essa chave.
6. Antes de executar M003, faça backup e confira M001/M002, especialmente a função public.is_admin() e as políticas RLS. Os arquivos SQL com sufixo REVIEW são propostas para revisão manual, não foram executados no projeto hospedado.
7. Os gráficos demonstrativos não representam vendas reais. Visualizações e taxa de resposta permanecem indisponíveis até instrumentar eventos e métricas reais.

Publicação da Edge Function (Supabase CLI):
  supabase functions deploy admin-user-action
Configure secrets no painel/CLI:
  SUPABASE_URL
  SUPABASE_ANON_KEY
  SUPABASE_SERVICE_ROLE_KEY  (somente secret do servidor)

Referência visual consultada: Uiverse Elements — componentes CSS/Tailwind de código aberto sob licença MIT: https://uiverse.io/elements


LOVESICK 06 — EXPERIÊNCIA, CHAT E CONTA

AJUSTES DE EXPERIÊNCIA
- Chat reorganizado como aplicação de mensagens: inbox à esquerda em telas largas; no celular, a lista abre separadamente e cada conversa ocupa a tela, com botão voltar.
- Conversas locais agora são marcadas como DEMO. Mensagens digitadas continuam apenas no navegador; não são entregues a outro usuário sem backend.
- Central da conta reorganizada em Atividade e Conta. O botão Entrar/Criar conta só aparece para visitante; para sessão autenticada aparecem ações de conta e Encerrar sessão.
- Link de administração removido da navegação geral. A rota do painel não é indexável e valida sessão + RPC is_admin() antes de revelar o painel. O bloqueio visual não substitui RLS e autorização no banco.
- Configurações ampliadas com preferências locais de mensagens, novidades, visibilidade e atividade. Essas escolhas ainda não são aplicadas a dados públicos nem sincronizadas.
- Suporte ampliado com FAQ, formulário e histórico local de protocolos. Ainda NÃO existe envio para atendentes: não há caixa de entrada/backend configurado. Portanto o suporte não é atendimento completo nesta versão.

SEGURANÇA ADMINISTRATIVA
- Para que somente o proprietário seja ADM, a tabela profiles deve conter role='admin' apenas no UUID confirmado da conta proprietária. Todos os demais usuários devem permanecer em roles comuns.
- O frontend consulta public.is_admin() e não permite que o próprio usuário altere seu papel. A função, RLS e Edge Function precisam ser revisadas e testadas no Supabase antes de produção.
- Não foi atribuído papel administrativo a nenhuma conta nesta entrega, pois o UUID proprietário e o projeto Supabase não foram fornecidos para validação.

LIMITAÇÕES
- Chat, suporte, notificações e preferências continuam locais/demonstrativos.
- Nenhuma mensagem, ticket ou preferência é sincronizada entre usuários/dispositivos.
- Não declarar suporte, chat ou banimento como operação de produção até configurar backend, publicar Edge Function e testar com contas distintas.
- Os componentes visuais foram adaptados em HTML/CSS/JS simples para a arquitetura atual. A biblioteca 21st.dev é orientada a React/Next.js/Tailwind; seus padrões foram usados como referência, sem importar dependências incompatíveis.

Versão: 06 | LOVESICK MARKETPLACE


LOVESICK 07 — PUBLICAÇÃO REAL, CATÁLOGO CONECTADO E CATÁLOGO DO VENDEDOR

IMPLEMENTADO NESTA VERSÃO
- publicar.html deixou de ser uma tela informativa e agora contém formulário de anúncio com tipos produto, serviço, grupo, divulgação e número/eSIM.
- Campos de título, descrição, preço, condição, cidade, UF e link externo; campos condicionais por tipo.
- Pré-visualização do card, contador de descrição, seleção/remoção de até seis imagens e validação de formato/tamanho.
- Salvamento de rascunho e publicação diretamente em public.marketplace_listings, exigindo sessão Supabase.
- Upload de imagens para o bucket listing-images e gravação das URLs em image_urls.
- Feed prioriza anúncios ativos do Supabase e consulta os perfis dos vendedores. Se a consulta falhar, usa o catálogo de demonstração e identifica o modo na tela. Um catálogo conectado e vazio permanece vazio, sem preencher com exemplos.
- Painel do vendedor lista os próprios anúncios, permite pausar, reativar e excluir, além de apresentar contagem de publicações no período. Os gráficos não se apresentam como visualizações/interações; métricas sem instrumentação continuam como indisponíveis.
- Acesso aos rascunhos próprios previsto em política RLS adicional M004.

CONFIGURAÇÃO OBRIGATÓRIA PARA PUBLICAÇÃO
1. Faça backup do banco Supabase.
2. Revise M001_security_permissions_REVIEW_ONLY.sql e M002_marketplace_foundation_REVIEW.sql; aplique somente após backup e validação do schema real.
3. Para conversas reais, revise e aplique M003_admin_messaging_dashboard_REVIEW.sql após validar a função is_admin() e as permissões administrativas.
4. Aplique database/migrations/M004_listing_creation_storage.sql (M002 e M003 devem existir para a função de atualização do chat). Ela cria/configura o bucket listing-images e políticas de leitura/upload/alteração/exclusão.
5. Confira em Storage se listing-images existe e se as políticas permitem upload somente em pasta cujo primeiro segmento é o UUID do usuário autenticado.
6. Teste com duas contas: cada conta deve criar e ver seus próprios rascunhos; anúncios ativos ficam públicos; uma conta não pode editar/excluir anúncios de outra.
7. Sirva o projeto por HTTP/HTTPS. Os módulos ES não funcionam de forma confiável via file://.

LIMITAÇÕES AINDA NÃO RESOLVIDAS
- O fluxo de anúncio e o feed estão preparados para o Supabase, mas não foram testados contra o banco remoto nesta execução. A aplicação das migrações é manual e depende do proprietário do projeto.
- A página de detalhes consulta anúncios publicados no Supabase, carrega comentários reais e inicia conversas pelo M003. Se o banco estiver indisponível, anúncios de demonstração continuam identificados.
- O chat agora lê e grava conversas/mensagens no Supabase quando M003 está aplicada; sem essa migração, apresenta modo demonstrativo. Realtime, leitura/entrega e anexos ainda não estão implementados. O suporte, notificações e preferências continuam locais/demonstrativos; o suporte não envia tickets a atendentes.
- O painel do vendedor consulta anúncios/pedidos/conversas/favoritos quando as tabelas e RLS permitem, mas algumas métricas ainda não existem como eventos de analytics.
- Pagamentos, frete, avaliações verificadas e transações continuam fora desta entrega.
- Painel administrativo e Edge Function exigem configuração e teste no Supabase; nenhum usuário foi promovido a ADM e nenhum banimento real foi executado.

TESTES LOCAIS RECOMENDADOS
- Cadastro e login com e-mail confirmado.
- Publicar anúncio sem imagem, com uma imagem e com seis imagens.
- Tentar arquivo não permitido, arquivo maior que 5 MB, preço negativo, título curto e UF inválida.
- Salvar rascunho, conferir no painel, publicar, pausar, reativar e excluir.
- Conferir feed em estado conectado com anúncios e conectado sem anúncios.
- Testar permissões com dois usuários diferentes e usuário anônimo.

Versão: 07 | LOVESICK MARKETPLACE


LOVESICK CREATOR PLATFORM — MÓDULO DE DESENVOLVIMENTO

Acesso: creator-studio.html (atalhos também no painel do vendedor e na conta).

O QUE ESTÁ DISPONÍVEL NO MODO MOCK/LOCAL
- Dev Switch com papéis: produtor, co-produtor, afiliado, aluno/comprador, visitante e admin de plataforma de teste.
- Produtos e ofertas: criar/editar produto, preço, descrição, order bump, upsell/downsell e percentual de afiliação.
- Vendas: pedidos seed, busca/filtro, detalhes e simulador de aprovação, abandono, reembolso e chargeback.
- Checkout público demonstrativo: dados fictícios, cupom, order bump, método de pagamento simulado e criação de pedido pendente.
- Área de membros: catálogo seed, aulas, progresso local e perguntas demonstrativas.
- Afiliados: vitrine, criação de afiliação e links de referência de demonstração.
- Financeiro: cálculo estimado de saldo, saques locais e revisão demonstrativa.
- Rastreamento: campos de pixels/webhook e gerador de UTM; não dispara pixels nem webhooks.
- Admin da plataforma: visão global acessível somente ao papel Admin da plataforma (teste) no Dev Switch.

ARQUITETURA
O módulo novo usa js/creator-studio.js como camada de serviço/repositório local simples e um estado seed persistido em localStorage (ls_creator_mock_v1). As telas consomem esse estado por funções de renderização e ações delegadas, sem chamadas diretas ao SDK Supabase. A migração futura deve substituir persistência local por adaptadores remotos e manter os contratos de domínio.

LIMITES DE SEGURANÇA E PRODUÇÃO
- Modo exclusivamente de desenvolvimento. O Dev Switch não autentica usuários reais nem concede permissões seguras. Não publicar esse módulo com alternador de papéis habilitado.
- Aprovação Pix/cartão/boleto, reembolsos, chargebacks, split, comissões, saldos e saques são simulações locais; não existe gateway nem movimentação financeira.
- Dados de compradores são fictícios; não inserir CPF/cartão real.
- Aulas e progresso são dados de demonstração; vídeos e arquivos ainda não têm Storage.
- Webhooks, pixels e URLs de rastreamento são campos de configuração visual, sem execução.
- Afiliados, co-produção, cookies e atribuição são ilustrativos, não há atribuição real de conversão.
- Dados locais podem ser apagados pelo botão Resetar dados ou limpando localStorage.

TESTE
Abra creator-studio.html usando o servidor/preview HTTP do SPCK Editor. Não abrir via file://. Teste alternando os papéis, crie um produto, gere pedido no checkout e aprove pelo simulador. Todos os dados ficam neste navegador.

Versão do módulo: Creator Platform Mock 1.0 | LOVESICK MARKETPLACE

LOVESICK 7.1 — INTEGRAÇÃO E PREPARAÇÃO SUPABASE

NOVA ÁREA DE NAVEGAÇÃO
- O menu principal agora possui o atalho DIGITAIS 7.1, que abre creator-studio.html.
- Dentro da plataforma digital existe a aba Integração 7.1, com seletor MOCK/SUPABASE, teste de conexão, login, cadastro e logout Supabase.
- O teste remoto consulta digital_products; portanto, exige que a migration M005 tenha sido aplicada.
- O botão Enviar produtos locais exige sessão autenticada e cria os produtos seed na tabela digital_products. Execute uma vez por ambiente; slugs são únicos e uma segunda importação pode gerar conflito.

ARQUITETURA DA INTEGRAÇÃO
- js/services/data-mode.js: preferência de modo MOCK/SUPABASE.
- js/services/mock-auth-provider.js: identidade simulada para testes locais.
- js/services/supabase-auth-provider.js: adaptador de autenticação Supabase Auth.
- js/repositories/local-storage-repository.js: persistência local MOCK.
- js/repositories/supabase-creator-repository.js: consultas e gravação inicial de produtos no PostgreSQL.
- js/supabase.js: cliente Supabase e configuração pública do projeto já existente no código-base.
- database/migrations/M005_digital_platform_core.sql: tabelas digitais, índices, grants e políticas RLS iniciais.

COMO CONECTAR AO PROJETO SUPABASE
1. Faça backup do banco antes de alterar schema.
2. Abra Supabase Dashboard > SQL Editor do projeto configurado em js/supabase.js.
3. Revise integralmente database/migrations/M005_digital_platform_core.sql e execute a migration. Se o schema real já tiver objetos com os mesmos nomes, pare e faça reconciliação manual; não force a execução.
4. Em Authentication > URL Configuration, configure Site URL e Redirect URLs para o endereço HTTPS onde o LOVESICK será hospedado.
5. Em Authentication > Providers, confirme que Email está habilitado. Para teste rápido, decida conscientemente se a confirmação de e-mail ficará ativa.
6. Hospede o site em HTTP/HTTPS. Módulos ES e Supabase não devem ser testados via file://.
7. Abra Marketplace > DIGITAIS 7.1 > Integração 7.1. Teste a conexão; depois crie uma conta ou entre com uma conta de teste.
8. Após login, use Enviar produtos locais. Confira os registros no Table Editor em digital_products.
9. Teste com duas contas: produtor A não pode ler/alterar produtos privados de B; cada usuário só pode consultar seus próprios pedidos/matrículas/saques segundo as políticas.

ESTADO REAL DESTA ENTREGA — LEIA ANTES DE CONVIDAR AMIGOS
- O modo MOCK mantém a jornada de demonstração existente no navegador e não depende de login.
- Supabase Auth está ligado ao cliente configurado; a página permite testar cadastro, login, logout e leitura da tabela digital_products após M005.
- Existe adaptador remoto inicial para listar produtos, pedidos e matrículas e criar produtos próprios. A tela principal de Creator Studio ainda renderiza e persiste suas jornadas pelo estado MOCK/localStorage; selecionar SUPABASE não migra automaticamente o CRUD inteiro nem transforma todos os módulos em multiusuário.
- O envio de produtos seed ao banco é uma operação real. Não envie dados fictícios de compradores como se fossem pedidos reais.
- Checkout, aprovação de pagamento, webhooks, liberação automática de membros, comissões/split, financeiro e saques continuam simulados no modo MOCK. Não há gateway conectado nem Edge Function de checkout/webhook nesta versão.
- A migration M005 não libera INSERT público em pedidos e não permite ao navegador aprovar pagamentos. Isso é intencional: checkout público e webhook devem ser implementados em Edge Functions, com validação server-side, assinatura do provedor, idempotência e segredo mantido no servidor.
- O campo buyer_id depende de identidade autenticada; o fluxo de compra como visitante precisa de etapa segura de reivindicação/associação da compra antes de liberar a área de membros.
- As políticas RLS atuais são uma fundação inicial; não equivalem a uma auditoria completa de segurança. Revise-as e teste com contas separadas antes de produção.

ESTRUTURA PRINCIPAL DA VERSÃO 7.1
- creator-studio.html — shell único da plataforma digital e navegação interna.
- js/creator-studio.js — interface e jornada MOCK.
- js/services/ — autenticação e seleção de modo.
- js/repositories/ — persistência local e adaptador Supabase.
- database/migrations/ — migrações SQL versionadas.
- supabase/functions/ — Edge Functions já existentes; funções de checkout/webhook ainda pendentes.

IMPORTANTE PARA TESTE COM AMIGOS
- Amigos podem testar as telas em MOCK sem login, mas os dados ficam no navegador de cada pessoa e não são compartilhados.
- Para testar autenticação remota, cada amigo precisa criar sua própria conta Supabase.
- Não distribua credenciais secretas. A chave publishable/anon pode ficar no frontend com RLS corretamente configurada; a service_role nunca pode ser colocada em HTML/JS.
- Não anuncie cobrança real, saque real ou acesso pago automático até integrar e validar um provedor de pagamento e seus webhooks.

Versão: 7.1 — Creator Platform + Supabase Auth/Repository Foundation


ATUALIZAÇÃO DE EXPERIÊNCIA — PAINEL UNIFICADO 7.1
- O antigo acesso DIGITAIS 7.1 foi renomeado para PAINEL DO VENDEDOR no menu principal.
- Creator Studio passa a usar a identidade de Painel do Vendedor, com navegação direta para Marketplace, publicar anúncio, mensagens, pedidos e conta.
- Nova seção Catálogo unificado reúne os registros públicos do Marketplace (produtos/serviços) e os produtos digitais do Creator Studio, com pesquisa e filtros por tipo/categoria.
- O cadastro de produto digital agora possui categoria.
- A conta e o painel comercial clássico direcionam para o painel unificado.
- Limite atual: os anúncios físicos da vitrine ainda são dados globais de demonstração; o painel não os associa ao vendedor autenticado. Para gestão multiusuário real, a consulta deve filtrar marketplace_listings.seller_id = auth.uid() e usar RLS. Não trate os anúncios seed como catálogo privado do usuário.

- Quando há sessão Supabase válida, o Catálogo unificado consulta marketplace_listings filtrando seller_id pelo usuário autenticado e carrega o nome da categoria relacionada. Sem sessão, usa apenas a vitrine demo claramente identificada.
- A rota antiga painel-vendedor.html agora redireciona para creator-studio.html, evitando manter dois painéis comerciais paralelos.

- A migration M005 inclui a coluna category em digital_products; o adaptador remoto envia e persiste a categoria do produto digital.

Atualização de arquitetura do painel LOVESICK Marketplace:
- O painel foi reposicionado como central geral do Marketplace, sem fluxo principal exclusivo de infoprodutos.
- A visão geral reúne catálogo, categorias, pedidos e resumo financeiro demonstrativo.
- O catálogo unificado apresenta itens físicos, serviços, digitais e anúncios carregados da conta conectada.
- O cadastro genérico aceita categorias amplas (eletrônicos, games, moda, casa, serviços, bots, educação, gift cards, software, entre outras) e formatos como produto físico, serviço, produto digital, curso, e-book, bot, cartão-presente, gift card, jogo, software, assinatura, arquivo digital, ingresso e licença.
- O cadastro inclui upload local de imagem (JPG/PNG/WebP até 2 MB), URL de imagem e pré-visualização.
- Os dados locais de demonstração foram renovados para representar um marketplace misto: controle PS5, bot Discord, gift card, serviço de design e curso.
- O armazenamento de demonstração usa uma nova chave local para evitar que os exemplos antigos, exclusivamente digitais, reapareçam automaticamente.
- O cadastro ainda salva localmente; a integração de gravação dos novos itens genéricos no Supabase e a unificação de schema de produtos/anúncios ainda precisam ser implementadas antes de produção.

LOVESICK 07.3 — PAINEL SIMPLIFICADO
- Removido DEV SWITCH e botão Simular evento da interface do painel.
- Navegação lateral reduzida a Geral, Produtos, Mensagens e Perfil/Configurações.
- Catálogo removido da página inicial e mantido em aba própria Produtos.
- Página Geral reorganizada como apresentação institucional: propósito do Marketplace, públicos atendidos, áreas do site, resumo operacional, pedidos e financeiro demonstrativo.
- Melhorias visuais no chat: tema escuro consistente, contexto da negociação, identificação comprador/vendedor e respostas rápidas.
- Cartões, campos, seletores e blocos do painel reforçados com paleta escura para evitar fundos brancos inesperados.
- Nomes dos proprietários não foram inventados; inserir os nomes confirmados pela equipe antes da publicação.


LOVESICK 07.4 — PSYC / PRÉ-LANÇAMENTO
- Removida a navegação inferior fixa das páginas HTML.
- A página inicial recebeu uma área institucional PSYC com a arte original fornecida e os perfis textuais de Oliver Psyc, Nowan Psyc e Henrique Psyc.
- Os perfis usam iniciais provisórias; nenhuma fotografia de pessoa foi gerada.
- O painel Geral foi convertido em apresentação institucional PSYC. A seção Produtos permanece separada.
- O formulário de publicação teve a seleção de imagens ajustada para toque em dispositivos móveis, validação por MIME ou extensão, miniaturas e prévia sincronizadas.
- A prévia atualiza título, preço, descrição e localização nos eventos input/change.
- O fluxo de publicação agora envia as imagens antes de inserir o anúncio. Se uma etapa falhar após upload, tenta remover os arquivos enviados, evitando anúncio incompleto e reduzindo órfãos no Storage.
- A remoção de navegação inferior não remove os links do cabeçalho nem os links principais.
- A arte do grupo recebida foi preservada em assets/psyc-emblem.jpg. O corvo é um SVG vetorial autoral do projeto.
- Não foram executados testes com uma instância Supabase real, nem testes visuais em navegador nesta entrega. M002/M004, bucket listing-images, autenticação e políticas precisam ser confirmados no projeto hospedado.
- Esta entrega é uma versão de desenvolvimento para validação, não uma declaração de prontidão para produção.

Versão: 07.4 | LOVESICK MARKETPLACE · PSYC


LOVESICK 07.5 — REORGANIZAÇÃO DE PRÉ-LANÇAMENTO
- A página inicial deixou de renderizar a vitrine de produtos/anúncios e a faixa de categorias; os produtos ficam na aba Produtos do Painel do Vendedor.
- A busca do cabeçalho encaminha para a aba Produtos e aplica o termo pesquisado no catálogo.
- A navegação lateral do Painel do Vendedor foi reduzida a Geral e Produtos. Mensagens e Minha Conta permanecem no menu principal/cabeçalho.
- A aba Geral foi redesenhada como central operacional com atalhos e instruções; não exibe contatos pessoais nem cartões de produtos.
- Os três perfis da página inicial exibem o mesmo rótulo de contato pelo WhatsApp. Henrique usa o número fornecido formatado como link internacional +55 48 69952-3142.
- A seção PSYC foi adaptada à paleta original do LOVESICK (papel claro, preto e vermelho) para melhorar contraste e integração.
- A prévia da publicação recebeu cabeçalho claro, estado de atualização ao vivo e layout responsivo vertical em telas pequenas.
- A publicação continua dependente de validação no Supabase real; não foi realizado envio autenticado nesta entrega.
- Esta versão reorganiza interface e navegação, mas não declara a plataforma pronta para produção.

Versão: 07.5 | LOVESICK MARKETPLACE · PSYC
- O formulário de publicação também apresenta contadores de caracteres do título/descrição e quantidade de imagens selecionadas.


Ajuste incremental 07.6: removida a fotografia de identidade PSYC da página inicial; corrigido o menu mobile (abrir, fechar, fechar ao navegar, tecla ESC e redimensionamento). O corvo vetorial SVG foi preservado.


LOVESICK 07.7 — CENTRAL DO VENDEDOR
- Nova aba Meus anúncios no painel do vendedor.
- Um único CTA de publicação; gerenciamento de abrir, pausar, reativar e excluir.
- Métricas: anúncios ativos/pausados/rascunhos, favoritos e conversas.
- Gráfico de novos anúncios nos últimos 7 dias; sincronização Realtime quando habilitada no Supabase.
- Visualizações de página não são exibidas porque ainda não existe instrumentação confiável de page views.
- Aplicar M006_seller_dashboard_realtime.sql após M002 e M003. A conversa entre comprador e vendedor depende de M003.

LOVESICK 07.8 — PATCH DE NAVEGAÇÃO, CHAT E LIMPEZA DE DEMONSTRAÇÕES
- Adicionada navegação global persistente às páginas internas, incluindo produtos, painel do vendedor, mensagens, conta e publicação.
- Catálogo público não usa mais anúncios de exemplo como fallback; somente anúncios reais retornados pelo Supabase são exibidos.
- Removidos os exemplos fixos de conversas e o envio local que simulava mensagens. O chat agora exige sessão e backend real.
- Removidos os produtos e pedidos fictícios do estado inicial novo do painel do vendedor.
- O botão de contato em publicacao.html já cria/recupera conversa e envia a primeira mensagem pelo Supabase; depende das tabelas marketplace_conversations e marketplace_messages e das políticas RLS correspondentes.

IMPORTANTE: esta atualização não executa migrações no banco, não altera usuários nem apaga anúncios reais. Dados de demonstração antigos já salvos no localStorage de um navegador podem continuar aparecendo no painel desse navegador até a limpeza manual dos dados locais. A integração de chat precisa das tabelas e políticas corretas no Supabase para funcionar entre contas.


LOVESICK 07.9 — PRÉ-LANÇAMENTO (SEO, ACESSIBILIDADE E PÁGINAS LEGAIS)
- Adicionadas termos.html e privacidade.html (MINUTA: preencher campos entre colchetes e revisar juridicamente). Links do rodapé deixaram de apontar para "#".
- Meta tags: favicon e theme-color onde faltavam; noindex nas páginas privadas e de autenticação; Open Graph nas páginas públicas (sem og:image/og:url até haver domínio e imagem definidos).
- Link "Ir para o conteúdo", foco visível e respeito a prefers-reduced-motion. Páginas sem <main> ainda não têm o link.
- robots.txt básico (sem Sitemap até haver domínio).
- Não foram executados testes em navegador nem contra o Supabase real nesta alteração.


LOVESICK 07.9.1 — CORREÇÃO DE LOGIN
- Adicionada a Edge Function supabase/functions/login-username (não existia no projeto, por isso o login por @usuário falhava). Publicar com: supabase functions deploy login-username --no-verify-jwt
- auth.js: mensagens distintas para senha incorreta, e-mail não confirmado e função não publicada.
- supabase.js: getUser() sem sessão devolve user = null em vez de lançar "Auth session missing!".
- Login por e-mail não depende da função. Nada foi testado contra o Supabase real nesta alteração.


LOVESICK 07.9.2 — CORREÇÃO DO CADASTRO
- A checagem de @usuário lia public.profiles como visitante, mas a política "Perfis visíveis" é só para usuários logados. Agora usa a função public.username_available() (database/migrations/M007_username_available.sql), que devolve apenas verdadeiro/falso.
- Se a M007 ainda não foi aplicada, o cadastro segue e a restrição UNIQUE do banco protege; erro de trigger é traduzido para "usuário pode já estar em uso".
- Não testado contra o Supabase real.
