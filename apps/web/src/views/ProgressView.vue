<script setup lang="ts">
import { computed, onMounted, reactive, ref } from "vue";
import { Line } from "vue-chartjs";
import {
  CategoryScale,
  Chart as ChartJS,
  Filler,
  Legend,
  LineElement,
  LinearScale,
  PointElement,
  Tooltip,
  type ChartData,
  type ChartOptions,
} from "chart.js";
import { api, extractErrorMessage } from "@/api/client";
import AppAlert from "@/components/AppAlert.vue";
import AppPageHeader from "@/components/AppPageHeader.vue";
import AppStatCard from "@/components/AppStatCard.vue";
import { formatDateBr, toIsoDate } from "@/lib/date";
import type { ApiResponse, WeightPoint } from "@/types/models";

ChartJS.register(
  LineElement,
  PointElement,
  CategoryScale,
  LinearScale,
  Tooltip,
  Legend,
  Filler,
);

const loading = ref(false);
const errorMessage = ref("");
const points = ref<WeightPoint[]>([]);
const weeklyAverage = ref<number | null>(null);

const form = reactive({
  date: toIsoDate(new Date()),
  weightKg: 0,
});

const canSave = computed(() => {
  return form.date.length === 10 && Number(form.weightKg) >= 20;
});

const chartData = computed<ChartData<"line">>(() => ({
  labels: points.value.map((item) => formatDateBr(item.date)),
  datasets: [
    {
      label: "Peso (kg)",
      data: points.value.map((item) => item.weightKg),
      borderColor: "#264653",
      backgroundColor: "#2a9d8f33",
      pointBackgroundColor: "#e76f51",
      pointRadius: 4,
      tension: 0.25,
      fill: true,
    },
  ],
}));

const chartOptions: ChartOptions<"line"> = {
  responsive: true,
  maintainAspectRatio: false,
  plugins: {
    legend: {
      display: true,
      position: "top",
    },
  },
  scales: {
    y: {
      beginAtZero: false,
      grid: {
        color: "#26465322",
      },
    },
    x: {
      grid: {
        display: false,
      },
    },
  },
};

async function loadWeights(): Promise<void> {
  loading.value = true;
  errorMessage.value = "";

  try {
    const response = await api.get<ApiResponse<WeightPoint[]>>("/weights");
    points.value = response.data.data;
    const meta = response.data.meta as { weeklyAverage?: number } | undefined;
    weeklyAverage.value = meta?.weeklyAverage ?? null;
  } catch (error) {
    errorMessage.value = extractErrorMessage(error);
  } finally {
    loading.value = false;
  }
}

async function saveWeight(): Promise<void> {
  if (!canSave.value) {
    errorMessage.value = "Informe uma data válida e peso mínimo de 20 kg.";
    return;
  }

  try {
    await api.post("/weights", {
      date: form.date,
      weightKg: Number(form.weightKg),
    });

    form.weightKg = 0;
    await loadWeights();
  } catch (error) {
    errorMessage.value = extractErrorMessage(error);
  }
}

async function removeWeight(id: string): Promise<void> {
  const approved = window.confirm("Deseja excluir este registro de peso?");
  if (!approved) return;

  try {
    await api.delete(`/weights/${id}`);
    await loadWeights();
  } catch (error) {
    errorMessage.value = extractErrorMessage(error);
  }
}

onMounted(() => {
  void loadWeights();
});
</script>

<template>
  <div class="fade-up">
    <AppPageHeader
      title="Progresso"
      subtitle="Acompanhe a evolução do peso ao longo do tempo."
    >
      <template #actions>
        <v-btn
          variant="tonal"
          prepend-icon="mdi-refresh"
          :loading="loading"
          @click="loadWeights"
        >
          Atualizar
        </v-btn>
      </template>
    </AppPageHeader>

    <AppAlert :model-value="errorMessage" type="error" />

    <v-row>
      <v-col cols="12" lg="8">
        <v-card class="pa-4 glass-surface" elevation="0" style="height: 360px">
          <Line
            v-if="points.length > 0"
            :data="chartData"
            :options="chartOptions"
          />
          <div
            v-else
            class="h-100 d-flex align-center justify-center text-body-2"
          >
            Adicione registros para visualizar o gráfico.
          </div>
        </v-card>
      </v-col>

      <v-col cols="12" lg="4">
        <v-card class="pa-4 glass-surface mb-4" elevation="0">
          <h2 class="text-h6 mb-3">Registrar peso</h2>
          <v-text-field v-model="form.date" type="date" label="Data" />
          <v-text-field
            v-model.number="form.weightKg"
            type="number"
            min="20"
            step="0.1"
            label="Peso (kg)"
          />
          <v-btn color="primary" block :disabled="!canSave" @click="saveWeight">
            Salvar
          </v-btn>
        </v-card>

        <AppStatCard
          label="Média das últimas pesagens"
          :value="weeklyAverage ?? '--'"
          caption="kg"
        />
      </v-col>
    </v-row>

    <v-card class="pa-4 glass-surface mt-4" elevation="0">
      <h2 class="text-h6 mb-3">Histórico</h2>
      <v-table density="comfortable">
        <thead>
          <tr>
            <th>Data</th>
            <th>Peso</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="point in points" :key="point.id">
            <td>{{ formatDateBr(point.date) }}</td>
            <td>{{ point.weightKg }} kg</td>
            <td class="text-right">
              <v-btn
                variant="text"
                color="error"
                icon="mdi-delete-outline"
                size="small"
                @click="removeWeight(point.id)"
              />
            </td>
          </tr>
        </tbody>
      </v-table>
    </v-card>
  </div>
</template>
