<script setup lang="ts">
import { ref, watch } from "vue";
import { useWidgetState } from "./composables/useWidgetState";
import { useWidgetProps } from "./composables/useWidgetProps";
import { useOpenAiCallTool } from "./composables/useOpenAiCallTool";
import DebugWidget from "./components/DebugWidget.vue";

// Define Types
interface Todo {
  id: string;
  title: string;
  completed: boolean;
}

interface WidgetState extends Record<string, unknown> {
  tasks: Todo[];
}

const newTaskTitle = ref("");
const { callTool, isAvailable: isCallToolAvailable } = useOpenAiCallTool();

// Use the widget state composable
const [state, setState] = useWidgetState<WidgetState>();

const widgetProps = useWidgetProps<{ tasks: Todo[] }>();
const initialized = ref(false);

watch(
  () => widgetProps.value,
  (newProps) => {
    if (!initialized.value && newProps?.tasks?.length) {
      // Only hydrate if there is NO persisted state (state.value is null OR empty tasks)
      const currentState = state.value;
      const currentTasks = currentState?.tasks;
      
      const shouldHydrate = !currentState || !currentTasks || currentTasks.length === 0;

      if (shouldHydrate) {
        console.log("App: Hydrating state from widgetProps", newProps.tasks);
        setState({ tasks: newProps.tasks });
      }
      initialized.value = true;
    }
  },
  { immediate: true }
);

const updateFromResponse = (response: any) => {
  console.log("App: updateFromResponse", response);
  if (response?.structuredContent?.tasks) {
    setState({ tasks: response.structuredContent.tasks });
  }
};

const mutateTasksLocally = (name: string, payload: any) => {
  console.log("App: mutateTasksLocally", name, payload);
  const currentTasks = state.value?.tasks || [];
  let newTasks = [...currentTasks];

  if (name === "add_todo") {
    newTasks.push({
      id: crypto.randomUUID(),
      title: payload.title,
      completed: false,
    });
  }

  if (name === "complete_todo") {
    newTasks = newTasks.map((task) =>
      task.id === payload.id ? { ...task, completed: true } : task
    );
  }

  if (name === "set_completed") {
    newTasks = newTasks.map((task) =>
      task.id === payload.id ? { ...task, completed: payload.completed } : task
    );
  }

  setState({ tasks: newTasks });
};

const callTodoTool = async (name: string, payload: any) => {
  console.log(
    "App: callTodoTool",
    name,
    payload,
    "isCallToolAvailable:",
    isCallToolAvailable.value
  );
  if (isCallToolAvailable.value) {
    try {
      const response = await callTool(name, payload);
      console.log("App: callTodoTool response", response);
      if (response) {
        updateFromResponse(response);
      }
    } catch (e) {
      console.error("Tool call failed", e);
    }
    return;
  }

  mutateTasksLocally(name, payload);
};

const addTodo = async () => {
  const title = newTaskTitle.value.trim();
  console.log("App: addTodo", title);
  if (!title) return;
  const payload = { title };
  newTaskTitle.value = "";
  await callTodoTool("add_todo", payload);
};

const handleCheckboxChange = async (task: Todo, event: Event) => {
  console.log("App: handleCheckboxChange", task);
  const checkbox = event.target as HTMLInputElement;
  const id = task.id;

  await callTodoTool("complete_todo", { id });
};

const buildId = __BUILD_ID__;
</script>

<template>
  <main>
    <h2>Todo list v3</h2>
    <form @submit.prevent="addTodo" autocomplete="off">
      <input
        v-model="newTaskTitle"
        id="todo-input"
        name="title"
        placeholder="Add a task"
      />
      <button type="submit">Add</button>
    </form>
    <ul id="todo-list">
      <li
        v-for="task in state?.tasks"
        :key="task.id"
        :data-id="task.id"
        :data-completed="String(Boolean(task.completed))"
      >
        <label>
          <input
            type="checkbox"
            :checked="task.completed"
            @change="(e) => handleCheckboxChange(task, e)"
          />
          <span>{{ task.title }}</span>
        </label>
      </li>
    </ul>
    <div class="build-id">Build: {{ buildId }}</div>
    <DebugWidget />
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
  background: var(--bg-card);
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
