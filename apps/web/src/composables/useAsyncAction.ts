import { ref } from "vue";
import { extractErrorMessage } from "@/api/client";

export function useAsyncAction() {
  const loading = ref(false);
  const errorMessage = ref("");

  function clearError(): void {
    errorMessage.value = "";
  }

  async function run<T>(action: () => Promise<T>): Promise<T | null> {
    loading.value = true;
    errorMessage.value = "";

    try {
      return await action();
    } catch (error) {
      errorMessage.value = extractErrorMessage(error);
      return null;
    } finally {
      loading.value = false;
    }
  }

  return {
    loading,
    errorMessage,
    clearError,
    run,
  };
}
