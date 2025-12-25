import { McpServer } from "./sdk";
import { registerTodoWidget } from "./mcp/todo/widget";
import { registerAddTodo } from "./mcp/todo/add_todo";
import { registerCompleteTodo } from "./mcp/todo/complete_todo";
import { registerMarkCompleted } from "./mcp/todo/mark_completed";

export function createTodoServer() {
  const server = new McpServer({ name: "todo-app", version: "0.1.0" });

  registerTodoWidget(server);
  registerAddTodo(server);
  registerCompleteTodo(server);
  registerMarkCompleted(server);

  return server;
}
