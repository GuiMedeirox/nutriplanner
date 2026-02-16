<script setup lang="ts">
import { computed, reactive, ref } from "vue";
import { useRouter } from "vue-router";
import AppAlert from "@/components/AppAlert.vue";
import { useAuthStore } from "@/stores/auth";

const router = useRouter();
const auth = useAuthStore();

const form = reactive({
  displayName: "",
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
    await auth.register(form.email, form.password, form.displayName || undefined);
    await router.push("/perfil");
  } catch (error) {
    errorMessage.value =
      error instanceof Error ? error.message : "Falha ao cadastrar.";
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
        <v-card
          class="pa-6 glass-surface w-100 fade-up"
          elevation="0"
          style="max-width: 540px"
        >
          <h1 class="text-h5 mb-1">Criar conta</h1>
          <p class="text-body-2 mb-6">
            Comece configurando sua rotina e metas.
          </p>

          <AppAlert :model-value="errorMessage" type="error" />

          <v-form @submit.prevent="submit">
            <v-text-field
              v-model="form.displayName"
              label="Nome ou apelido"
              prepend-inner-icon="mdi-account-outline"
              autocomplete="name"
            />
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
              label="Senha (mínimo 8 caracteres)"
              type="password"
              prepend-inner-icon="mdi-lock-outline"
              autocomplete="new-password"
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
              Cadastrar
            </v-btn>
          </v-form>

          <p class="text-body-2 mt-4">
            Já tem conta?
            <RouterLink to="/login">Entrar</RouterLink>
          </p>
        </v-card>
      </v-container>
    </v-main>
  </v-app>
</template>
