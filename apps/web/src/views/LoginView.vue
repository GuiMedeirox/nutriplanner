<script setup lang="ts">
import { computed, reactive, ref } from "vue";
import { useRouter } from "vue-router";
import AppAlert from "@/components/AppAlert.vue";
import { useAuthStore } from "@/stores/auth";

const router = useRouter();
const auth = useAuthStore();

const form = reactive({
  email: "",
  password: "",
});

const errorMessage = ref("");

const canSubmit = computed(() => {
  return form.email.trim().length > 0 && form.password.trim().length >= 8;
});

async function submit(): Promise<void> {
  errorMessage.value = "";

  try {
    await auth.login(form.email, form.password);
    await router.push("/dashboard");
  } catch (error) {
    errorMessage.value =
      error instanceof Error ? error.message : "Falha ao autenticar.";
  }
}
</script>

<template>
  <v-app>
    <v-main>
      <v-container
        class="fill-height d-flex align-center justify-center pa-4"
        fluid
      >
        <v-row class="w-100" style="max-width: 1024px">
          <v-col cols="12" md="6" class="d-none d-md-flex">
            <v-sheet
              class="glass-surface rounded-xl pa-8 w-100 fade-up"
              elevation="0"
            >
              <p class="text-overline text-primary">Planejamento inteligente</p>
              <h1 class="text-h3 mb-4">
                Seu diário calórico com metas claras.
              </h1>
              <p class="text-body-1">
                Calcule BMR e TDEE, registre refeições e acompanhe sua evolução
                de forma prática.
              </p>
            </v-sheet>
          </v-col>

          <v-col cols="12" md="6">
            <v-card class="pa-6 glass-surface fade-up" elevation="0">
              <h2 class="text-h5 mb-1">Entrar</h2>
              <p class="text-body-2 mb-6">Acesse sua conta para continuar.</p>

              <AppAlert :model-value="errorMessage" type="error" />

              <v-form @submit.prevent="submit">
                <v-text-field
                  v-model="form.email"
                  label="E-mail"
                  type="email"
                  prepend-inner-icon="mdi-email-outline"
                  autocomplete="email"
                  required
                />
                <v-text-field
                  v-model="form.password"
                  label="Senha"
                  type="password"
                  prepend-inner-icon="mdi-lock-outline"
                  autocomplete="current-password"
                  required
                />

                <v-btn
                  :loading="auth.loading"
                  :disabled="!canSubmit"
                  color="primary"
                  type="submit"
                  size="large"
                  block
                  class="mt-2"
                >
                  Entrar
                </v-btn>
              </v-form>

              <p class="text-body-2 mt-4">
                Não tem conta?
                <RouterLink to="/register">Criar conta</RouterLink>
              </p>
            </v-card>
          </v-col>
        </v-row>
      </v-container>
    </v-main>
  </v-app>
</template>
