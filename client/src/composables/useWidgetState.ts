import { ref, readonly, watch, type Ref } from "vue";
import { useOpenAiGlobal } from "./useOpenAiGlobal.js";

// Types based on OpenAI SDK
type WidgetState = any;
type SetStateAction<S> = S | ((prevState: S) => S);

export function useWidgetState<T extends WidgetState>(
  defaultState: T | (() => T | null) | null = null
) {
  // 1. Initialize State via composables
  const globalWidgetState = useOpenAiGlobal("widgetState");
  const globalToolOutput = useOpenAiGlobal("toolOutput");

  // Logic: Check window.openai.widgetState first, then fall back to default
  const getInitialState = (): T | null => {
    if (globalWidgetState.value != null) return globalWidgetState.value;
    if (globalToolOutput.value != null) return globalToolOutput.value;

    return typeof defaultState === "function"
      ? (defaultState as () => T | null)()
      : defaultState;
  };

  const widgetState = ref<T | null>(getInitialState()) as Ref<T | null>;

  // 2. Sync from globals
  watch(globalWidgetState, (newVal) => {
    if (newVal !== undefined) {
      widgetState.value = newVal;
    }
  });

  watch(globalToolOutput, (newVal) => {
    // Fallback/Support for toolOutput updates
    // Note: In a race condition where both update, the last one wins.
    // Ideally widgetState takes precedence, but this decoupled approach relies on event structure.
    if (newVal !== undefined) {
      widgetState.value = newVal;
    }
  });

  // 3. The "Write" Bridge (Setter)
  const setWidgetState = (stateOrFn: SetStateAction<T | null>) => {
    // Resolve the new value
    const newState =
      typeof stateOrFn === "function"
        ? (stateOrFn as (prev: T | null) => T | null)(widgetState.value)
        : stateOrFn;

    // Optimistic Update
    widgetState.value = newState;

    // Propagate to Host
    if (newState != null && window.openai?.setWidgetState) {
      window.openai.setWidgetState(newState);
    }
  };

  return [readonly(widgetState), setWidgetState] as const;
}
