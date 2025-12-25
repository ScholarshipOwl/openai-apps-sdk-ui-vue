import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { readFileSync } from "node:fs";
import { z } from "zod";
import { addTodoInputSchema, completeTodoInputSchema } from "./types.js";
import { addTodo, completeTodo, getTodos, findTodo } from "./store.js";
import { logger } from "./logger.js";

const replyWithTodos = (message?: string) => ({
  content: message ? [{ type: "text" as const, text: message }] : [],
  structuredContent: { tasks: getTodos() },
});

export function createTodoServer() {
  const server = new McpServer({ name: "todo-app", version: "0.1.0" });

  server.registerResource(
    "todo-widget",
    "ui://widget/todo.html",
    {},
    async () => {
      let htmlContent = "";
      try {
        htmlContent = readFileSync("dist/client/index.html", "utf8");
      } catch (e) {
        logger.error("Failed to read dist/client/index.html", e);
        htmlContent =
          "<h1>Error loading widget. Ensure 'pnpm build:client' has been run.</h1>";
      }

      return {
        contents: [
          {
            uri: "ui://widget/todo.html",
            mimeType: "text/html+skybridge",
            text: htmlContent,
            _meta: { "openai/widgetPrefersBorder": true },
          },
        ],
      };
    }
  );

  server.registerTool(
    "add_todo",
    {
      title: "Add todo",
      description: "Creates a todo item with the given title.",
      inputSchema: addTodoInputSchema,
      _meta: {
        "openai/outputTemplate": "ui://widget/todo.html",
        "openai/toolInvocation/invoking": "Adding todo",
        "openai/toolInvocation/invoked": "Added todo",
      },
    },
    async (args: z.infer<typeof addTodoInputSchema>) => {
      logger.info(`Tool 'add_todo' called with args: ${JSON.stringify(args)}`);
      const title = args.title.trim();
      if (!title) return replyWithTodos("Missing title.");
      const { todo, created } = addTodo(title);
      if (!created) {
        return replyWithTodos(`Todo "${todo.title}" already exists.`);
      }
      return replyWithTodos(`Added "${todo.title}".`);
    }
  );

  server.registerTool(
    "complete_todo",
    {
      title: "Complete todo",
      description: "Marks a todo as done by id.",
      inputSchema: completeTodoInputSchema,
      _meta: {
        "openai/outputTemplate": "ui://widget/todo.html",
        "openai/toolInvocation/invoking": "Completing todo",
        "openai/toolInvocation/invoked": "Completed todo",
      },
    },
    async (args: z.infer<typeof completeTodoInputSchema>) => {
      const id = args.id;
      if (!id) return replyWithTodos("Missing todo id.");

      const todo = findTodo(id);
      if (!todo) {
        return replyWithTodos(`Todo ${id} was not found.`);
      }

      const updated = completeTodo(id);
      if (!updated) {
        return replyWithTodos(`Todo ${id} was not found.`);
      }

      return replyWithTodos(`Completed "${updated.title}".`);
    }
  );

  // Alias for compatibility with some clients that call `mark_completed`.
  server.registerTool(
    "mark_completed",
    {
      title: "Mark completed",
      description: "Alias for complete_todo. Marks a todo as done by id.",
      inputSchema: completeTodoInputSchema,
      _meta: {
        "openai/outputTemplate": "ui://widget/todo.html",
        "openai/toolInvocation/invoking": "Marking completed",
        "openai/toolInvocation/invoked": "Marked completed",
      },
    },
    async (args: z.infer<typeof completeTodoInputSchema>) => {
      const id = args.id;
      if (!id) return replyWithTodos("Missing todo id.");

      const todo = findTodo(id);
      if (!todo) {
        return replyWithTodos(`Todo ${id} was not found.`);
      }

      const updated = completeTodo(id);
      if (!updated) {
        return replyWithTodos(`Todo ${id} was not found.`);
      }

      return replyWithTodos(`Completed "${updated.title}".`);
    }
  );

  return server;
}
