<script setup lang="ts">
import { computed, ref, watch } from "vue";
import { useWidgetState } from "./composables/useWidgetState";
import { useWidgetProps } from "./composables/useWidgetProps";
import { useOpenAiCallTool } from "./composables/useOpenAiCallTool";
import { consola } from "consola";

// Define Types
interface Todo {
  id: string;
  title: string;
  completed: boolean;
}

interface WidgetState extends Record<string, unknown> {
  tasks: Todo[];
}

// Use the widget state composable
const [state, setState] = useWidgetState<WidgetState>();

const widgetProps = useWidgetProps<{ tasks: Todo[] }>();
const initialized = ref(false);

const { callTool, isAvailable } = useOpenAiCallTool();

const inputTitle = ref("");
const isAdding = ref(false);

const tasks = computed(() => state.value?.tasks ?? []);

const hydrateTasksIfNeeded = (incomingTasks: Todo[] | undefined) => {
  if (!incomingTasks?.length) return;
  const currentState = state.value;
  const currentTasks = currentState?.tasks;
  const shouldHydrate = !currentState || !currentTasks || currentTasks.length === 0;
  if (!shouldHydrate) return;
  consola.debug("App: Hydrating state from widgetProps", incomingTasks);
  setState({ tasks: incomingTasks });
};

watch(
  () => widgetProps.value,
  (newProps) => {
    if (!initialized.value && newProps?.tasks?.length) {
      hydrateTasksIfNeeded(newProps.tasks);
      initialized.value = true;
    }
  },
  { immediate: true }
);

const updateTasksFromToolResult = (toolResult: any) => {
  const nextTasks = toolResult?.structuredContent?.tasks;
  if (Array.isArray(nextTasks)) {
    setState({ tasks: nextTasks });
    return true;
  }
  return false;
};

const addTask = async () => {
  const title = inputTitle.value.trim();
  if (!title) return;

  if (!state.value?.tasks) setState({ tasks: [] });

  const optimistic: Todo = { id: crypto.randomUUID(), title, completed: false };
  setState((prev) => ({ tasks: [...(prev?.tasks ?? []), optimistic] }));

  inputTitle.value = "";

  if (!isAvailable.value) return;

  isAdding.value = true;
  try {
    const result = await callTool("add_todo", { title });
    updateTasksFromToolResult(result);
  } catch (e) {
    consola.error("App: add_todo failed", e);
    // Revert optimistic add
    setState((prev) => ({
      tasks: (prev?.tasks ?? []).filter((t) => t.id !== optimistic.id),
    }));
  } finally {
    isAdding.value = false;
  }
};

const markCompleted = async (id: string, completed: boolean) => {
  if (!completed) {
    // Server doesn't support un-completing; revert UI back to completed.
    setState((prev) => ({
      tasks: (prev?.tasks ?? []).map((t) => (t.id === id ? { ...t, completed: true } : t)),
    }));
    return;
  }

  // Optimistic complete
  setState((prev) => ({
    tasks: (prev?.tasks ?? []).map((t) => (t.id === id ? { ...t, completed: true } : t)),
  }));

  if (!isAvailable.value) return;

  try {
    // Prefer the alias requested by you; server keeps `complete_todo` too.
    const result = await callTool("mark_completed", { id });
    updateTasksFromToolResult(result);
  } catch (e) {
    consola.error("App: mark_completed failed", e);
    // Revert optimistic complete
    setState((prev) => ({
      tasks: (prev?.tasks ?? []).map((t) => (t.id === id ? { ...t, completed: false } : t)),
    }));
  }
};

const buildId = __BUILD_ID__;
</script>

<template>
  <main>
    <h2>Todo list</h2>

    <form @submit.prevent="addTask" autocomplete="off">
      <input
        v-model="inputTitle"
        name="title"
        placeholder="Add a task"
        :disabled="isAdding"
      />
      <button type="submit" :disabled="isAdding || !inputTitle.trim()">
        Add
      </button>
    </form>

    <ul id="todo-list">
      <li
        v-for="task in tasks"
        :key="task.id"
        :data-id="task.id"
        :data-completed="String(Boolean(task.completed))"
      >
        <label>
          <input
            type="checkbox"
            :checked="Boolean(task.completed)"
            @change="
              markCompleted(
                task.id,
                ($event.target as HTMLInputElement).checked
              )
            "
            :disabled="task.completed"
          />
          <span>{{ task.title }}</span>
        </label>
      </li>
    </ul>
    <div class="build-id">Build: {{ buildId }}</div>
  </main>
</template>

<style>
:root {
  --bg-body: #f6f8fb;
  --bg-card: #fff;
  --text-main: #0b0b0f;
  --text-muted: #6c768a;
  --border-input: #cad3e0;
  --bg-item: #f2f4fb;
  --primary: #111bf5;
  --text-btn: white;

  color: var(--text-main);
  font-family: "Inter", system-ui, -apple-system, sans-serif;
}

html[data-theme="dark"] {
  --bg-body: #1e1e1e;
  --bg-card: #2d2d2d;
  --text-main: #ffffff;
  --text-muted: #a0a0a0;
  --border-input: #4a4a4a;
  --bg-item: #3d3d3d;
  --primary: #3b82f6; /* Lighter blue for dark mode */
  --text-btn: #ffffff;
}

html,
body {
  width: 100%;
  min-height: 100%;
  box-sizing: border-box;
}

body {
  margin: 0;
  padding: 16px;
  background: var(--bg-body);
}

main {
  width: 100%;
  max-width: 360px;
  min-height: 260px;
  margin: 0 auto;
  background: var(--bg-card);
  border-radius: 16px;
  padding: 20px;
  box-shadow: 0 12px 24px rgba(15, 23, 42, 0.08);
}

h2 {
  margin: 0 0 16px;
  font-size: 1.25rem;
}

form {
  display: flex;
  gap: 8px;
  margin-bottom: 16px;
}

form input {
  flex: 1;
  padding: 10px 12px;
  border-radius: 10px;
  border: 1px solid var(--border-input);
  font-size: 0.95rem;
  background: transparent;
  color: var(--text-main);
}

form button {
  border: none;
  border-radius: 10px;
  background: var(--primary);
  color: var(--text-btn);
  font-weight: 600;
  padding: 0 16px;
  cursor: pointer;
}

form button:disabled,
form input:disabled {
  opacity: 0.7;
  cursor: not-allowed;
}

input[type="checkbox"] {
  accent-color: var(--primary);
}

ul {
  list-style: none;
  padding: 0;
  margin: 0;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

li {
  background: var(--bg-item);
  border-radius: 12px;
  padding: 10px 14px;
  display: flex;
  align-items: center;
  gap: 10px;
}

label {
  display: flex;
  align-items: center;
  gap: 10px;
  flex: 1;
  cursor: pointer;
}

li span {
  flex: 1;
}

li[data-completed="true"] span {
  text-decoration: line-through;
  color: var(--text-muted);
}

.build-id {
  margin-top: 16px;
  font-size: 0.75rem;
  color: var(--text-muted);
  text-align: center;
}
</style>
