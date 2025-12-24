import { Todo } from "./types.js";
import { logger } from "./logger.js";

let todos: Todo[] = [];
let nextId = 1;

export function getTodos(): Todo[] {
  return todos;
}

export function addTodo(title: string): Todo {
  const existing = todos.find((t) => t.title === title && !t.completed);
  if (existing) {
    logger.warn(
      `Duplicate todo attempt: "${title}" (already exists as ${existing.id})`
    );
  }

  const todo: Todo = { id: `todo-${nextId++}`, title, completed: false };
  todos = [...todos, todo];
  logger.info(`Added todo: ${todo.id} - ${title}`);
  return todo;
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
