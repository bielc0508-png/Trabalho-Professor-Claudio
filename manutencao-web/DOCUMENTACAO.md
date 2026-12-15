# Documentação - ManutVeículos (Sistema de Controle de Manutenção de Veículos)

Projeto Prático em Engenharia de Software - UNIFAN (prof. Cláudio) - equipe **Sprint Breakers**
Versão **1.0.0** (site com backend, frontend e banco de dados)

## 1. Visão geral

O ManutVeículos ajuda o proprietário a **registrar, acompanhar e planejar as manutenções** dos seus veículos.
Guarda o histórico de cada veículo (com comprovantes), avisa quando uma manutenção está próxima ou vencida,
por data ou por quilometragem, e mostra quanto foi gasto em um período.

Problema atendido: manutenções esquecidas ou controladas em papel, que geram gastos desnecessários, desgaste
precoce do veículo e perda do histórico na revenda.

## 2. Requisitos atendidos

| Requisito | Descrição | Rota da API | Tela |
|---|---|---|---|
| RF01 | Cadastro e login | `POST /api/auth/register`, `POST /api/auth/login` | Tela inicial |
| RF02, RF03 | Cadastrar, editar e excluir veículos | `/api/vehicles` | Veículos |
| RF04, RF05 | Registrar, editar e excluir manutenções | `/api/maintenances` | Manutenções |
| RF06 | Tipos de manutenção | `/api/types` | Tipos de manutenção |
| RF07 | Programar manutenções por data ou km | `/api/schedules` | Programação |
| RF08 | Lembretes de manutenções próximas ou vencidas | `GET /api/reminders` | Painel e Programação |
| RF09 | Atualizar quilometragem | `PATCH /api/vehicles/:id/mileage` | Veículos e Painel |
| RF10 | Histórico com filtros | `GET /api/maintenances?vehicleId&typeId&from&to` | Manutenções |
| RF11 | Relatório de gastos | `GET /api/reports/expenses` | Relatório de gastos |
| RF12 | Anexar comprovante | `/api/maintenances/:id/attachments` | Editar manutenção |

Requisitos não funcionais:

| Requisito | Situação |
|---|---|
| RNF01 Usabilidade | Atendido: interface simples, com poucos passos para cada tarefa |
| RNF02 Portabilidade | Atendido: funciona em navegadores modernos, com layout responsivo para celular |
| RNF03 Segurança | Atendido: senhas com bcrypt, login com JWT e dados isolados por usuário (testado) |
| RNF04 Desempenho | Consultas com índices no banco; o tempo de resposta não foi medido formalmente |
| RNF05 Confiabilidade | Atendido: dados persistidos em banco relacional (SQLite) |
| RNF06 Manutenibilidade | Atendido: código em módulos, comentado e coberto por testes |
| RNF07 LGPD | Parcial: coleta apenas nome, e-mail e senha; sem política de privacidade nem exclusão de conta |

## 3. Arquitetura

```
Navegador (frontend)  ->  API REST (Express)  ->  Banco SQLite
 HTML, CSS, JavaScript     rotas e regras           backend/data/manutencao.db
```

O backend serve a API em `/api` e também os arquivos do frontend, então basta um servidor.

| Módulo | Responsabilidade |
|---|---|
| `app.js` | Monta o Express: rotas, cabeçalhos de segurança, arquivos estáticos e tratamento central de erros |
| `server.js` | Ponto de entrada: abre o banco e inicia o servidor |
| `config.js` | Porta, caminhos e segredo do JWT (gerado automaticamente na primeira execução) |
| `db.js` | Abre o SQLite, aplica `db/schema.sql` e cadastra os tipos padrão |
| `auth.js` | Cadastro, login e middleware que exige o token |
| `vehicles.js`, `types.js`, `maintenances.js` | Rotas dos veículos, tipos e manutenções (com comprovantes) |
| `insights.js` | Programações, lembretes, painel e relatório de gastos |
| `util.js` | Validações e funções de data compartilhadas |
| `seed.js` | Dados de demonstração |

Fluxo de uma requisição: o frontend chama `/api/...` com o cabeçalho `Authorization: Bearer <token>`; o middleware
confere o token; a rota valida os dados (`util.js`), consulta ou grava no banco com SQL parametrizado e responde em JSON.
Erros viram `{ "error": "mensagem" }` com o status HTTP adequado.

## 4. Banco de dados

Banco relacional **SQLite**, com o esquema em `backend/db/schema.sql`.

```
users 1 --< vehicles 1 --< maintenances 1 --< attachments
                 |                 ^
                 +--< schedules    |
                         |         |
         maintenance_types --------+     (user_id nulo = tipo padrão do sistema)
```

| Tabela | Colunas principais |
|---|---|
| `users` | id, name, email (único, sem diferenciar maiúsculas), password_hash |
| `vehicles` | id, user_id, brand, model, year, plate (única por usuário), mileage (>= 0) |
| `maintenance_types` | id, user_id (nulo = padrão), name, description, interval_km, interval_months |
| `maintenances` | id, vehicle_id, type_id, date, mileage, cost (>= 0), workshop, notes |
| `attachments` | id, maintenance_id, original_name, stored_name, mime_type, size |
| `schedules` | id, vehicle_id, type_id, due_date, due_mileage, status (PENDENTE ou CONCLUIDA) |

Regras garantidas pelo próprio banco:
- **Chaves estrangeiras** ativas (`PRAGMA foreign_keys = ON`).
- **Exclusão em cascata:** apagar um usuário ou veículo apaga o que depende dele (manutenções, comprovantes e programações).
- **CHECK:** quilometragem e custo não negativos; status limitado a PENDENTE ou CONCLUIDA; uma programação precisa de data ou quilometragem.
- **Unicidade:** e-mail único e placa única por usuário.
- **Índices** nas consultas mais usadas (veículos por usuário, manutenções por veículo e data, programações por status).

## 5. Manual do desenvolvedor

### 5.1 Pré-requisitos
- Node.js 20 ou superior (https://nodejs.org)
- Git
- Não é preciso instalar servidor de banco de dados: o SQLite é criado automaticamente.

### 5.2 Como rodar
No Windows, dê dois cliques em `INICIAR.bat`. Pelo terminal:
```
cd backend
npm install
npm run seed     # opcional: dados de demonstração
npm start        # http://localhost:3000
```
Para reiniciar o servidor automaticamente a cada alteração, use `npm run dev`.

### 5.3 Variáveis de ambiente (todas opcionais)

| Variável | Padrão | Uso |
|---|---|---|
| `PORT` | 3000 | Porta do servidor |
| `DB_FILE` | `backend/data/manutencao.db` | Arquivo do banco |
| `DATA_DIR` | `backend/data` | Pasta de dados e do segredo do JWT |
| `UPLOAD_DIR` | `backend/uploads` | Pasta dos comprovantes |
| `JWT_SECRET` | gerado automaticamente | Segredo de assinatura dos tokens |

### 5.4 Testes e cobertura
```
cd backend
npm test            # 26 testes
npm run coverage    # testes com relatório de cobertura no terminal
```
Os testes sobem a API real com um banco em memória e cobrem autenticação, validações, isolamento entre
usuários, regras de quilometragem, lembretes, comprovantes (envio, download e limites), exclusões em
cascata, relatório e integridade do banco.

Cobertura medida do código-fonte (`backend/src`), com `node --test --experimental-test-coverage`:

| Arquivo | Linhas | Ramos | Funções |
|---|---|---|---|
| `auth.js` | 100% | 92% | 100% |
| `vehicles.js` | 100% | 90% | 100% |
| `types.js` | 100% | 100% | 100% |
| `maintenances.js` | 100% | 94% | 96% |
| `insights.js` | 100% | 100% | 100% |
| `util.js` | 98% | 97% | 100% |
| `db.js` | 100% | 80% | 100% |
| `app.js` | 94% | 77% | 100% |
| `seed.js` | 92% | 83% | 100% |
| `config.js` | 69% | 100% | 0% |
| **Total** | **97,6%** | **93,9%** | **97,4%** |

`server.js` só inicia o servidor e não é executado nos testes. `config.js` trata a geração do segredo do JWT
na primeira execução, que não é exercitada pelos testes. O frontend (`frontend/app.js`) não tem testes
automatizados; foi verificado manualmente em navegador, percorrendo o fluxo completo.

### 5.5 Estrutura do projeto
```
backend/
  db/schema.sql     esquema do banco
  src/              código do servidor (módulos da seção 3)
  test/             testes automatizados
  uploads/          comprovantes enviados (não vai para o Git)
frontend/           index.html, style.css e app.js
INICIAR.bat         inicia tudo no Windows
```

### 5.6 Convenções
- Commits no padrão `tipo: descrição`, em português: `feat:` (funcionalidade), `fix:` (correção), `docs:`
  (documentação), `test:` (testes), `refactor:` (refatoração) e `chore:` (configuração).
- Um commit por tarefa do planejamento.
- Mudanças novas entram por **branch** (`feature/nome`) e **pull request**, com revisão antes do merge.
- Versões marcadas com tag (`v1.0`).
- Todo acesso ao banco usa **SQL parametrizado** (`?`); nunca concatene dados do usuário no SQL.
- Cada rota valida a **propriedade do dado** (o veículo ou a manutenção pertence ao usuário logado).

### 5.7 Como adicionar uma funcionalidade
1. Se precisar de dados novos, altere `backend/db/schema.sql` (para bancos já criados, use `ALTER TABLE` ou apague o arquivo `backend/data/manutencao.db` em desenvolvimento).
2. Crie a rota em um módulo de `backend/src`, validando a entrada com as funções de `util.js` e conferindo o dono do dado.
3. Registre a rota em `app.js`, com o middleware de login.
4. Escreva os testes em `backend/test` antes de ligar a tela.
5. Crie a tela em `frontend/app.js` e adicione o item de menu em `frontend/index.html`.

## 6. Manual do usuário

### 6.1 Primeiro acesso
Abra o site (http://localhost:3000). Na aba **Criar conta**, informe nome, e-mail e senha (mínimo de 6 caracteres).
Depois é só entrar com e-mail e senha. Para conhecer o sistema com dados prontos, use a conta de demonstração:
`demo@manutveiculos.com`, senha `demo123`.

### 6.2 Painel
Mostra o número de veículos, as manutenções **vencidas** e **próximas**, o gasto do mês e as últimas manutenções.
No quadro **Atualizar quilometragem**, escolha o veículo e informe a quilometragem atual.

### 6.3 Veículos
Menu **Veículos** > **Novo veículo**: marca, modelo, ano, placa e quilometragem. A placa é guardada em maiúsculas
e não pode se repetir. Na lista é possível **atualizar a quilometragem** (nunca para menos que a atual),
**editar** e **excluir**. Ao excluir um veículo, todo o histórico, as programações e os comprovantes dele também são apagados.

### 6.4 Registrar uma manutenção
Menu **Manutenções** > **Registrar manutenção**: escolha o veículo e o tipo e informe data, quilometragem, valor,
oficina e observações. Se quiser, anexe a nota fiscal (PDF, PNG ou JPG, até 5 MB).
- Se a quilometragem for maior que a do veículo, o veículo é atualizado.
- Se havia uma manutenção programada do mesmo tipo, ela é marcada como concluída e o lembrete some.

Para **editar** ou **excluir**, use os botões da linha. Na edição você pode **baixar**, **remover** e **enviar** comprovantes.

### 6.5 Histórico com filtros
Na mesma tela **Manutenções**, filtre por veículo, tipo e período (De e Até) e clique em **Filtrar**.
**Limpar** volta à lista completa. Abaixo da tabela aparecem a quantidade e o total gasto.

### 6.6 Programação e lembretes
Menu **Programação** > **Programar manutenção**: escolha veículo e tipo e informe a data prevista, a quilometragem
prevista ou as duas. O sistema gera lembretes assim:
- **Vencida:** a data passou ou a quilometragem prevista foi atingida.
- **Próxima:** faltam até 30 dias ou até 1.000 km.

Os lembretes aparecem no Painel e na Programação, com os vencidos primeiro.

### 6.7 Relatório de gastos
Menu **Relatório de gastos**: escolha o período (ou deixe em branco para tudo) e clique em **Gerar relatório**.
Aparecem o total, a quantidade de manutenções, a média e os gastos por veículo, por tipo de manutenção e por mês.

### 6.8 Tipos de manutenção
Menu **Tipos de manutenção**: o sistema traz cinco tipos (troca de óleo, pneus, freios, revisão geral e bateria).
Você pode criar os seus. Tipos padrão não podem ser excluídos, e um tipo já usado não pode ser removido.

### 6.9 Mensagens de erro comuns

| Mensagem | O que fazer |
|---|---|
| E-mail já cadastrado. | Entre com a conta existente ou use outro e-mail |
| A senha deve ter pelo menos 6 caracteres. | Digite uma senha maior |
| E-mail ou senha incorretos. | Confira os dados digitados |
| A nova quilometragem não pode ser menor que a atual | Informe um valor igual ou maior |
| Você já cadastrou um veículo com essa placa. | Edite o veículo existente |
| Envie um arquivo PDF, PNG ou JPG. | Converta o arquivo para um desses formatos |
| O arquivo deve ter no máximo 5 MB. | Reduza o tamanho do arquivo |
| Sua sessão expirou. Entre novamente. | Faça o login de novo |

### 6.10 Problemas ao iniciar
- **"node não é reconhecido":** instale o Node.js 20 ou superior e abra um novo terminal.
- **Porta 3000 em uso:** defina outra porta (`set PORT=3001`) antes de `npm start`.
- **Perdi a senha:** não há recuperação nesta versão; crie uma nova conta ou apague `backend/data/manutencao.db` em ambiente de teste.

## 7. API REST (resumo)

Todas as rotas, exceto `/api/auth/*` e `/api/health`, exigem `Authorization: Bearer <token>`. A lista completa de rotas
está no `README.md`. Exemplo de uso:

```
curl -X POST http://localhost:3000/api/auth/login -H "Content-Type: application/json" \
     -d '{"email":"demo@manutveiculos.com","password":"demo123"}'

curl http://localhost:3000/api/vehicles -H "Authorization: Bearer SEU_TOKEN"
```

Códigos de resposta: 200 e 201 (sucesso), 204 (sem conteúdo), 400 (dados inválidos), 401 (sem login ou sessão
expirada), 403 (ação proibida), 404 (não encontrado ou de outro usuário), 409 (conflito, como e-mail ou placa repetidos).

## 8. Segurança

- Senhas com **bcrypt**; tokens **JWT** assinados com validade de 7 dias.
- SQL parametrizado e escape de HTML no frontend.
- Cada dado é acessível só pelo dono (veículos, manutenções, programações e comprovantes).
- Comprovantes: apenas PDF, PNG e JPG, até 5 MB, salvos com nome aleatório e baixados só pelo dono.
- Cabeçalhos `X-Content-Type-Options`, `X-Frame-Options` e `Referrer-Policy`.

Limitações: o token fica no `localStorage` do navegador (em produção, preferir HTTPS e cookies `HttpOnly`);
não há limite de tentativas de login nem recuperação de senha.

## 9. Revisão de código e refatoração

| Achado | Ação | Situação |
|---|---|---|
| Validações repetidas em cada rota | Centralizadas em `util.js` (`exigirTexto`, `exigirInteiro`, `exigirData` etc.) | Feito |
| Risco de um usuário acessar dados de outro | Verificação do dono em toda rota, com testes de isolamento | Feito |
| Regras de integridade espalhadas no código | Movidas para o banco (chaves estrangeiras, CHECK, unicidade e cascata) | Feito |
| Erros tratados de formas diferentes | Tratador central em `app.js` e classe `HttpError` | Feito |
| Módulos sem comentários | JSDoc e comentários em todas as funções e rotas do backend e do frontend | Feito |
| Sem medição de cobertura | `npm run coverage` e tabela de cobertura na seção 5.4 | Feito |
| Tela inteira em um único arquivo `frontend/app.js` | Dividir em módulos por tela | Pendente |
| Frontend sem testes automatizados | Testes de interface (por exemplo, Playwright) | Pendente |
| SQLite e token no `localStorage` | PostgreSQL e cookies `HttpOnly` em uma versão de produção | Pendente |

A revisão cruzada por outra squad ou pelo professor deve ser feita por **pull request** no GitHub, registrando os
comentários e as correções em commits `refactor:` ou `fix:`.

## 10. Histórico de versões

| Versão | Conteúdo |
|---|---|
| Versão inicial em Java | Aplicação de console, com dados em memória e 58 testes JUnit |
| 1.0.0 | Site com backend (Node.js e Express), frontend e banco de dados SQLite, 26 testes automatizados e documentação |
