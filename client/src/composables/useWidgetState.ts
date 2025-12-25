import { ref, readonly, watch, type Ref } from "vue";
import { useOpenAiGlobal } from "./useOpenAiGlobal.js";
import type { UnknownObject } from "../types.js";
import { consola } from "consola";

// Types based on React implementation
type SetStateAction<S> = S | ((prevState: S) => S);

export function useWidgetState<T extends UnknownObject>(
  defaultState: T | (() => T | null) | null = null
) {
  // 1. Initialize State via composables (equivalent to useOpenAiGlobal("widgetState"))
  const widgetStateFromWindow = useOpenAiGlobal("widgetState");

  consola.debug("useWidgetState: init from default", defaultState);

  // Logic: Check window.openai.widgetState first, then fall back to default
  const getInitialState = (): T | null => {
    if (widgetStateFromWindow.value != null) {
      return widgetStateFromWindow.value as T;
    }

    return typeof defaultState === "function"
      ? (defaultState as () => T | null)()
      : defaultState;
  };

  const widgetState = ref<T | null>(getInitialState()) as Ref<T | null>;

  // 2. Sync from globals (equivalent to useEffect([widgetStateFromWindow]))
  watch(widgetStateFromWindow, (newVal) => {
    if (newVal !== undefined) {
      // In React: _setWidgetState(widgetStateFromWindow)
      widgetState.value = newVal as T;
    }
  });

  // 3. The "Write" Bridge (Setter) (equivalent to useCallback)
  const setWidgetState = (stateOrFn: SetStateAction<T | null>) => {
    // Resolve the new value
    const newState =
      typeof stateOrFn === "function"
        ? (stateOrFn as (prev: T | null) => T | null)(widgetState.value)
        : stateOrFn;

    // Optimistic Update
    widgetState.value = newState;

    // Propagate to Host
    if (newState != null && typeof window !== "undefined") {
      try {
        // Clone the state to avoid Proxy issues with postMessage
        const clonedState = JSON.parse(JSON.stringify(newState));
        void window.openai?.setWidgetState?.(clonedState);
      } catch (e) {
        consola.error("useWidgetState: failed to propagate state", e);
      }
    }
  };

  return [readonly(widgetState), setWidgetState] as const;
}
