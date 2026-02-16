export const openApiSpec = {
  openapi: "3.0.3",
  info: {
    title: "Calorie Planner API",
    version: "1.0.0",
    description:
      "API REST para estimativa calórica, diário alimentar e progresso.",
  },
  servers: [{ url: "/api/v1" }],
  components: {
    securitySchemes: {
      bearerAuth: {
        type: "http",
        scheme: "bearer",
        bearerFormat: "JWT",
      },
    },
  },
  paths: {
    "/auth/register": { post: { summary: "Cadastro de usuário" } },
    "/auth/login": { post: { summary: "Login" } },
    "/auth/refresh": { post: { summary: "Rotaciona refresh token" } },
    "/auth/logout": { post: { summary: "Logout" } },
    "/me": {
      get: { summary: "Dados do usuário", security: [{ bearerAuth: [] }] },
      put: { summary: "Atualiza perfil", security: [{ bearerAuth: [] }] },
    },
    "/calories/estimate": {
      post: { summary: "Estima BMR/TDEE/Meta", security: [{ bearerAuth: [] }] },
    },
    "/days/{date}": {
      get: {
        summary: "Resumo do dia",
        security: [{ bearerAuth: [] }],
        parameters: [
          {
            name: "date",
            in: "path",
            required: true,
            schema: { type: "string" },
          },
        ],
      },
    },
    "/meals": {
      post: { summary: "Cria refeição", security: [{ bearerAuth: [] }] },
    },
    "/meals/{id}": {
      put: {
        summary: "Atualiza refeição",
        security: [{ bearerAuth: [] }],
        parameters: [
          {
            name: "id",
            in: "path",
            required: true,
            schema: { type: "string" },
          },
        ],
      },
      delete: {
        summary: "Remove refeição",
        security: [{ bearerAuth: [] }],
        parameters: [
          {
            name: "id",
            in: "path",
            required: true,
            schema: { type: "string" },
          },
        ],
      },
    },
    "/weights": {
      get: { summary: "Lista pesagens", security: [{ bearerAuth: [] }] },
      post: { summary: "Registra pesagem", security: [{ bearerAuth: [] }] },
    },
    "/weights/{id}": {
      delete: {
        summary: "Remove pesagem",
        security: [{ bearerAuth: [] }],
        parameters: [
          {
            name: "id",
            in: "path",
            required: true,
            schema: { type: "string" },
          },
        ],
      },
    },
  },
} as const;
