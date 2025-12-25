import { computed } from "vue";
import { consola } from "consola";

export function useOpenAiCallTool() {
  const callTool = async (name: string, params: any) => {
    consola.debug("useOpenAiCallTool: calling tool", name, params);

    // Access callTool directly from window.openai
    const fn = window.openai?.callTool;

    if (fn) {
      try {
        const result = await fn(name, params);
        consola.debug("useOpenAiCallTool: success", result);
        return result;
      } catch (e) {
        consola.error("Tool call failed", e);
        throw e;
      }
    }
    // Fallback or no-op if not available
    consola.warn("useOpenAiCallTool: callToolGlobal not available");
    return null;
  };

  const isAvailable = computed(() => !!window.openai?.callTool);

  return {
    callTool,
    isAvailable,
  };
}
