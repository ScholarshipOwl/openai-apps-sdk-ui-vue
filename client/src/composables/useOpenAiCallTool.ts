import { computed } from "vue";
import { useToolLog } from "./useToolLog.js";

export function useOpenAiCallTool() {
  const { addLog, updateLog } = useToolLog();

  const callTool = async (name: string, params: any) => {
    console.log("useOpenAiCallTool: calling tool", name, params);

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
        console.log("useOpenAiCallTool: success", result);
        updateLog(logId, { status: "success", result });
        return result;
      } catch (e) {
        console.error("Tool call failed", e);
        updateLog(logId, { status: "error", error: e });
        throw e;
      }
    }
    // Fallback or no-op if not available
    console.warn("useOpenAiCallTool: callToolGlobal not available");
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
