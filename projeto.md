# Requisitos — Projeto de Cálculo de Calorias (Node.js + Vue 3 + Vuetify)

## 1) Visão geral
Aplicação web para **estimar gasto calórico diário** e **planejar metas** (manutenção, perda ou ganho de peso), com suporte a **diário alimentar** e **acompanhamento** (peso, medidas, adesão).

## 2) Stack e versões recomendadas
- **Frontend:** Vue 3 (ex.: versão estável recente 3.5.x) :contentReference[oaicite:0]{index=0}  
- **UI:** Vuetify 3 (série 3.11.x estável) :contentReference[oaicite:1]{index=1}  
  - Observação: Vuetify 4 existe em pré-release/beta; usar **somente se o projeto aceitar instabilidade/migração**. :contentReference[oaicite:2]{index=2}
- **Backend:** Node.js (recomendado LTS) + API REST
  - Sugestão: **NestJS** ou **Express/Fastify** (definir na implementação)
- **Banco de dados:** PostgreSQL (recomendado) ou SQLite (MVP)
- **Auth:** JWT (access + refresh) + hashing de senha (Argon2 ou bcrypt)

## 3) Objetivos do produto
- Fornecer uma **estimativa confiável** de calorias diárias (TDEE) e macros (opcional).
- Permitir **registro e consulta** de refeições e evolução (peso/medidas).
- Entregar UX simples, responsiva e acessível.

## 4) Requisitos funcionais

### 4.1 Cadastro e autenticação
- RF-01: Cadastro com e-mail e senha.
- RF-02: Login e logout.
- RF-03: Recuperação de senha (e-mail com token) *(opcional para MVP)*.
- RF-04: Perfil do usuário com:
  - Nome/apelido
  - Sexo (para fórmula), idade, altura, peso atual
  - Preferências (idioma, unidades: kg/lb, cm/ft+in)

### 4.2 Cálculo de BMR/TDEE e meta diária
- RF-10: Calcular **BMR** usando **Mifflin–St Jeor**. :contentReference[oaicite:3]{index=3}  
- RF-11: Calcular **TDEE** aplicando multiplicador por nível de atividade.
- RF-12: Definir objetivo:
  - Manutenção (TDEE)
  - Déficit (ex.: -250 / -500 kcal)
  - Superávit (ex.: +250 / +500 kcal)
- RF-13: Exibir resultado final:
  - BMR, TDEE e meta (kcal/dia)
  - Explicação resumida do cálculo (transparência)

> **Níveis de atividade (exemplo)**
> - Sedentário, Leve, Moderado, Alto, Muito alto  
> *(Multiplicadores devem ser configuráveis no backend; referências comuns usam multiplicadores padrão e variações.)* :contentReference[oaicite:4]{index=4}

### 4.3 Diário alimentar
- RF-20: Criar/editar/excluir refeições por dia.
- RF-21: Cada refeição contém itens alimentares com:
  - Nome do alimento
  - Quantidade (g/ml/unidade)
  - Calorias (e macros opcional: proteína, carbo, gordura)
- RF-22: Somatório diário vs. meta (kcal restantes / excedidas).
- RF-23: Histórico por calendário (mês/semana/dia).

### 4.4 Acompanhamento
- RF-30: Registro de peso (data + valor).
- RF-31: Gráfico de evolução (peso vs. tempo).
- RF-32: Relatórios simples:
  - Média de calorias consumidas na semana
  - Aderência à meta (% dias dentro do alvo)

### 4.5 Administração (opcional)
- RF-40: CRUD de “alimentos” (tabela interna) para acelerar lançamentos.
- RF-41: Importação de base de alimentos *(opcional e dependente de fonte/licença)*.

## 5) Requisitos não funcionais

### 5.1 Performance e UX
- RNF-01: Primeira renderização rápida (lazy-loading de rotas).
- RNF-02: Layout responsivo (mobile-first).
- RNF-03: Feedback visual de carregamento/erros (toasts, skeletons).

### 5.2 Segurança
- RNF-10: Senhas com hashing forte (Argon2/bcrypt) e política mínima.
- RNF-11: JWT com expiração curta + refresh token rotacionável (ideal).
- RNF-12: Rate limiting em login e endpoints sensíveis.
- RNF-13: Validação de payload no backend (schema) e no frontend.

### 5.3 Qualidade e manutenção
- RNF-20: Testes:
  - Unitários (cálculo BMR/TDEE; regras de meta)
  - Integração (auth; CRUD refeições)
- RNF-21: Lint/format padronizados (ESLint/Prettier).
- RNF-22: Documentação de API (OpenAPI/Swagger).

### 5.4 Observabilidade (mínimo)
- RNF-30: Logs estruturados no backend.
- RNF-31: Tratamento centralizado de erros (códigos HTTP consistentes).

## 6) Regras de negócio principais

### 6.1 Fórmula Mifflin–St Jeor (BMR)
- Masculino: `BMR = 10*kg + 6.25*cm - 5*idade + 5`
- Feminino: `BMR = 10*kg + 6.25*cm - 5*idade - 161`
> (A implementação deve citar a origem no app e permitir ajustes futuros.) :contentReference[oaicite:5]{index=5}

### 6.2 TDEE e meta
- `TDEE = BMR * fator_atividade`
- `Meta = TDEE + ajuste_objetivo` (negativo para déficit; positivo para superávit)
- Ajustes e fatores devem ser **configuráveis** (ex.: tabela `activity_levels`).

## 7) Arquitetura

### 7.1 Frontend (Vue + Vuetify)
- Rotas sugeridas:
  - `/login`, `/register`
  - `/dashboard` (meta + resumo do dia)
  - `/diario` (lista de refeições + adicionar)
  - `/progresso` (peso + gráficos)
  - `/perfil` (dados e atividade)
- Estado: Pinia (recomendado) + persistência local de sessão.
- UI: Vuetify 3 (tema claro/escuro; componentes de formulário, data picker, cards).

### 7.2 Backend (API REST)
- Versão de API: `/api/v1`
- Padrão de resposta:
  - Sucesso: `{ "data": ..., "meta": ... }`
  - Erro: `{ "error": { "code": "...", "message": "...", "details": ... } }`

## 8) Endpoints (mínimo)

### Auth
- `POST /auth/register`
- `POST /auth/login`
- `POST /auth/refresh`
- `POST /auth/logout`

### Perfil e cálculo
- `GET /me`
- `PUT /me`
- `POST /calories/estimate` *(ou calcular server-side ao salvar perfil)*

### Diário
- `GET /days/:date` (ex.: `2026-02-16`)
- `POST /meals`
- `PUT /meals/:id`
- `DELETE /meals/:id`

### Progresso
- `GET /weights`
- `POST /weights`
- `DELETE /weights/:id`

## 9) Modelo de dados (sugestão)
- `users` (id, email, password_hash, created_at)
- `profiles` (user_id, sex, birthdate, height_cm, weight_kg, activity_level_id, goal_adjustment_kcal)
- `activity_levels` (id, name, multiplier)
- `days` (id, user_id, date)
- `meals` (id, day_id, name, time)
- `meal_items` (id, meal_id, food_name, qty, unit, kcal, protein_g, carbs_g, fat_g)
- `weights` (id, user_id, date, weight_kg)

## 10) UI/UX — telas mínimas (MVP)
- Tela de onboarding (dados básicos + atividade + objetivo)
- Dashboard (meta, consumido, restante, gráfico simples do dia)
- Diário (adicionar refeição e itens)
- Perfil (editar dados e recalcular)
- Progresso (peso + gráfico)

## 11) Critérios de aceite (exemplos)
- CA-01: Ao preencher sexo/idade/altura/peso e atividade, o app exibe BMR e TDEE calculados.
- CA-02: Ao definir déficit de 500 kcal, a meta diária reduz exatamente 500 kcal do TDEE.
- CA-03: Ao registrar refeições do dia, o somatório de kcal atualiza em tempo real no dashboard.
- CA-04: Dados do usuário são privados e acessíveis apenas com token válido.

## 12) Entrega e publicação
- Monorepo (opcional): `apps/web` e `apps/api`
- Scripts:
  - `dev`, `build`, `test`, `lint`
- CI:
  - Rodar lint + testes em PR
  - Build do frontend e backend
- Deploy:
  - Front: static hosting (ou SSR se necessário)
  - Back: container (Docker) + Postgres gerenciado

## 13) Fora de escopo (para MVP)
- Integração com wearables/Apple Health/Google Fit
- Scanner de código de barras
- Base oficial de alimentos com licença paga
- Refeições “inteligentes” com recomendações avançadas

