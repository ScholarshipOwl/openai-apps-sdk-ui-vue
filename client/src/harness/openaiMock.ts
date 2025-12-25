import { SET_GLOBALS_EVENT_TYPE, type OpenAiGlobals } from "../types";

type TextContent = { type: "text"; text: string };
type ToolResult<TStructured extends Record<string, unknown> = Record<string, unknown>> =
  {
    content?: TextContent[];
    structuredContent?: TStructured;
  } & Record<string, unknown>;

type Todo = { id: string; title: string; completed: boolean };

function emitGlobals(globals: Partial<OpenAiGlobals>) {
  window.dispatchEvent(
    new CustomEvent(SET_GLOBALS_EVENT_TYPE, { detail: { globals } })
  );
}

function setHtmlTheme(theme: "light" | "dark") {
  document.documentElement.dataset.theme = theme;
}

function createTodoStore() {
  let todos: Todo[] = [];
  let nextId = 1;

  const getTodos = () => todos;

  const addTodo = (title: string) => {
    const normalized = title.trim();
    if (!normalized) return { created: false as const };
    const existing = todos.find((t) => t.title === normalized && !t.completed);
    if (existing) return { created: false as const, existing };
    const todo: Todo = { id: `todo-${nextId++}`, title: normalized, completed: false };
    todos = [...todos, todo];
    return { created: true as const, todo };
  };

  const completeTodo = (id: string) => {
    const found = todos.find((t) => t.id === id);
    if (!found) return { ok: false as const };
    todos = todos.map((t) => (t.id === id ? { ...t, completed: true } : t));
    return { ok: true as const, todo: { ...found, completed: true } };
  };

  const reset = () => {
    todos = [];
    nextId = 1;
  };

  return { getTodos, addTodo, completeTodo, reset };
}

export type OpenAiMockControls = {
  setTheme: (theme: "light" | "dark") => void;
  setMaxHeight: (maxHeight: number) => void;
  reset: () => void;
};

export function installOpenAiMock(): OpenAiMockControls {
  const todoStore = createTodoStore();

  const initial: OpenAiGlobals = {
    theme: "light",
    userAgent: {
      device: { type: "desktop" },
      capabilities: { hover: true, touch: false },
    },
    locale: "en",
    maxHeight: 500,
    displayMode: "inline",
    safeArea: { insets: { top: 0, bottom: 0, left: 0, right: 0 } },
    toolInput: {},
    toolOutput: { tasks: todoStore.getTodos() },
    toolResponseMetadata: null,
    widgetState: null,
    setWidgetState: async (state) => {
      (window.openai as any).widgetState = state;
      emitGlobals({ widgetState: state });
    },
  };

  const api = {
    callTool: async (name: string, args: Record<string, unknown>) => {
      const replyWithTodos = (message?: string): ToolResult<{ tasks: Todo[] }> => {
        const tasks = todoStore.getTodos();
        // Keep toolOutput in sync so useWidgetProps() is meaningful in harness.
        (window.openai as any).toolOutput = { tasks };
        emitGlobals({ toolOutput: { tasks } as any });
        return {
          content: message ? [{ type: "text", text: message }] : [],
          structuredContent: { tasks },
        };
      };

      if (name === "add_todo") {
        const title = String(args.title ?? "");
        const { created, todo, existing } = todoStore.addTodo(title);
        if (!created) {
          return replyWithTodos(
            existing ? `Todo "${existing.title}" already exists.` : "Missing title."
          );
        }
        return replyWithTodos(`Added "${todo.title}".`);
      }

      if (name === "complete_todo" || name === "mark_completed") {
        const id = String(args.id ?? "");
        if (!id) return replyWithTodos("Missing todo id.");
        const res = todoStore.completeTodo(id);
        if (!res.ok) return replyWithTodos(`Todo ${id} was not found.`);
        return replyWithTodos(`Completed "${res.todo.title}".`);
      }

      return replyWithTodos(`Unknown tool: ${name}`);
    },
    sendFollowUpMessage: async (_args: { prompt: string }) => {},
    openExternal: (_payload: { href: string }) => {},
    requestDisplayMode: async (args: { mode: "pip" | "inline" | "fullscreen" }) => ({
      mode: args.mode,
    }),
    requestModal: async (_args: { title?: string; params?: Record<string, unknown> }) =>
      null,
    requestClose: async () => {},
  };

  // Install global
  (window as any).openai = { ...api, ...initial };

  // Apply initial theme + broadcast initial globals so composables sync immediately.
  setHtmlTheme(initial.theme);
  emitGlobals(initial);

  const setTheme = (theme: "light" | "dark") => {
    (window.openai as any).theme = theme;
    setHtmlTheme(theme);
    emitGlobals({ theme });
  };

  const setMaxHeight = (maxHeight: number) => {
    (window.openai as any).maxHeight = maxHeight;
    emitGlobals({ maxHeight });
  };

  const reset = () => {
    todoStore.reset();
    (window.openai as any).toolOutput = { tasks: todoStore.getTodos() };
    (window.openai as any).widgetState = null;
    emitGlobals({
      toolOutput: { tasks: todoStore.getTodos() } as any,
      widgetState: null,
    });
  };

  return { setTheme, setMaxHeight, reset };
}
