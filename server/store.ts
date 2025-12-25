import { Todo } from "./types.js";
import { logger } from "./logger.js";

let todos: Todo[] = [];
let nextId = 1;

export function getTodos(): Todo[] {
  return todos;
}

export type AddTodoResult = { todo: Todo; created: boolean };

export function addTodo(title: string): AddTodoResult {
  const normalized = title.trim();
  const existing = todos.find((t) => t.title === normalized && !t.completed);
  if (existing) {
    logger.warn(
      `Duplicate todo attempt: "${normalized}" (already exists as ${existing.id})`
    );
    return { todo: existing, created: false };
  }

  const todo: Todo = {
    id: `todo-${nextId++}`,
    title: normalized,
    completed: false,
  };
  todos = [...todos, todo];
  logger.info(`Added todo: ${todo.id} - ${todo.title}`);
  return { todo, created: true };
}

export function findTodo(id: string): Todo | undefined {
  return todos.find((task) => task.id === id);
}

export function completeTodo(id: string): Todo | undefined {
  const todo = findTodo(id);
  if (!todo) return undefined;

  todos = todos.map((task) =>
    task.id === id ? { ...task, completed: true } : task
  );
  logger.info(`Completed todo: ${id}`);

  // Return the updated todo
  return { ...todo, completed: true };
}
