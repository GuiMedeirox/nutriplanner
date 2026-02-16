<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import { api, extractErrorMessage } from "@/api/client";
import AppAlert from "@/components/AppAlert.vue";
import AppPageHeader from "@/components/AppPageHeader.vue";
import AppStatCard from "@/components/AppStatCard.vue";
import { getPreviousDays, toIsoDate } from "@/lib/date";
import { useAuthStore } from "@/stores/auth";
import type { ApiResponse, DayData } from "@/types/models";

const auth = useAuthStore();

const today = ref(toIsoDate(new Date()));
const dayData = ref<DayData | null>(null);
const loading = ref(false);
const errorMessage = ref("");
const weeklyAverageCalories = ref<number | null>(null);
const weeklyAdherence = ref<number | null>(null);

const targetKcal = computed(() => auth.estimate?.targetKcal ?? null);
const consumedKcal = computed(() => dayData.value?.summary.consumedKcal ?? 0);
const remainingKcal = computed(() => dayData.value?.summary.remainingKcal ?? null);

async function loadDashboard(): Promise<void> {
  loading.value = true;
  errorMessage.value = "";

  try {
    if (!auth.profile) {
      await auth.fetchMe();
    }

    const dayResponse = await api.get<ApiResponse<DayData>>(
      `/days/${today.value}`,
    );
    dayData.value = dayResponse.data.data;

    const weekDates = getPreviousDays(7);
    const responses = await Promise.all(
      weekDates.map(async (date) => {
        try {
          const response = await api.get<ApiResponse<DayData>>(`/days/${date}`);
          return response.data.data;
        } catch {
          return null;
        }
      }),
    );

    const validDays = responses.filter((entry): entry is DayData =>
      Boolean(entry),
    );
    if (validDays.length === 0) {
      weeklyAverageCalories.value = null;
      weeklyAdherence.value = null;
      return;
    }

    const consumedSum = validDays.reduce(
      (sum, day) => sum + day.summary.consumedKcal,
      0,
    );
    weeklyAverageCalories.value = Math.round(consumedSum / validDays.length);

    const daysWithTarget = validDays.filter(
      (day) => day.summary.targetKcal !== null,
    );
    if (daysWithTarget.length === 0) {
      weeklyAdherence.value = null;
      return;
    }

    const daysWithinTarget = daysWithTarget.filter(
      (day) => day.summary.adherence === 1,
    );
    weeklyAdherence.value = Math.round(
      (daysWithinTarget.length / daysWithTarget.length) * 100,
    );
  } catch (error) {
    errorMessage.value = extractErrorMessage(error);
  } finally {
    loading.value = false;
  }
}

onMounted(() => {
  void loadDashboard();
});
</script>

<template>
  <div class="fade-up">
    <AppPageHeader
      title="Dashboard"
      subtitle="Resumo de consumo diário e aderência semanal."
    >
      <template #actions>
        <v-btn
          prepend-icon="mdi-refresh"
          variant="tonal"
          :loading="loading"
          @click="loadDashboard"
        >
          Atualizar
        </v-btn>
      </template>
    </AppPageHeader>

    <AppAlert :model-value="errorMessage" type="error" />

    <v-alert v-if="!auth.estimate" type="warning" variant="tonal" class="mb-4">
      Complete seu perfil para calcular BMR/TDEE e meta diária.
    </v-alert>

    <v-row>
      <v-col cols="12" md="3">
        <AppStatCard
          label="Meta diária"
          :value="targetKcal ?? '--'"
          caption="kcal/dia"
        />
      </v-col>

      <v-col cols="12" md="3">
        <AppStatCard label="Consumido hoje" :value="consumedKcal" caption="kcal" />
      </v-col>

      <v-col cols="12" md="3">
        <AppStatCard
          label="Restante"
          :value="remainingKcal ?? '--'"
          caption="kcal"
        />
      </v-col>

      <v-col cols="12" md="3">
        <AppStatCard
          label="Aderência semanal"
          :value="weeklyAdherence !== null ? `${weeklyAdherence}%` : '--'"
          caption="dias dentro da meta"
        />
      </v-col>
    </v-row>

    <v-row class="mt-1">
      <v-col cols="12" md="7">
        <v-card class="pa-5 glass-surface" elevation="0">
          <h3 class="text-h6 mb-3">Cálculo transparente</h3>
          <template v-if="auth.estimate">
            <p><strong>BMR:</strong> {{ auth.estimate.bmr }} kcal</p>
            <p><strong>TDEE:</strong> {{ auth.estimate.tdee }} kcal</p>
            <p>
              <strong>Meta:</strong> {{ auth.estimate.targetKcal }} kcal/dia
            </p>
            <p class="text-body-2 mt-2">{{ auth.estimate.explanation }}</p>
          </template>
          <template v-else>
            <p>Atualize seu perfil para ver os cálculos.</p>
          </template>
        </v-card>
      </v-col>

      <v-col cols="12" md="5">
        <v-card class="pa-5 glass-surface" elevation="0">
          <h3 class="text-h6 mb-3">Média de consumo (7 dias)</h3>
          <h2 class="text-h4">{{ weeklyAverageCalories ?? "--" }}</h2>
          <p class="text-caption">kcal/dia</p>
          <v-divider class="my-4" />
          <p class="text-body-2">Data de referência: {{ today }}</p>
        </v-card>
      </v-col>
    </v-row>
  </div>
</template>
