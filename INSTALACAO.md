# Instalação e execução do Estoque Evolv

Este guia é para rodar o sistema **localmente** com Docker. O modo local abre a aplicação somente em `http://localhost:8080`. Para publicar em uma VPS, veja a seção de produção do [README](README.md); produção exige HTTPS.

## 1. Requisitos

- Docker Engine em execução, com acesso do seu usuário ao daemon;
- Docker Compose (`docker compose version`);
- Python 3 para o script de preparação;
- `curl` para a verificação automática.

Node.js e PostgreSQL não precisam ser instalados no computador quando você usa Docker.

## 2. Primeiro início

No terminal, entre na pasta do projeto:

```bash
cd /home/igor/Documentos/estoque-evolv
./scripts/bootstrap-local.sh
```

O script cria o `.env` se necessário, sobe o PostgreSQL, sincroniza a senha do banco sem apagar o volume, constrói e inicia API e frontend, aplica as migrations e cria o administrador na primeira execução. Ele pode ser executado novamente após atualizações.

Quando terminar, você verá `Sistema: http://localhost:8080`. Abra esse endereço no navegador da mesma máquina.

## 3. Primeiro acesso

O usuário local é `admin@local.test`. Para ver a senha gerada:

```bash
cat .local-admin-credentials
```

Os arquivos `.env` e `.local-admin-credentials` ficam fora do Git e devem ter permissão `600`. Guarde a senha do administrador em um gerenciador de senhas. O seed não altera a senha de um administrador já criado.

## 4. Verificar se tudo funciona

```bash
./scripts/smoke-local.sh
```

A saída esperada é `Frontend, API, login, sessão, dashboard e logout: OK`. Esse teste não cadastra produtos nem vendas.

Para verificar os contêineres:

```bash
docker compose -f docker-compose.yml -f docker-compose.local.yml ps
```

## 5. Uso diário

Iniciar os serviços existentes, sem reconstruir as imagens:

```bash
docker compose -f docker-compose.yml -f docker-compose.local.yml up -d
```

Abrir `http://localhost:8080` no navegador. Para acompanhar os logs:

```bash
docker compose -f docker-compose.yml -f docker-compose.local.yml logs -f api web gateway db
```

Parar os serviços, preservando o banco:

```bash
docker compose -f docker-compose.yml -f docker-compose.local.yml down
```

**Não use `down -v`**: essa opção remove o volume do PostgreSQL e seus dados.

## 6. Atualizar o código

Depois de receber alterações no projeto, reconstrua e inicie novamente:

```bash
./scripts/bootstrap-local.sh
./scripts/smoke-local.sh
```

O script preserva o volume do banco e a conta administrativa existente. As migrations pendentes são aplicadas na inicialização da API.

## 7. Backup e restauração

Crie um backup com:

```bash
./scripts/backup.sh
```

O arquivo `.dump` será salvo em `backups/`. Guarde uma cópia fora deste computador. Para restaurar um backup, pare o acesso à aplicação, guarde também uma cópia do banco atual e execute:

```bash
docker compose -f docker-compose.yml -f docker-compose.local.yml stop api web gateway
./scripts/restore.sh backups/NOME_DO_ARQUIVO.dump
docker compose -f docker-compose.yml -f docker-compose.local.yml up -d
```

A restauração substitui o conteúdo atual do banco. Teste backups periodicamente em um ambiente isolado.

## 8. Resolver problemas comuns

- **`Sem acesso ao daemon Docker`**: confirme que o Docker está iniciado e que seu usuário tem acesso a ele. `docker info` deve funcionar no mesmo terminal.
- **`localhost:8080` não abre**: consulte `docker compose -f docker-compose.yml -f docker-compose.local.yml ps -a` e os logs da seção 5.
- **`P1000` ou senha do banco inválida**: execute `./scripts/bootstrap-local.sh` novamente. O script sincroniza a senha do banco com o `.env` sem remover dados.
- **`relation "User" does not exist`**: a migration não foi aplicada. Veja os logs da API; não apague o volume do banco para tentar corrigir.
- **Aviso de Buildx/Bake**: o script usa o construtor Docker disponível; o aviso não impede o sistema de subir.
- **Login não funciona**: confirme o e-mail e a senha em `.local-admin-credentials` e rode `./scripts/smoke-local.sh`.

## 9. Desenvolvimento sem Docker

Requisitos: Node.js 22 e PostgreSQL 16. Instale as dependências com `npm --prefix api ci` e `npm --prefix web ci`. Configure `DATABASE_URL` e `FRONTEND_ORIGIN=http://localhost:3001`, aplique as migrations com `npm --prefix api run db:migrate` e crie o administrador com `ADMIN_EMAIL` e `ADMIN_PASSWORD` no comando `npm --prefix api run db:seed`. Inicie a API com `npm --prefix api run dev` e o Next.js com `npm --prefix web run dev -- --port 3001`. Esse modo exige que você configure e mantenha seu PostgreSQL local.


## 10. Popular o banco e validar o MVP

Para atualizar as imagens e adicionar dados fictícios:

```bash
./scripts/bootstrap-local.sh
./scripts/populate-local.sh
./scripts/smoke-local.sh
./scripts/test-integration-local.sh
```

Abra `http://localhost:8080`. Você terá 10 produtos, 28 vendas, histórico e auditoria, com vendas no mês atual e anterior para testar os filtros da dashboard. A carga inclui movimentações de entrada, saída e ajuste.

O script não apaga dados existentes nem troca a senha. Pode ser repetido: uma carga já aplicada será ignorada. Os registros `[Demo]` são fictícios e afetam os totais financeiros; use-os em ambiente de demonstração. O teste de integração cria e remove seus próprios registros para verificar transações e concorrência.
