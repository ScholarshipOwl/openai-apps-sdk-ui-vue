<script setup lang="ts">
import { computed } from "vue";
import { useWidgetState } from "../composables/useWidgetState";
import { useWidgetProps } from "../composables/useWidgetProps";
import { useOpenAiGlobal } from "../composables/useOpenAiGlobal";

// 1. useWidgetState
const [widgetState] = useWidgetState();

// 2. useWidgetProps
const widgetProps = useWidgetProps();

// 3. useOpenAiGlobal
const globalWidgetState = useOpenAiGlobal("widgetState");
const globalToolOutput = useOpenAiGlobal("toolOutput");
const globalMaxHeight = useOpenAiGlobal("maxHeight");

const globals = computed(() => ({
  widgetState: globalWidgetState.value,
  toolOutput: globalToolOutput.value,
  maxHeight: globalMaxHeight.value,
}));
</script>

<template>
  <div class="debug-widget">
    <h3>Debug Widget</h3>

    <div class="debug-section">
      <h4>useWidgetState</h4>
      <pre>{{ widgetState }}</pre>
    </div>

    <div class="debug-section">
      <h4>useWidgetProps</h4>
      <pre>{{ widgetProps }}</pre>
    </div>

    <div class="debug-section">
      <h4>useOpenAiGlobal</h4>
      <pre>{{ globals }}</pre>
    </div>
  </div>
</template>

<style scoped>
.debug-widget {
  margin-top: 20px;
  padding: 16px;
  background: #f0f0f0;
  border: 1px solid #ccc;
  border-radius: 8px;
  font-family: monospace;
  font-size: 12px;
  color: #333;
  overflow-x: auto;
}

.debug-section {
  margin-bottom: 16px;
}

.debug-section h4 {
  margin: 0 0 8px;
  font-size: 14px;
  color: #555;
  border-bottom: 1px solid #ddd;
  padding-bottom: 4px;
}

pre {
  background: #fff;
  padding: 8px;
  border-radius: 4px;
  border: 1px solid #ddd;
  margin: 0;
  white-space: pre-wrap;
  word-break: break-all;
}

/* Dark mode support if parent has data-theme="dark" */
:global(html[data-theme="dark"]) .debug-widget {
  background: #2d2d2d;
  border-color: #444;
  color: #eee;
}

:global(html[data-theme="dark"]) .debug-section h4 {
  color: #aaa;
  border-color: #444;
}

:global(html[data-theme="dark"]) pre {
  background: #1e1e1e;
  border-color: #444;
}
</style>
