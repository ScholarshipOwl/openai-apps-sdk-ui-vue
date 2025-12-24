import { z } from "zod";

export const addTodoInputSchema = z.object({
  title: z.string().min(1),
});

export const completeTodoInputSchema = z.object({
  id: z.string().min(1),
});

export interface Todo {
  id: string;
  title: string;
  completed: boolean;
}
