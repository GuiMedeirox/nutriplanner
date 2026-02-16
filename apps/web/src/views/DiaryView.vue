<script setup lang="ts">
import { computed, onMounted, reactive, ref, watch } from "vue";
import { api, extractErrorMessage } from "@/api/client";
import AppAlert from "@/components/AppAlert.vue";
import AppPageHeader from "@/components/AppPageHeader.vue";
import AppStatCard from "@/components/AppStatCard.vue";
import { toIsoDate } from "@/lib/date";
import type { ApiResponse, DayData, Meal, MealItem } from "@/types/models";

interface MealForm {
  name: string;
  time: string;
  items: MealItem[];
}

function emptyItem(): MealItem {
  return {
    foodName: "",
    qty: 100,
    unit: "g",
    kcal: 0,
    proteinG: 0,
    carbsG: 0,
    fatG: 0,
  };
}

const selectedDate = ref(toIsoDate(new Date()));
const loading = ref(false);
const saving = ref(false);
const errorMessage = ref("");
const dayData = ref<DayData | null>(null);
const dialogOpen = ref(false);
const editingMealId = ref<string | null>(null);

const form = reactive<MealForm>({
  name: "",
  time: "",
  items: [emptyItem()],
});

const summary = computed(() => dayData.value?.summary);
const meals = computed(() => dayData.value?.meals ?? []);
const canSaveMeal = computed(() => {
  if (form.name.trim().length === 0 || form.items.length === 0) {
    return false;
  }

  return form.items.every((item) => {
    return (
      item.foodName.trim().length > 0 &&
      Number(item.qty) > 0 &&
      Number(item.kcal) >= 0
    );
  });
});

function resetForm(): void {
  form.name = "";
  form.time = "";
  form.items = [emptyItem()];
  editingMealId.value = null;
}

function openCreateDialog(): void {
  resetForm();
  dialogOpen.value = true;
}

function openEditDialog(meal: Meal): void {
  editingMealId.value = meal.id;
  form.name = meal.name;
  form.time = meal.time ?? "";
  form.items = meal.items.map((item) => ({
    foodName: item.foodName,
    qty: item.qty,
    unit: item.unit,
    kcal: item.kcal,
    proteinG: item.proteinG,
    carbsG: item.carbsG,
    fatG: item.fatG,
  }));
  dialogOpen.value = true;
}

function addItem(): void {
  form.items.push(emptyItem());
}

function removeItem(index: number): void {
  if (form.items.length === 1) return;
  form.items.splice(index, 1);
}

async function loadDay(): Promise<void> {
  loading.value = true;
  errorMessage.value = "";

  try {
    const response = await api.get<ApiResponse<DayData>>(
      `/days/${selectedDate.value}`,
    );
    dayData.value = response.data.data;
  } catch (error) {
    errorMessage.value = extractErrorMessage(error);
  } finally {
    loading.value = false;
  }
}

async function saveMeal(): Promise<void> {
  if (!canSaveMeal.value) {
    errorMessage.value =
      "Preencha nome da refeição e itens com alimento, quantidade e kcal válidos.";
    return;
  }

  saving.value = true;
  errorMessage.value = "";

  try {
    const payload = {
      date: selectedDate.value,
      name: form.name.trim(),
      time: form.time || undefined,
      items: form.items.map((item) => ({
        foodName: item.foodName.trim(),
        qty: Number(item.qty),
        unit: item.unit,
        kcal: Number(item.kcal),
        proteinG: Number(item.proteinG),
        carbsG: Number(item.carbsG),
        fatG: Number(item.fatG),
      })),
    };

    if (editingMealId.value) {
      await api.put(`/meals/${editingMealId.value}`, {
        name: payload.name,
        time: payload.time,
        items: payload.items,
      });
    } else {
      await api.post("/meals", payload);
    }

    dialogOpen.value = false;
    resetForm();
    await loadDay();
  } catch (error) {
    errorMessage.value = extractErrorMessage(error);
  } finally {
    saving.value = false;
  }
}

async function removeMeal(id: string): Promise<void> {
  const approved = window.confirm("Deseja excluir esta refeição?");
  if (!approved) return;

  try {
    await api.delete(`/meals/${id}`);
    await loadDay();
  } catch (error) {
    errorMessage.value = extractErrorMessage(error);
  }
}

watch(selectedDate, () => {
  void loadDay();
});

onMounted(() => {
  void loadDay();
});
</script>

<template>
  <div class="fade-up">
    <AppPageHeader
      title="Diário alimentar"
      subtitle="Registre refeições e acompanhe o saldo diário."
    >
      <template #actions>
        <div class="d-flex ga-2 justify-md-end w-100">
          <v-text-field
            v-model="selectedDate"
            type="date"
            label="Data"
            hide-details
            style="max-width: 180px"
            density="compact"
          />
          <v-btn color="primary" prepend-icon="mdi-plus" @click="openCreateDialog">
            Nova refeição
          </v-btn>
        </div>
      </template>
    </AppPageHeader>

    <AppAlert :model-value="errorMessage" type="error" />

    <v-row>
      <v-col cols="12" md="4">
        <AppStatCard
          label="Consumido"
          :value="summary?.consumedKcal ?? 0"
          caption="kcal"
        />
      </v-col>
      <v-col cols="12" md="4">
        <AppStatCard
          label="Meta"
          :value="summary?.targetKcal ?? '--'"
          caption="kcal"
        />
      </v-col>
      <v-col cols="12" md="4">
        <AppStatCard
          label="Restante"
          :value="summary?.remainingKcal ?? '--'"
          caption="kcal"
        />
      </v-col>
    </v-row>

    <v-progress-linear
      v-if="loading"
      indeterminate
      color="primary"
      class="my-3"
    />

    <v-row class="mt-1">
      <v-col v-for="meal in meals" :key="meal.id" cols="12" lg="6">
        <v-card class="pa-4 glass-surface" elevation="0">
          <div class="d-flex justify-space-between align-center mb-3">
            <div>
              <h3 class="text-h6">{{ meal.name }}</h3>
              <p class="text-caption">{{ meal.time || "Sem horário" }}</p>
            </div>

            <div class="d-flex ga-2">
              <v-btn
                size="small"
                variant="tonal"
                icon="mdi-pencil"
                @click="openEditDialog(meal)"
              />
              <v-btn
                size="small"
                variant="tonal"
                color="error"
                icon="mdi-delete-outline"
                @click="removeMeal(meal.id)"
              />
            </div>
          </div>

          <v-table density="compact">
            <thead>
              <tr>
                <th>Alimento</th>
                <th>Qtd</th>
                <th>kcal</th>
              </tr>
            </thead>
            <tbody>
              <tr
                v-for="item in meal.items"
                :key="`${meal.id}-${item.foodName}-${item.qty}`"
              >
                <td>{{ item.foodName }}</td>
                <td>{{ item.qty }} {{ item.unit }}</td>
                <td>{{ item.kcal }}</td>
              </tr>
            </tbody>
          </v-table>
        </v-card>
      </v-col>

      <v-col v-if="meals.length === 0" cols="12">
        <v-card class="pa-6 text-center glass-surface" elevation="0">
          <h3 class="text-h6 mb-1">Nenhuma refeição registrada</h3>
          <p class="text-body-2 mb-4">
            Comece adicionando sua primeira refeição do dia.
          </p>
          <v-btn color="primary" @click="openCreateDialog">
            Adicionar refeição
          </v-btn>
        </v-card>
      </v-col>
    </v-row>

    <v-dialog v-model="dialogOpen" max-width="840">
      <v-card class="pa-4">
        <h3 class="text-h6 mb-4">
          {{ editingMealId ? "Editar refeição" : "Nova refeição" }}
        </h3>

        <v-row>
          <v-col cols="12" md="8">
            <v-text-field
              v-model="form.name"
              label="Nome da refeição"
              required
            />
          </v-col>
          <v-col cols="12" md="4">
            <v-text-field v-model="form.time" label="Horário" type="time" />
          </v-col>
        </v-row>

        <div class="d-flex justify-space-between align-center mb-2">
          <h4 class="text-subtitle-1">Itens</h4>
          <v-btn
            size="small"
            variant="tonal"
            prepend-icon="mdi-plus"
            @click="addItem"
          >
            Item
          </v-btn>
        </div>

        <v-row v-for="(item, index) in form.items" :key="index" class="mb-1">
          <v-col cols="12" md="4">
            <v-text-field v-model="item.foodName" label="Alimento" required />
          </v-col>
          <v-col cols="6" md="2">
            <v-text-field
              v-model.number="item.qty"
              type="number"
              min="0"
              step="0.1"
              label="Qtd"
              required
            />
          </v-col>
          <v-col cols="6" md="2">
            <v-select
              v-model="item.unit"
              :items="['g', 'ml', 'unidade']"
              label="Unidade"
            />
          </v-col>
          <v-col cols="6" md="2">
            <v-text-field
              v-model.number="item.kcal"
              type="number"
              min="0"
              step="1"
              label="kcal"
              required
            />
          </v-col>
          <v-col cols="6" md="2" class="d-flex align-center">
            <v-btn
              variant="tonal"
              color="error"
              icon="mdi-delete-outline"
              size="small"
              :disabled="form.items.length === 1"
              @click="removeItem(index)"
            />
          </v-col>
          <v-col cols="4" md="4">
            <v-text-field
              v-model.number="item.proteinG"
              type="number"
              min="0"
              step="0.1"
              label="Proteína (g)"
            />
          </v-col>
          <v-col cols="4" md="4">
            <v-text-field
              v-model.number="item.carbsG"
              type="number"
              min="0"
              step="0.1"
              label="Carbo (g)"
            />
          </v-col>
          <v-col cols="4" md="4">
            <v-text-field
              v-model.number="item.fatG"
              type="number"
              min="0"
              step="0.1"
              label="Gordura (g)"
            />
          </v-col>
        </v-row>

        <div class="d-flex justify-end ga-2 mt-4">
          <v-btn variant="text" @click="dialogOpen = false">Cancelar</v-btn>
          <v-btn
            color="primary"
            :loading="saving"
            :disabled="!canSaveMeal"
            @click="saveMeal"
          >
            Salvar
          </v-btn>
        </div>
      </v-card>
    </v-dialog>
  </div>
</template>
