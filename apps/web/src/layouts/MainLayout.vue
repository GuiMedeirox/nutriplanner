<script setup lang="ts">
import { computed } from "vue";
import { useRoute, useRouter } from "vue-router";
import { useDisplay } from "vuetify";
import { useAuthStore } from "@/stores/auth";

const route = useRoute();
const router = useRouter();
const { smAndDown } = useDisplay();
const auth = useAuthStore();

const navItems = [
  { to: "/dashboard", label: "Dashboard", icon: "mdi-view-dashboard-outline" },
  { to: "/diario", label: "Diário", icon: "mdi-silverware-fork-knife" },
  { to: "/progresso", label: "Progresso", icon: "mdi-chart-line" },
  { to: "/perfil", label: "Perfil", icon: "mdi-account-cog-outline" },
];

const currentPath = computed(() => route.path);

async function handleLogout(): Promise<void> {
  await auth.logout();
  await router.push("/login");
}
</script>

<template>
  <v-app>
    <v-app-bar class="glass-surface" flat>
      <v-container class="d-flex align-center justify-space-between px-4" fluid>
        <div class="d-flex flex-column">
          <span class="text-overline">Nutri Planner</span>
          <strong class="text-subtitle-1">Controle Calórico Diário</strong>
        </div>

        <div v-if="!smAndDown" class="d-flex ga-2">
          <v-btn
            v-for="item in navItems"
            :key="item.to"
            :to="item.to"
            variant="text"
            :color="currentPath === item.to ? 'primary' : 'default'"
            prepend-icon="mdi-chevron-right"
          >
            {{ item.label }}
          </v-btn>
        </div>

        <v-btn
          variant="flat"
          color="accent"
          prepend-icon="mdi-logout"
          @click="handleLogout"
          >Sair</v-btn
        >
      </v-container>
    </v-app-bar>

    <v-main>
      <v-container class="py-6 px-4" fluid>
        <Transition name="page" mode="out-in">
          <RouterView />
        </Transition>
      </v-container>
    </v-main>

    <v-bottom-navigation
      v-if="smAndDown"
      :model-value="currentPath"
      color="primary"
      grow
    >
      <v-btn
        v-for="item in navItems"
        :key="item.to"
        :value="item.to"
        :to="item.to"
      >
        <v-icon>{{ item.icon }}</v-icon>
        <span>{{ item.label }}</span>
      </v-btn>
    </v-bottom-navigation>
  </v-app>
</template>
