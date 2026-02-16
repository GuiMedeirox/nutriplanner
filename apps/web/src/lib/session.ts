export interface SessionTokens {
  accessToken: string;
  refreshToken: string;
}

const STORAGE_KEY = "calorie.session.tokens";

export function getSessionTokens(): SessionTokens | null {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) return null;

  try {
    const parsed = JSON.parse(raw) as Partial<SessionTokens>;
    if (!parsed.accessToken || !parsed.refreshToken) return null;
    return {
      accessToken: parsed.accessToken,
      refreshToken: parsed.refreshToken,
    };
  } catch {
    return null;
  }
}

export function setSessionTokens(tokens: SessionTokens): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(tokens));
}

export function clearSessionTokens(): void {
  localStorage.removeItem(STORAGE_KEY);
}
