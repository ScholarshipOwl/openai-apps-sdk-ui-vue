import { McpServer } from "../../sdk";
import { z } from "zod";
import { completeTodoInputSchema } from "../../types";
import { completeTodo, findTodo } from "../../store";
import { replyWithTodos } from "./reply";

export function registerCompleteTodo(server: McpServer) {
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
}
