<script setup lang="ts">
withDefaults(
  defineProps<{
    modelValue: string;
    type?: "error" | "success" | "warning" | "info";
  }>(),
  {
    type: "error",
  },
);
</script>

<template>
  <v-alert v-if="modelValue" :type="type" variant="tonal" class="mb-4">
    {{ modelValue }}
  </v-alert>
</template>
