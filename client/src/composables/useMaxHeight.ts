import { type Ref } from "vue";
import { useOpenAiGlobal } from "./useOpenAiGlobal.js";

export function useMaxHeight(): Ref<number | null> {
  return useOpenAiGlobal("maxHeight");
}


