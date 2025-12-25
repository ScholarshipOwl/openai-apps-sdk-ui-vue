import { McpServer } from "../../sdk";
import { readFileSync } from "node:fs";
import { logger } from "../../logger";

export function registerTodoWidget(server: McpServer) {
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
}
