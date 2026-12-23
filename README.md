# Estoque Evolv

## Cor e tamanho

Produtos agora têm campos opcionais **Cor** (até 60 caracteres) e **Tamanho** (até 30, incluindo tamanhos numéricos ou Único). Cadastre cada combinação como produto separado, com seu próprio saldo. Os produtos antigos ficam com esses campos vazios até serem editados.

Nas telas Produtos, Estoque e Nova venda, escolha cor/tamanho e clique em **Filtrar**. A busca por nome pode ser combinada com os filtros, e **Limpar filtros** restaura o catálogo. A filtragem e a paginação ocorrem no servidor; itens já escolhidos em uma venda permanecem selecionados ao mudar os filtros.

Antes de iniciar a nova API, aplique a migration `0003_product_color_size` com `npm --prefix api run db:migrate` no ambiente configurado e gere o cliente com `npm --prefix api run db:generate` antes do build. No Docker, a geração ocorre no build e a migration na inicialização. Publique frontend e API juntos.

## Revisão de varejo e segurança — novembro de 2026

Veja [AUDITORIA.md](AUDITORIA.md) para achados, alterações, evidências e pendências de produção. A revisão atual passou em 36 testes, build, tipagem de scripts e integração real com PostgreSQL descartável. Para reproduzir a integração sem usar o banco da loja: `npm --prefix api run build` e `node scripts/audit-validation.mjs` (requer Docker). Os relatos de limitação de ambiente abaixo são registros anteriores.

O dashboard inclui ABC por faturamento, ruptura atual e cobertura estimada. Ajustes absolutos agora exigem `expectedQuantity` com o saldo observado; publique API e frontend juntos. Nest atualizado para 11; Node 22 continua sendo a versão de execução. Há limites globais e por IP, corpos JSON de até 64 KiB e rejeição de compressão de requisições.

Para instalar e iniciar localmente, siga o [guia passo a passo](INSTALACAO.md).

Sistema interno de estoque, vendas e indicadores financeiros. Monólito modular NestJS + Next.js/React/TypeScript + PostgreSQL. Prisma foi escolhido por migrations versionadas, tipos Decimal e transações tipadas. Dinheiro usa `DECIMAL(14,2)` e cálculos `Prisma.Decimal`.

## Desenvolvimento

Requisitos: Node 22, npm, PostgreSQL 16 ou Docker Compose. Execute `npm --prefix api install`, `npm --prefix web install`; configure `DATABASE_URL`, `ADMIN_EMAIL` e `ADMIN_PASSWORD` no ambiente (não no código). Rode `npm --prefix api run db:generate`, `npm --prefix api run db:migrate`, `npm --prefix api run db:seed`, `npm --prefix api run dev` e `npm --prefix web run dev`. API em 3000, Next.js em 3001. Para desenvolvimento, inicie Next.js com `npm --prefix web run dev -- --port 3001`; o rewrite `/api` aponta para `http://localhost:3000`.


## Rodar localmente com Docker

Com acesso ao daemon Docker, execute `scripts/bootstrap-local.sh` e depois `scripts/smoke-local.sh` para verificar frontend, API, login, dashboard e logout. O script de inicialização usa o construtor Docker padrão quando Buildx não está instalado. O script sobe os serviços, sincroniza a senha do usuário do PostgreSQL com o `.env` sem apagar o volume, aplica as migrations na inicialização da API e cria o administrador se ainda não existir. As credenciais geradas ficam em `.local-admin-credentials`, com permissão 600 e fora do Git.

Passos manuais equivalentes:

1. Copie `.env.local.example` para `.env` e troque `POSTGRES_PASSWORD` por uma senha longa.
2. Execute `docker compose -f docker-compose.yml -f docker-compose.local.yml up -d --build`.
3. Crie o administrador uma única vez (substitua email e senha):

   ```bash
   read -rsp 'Senha do administrador: ' ADMIN_PASSWORD; echo
   ADMIN_PASSWORD="$ADMIN_PASSWORD" docker compose -f docker-compose.yml -f docker-compose.local.yml exec -e ADMIN_EMAIL=admin@exemplo.com -e ADMIN_PASSWORD api npm run db:seed
   unset ADMIN_PASSWORD
   ```

4. Abra `http://localhost:8080` e entre com essas credenciais. Para ver erros, use `docker compose -f docker-compose.yml -f docker-compose.local.yml logs -f api web gateway db`. Para parar, use `docker compose -f docker-compose.yml -f docker-compose.local.yml down` (sem `-v`, para preservar o banco).

O arquivo local define `NODE_ENV=development` para permitir o cookie de sessão em HTTP no `localhost`. Use HTTPS e a configuração de produção para acesso fora da máquina.

## Produção

Copie `.env.example` para `.env` e use senhas aleatórias. Configure `FRONTEND_ORIGIN` com a URL HTTPS real. Rode `docker compose up -d --build`. Execute o seed uma única vez com `docker compose exec -e ADMIN_EMAIL=... -e ADMIN_PASSWORD=... api npm run db:seed`; remova as credenciais do shell após o uso. O gateway escuta apenas em `127.0.0.1:8080`; coloque Nginx do host ou proxy HTTPS na frente, com certificado Let's Encrypt. Encaminhe o tráfego HTTPS para `127.0.0.1:8080`, preserve o cabeçalho `Host` e redirecione HTTP para HTTPS. PostgreSQL e API não publicam portas. Migrations são aplicadas na inicialização da API. Verifique logs com `docker compose logs -f api web gateway db`.

## Backup e restauração

Agende `scripts/backup.sh` via cron diariamente e cifre os arquivos antes de copiá-los para outro servidor (o script gera dumps sem criptografia). O volume `pgdata` mantém os dados entre recriações dos contêineres. Para restaurar, pare o acesso à aplicação, guarde uma cópia do banco atual, rode `scripts/restore.sh backups/arquivo.dump` e reinicie a API. Teste periodicamente a restauração em ambiente isolado.

## Segurança e regras

Um administrador é criado apenas no seed, com Argon2id. Sessões opacas duram oito horas, são armazenadas por hash no banco e usam cookie HttpOnly, Secure em produção e SameSite Strict. Login tem limite por IP. Rotas privadas usam guard, DTOs rejeitam campos inesperados e o banco impõe saldo não negativo. Vendas e baixas usam transação serializável, com preço e custo históricos. Movimentações e auditoria permanecem no banco. Não há cancelamento de venda neste MVP.

## Testes

`npm --prefix api test`, `npm run build`. Antes do deploy, confira migrações e fluxos reais em um banco de homologação. O sistema não expõe cadastro público nem PostgreSQL.

## Estado da validação neste ambiente

Dependências instaladas. Build da API e do Next.js concluídos; 25 testes unitários passaram e o schema Prisma é válido. O PostgreSQL não pôde iniciar neste ambiente porque a sandbox bloqueou sockets TCP e Unix; o daemon Docker também não está acessível. As novas migrations, a carga de demonstração e os testes de integração foram preparados, mas sua execução neste ambiente depende de acesso ao Docker. A execução real destas alterações e o deploy precisam ser verificados no terminal local.


## Dados de demonstração

Após a instalação, execute no terminal com Docker disponível:

```bash
./scripts/bootstrap-local.sh
./scripts/populate-local.sh
./scripts/smoke-local.sh
./scripts/test-integration-local.sh
```

A carga adiciona **10 produtos e 28 vendas fictícias**, distribuídas entre o mês atual e o anterior, com entradas, baixas, ajuste, auditoria e produtos com estoque baixo. Os nomes dos produtos começam com `[Demo]`. Estes dados entram nos indicadores financeiros; use a carga em uma instalação de demonstração, antes de começar a operação real.

A operação usa uma transação única e uma trava no PostgreSQL. Um marcador impede repetir a carga. Nenhum produto existente é substituído, nenhum dado é apagado e a senha administrativa permanece igual. Para execução sem Docker: `ALLOW_DEMO_SEED=true npm --prefix api run db:demo`, com `DATABASE_URL` configurada. O script exige um administrador já criado.

## Arquitetura e integridade

- `api/src`: módulos Auth, Users, Products, Inventory, Sales, Financial, Dashboard e Audit. Controllers validam e delegam; serviços concentram as regras e acessam o Prisma centralizado.
- `web/src/features`: formulários de produtos, estoque, vendas e consulta de auditoria; `components` contém dashboard, detalhes e histórico.
- Vendas e movimentações usam transações serializáveis com até três tentativas para conflitos. Atualizações condicionais e constraints impedem saldo negativo. Auditoria participa da mesma transação.
- O financeiro usa Decimal e uma leitura consistente do banco, preservando os custos e preços de cada venda. Lucro é faturamento menos custo dos produtos vendidos, sem despesas operacionais ou impostos.
- Migrations incluem checks de saldo, valores, subtotais, direção das movimentações e índice que limita a conta administrativa a uma. O índice deverá ser removido em uma futura evolução para múltiplos usuários.
- A API rejeita campos não previstos, IDs e períodos inválidos. Requisições que alteram dados, inclusive login, exigem `Origin` correspondente à configuração. Erros de banco não expõem SQL ou stack traces.

## Validação adicional

```bash
npm --prefix api test
npm --prefix api run typecheck:scripts
npm run build
./scripts/test-integration-local.sh
```

Os testes de integração exercitam PostgreSQL real: produto, entrada, venda, saída automática, estoque insuficiente, rollback por falha e concorrência sobre a última unidade, além de autenticação quando as credenciais locais estão disponíveis. Criam registros identificados por execução e os removem ao terminar. Execute em homologação sem uso simultâneo da aplicação, pois os indicadores podem incluir temporariamente esses registros.

## HTTPS, saúde e rotina de backup

O exemplo `nginx/https-host.conf.example` prepara o proxy HTTPS da VPS. Substitua o domínio, providencie certificados e use apenas o Compose de produção. API e frontend têm health checks; o gateway espera sua disponibilidade. Os logs operacionais ficam disponíveis em `docker compose logs`, e o histórico de negócios permanece no PostgreSQL.

Exemplo de cron diário (substitua o caminho da instalação):

```cron
0 3 * * * /caminho/estoque-evolv/scripts/backup.sh >> /caminho/estoque-evolv/backup.log 2>&1
```

Dumps usam permissão restrita, e um arquivo só recebe o nome final após sucesso. Mantenha cópias fora da VPS e defina retenção conforme o espaço disponível. A restauração é feita em uma transação e aborta integralmente em caso de erro. Nunca remova o volume para corrigir falhas de migration.
# estoque-evolv
