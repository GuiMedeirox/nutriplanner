import { computed, ref } from "vue";
import { defineStore } from "pinia";
import { api, extractErrorMessage } from "@/api/client";
import {
  clearSessionTokens,
  getSessionTokens,
  setSessionTokens,
} from "@/lib/session";
import type {
  ActivityLevel,
  ApiResponse,
  EstimateResult,
  Profile,
  User,
} from "@/types/models";

interface MePayload {
  user: User;
  profile: Profile;
  estimate: EstimateResult | null;
  activityLevels: ActivityLevel[];
}

interface AuthPayload {
  user: User;
  tokens: {
    accessToken: string;
    refreshToken: string;
  };
}

interface UpdateProfilePayload {
  displayName: string;
  sex: "male" | "female" | "other" | null;
  age: number | null;
  heightCm: number | null;
  weightKg: number | null;
  activityLevelId: string | null;
  goalAdjustmentKcal: number;
  language: string;
  weightUnit: "kg" | "lb";
  heightUnit: "cm" | "ft+in";
}

function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export const useAuthStore = defineStore("auth", () => {
  const user = ref<User | null>(null);
  const profile = ref<Profile | null>(null);
  const estimate = ref<EstimateResult | null>(null);
  const activityLevels = ref<ActivityLevel[]>([]);
  const loading = ref(false);
  const initialized = ref(false);
  const accessToken = ref<string | null>(getSessionTokens()?.accessToken ?? null);

  const isAuthenticated = computed(() => {
    return Boolean(accessToken.value);
  });

  function syncSessionState(): void {
    accessToken.value = getSessionTokens()?.accessToken ?? null;
  }

  function resetState(): void {
    user.value = null;
    profile.value = null;
    estimate.value = null;
    activityLevels.value = [];
  }

  async function fetchMe(): Promise<void> {
    const response = await api.get<ApiResponse<MePayload>>("/me");
    user.value = response.data.data.user;
    profile.value = response.data.data.profile;
    estimate.value = response.data.data.estimate;
    activityLevels.value = response.data.data.activityLevels;
  }

  async function initialize(): Promise<void> {
    if (initialized.value) return;

    syncSessionState();
    const tokens = getSessionTokens();
    if (!tokens?.accessToken) {
      initialized.value = true;
      return;
    }

    try {
      await fetchMe();
    } catch {
      clearSessionTokens();
      syncSessionState();
      resetState();
    } finally {
      initialized.value = true;
    }
  }

  async function login(email: string, password: string): Promise<void> {
    loading.value = true;
    try {
      const normalizedEmail = normalizeEmail(email);
      const response = await api.post<ApiResponse<AuthPayload>>("/auth/login", {
        email: normalizedEmail,
        password,
      });
      const tokens = response.data.data.tokens;
      setSessionTokens({
        accessToken: tokens.accessToken,
        refreshToken: tokens.refreshToken,
      });
      syncSessionState();

      await fetchMe();
    } catch (error) {
      throw new Error(extractErrorMessage(error));
    } finally {
      loading.value = false;
    }
  }

  async function register(
    email: string,
    password: string,
    displayName?: string,
  ): Promise<void> {
    loading.value = true;
    try {
      const normalizedEmail = normalizeEmail(email);
      const response = await api.post<ApiResponse<AuthPayload>>(
        "/auth/register",
        {
          email: normalizedEmail,
          password,
          displayName: displayName?.trim() || undefined,
        },
      );

      const tokens = response.data.data.tokens;
      setSessionTokens({
        accessToken: tokens.accessToken,
        refreshToken: tokens.refreshToken,
      });
      syncSessionState();

      await fetchMe();
    } catch (error) {
      throw new Error(extractErrorMessage(error));
    } finally {
      loading.value = false;
    }
  }

  async function updateProfile(payload: UpdateProfilePayload): Promise<void> {
    loading.value = true;
    try {
      const safePayload = {
        ...payload,
        sex: payload.sex ?? undefined,
        age: payload.age ?? undefined,
        heightCm: payload.heightCm ?? undefined,
        weightKg: payload.weightKg ?? undefined,
        activityLevelId: payload.activityLevelId ?? undefined,
      };

      await api.put("/me", safePayload);
      await fetchMe();
    } catch (error) {
      throw new Error(extractErrorMessage(error));
    } finally {
      loading.value = false;
    }
  }

  async function logout(): Promise<void> {
    const tokens = getSessionTokens();

    try {
      if (tokens?.refreshToken) {
        await api.post("/auth/logout", {
          refreshToken: tokens.refreshToken,
        });
      }
    } finally {
      clearSessionTokens();
      syncSessionState();
      resetState();
    }
  }

  function setTokensFromExternal(
    accessToken: string,
    refreshToken: string,
  ): void {
    setSessionTokens({ accessToken, refreshToken });
    syncSessionState();
  }

  return {
    user,
    profile,
    estimate,
    activityLevels,
    loading,
    initialized,
    isAuthenticated,
    initialize,
    login,
    register,
    fetchMe,
    updateProfile,
    logout,
    setTokensFromExternal,
  };
});
