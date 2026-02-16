# Nutri Planner (Vue 3 + Vuetify + Node.js)

Aplicação web para estimativa calórica diária (BMR/TDEE/meta), diário alimentar e acompanhamento de peso.

## Stack

- `pnpm` workspaces (monorepo)
- Frontend: Vue 3 + Vuetify 3 + Pinia + Vue Router
- Backend: Node.js + Express + SQLite (`better-sqlite3`) + JWT (access/refresh)
- Testes: Vitest + Supertest (API)

## Estrutura

- `apps/web`: SPA Vue/Vuetify
- `apps/api`: API REST `/api/v1`

## Requisitos

- Node.js 20+
- pnpm 10+

## Instalação

```bash
pnpm install
```

## Variáveis de ambiente

API (`apps/api/.env`):

```bash
cp apps/api/.env.example apps/api/.env
```

WEB (`apps/web/.env`):

```bash
cp apps/web/.env.example apps/web/.env
```

## Rodando em desenvolvimento

Executa frontend e backend juntos:

```bash
pnpm dev
```

URLs padrão:

- Frontend: `http://localhost:5173`
- API: `http://localhost:3000`
- Swagger: `http://localhost:3000/api/v1/docs`

## Scripts

- `pnpm dev`: sobe todos os apps
- `pnpm build`: build de frontend e backend
- `pnpm test`: testes dos workspaces
- `pnpm lint`: lint dos workspaces
- `pnpm format`: valida formatação

## Funcionalidades implementadas

- Cadastro/login/logout
- JWT access token + refresh token com rotação
- Perfil do usuário com dados para cálculo (sexo, idade, altura, peso, atividade, objetivo)
- Cálculo BMR/TDEE/meta (Mifflin-St Jeor)
- Diário alimentar por data com CRUD de refeições e itens
- Resumo diário (consumido, meta, restante)
- Registro e histórico de peso
- Dashboard com média semanal de calorias e aderência à meta
- Logs estruturados e tratamento centralizado de erros
- Documentação OpenAPI básica no Swagger

## Endpoints principais

- `POST /api/v1/auth/register`
- `POST /api/v1/auth/login`
- `POST /api/v1/auth/refresh`
- `POST /api/v1/auth/logout`
- `GET /api/v1/me`
- `PUT /api/v1/me`
- `POST /api/v1/calories/estimate`
- `GET /api/v1/days/:date`
- `POST /api/v1/meals`
- `PUT /api/v1/meals/:id`
- `DELETE /api/v1/meals/:id`
- `GET /api/v1/weights`
- `POST /api/v1/weights`
- `DELETE /api/v1/weights/:id`

## Fórmula usada

Mifflin-St Jeor:

- Masculino: `10*kg + 6.25*cm - 5*idade + 5`
- Feminino: `10*kg + 6.25*cm - 5*idade - 161`

`TDEE = BMR * fator_atividade`

`Meta = TDEE + ajuste_objetivo`

## Qualidade

No estado atual, os seguintes comandos passam com sucesso:

- `pnpm lint`
- `pnpm test`
- `pnpm build`
