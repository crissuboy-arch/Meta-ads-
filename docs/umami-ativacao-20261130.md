# Umami — entrega de 30/11/2026

Painel: https://umami.ofensivacriativa.com/login

Usuário: `admin`. A senha foi definida pessoalmente pela proprietária, sem ser
armazenada no projeto. Não há cadastro público nem compartilhamento de relatórios.
A API de criação de usuários rejeitou a tentativa anônima com HTTP 401; não foi
criado usuário de teste. As rotas de cadastro e compartilhamento público retornam
404. A API de sites/relatórios exige autenticação (401 sem sessão).

## Instalação

- Imagem oficial Umami 3.5.0 e PostgreSQL 15, fixadas por digest no Compose privado
  `/opt/ofensiva-umami/compose.yaml` da VPS autorizada.
- Contêineres `ofensiva-umami-app` e `ofensiva-umami-db`; somente
  `127.0.0.1:3030` exposto pelo aplicativo. Banco sem porta pública.
- Banco próprio do Umami; o Supabase e o banco da plataforma não foram alterados.
- Configuração exclusiva `/etc/nginx/sites-available/ofensiva-umami` e symlink
  correspondente em `sites-enabled`.
- HTTPS Let's Encrypt válido até 28/02/2027. Timer de renovação ativo e hook
  `/etc/letsencrypt/renewal-hooks/deploy/ofensiva-umami-reload` validado com `sh -n`.
- Limitação de tentativas na rota de login; TLS 1.2/1.3. Logs de acesso do novo
  host desativados para evitar registro de parâmetros de navegação.
- OpenBot, OmniRoute e Redis anteriores continuaram em execução. Os quatro
  arquivos anteriores do Nginx foram comparados ao checkpoint e estão idênticos.

## Página de vendas publicada

- Endereço preservado: https://trafego.ofensivacriativa.com/
- Projeto existente: `ofensiva-trafego-ia-vendas`
  (`prj_uDUcGUFlXDXt5SPC0KsQzLxwStMV`). Nenhum projeto novo foi criado.
- Deployment atual: `dpl_HpqrfHWmpsneCuXXAoBentYNp3BL`.
- Anterior, preservado: `dpl_EXESYy6wZsztJGjyJnNi8qTxzoLC`.
- Site privado Umami: `42d0e549-7ec4-4617-b3b6-9b4517f35329`.
- Código e evidências: `deploy/umami/sales-page`, `checkpoint.json` e
  `live-verification.json`. Os cinco arquivos originais foram recuperados da
  produção e tiveram os SHA-1 conferidos com a árvore do deployment anterior.
- `app.js`, `style.css` e as duas imagens são idênticos aos anteriores. No HTML
  foram acrescentados apenas o script independente e o link de privacidade.
- Compras continuam desativadas: `PURCHASES_ENABLED=false`; checkout não alterado.

O Umami recebe visitas, origem via domínio de referência e UTMs source, medium,
campaign, term, content e id. A medição é manual: não envia parâmetros não
autorizados, fragmentos, `fbclid`, formulários nem dados de pagamento; não grava
sessões. Do Not Track e Global Privacy Control desativam a coleta no cliente.
Referência ausente pode significar acesso direto ou limitação do navegador.

Evento `clique_compra`: propriedades `botao`, `compra_disponivel` e `destino`.
Não representa pagamento confirmado. Os handlers originais não foram alterados.

## Evidências pontuais

- Quatro testes da medição de vendas aprovados (restrição de domínio, privacidade,
  payload UTM/referrer, clique e carregamento real do módulo em DOM simulado).
- Candidata de produção criada com `--skip-domain`, HTML e tracker recuperados
  com autenticação oficial Vercel e comparados byte a byte antes da promoção.
- Sete arquivos finais conferidos byte a byte no domínio público, todos HTTP 200.
- Navegação real no navegador e clique no botão original produziram exatamente
  uma visita e um evento `clique_compra`, confirmados no banco dedicado do Umami.
- UTMs desse teste: source `homologacao_umami`, medium `teste`, campaign
  `validacao_20261130`. Essas duas entradas são testes, não visitantes comerciais.
- Propriedades recebidas: `botao=compra_1`, `compra_disponivel=false`,
  `destino=compras_desativadas`. Nenhuma transação foi realizada.
- Login HTTPS abriu no navegador sem aviso de certificado; cadastro e share
  retornam 404, API de sites retorna 401 sem sessão.

## Limites de preservação

Não foram modificados Pixel, CAPI, pagamentos ou o projeto da plataforma. Os
arquivos publicados anteriores desta landing page não continham chamadas
`fbq`/CAPI ou carregamento de Pixel. Isso não demonstra falha das integrações
existentes em outros componentes, nem comprova sua atividade nesta página.
Não foi acrescentado Pixel ou CAPI novo sem identificação/configuração real.

A integração opcional de navegação autenticada da plataforma está preparada na
branch, mas NÃO foi ativada em produção nesta entrega. O escopo publicado aqui é
a página de vendas solicitada. Não houve merge ou atualização do aplicativo.

## Usar e adicionar sites

1. Entrar no painel com `admin` e a senha definida pessoalmente.
2. Selecionar **Ofensiva - Pagina de vendas**; consultar visitas, referências,
   campanhas/UTMs e eventos. Filtrar a campanha de homologação para separar testes.
3. Para outro site, abrir Configurações → Sites/Websites → Adicionar site; informar
   nome e domínio e manter o compartilhamento público desativado.
4. Copiar o código de rastreamento gerado pelo Umami e instalar uma única vez no
   cabeçalho desse site. Cada site deve usar seu próprio Website ID.
5. Testar uma visita com UTMs. Eventos de botões precisam ser configurados também
   nesse novo site; não são instalados automaticamente só por cadastrá-lo.
   Preservar os handlers existentes, sem simular compra ou pagamento.

O login administrativo não foi automatizado com a senha pessoal. A coleta foi
confirmada diretamente no armazenamento do serviço; a proprietária pode abrir o
painel com sua senha para consultar os mesmos registros.

## Rollback específico

Reverter somente o projeto de vendas ao deployment
`ofensiva-trafego-ia-vendas-26da29f0m-crissuboy-9102s-projects.vercel.app` usando
`vercel rollback <URL> --scope crissuboy-9102s-projects` e verificar o domínio.
O checkpoint contém os hashes originais. Para interromper o Umami, parar somente
seu Compose, preservando o volume; não usar `down -v` nem interromper os serviços
anteriores. Não restaurar todo o Nginx sobre modificações futuras de terceiros.

Referências oficiais: [Umami](https://github.com/umami-software/umami), licença MIT;
[documentação](https://docs.umami.is/). As imagens oficiais mantêm seus avisos.
