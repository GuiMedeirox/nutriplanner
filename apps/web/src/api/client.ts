import axios, { type AxiosError, type InternalAxiosRequestConfig } from "axios";
import type { ApiError, ApiResponse } from "@/types/models";
import {
  clearSessionTokens,
  getSessionTokens,
  setSessionTokens,
} from "@/lib/session";

const apiBaseUrl =
  import.meta.env.VITE_API_BASE_URL ?? "http://localhost:3000/api/v1";

export const api = axios.create({
  baseURL: apiBaseUrl,
  timeout: 12000,
});

let refreshPromise: Promise<string | null> | null = null;

async function refreshAccessToken(): Promise<string | null> {
  if (refreshPromise) return refreshPromise;

  const session = getSessionTokens();
  if (!session?.refreshToken) return null;

  refreshPromise = axios
    .post<
      ApiResponse<{ tokens: { accessToken: string; refreshToken: string } }>
    >(`${apiBaseUrl}/auth/refresh`, {
      refreshToken: session.refreshToken,
    })
    .then((response) => {
      const tokens = response.data.data.tokens;
      setSessionTokens({
        accessToken: tokens.accessToken,
        refreshToken: tokens.refreshToken,
      });
      return tokens.accessToken;
    })
    .catch(() => {
      clearSessionTokens();
      return null;
    })
    .finally(() => {
      refreshPromise = null;
    });

  return refreshPromise;
}

api.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  const session = getSessionTokens();
  if (session?.accessToken) {
    config.headers.Authorization = `Bearer ${session.accessToken}`;
  }

  return config;
});

api.interceptors.response.use(
  (response) => response,
  async (error: AxiosError<ApiError>) => {
    const originalRequest = error.config as
      | (InternalAxiosRequestConfig & { _retry?: boolean })
      | undefined;

    if (
      !originalRequest ||
      error.response?.status !== 401 ||
      originalRequest._retry
    ) {
      return Promise.reject(error);
    }

    originalRequest._retry = true;
    const freshToken = await refreshAccessToken();

    if (!freshToken) {
      return Promise.reject(error);
    }

    originalRequest.headers.Authorization = `Bearer ${freshToken}`;
    return api.request(originalRequest);
  },
);

export function extractErrorMessage(error: unknown): string {
  if (axios.isAxiosError<ApiError>(error)) {
    return (
      error.response?.data?.error?.message ??
      "Falha de comunicação com o servidor."
    );
  }

  return "Erro inesperado.";
}
