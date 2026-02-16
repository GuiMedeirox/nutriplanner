<script setup lang="ts">
defineProps<{
  label: string;
  value: string | number;
  caption?: string;
}>();
</script>

<template>
  <v-card class="pa-4 glass-surface" elevation="0">
    <p class="text-overline">{{ label }}</p>
    <h2 class="text-h4">{{ value }}</h2>
    <p v-if="caption" class="text-caption">{{ caption }}</p>
  </v-card>
</template>
