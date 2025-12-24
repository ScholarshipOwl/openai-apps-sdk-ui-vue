<script setup>
import { ref, onMounted } from "vue";
import { useEventListener } from "@vueuse/core";

const tasks = ref([]);
const newTaskTitle = ref("");

// Initialize tasks
onMounted(() => {
  tasks.value = window.openai?.toolOutput?.tasks ?? [];
});

// Handle globals update from OpenAI
useEventListener(window, "openai:set_globals", (event) => {
  const globals = event.detail?.globals;
  if (!globals?.toolOutput?.tasks) return;
  tasks.value = globals.toolOutput.tasks;
});

const updateFromResponse = (response) => {
  if (response?.structuredContent?.tasks) {
    tasks.value = response.structuredContent.tasks;
  }
};

const mutateTasksLocally = (name, payload) => {
  if (name === "add_todo") {
    tasks.value = [
      ...tasks.value,
      { id: crypto.randomUUID(), title: payload.title, completed: false },
    ];
  }

  if (name === "complete_todo") {
    tasks.value = tasks.value.map((task) =>
      task.id === payload.id ? { ...task, completed: true } : task
    );
  }

  if (name === "set_completed") {
    tasks.value = tasks.value.map((task) =>
      task.id === payload.id ? { ...task, completed: payload.completed } : task
    );
  }
};

const callTodoTool = async (name, payload) => {
  if (window.openai?.callTool) {
    const response = await window.openai.callTool(name, payload);
    updateFromResponse(response);
    return;
  }

  mutateTasksLocally(name, payload);
};

const addTodo = async () => {
  const title = newTaskTitle.value.trim();
  if (!title) return;
  newTaskTitle.value = "";
  await callTodoTool("add_todo", { title });
};

const handleCheckboxChange = async (task, event) => {
  const checkbox = event.target;
  const id = task.id;

  if (!checkbox.checked) {
    if (window.openai?.callTool) {
      // Prevent unchecking in OpenAI environment as per original logic
      checkbox.checked = true;
      // Force update Vue state back to true
      task.completed = true;
      return;
    }

    mutateTasksLocally("set_completed", { id, completed: false });
    return;
  }

  await callTodoTool("complete_todo", { id });
};
</script>

<template>
  <main>
    <h2>Todo list</h2>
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
        v-for="task in tasks"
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
</style>
