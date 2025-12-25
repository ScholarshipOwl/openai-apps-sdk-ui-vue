import { McpServer } from "../../sdk";
import { z } from "zod";
import { completeTodoInputSchema } from "../../types";
import { completeTodo, findTodo } from "../../store";
import { replyWithTodos } from "./reply";

export function registerMarkCompleted(server: McpServer) {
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
}
