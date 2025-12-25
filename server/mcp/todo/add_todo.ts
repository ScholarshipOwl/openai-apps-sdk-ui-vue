import { McpServer } from "../../sdk";
import { z } from "zod";
import { addTodoInputSchema } from "../../types";
import { addTodo } from "../../store";
import { logger } from "../../logger";
import { replyWithTodos } from "./reply";

export function registerAddTodo(server: McpServer) {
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
}
