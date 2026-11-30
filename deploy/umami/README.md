# Umami opcional e isolado

Instalação autorizada na VPS existente. Não utiliza o Supabase e não modifica os
serviços atuais, pagamentos ou campanhas. O Compose usa imagens oficiais fixadas
pelo digest, volume próprio e exposição exclusiva em `127.0.0.1:3030`.

## Ativação segura

1. Executar `bootstrap_private.py` somente se `/opt/ofensiva-umami` não existir.
   Se existir, inspecionar o projeto; não apagar volumes nem repetir a instalação.
2. Confirmar heartbeat, saúde dos dois novos contêineres e preservação dos anteriores.
3. O proprietário deve definir pessoalmente a senha administrativa, antes de
   qualquer exposição pública. `set_admin_password.py` recebe a senha sem eco,
   aplica bcrypt e altera somente o usuário admin do banco dedicado ao Umami.
4. Configurar o novo subdomínio `umami.ofensivacriativa.com` e HTTPS em um arquivo
   Nginx separado. Validar `nginx -t` antes de recarregar. Não alterar os hosts
   existentes nem publicar a porta do PostgreSQL.
5. Cadastrar o site no Umami e obter o Website ID. A plataforma aceita somente
   o script HTTPS desse subdomínio e os dois domínios oficiais da aplicação.
6. Configurar `UMAMI_ENABLED=true`, `UMAMI_WEBSITE_ID` e
   `UMAMI_SCRIPT_URL=https://umami.ofensivacriativa.com/script.js` apenas depois
   de validar o serviço. Sem essas configurações, a coleta permanece desativada.
7. Confirmar uma navegação real no painel. Coleta configurada não prova que um
   evento foi recebido. Preferências Do Not Track e Global Privacy Control
   impedem a coleta no cliente.

## Escopo dos dados

Somente nomes fixos de telas são enviados após autenticação. Não são enviados
prompts, identidades, credenciais, formulários, URLs reais com parâmetros,
pagamentos ou dados Meta. O servidor recebe metadados técnicos da conexão.
Não substitui CAPI, webhooks, atribuição de vendas nem a política de privacidade.

## Reversão

Desativar `UMAMI_ENABLED` interrompe novas inicializações na plataforma. Para
parar o serviço dedicado, executar `docker compose --project-directory
/opt/ofensiva-umami stop`. Preservar o volume; nunca usar `down -v`.
Remover somente a configuração Nginx específica, após validar a reversão.
Não interromper serviços anteriores da VPS. Guardar os segredos do novo projeto
no servidor com permissões restritas; nunca incluí-los no Git.

## Licença

Umami é distribuído sob licença MIT. As imagens são obtidas do repositório
oficial `ghcr.io/umami-software/umami`; preservar os avisos de licença do projeto.
Referências: https://github.com/umami-software/umami e https://docs.umami.is/.
