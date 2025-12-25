import { getTodos } from "../../store";

export const replyWithTodos = (message?: string) => ({
  content: message ? [{ type: "text" as const, text: message }] : [],
  structuredContent: { tasks: getTodos() },
});
