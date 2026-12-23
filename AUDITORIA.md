# Auditoria de varejo e AppSec — 12/11/2026

## 1. Resumo executivo

Loja de roupas, administrador único, em preparação para produção; revisão de código e testes locais autorizados.
A aplicação atende cadastro, entradas, saídas, ajuste absoluto, vendas e auditoria transacional.
Foram corrigidos dependências vulneráveis, validação de null, proteção de requisições e inconsistências de auditoria/estoque.
Foram adicionados ABC por faturamento, ruptura atual e cobertura estimada no dashboard.
36 testes passaram, além de build, tipagem de scripts e integração PostgreSQL/HTTP em banco descartável.
`npm audit --omit=dev` passou sem alertas na API e no frontend após a atualização.
Permanecem lacunas de grade/SKU, trocas, inventário formal, MFA, idempotência e proteção da infraestrutura.
A revisão não equivale à certificação ASVS nem ao pentest do ambiente publicado.

## 2. Avaliação como varejista

### Operação existente e prioridade por impacto

| Prioridade | Processo | Evidência e decisão |
|---|---|---|
| P1 | Grade de roupas | `Product` não tem SKU único, código de barras, cor ou tamanho estruturados. Há risco de vender tamanho errado e não enxergar ruptura por variante. Até definir o cadastro, cada combinação deve ser produto separado, identificada no nome. Implementação estruturada pendente de convenção de SKU e migração dos produtos atuais. |
| P1 | Trocas/devoluções | Não há cancelamento nem devolução vinculada à venda. Entrada manual não estorna receita/CMV. Definir troca com diferença de preço, reembolso e destino da peça antes de implementar. |
| P1 | Inventário | Há ajuste de saldo, mas não sessão de contagem, dupla contagem ou corte operacional. Correção aplicada: recusar ajuste com saldo observado desatualizado. Contagem física continua exigindo controle das vendas durante a contagem. |
| P1 | Reposição | Há mínimo por produto; não há máximo, prazo de fornecedor ou pedido de compra. ABC, cobertura estimada e ruptura atual implementados. Máximo e sugestão de compra dependem de prazo e política de reposição. |
| P2 | Perdas | Saída com motivo já existe; não há categoria estruturada de avaria/furto/uso nem indicador monetário separado. Definir categorias e tratamento contábil. |
| P2 | Usabilidade | Formulários têm confirmações, prevenção de duplo clique e paginação. Busca de produtos no frontend filtra apenas os produtos carregados; exige “Carregar mais”. Seleção longa sem leitor de código de barras prejudica operação com muitas variantes. Quantidade de SKUs ainda não informada. |
| P2 | Giro | Ainda não calculado. Exige reconstrução confiável de estoque médio diário ou snapshots e definição do período. Venda dividida pelo saldo atual não foi apresentada como giro. |
| P2 | Rastreabilidade | Alterações e vendas têm ator, data e auditoria na transação. Corrigidos estado anterior incompleto e disputa entre alterações do produto. Conta compartilhada impede atribuição individual; o escopo confirmado é um administrador. |
| A confirmar | Filiais, lotes e validade | Não existem entidades correspondentes. Número de filiais e necessidade de lote/validade não informados; não presumidos pelo ramo de roupas. |

### Definição dos indicadores adicionados

- **ABC:** soma dos subtotais efetivos das vendas no período; ordenação por receita, desempate por ID. Faixas A/B/C usam participação acumulada anterior ao item, com limites 80%/95%; o item que cruza a fronteira permanece na faixa anterior. Produtos sem faturamento ficam identificados separadamente. Não representa margem ou popularidade por unidades.
- **Ruptura atual:** produtos ativos com saldo zero / total de produtos ativos. Não mede horas de indisponibilidade nem demanda perdida.
- **Cobertura:** saldo atual / média de unidades vendidas por dia decorrido no período selecionado. Dias futuros são excluídos; ausência de base retorna “Sem base de vendas”, não zero. Períodos históricos usam saldo atual e servem como cenário de demanda; sazonalidade, idade do produto e tempo sem estoque podem distorcer a estimativa.
- Valores financeiros mantêm `Prisma.Decimal`. “Lucro estimado” segue sendo receita menos custo registrado, sem despesas e tributos; mudança de custo do produto não implementa custo médio de compras.

## 3. Tabela de achados

Severidades comerciais representam impacto operacional; severidades de dependências refletem os avisos do registro, não exploração comprovada de todos os vetores.

| ID | Área | Problema / como seria explorado | Severidade | Correção / estado |
|---|---|---|---|---|
| S01 | Dependências | Next instalado tinha aviso de RCE na otimização SVG e DoS no App Router. Exploração depende de rota/configuração afetada; RCE não reproduzida. | Crítica | **Corrigido no inventário:** Next 15.5.29 e lockfile atualizado; PostCSS 8.5.32 via override. |
| S02 | Dependências | API com avisos em body-parser, Multer, Nest e transitivas; corpos malformados podem atingir parsers vulneráveis. Uploads não são uma funcionalidade exposta. | Alta | **Corrigido no inventário:** Nest 11.2.10/Express 5, atualização transitiva, remoção de `@nestjs/config` não utilizado. Testes HTTP cobrem a mudança de major. |
| S03 | Estoque | Ajuste absoluto de aba antiga poderia sobrescrever a consequência de uma venda já concluída. | Alta | **Corrigido:** `expectedQuantity` obrigatório para ADJUSTMENT, comparado dentro da transação serializável; resposta 409 para divergência. Não substitui isolamento da contagem física. |
| S04 | Validação | `IsOptional` ignorava null; PATCH com `name:null` passava DTO e falhava no banco. Alguns campos eram silenciosamente ignorados. | Média | **Corrigido:** opcionais de produto/venda permitem omissão, mas validam null. Regressão em todos os campos do PATCH. |
| S05 | Disponibilidade | Só login tinha rate limit; consultas privadas caras e parsing podiam consumir recursos repetidamente. Tentativas distribuídas contornavam limite por IP. | Média | **Mitigado:** 300/min/IP na API, 5 logins/15min/IP e 30/15min globais, antes do parser; JSON de 64 KiB e sem compressão. Store em memória e bloqueio global têm riscos residuais. |
| S06 | Auditoria | Dois PATCH concorrentes podiam registrar “before” que já não era o estado imediatamente anterior. Descrição/mínimo não apareciam no estado anterior. | Média | **Corrigido:** transação serializável com retry e estado anterior completo dos campos editáveis. |
| S07 | Estoque | Entradas individualmente válidas podiam acumular saldo acima do limite da aplicação. | Média | **Corrigido na API:** validação do saldo resultante dentro da transação. Banco mantém checks existentes de não negatividade; limite máximo adicional não foi migrado. |
| S08 | Configuração | Helmet só cobria API; HTML não tinha proteção contra incorporação em iframe. Respostas privadas sem política explícita contra cache. | Média | **Corrigido:** DENY, CSP com frame-ancestors/object-src/base-uri no frontend; `no-store` nas respostas da API que chegam ao middleware. CSP não bloqueia scripts inline. |
| S09 | Logs | Falhas/sucessos de autenticação não tinham evento operacional. Ataques podiam passar sem sinal de login. | Média | **Parcial:** eventos sem credenciais adicionados; correlação, persistência externa e alertas ainda dependem da operação. |
| S10 | MFA/sessão | Senha comprometida dá controle integral; não há MFA, timeout por inatividade ou recuperação/troca de senha na interface. | Alta | **Pendente:** implantar MFA com recuperação e política de sessões, ou acesso com MFA no proxy de identidade. Há expiração absoluta de oito horas e revogação no logout. |
| S11 | Lógica de negócio | Replay da mesma venda/entrada com sessão válida pode duplicar registro; bloqueio de botão não garante idempotência. | Alta | **Pendente:** chave idempotente persistida e vinculada a usuário, operação e payload, com testes de concorrência. Requer alteração de contrato e banco. |
| S12 | Infraestrutura/dados | Compose usa a conta bootstrap do Postgres na aplicação; quem obtiver credencial do DB poderá alterar/remover histórico. Backups são dumps não cifrados. | Alta | **Pendente antes da produção:** separar usuário de migration/runtime, restringir privilégios e cifrar volume/backups; cópia de auditoria fora do banco. |
| S13 | Build | Ferramentas de desenvolvimento ainda têm 22 alertas (5 altos, 6 médios, 11 baixos). Docker copiava todas para runtime. | Alta | **Parcial:** `npm prune --omit=dev` na imagem final, mantendo Prisma/tsx para migrations/seed. Atualizar toolchain e isolar CI continua pendente. |
| V01 | Varejo | Sem grade/SKU estruturados, trocas, máximo e perdas categorizadas. | Alta | **Pendente:** regras e dados necessários listados na avaliação operacional. |
| V02 | Indicadores | Sem ABC, cobertura ou ruptura explícita. | Média | **Implementado:** cálculos e tela, com definições e limites acima; giro histórico continua pendente. |

### Revisão dos demais controles (OWASP Top 10 / famílias ASVS)

- **Autenticação e sessão:** Argon2id, senha inicial mínima de 12 caracteres, hash alternativo para usuário inexistente, mensagens genéricas, token aleatório de 32 bytes e SHA-256 no banco. Cookie HttpOnly/SameSite Strict/Secure em produção. Expiração e logout testados; TLS real e atributo Secure sob implantação permanecem no checklist.
- **Autorização/IDOR:** controllers de negócio e auditoria usam AuthGuard; apenas saúde/login são públicos. Banco limita a um administrador. Nesse modelo, consultar qualquer produto/venda autenticado é permitido, não IDOR entre usuários. Testado acesso anônimo negado. Futuro multiusuário exige autorização nova, não apenas remoção do índice de administrador único.
- **Injeções/entrada:** serviços usam Prisma tipado, DTOs com whitelist e rejeição de campos extras; nenhum ponto de SQL/NoSQL/comando controlado por requisição identificado nos fluxos revisados. UI renderiza valores por React, sem HTML bruto nesses componentes. Isso não é prova de ausência universal de injeção; XSS/SQLi devem ser retestados no navegador/pentest.
- **CORS/CSRF:** origem exata configurada, credenciais habilitadas e Origin obrigatório em métodos mutáveis, inclusive login. Testado Origin externo recusado; SameSite é camada complementar. Não há wildcard de CORS. Origin não é autenticação e pode ser forjado por clientes fora do navegador.
- **Falhas:** erros Prisma mapeados sem SQL/stack na resposta. Parser agora retorna 400/413/415 genéricos em vez de 500. HTTP de JSON malformado, oversized e comprimido validado.
- **Integridade:** transações serializáveis, atualização condicional, checks no banco e auditoria atômica evitam saldo negativo e venda parcial. Preço editável continua decisão do administrador; não foi rotulado como escalonamento de privilégio. Preços e custos de venda ficam históricos.
- **Segredos:** `.env` e `.local-admin-credentials` têm permissão 600 neste host. Conteúdo não foi incluído no relatório; não houve rotação nem análise de histórico Git. O comando git não reconheceu o checkout como repositório utilizável.
- **Criptografia:** HTTPS está previsto em exemplo Nginx, mas não validado em domínio publicado. Rede Docker interna não usa TLS no DB. Criptografia de volume, retenção, recuperação e backups externos dependem da hospedagem, ainda não informada.
- **SSRF e arquivos:** não há endpoint de URL arbitrária/upload nos fluxos de negócio examinados; chamadas internas Next/API são de configuração. Não foi feita varredura de infraestrutura ou imagens-base.

## 4. Código alterado

O código completo está nos arquivos do projeto, com comentários curtos nas mudanças:

- `api/src/main.ts`: limitação em camadas, parser explícito e cache.
- `api/src/common/validation.ts`, `api/src/products/products.dto.ts`, `api/src/sales/sales.dto.ts`: validação de opcionais.
- `api/src/common/errors.filter.ts`: respostas seguras para erros de parsing.
- `api/src/auth/auth.service.ts`: eventos operacionais de login.
- `api/src/products/products.service.ts`: auditoria consistente e completa.
- `api/src/inventory/inventory.dto.ts`, `api/src/inventory/inventory.service.ts`: ajuste otimista e teto de saldo.
- `api/src/financial/retail.ts`, `api/src/financial/financial.service.ts`: indicadores.
- `web/src/components/DashboardView.tsx`, `web/src/features/inventory/InventoryForm.tsx`: indicadores e saldo esperado.
- `web/next.config.ts`: headers do documento.
- `api/package.json`, `web/package.json` e ambos os lockfiles: dependências corrigidas; Nest passou de 10 para 11 mantendo a stack. PostCSS tem override documentado aqui para corrigir transitiva fixada pelo Next 15.
- `api/Dockerfile`: exclusão das ferramentas de desenvolvimento do runtime.
- `api/src/common/hardening.spec.ts`, `api/src/financial/retail.spec.ts`, `api/src/inventory/inventory.controller.spec.ts`: regressões.
- `scripts/audit-validation.mjs`: validação reproduzível em Postgres descartável, sem ler `.env` nem modificar o banco da loja.

Não houve alteração de schema/migration nesta entrega. Clientes que enviam ADJUSTMENT devem enviar `expectedQuantity`. Novo backend e frontend precisam ser publicados juntos.

## 5. Testes e checklist pré-pentest

### Executados com sucesso

- [x] `npm --prefix api test`: 36 testes, 12 suítes.
- [x] `npm --prefix api run typecheck:scripts`.
- [x] `npm run build`: API e Next 15.5.29.
- [x] Frontend em servidor HTTP local: HTML 200, X-Frame-Options DENY, CSP frame-ancestors e nosniff confirmados.
- [x] Build Docker da API concluído; imagem final verificada sem Jest, webpack e Nest CLI, com Prisma/tsx/Nest runtime presentes. Imagem local de validação: `estoque-audit-api:validation`; não houve deploy nos serviços existentes.
- [x] `node scripts/audit-validation.mjs`: PostgreSQL 16 descartável, duas migrations e seed, removido ao final.
- [x] Integração: dinheiro decimal, baixa, saldo insuficiente, rollback completo, falha de auditoria e disputa pela última unidade.
- [x] Sessão válida, credenciais inválidas, expiração (unitário), logout invalidando cookie no servidor.
- [x] HTTP: anônimo negado, Origin externo negado, HttpOnly/SameSite, null e campo extra rejeitados, JSON inválido/oversized/comprimido rejeitado, no-store e 429 de login.
- [x] Unitários: ajuste de tela desatualizada, teto acumulado, ABC, ausência de vendas e exclusão de dias futuros da cobertura.
- [x] `npm audit --omit=dev`: zero alertas API/frontend nesta consulta. Não cobre imagens-base nem vulnerabilidades desconhecidas.

### Ainda executar no ambiente de homologação/produção

- [ ] Rebuild/deploy conjunto; testes de navegador de cadastro, venda, ajuste e dashboard com os dados representativos da loja.
- [ ] HTTPS/TLS 1.2+, redirecionamento HTTP, HSTS, cookie Secure e headers vistos através de todos os proxies.
- [ ] Tentar forjar X-Forwarded-For. API não deve ser pública. Gateway atualmente substitui XFF pelo endereço do proxy do host: pode agrupar clientes no mesmo limite; configurar cadeia de proxies confiáveis antes de usar IP real.
- [ ] MFA, recuperação e procedimento de troca de senha/revogação de sessões definidos e exercitados.
- [ ] Firewall: somente gateway público; PostgreSQL e API inacessíveis externamente.
- [ ] Usuário runtime sem privilégios de owner/superuser, usuário separado para migrations, backup cifrado e restauração validada.
- [ ] Logs externos, retenção e alertas para falhas de login/429; proteção da auditoria contra alteração pelo operador do banco.
- [ ] Avaliar carga com volume real de SKUs/vendas. Dashboard ainda carrega vendas do período e todos os produtos em memória; intervalos extensos podem custar muito.
- [ ] Pentester: replay de transações, CSRF/CORS, IDOR com sessão ausente/inválida, injeções, XSS armazenado, mass assignment, concorrência, negação de serviço controlada e sessão em HTTPS.
- [ ] Varredura das imagens e revisão do CI; alertas de desenvolvimento ainda precisam de triagem.

## 6. Próximos passos e riscos residuais

1. Antes de publicar: definir hospedagem/domínio, MFA/acesso administrativo, conta de banco limitada, backup cifrado e repetição dos testes pelo gateway real.
2. Definir regras de SKU/grade e troca/devolução. Confirmar número de SKUs/filiais e se o comprador contém dados pessoais. Não é possível fechar essas regras apenas sabendo que é loja de roupas.
3. Implementar idempotência, inventário com corte e giro com histórico. Validar demanda sazonal antes de usar cobertura para comprar coleção.
4. Limites em memória reiniciam com a API e não são compartilhados entre réplicas. O limite global dificulta brute force distribuído, mas permite bloqueio temporário do único administrador por atacante; monitorar e migrar para proteção compartilhada/proxy de identidade conforme hospedagem.
5. Auditoria no mesmo banco não é inviolável contra comprometimento do banco. Credencial administrativa roubada continua autorizada a fazer ajustes e descontos; MFA e cópia externa são camadas complementares.
6. Esta entrega não declara todos os itens corrigidos: os estados **pendente/parcial** acima devem acompanhar o pentest e o planejamento da produção.
