import { type Ref } from "vue";
import { useOpenAiGlobal } from "./useOpenAiGlobal";

export function useMaxHeight(): Ref<number | null> {
  return useOpenAiGlobal("maxHeight");
}
