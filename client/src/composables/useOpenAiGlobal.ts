import { ref } from "vue";
import { useEventListener } from "@vueuse/core";
import {
  SET_GLOBALS_EVENT_TYPE,
  type SetGlobalsEvent,
  type OpenAiGlobals,
} from "../types.js";

export function useOpenAiGlobal<K extends keyof OpenAiGlobals>(key: K) {
  const globalValue = ref<OpenAiGlobals[K] | null>(
    (window.openai as OpenAiGlobals | undefined)?.[key] ?? null
  );

  if (typeof window !== "undefined") {
    useEventListener(
      window,
      SET_GLOBALS_EVENT_TYPE,
      (event: Event) => {
        const customEvent = event as SetGlobalsEvent;
        const value = customEvent.detail.globals[key];
        if (value !== undefined) {
          globalValue.value = value;
        }
      },
      { passive: true }
    );
  }

  return globalValue;
}
