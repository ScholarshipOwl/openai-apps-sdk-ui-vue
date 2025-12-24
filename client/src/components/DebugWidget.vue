<script setup lang="ts">
import { computed } from "vue";
import { useWidgetState } from "../composables/useWidgetState";
import { useWidgetProps } from "../composables/useWidgetProps";
import { useOpenAiGlobal } from "../composables/useOpenAiGlobal";
import { useToolLog } from "../composables/useToolLog";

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

// 4. useToolLog
const { toolLogs } = useToolLog();

const formatLogValue = (val: any) => {
  if (val instanceof Error) {
    return val.toString();
  }
  if (typeof val === 'object' && val !== null) {
    try {
      return JSON.stringify(val, null, 2);
    } catch {
      return String(val);
    }
  }
  return String(val);
};
</script>

<template>
  <div class="debug-widget">
    <h3>Debug Widget v3</h3>

    <div class="debug-section">
      <h4>Tool Logs</h4>
      <div v-if="toolLogs.length === 0">No tool calls yet.</div>
      <div v-else class="tool-logs">
        <div v-for="log in toolLogs" :key="log.id" class="tool-log-entry">
          <div class="log-header">
            <span class="log-time">{{
              new Date(log.timestamp).toLocaleTimeString()
            }}</span>
            <span class="log-name">{{ log.name }}</span>
            <span class="log-status" :class="log.status">{{ log.status }}</span>
          </div>
          <div class="log-details">
            <div>
              <strong>Params:</strong>
              <pre>{{ formatLogValue(log.params) }}</pre>
            </div>
            <div v-if="log.result !== undefined">
              <strong>Result:</strong>
              <pre>{{ formatLogValue(log.result) }}</pre>
            </div>
            <div v-if="log.error" class="log-error">
              <strong>Error:</strong>
              <pre>{{ formatLogValue(log.error) }}</pre>
            </div>
          </div>
        </div>
      </div>
    </div>

    <div class="debug-section">
      <h4>useWidgetState</h4>
      <pre>{{ formatLogValue(widgetState) }}</pre>
    </div>

    <div class="debug-section">
      <h4>useWidgetProps</h4>
      <pre>{{ formatLogValue(widgetProps) }}</pre>
    </div>

    <div class="debug-section">
      <h4>useOpenAiGlobal</h4>
      <pre>{{ formatLogValue(globals) }}</pre>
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

.tool-logs {
  display: flex;
  flex-direction: column;
  gap: 8px;
  max-height: 300px;
  overflow-y: auto;
}

.tool-log-entry {
  background: #fff;
  border: 1px solid #ddd;
  border-radius: 4px;
  padding: 8px;
}

.log-header {
  display: flex;
  gap: 8px;
  align-items: center;
  margin-bottom: 4px;
  font-weight: bold;
}

.log-time {
  color: #888;
  font-size: 0.9em;
}

.log-status {
  text-transform: uppercase;
  font-size: 0.8em;
  padding: 2px 4px;
  border-radius: 2px;
}

.log-status.pending {
  background: #fff3cd;
  color: #856404;
}

.log-status.success {
  background: #d4edda;
  color: #155724;
}

.log-status.error {
  background: #f8d7da;
  color: #721c24;
}

.log-details {
  font-size: 0.9em;
}

.log-error pre {
  color: #721c24;
  background: #f8d7da;
  border-color: #f5c6cb;
}

:global(html[data-theme="dark"]) .tool-log-entry {
  background: #2d2d2d;
  border-color: #444;
}

:global(html[data-theme="dark"]) .log-status.pending {
  background: #4a3e10;
  color: #ffd700;
}

:global(html[data-theme="dark"]) .log-status.success {
  background: #103318;
  color: #4cd964;
}

:global(html[data-theme="dark"]) .log-status.error {
  background: #3c1418;
  color: #ff4d4d;
}

:global(html[data-theme="dark"]) .log-error pre {
  background: #3c1418;
  border-color: #5c1e24;
  color: #ff4d4d;
}
</style>
