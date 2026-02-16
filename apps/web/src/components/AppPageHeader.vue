<script setup lang="ts">
defineProps<{
  title: string;
  subtitle?: string;
}>();
</script>

<template>
  <v-row class="mb-2" align="center" justify="space-between">
    <v-col cols="12" md="7">
      <h1 class="text-h4">{{ title }}</h1>
      <p v-if="subtitle" class="text-body-2">{{ subtitle }}</p>
    </v-col>

    <v-col cols="12" md="5" class="d-flex justify-md-end">
      <slot name="actions" />
    </v-col>
  </v-row>
</template>
