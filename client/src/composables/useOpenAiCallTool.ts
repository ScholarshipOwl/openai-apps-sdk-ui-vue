import { computed } from "vue";
import { useToolLog } from "./useToolLog.js";
import { consola } from "consola";

export function useOpenAiCallTool() {
  const { addLog, updateLog } = useToolLog();

  const callTool = async (name: string, params: any) => {
    consola.debug("useOpenAiCallTool: calling tool", name, params);

    const logId = addLog({
      name,
      params,
      status: "pending",
    });

    // Access callTool directly from window.openai
    const fn = window.openai?.callTool;

    if (fn) {
      try {
        const result = await fn(name, params);
        consola.debug("useOpenAiCallTool: success", result);
        updateLog(logId, { status: "success", result });
        return result;
      } catch (e) {
        consola.error("Tool call failed", e);
        updateLog(logId, { status: "error", error: e });
        throw e;
      }
    }
    // Fallback or no-op if not available
    consola.warn("useOpenAiCallTool: callToolGlobal not available");
    updateLog(logId, {
      status: "error",
      error: "callToolGlobal not available",
    });
    return null;
  };

  const isAvailable = computed(() => !!window.openai?.callTool);

  return {
    callTool,
    isAvailable,
  };
}
