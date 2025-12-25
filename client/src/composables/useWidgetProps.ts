import { computed, type ComputedRef } from "vue";
import { useOpenAiGlobal } from "./useOpenAiGlobal.js";

export function useWidgetProps<T extends Record<string, unknown>>(
  defaultState?: T | (() => T)
): ComputedRef<T> {
  const props = useOpenAiGlobal("toolOutput");

  return computed(() => {
    const currentProps = props.value as T | null;

    if (currentProps) {
      return currentProps;
    }

    const fallback =
      typeof defaultState === "function"
        ? (defaultState as () => T)()
        : defaultState;

    // We cast to T to satisfy the return type, assuming the caller handles potential nulls 
    // if they didn't provide a defaultState and props are missing.
    return fallback as T;
  });
}


