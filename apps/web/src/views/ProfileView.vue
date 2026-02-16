<script setup lang="ts">
import { computed, onMounted, reactive, ref, watch } from "vue";
import { api, extractErrorMessage } from "@/api/client";
import AppAlert from "@/components/AppAlert.vue";
import AppPageHeader from "@/components/AppPageHeader.vue";
import { useAuthStore } from "@/stores/auth";
import type { ApiResponse, EstimateResult } from "@/types/models";

const auth = useAuthStore();

const form = reactive({
  displayName: "",
  sex: null as "male" | "female" | "other" | null,
  age: null as number | null,
  heightCm: null as number | null,
  weightKg: null as number | null,
  activityLevelId: null as string | null,
  goalAdjustmentKcal: 0,
  language: "pt-BR",
  weightUnit: "kg" as "kg" | "lb",
  heightUnit: "cm" as "cm" | "ft+in",
});

const errorMessage = ref("");
const successMessage = ref("");
const previewEstimate = ref<EstimateResult | null>(null);
const simulating = ref(false);

const sexOptions = [
  { title: "Masculino", value: "male" },
  { title: "Feminino", value: "female" },
  { title: "Outro", value: "other" },
];

const goalOptions = [
  { title: "Manutenção (0 kcal)", value: 0 },
  { title: "Déficit leve (-250 kcal)", value: -250 },
  { title: "Déficit moderado (-500 kcal)", value: -500 },
  { title: "Superávit leve (+250 kcal)", value: 250 },
  { title: "Superávit moderado (+500 kcal)", value: 500 },
];

const canSimulate = computed(() => {
  return Boolean(
    form.sex &&
      form.age &&
      form.heightCm &&
      form.weightKg &&
      form.activityLevelId,
  );
});

function syncFromStore(): void {
  if (!auth.profile) return;

  form.displayName = auth.profile.displayName;
  form.sex = auth.profile.sex;
  form.age = auth.profile.age;
  form.heightCm = auth.profile.heightCm;
  form.weightKg = auth.profile.weightKg;
  form.activityLevelId = auth.profile.activityLevelId;
  form.goalAdjustmentKcal = auth.profile.goalAdjustmentKcal;
  form.language = auth.profile.language;
  form.weightUnit = auth.profile.weightUnit;
  form.heightUnit = auth.profile.heightUnit;
  previewEstimate.value = auth.estimate;
}

async function saveProfile(): Promise<void> {
  errorMessage.value = "";
  successMessage.value = "";

  try {
    await auth.updateProfile({
      displayName: form.displayName.trim(),
      sex: form.sex,
      age: form.age,
      heightCm: form.heightCm,
      weightKg: form.weightKg,
      activityLevelId: form.activityLevelId,
      goalAdjustmentKcal: form.goalAdjustmentKcal,
      language: form.language,
      weightUnit: form.weightUnit,
      heightUnit: form.heightUnit,
    });

    successMessage.value = "Perfil atualizado com sucesso.";
    previewEstimate.value = auth.estimate;
  } catch (error) {
    errorMessage.value =
      error instanceof Error ? error.message : "Falha ao atualizar perfil.";
  }
}

async function simulateEstimate(): Promise<void> {
  if (!canSimulate.value) {
    errorMessage.value =
      "Preencha sexo, idade, altura, peso e atividade para simular.";
    return;
  }

  simulating.value = true;
  errorMessage.value = "";

  try {
    const response = await api.post<ApiResponse<EstimateResult>>(
      "/calories/estimate",
      {
        sex: form.sex,
        age: Number(form.age),
        heightCm: Number(form.heightCm),
        weightKg: Number(form.weightKg),
        activityLevelId: form.activityLevelId,
        goalAdjustmentKcal: Number(form.goalAdjustmentKcal),
      },
    );

    previewEstimate.value = response.data.data;
  } catch (error) {
    errorMessage.value = extractErrorMessage(error);
  } finally {
    simulating.value = false;
  }
}

watch(
  () => auth.profile,
  () => {
    syncFromStore();
  },
  { immediate: true },
);

onMounted(async () => {
  if (!auth.profile) {
    await auth.fetchMe();
  }

  syncFromStore();
});
</script>

<template>
  <div class="fade-up">
    <AppPageHeader
      title="Perfil e cálculo"
      subtitle="Dados pessoais para estimar BMR, TDEE e meta diária."
    >
      <template #actions>
        <v-btn
          prepend-icon="mdi-calculator-variant-outline"
          variant="tonal"
          :loading="simulating"
          :disabled="!canSimulate"
          @click="simulateEstimate"
        >
          Simular cálculo
        </v-btn>
      </template>
    </AppPageHeader>

    <AppAlert :model-value="errorMessage" type="error" />
    <AppAlert :model-value="successMessage" type="success" />

    <v-row>
      <v-col cols="12" lg="8">
        <v-card class="pa-5 glass-surface" elevation="0">
          <v-row>
            <v-col cols="12" md="6">
              <v-text-field v-model="form.displayName" label="Nome / apelido" />
            </v-col>
            <v-col cols="12" md="6">
              <v-select
                v-model="form.sex"
                :items="sexOptions"
                label="Sexo (fórmula)"
                clearable
              />
            </v-col>

            <v-col cols="6" md="4">
              <v-text-field
                v-model.number="form.age"
                type="number"
                min="10"
                max="120"
                label="Idade"
              />
            </v-col>
            <v-col cols="6" md="4">
              <v-text-field
                v-model.number="form.heightCm"
                type="number"
                min="90"
                max="260"
                label="Altura (cm)"
              />
            </v-col>
            <v-col cols="6" md="4">
              <v-text-field
                v-model.number="form.weightKg"
                type="number"
                min="30"
                max="400"
                label="Peso (kg)"
              />
            </v-col>

            <v-col cols="12" md="6">
              <v-select
                v-model="form.activityLevelId"
                :items="auth.activityLevels"
                item-title="name"
                item-value="id"
                label="Nível de atividade"
              />
            </v-col>
            <v-col cols="12" md="6">
              <v-select
                v-model="form.goalAdjustmentKcal"
                :items="goalOptions"
                label="Objetivo calórico"
              />
            </v-col>

            <v-col cols="6" md="4">
              <v-select
                v-model="form.weightUnit"
                :items="['kg', 'lb']"
                label="Unidade de peso"
              />
            </v-col>
            <v-col cols="6" md="4">
              <v-select
                v-model="form.heightUnit"
                :items="['cm', 'ft+in']"
                label="Unidade de altura"
              />
            </v-col>
            <v-col cols="12" md="4">
              <v-text-field v-model="form.language" label="Idioma" />
            </v-col>
          </v-row>

          <div class="d-flex justify-end mt-2">
            <v-btn
              color="primary"
              :loading="auth.loading"
              prepend-icon="mdi-content-save-outline"
              @click="saveProfile"
            >
              Salvar perfil
            </v-btn>
          </div>
        </v-card>
      </v-col>

      <v-col cols="12" lg="4">
        <v-card class="pa-5 glass-surface" elevation="0">
          <h2 class="text-h6 mb-4">Resultado</h2>

          <template v-if="previewEstimate">
            <p class="mb-1">
              <strong>BMR:</strong> {{ previewEstimate.bmr }} kcal
            </p>
            <p class="mb-1">
              <strong>TDEE:</strong> {{ previewEstimate.tdee }} kcal
            </p>
            <p class="mb-1">
              <strong>Meta diária:</strong>
              {{ previewEstimate.targetKcal }} kcal
            </p>
            <p class="text-body-2 mt-3">{{ previewEstimate.explanation }}</p>
          </template>

          <template v-else>
            <p class="text-body-2">
              Preencha os dados e clique em simular para ver o resultado.
            </p>
          </template>
        </v-card>
      </v-col>
    </v-row>
  </div>
</template>
