# Vue + MCP Widget Quickstart (OpenAI App Store-style)

This repo is a minimal **Vue 3 widget** + **MCP server** quickstart designed for OpenAI-style embedded apps where the host injects `window.openai` and renders a Skybridge HTML widget.

## What this repo contains

- **Vue widget UI**: `client/src/App.vue`
- **Widget host bridge** (reads globals + calls tools):
  - `client/src/composables/useOpenAiGlobal.ts`
  - `client/src/composables/useOpenAiCallTool.ts`
  - `client/src/composables/useWidgetState.ts`
  - `client/src/composables/useWidgetProps.ts`
- **MCP server** (HTTP, streamable transport): `server/index.ts`
- **Todo example tools**: `server/mcp/todo/*`
- **Widget resource** served by MCP**:** `server/mcp/todo/widget.ts` reads `dist/client/index.html` and serves it as `text/html+skybridge`
- **Local harness** (fast UI iteration): `client/harness.html` + `client/src/harnessMain.ts`

## Install

```bash
pnpm i
```

## Fastest way to iterate on the widget (local harness)

Runs a normal Vite dev server and **mocks `window.openai`** in the browser. Tool calls are simulated locally (no MCP server required).

```bash
pnpm dev:harness
```

Open the harness page if it doesn’t open automatically:

- `http://localhost:5173/harness.html` (Vite default)

The harness provides:

- Theme toggle (`html[data-theme]`)
- maxHeight slider (updates `window.openai.maxHeight` + emits `openai:set_globals`)
- Reset mock (clears todos + widgetState)

## Run the full MCP server + build the widget (end-to-end)

This mode matches how the MCP resource is served: the server reads the built widget from `dist/client/index.html`.

```bash
pnpm dev
```

Verify:

- Server health: `http://localhost:8787/` (should say “Todo MCP server”)
- MCP endpoint: `http://localhost:8787/mcp`

## Expose your local server to ChatGPT with ngrok

ChatGPT must be able to reach your MCP server over **HTTPS** during development. The easiest option is ngrok.

1. Start the server:

```bash
pnpm dev
```

2. In a second terminal, open an HTTPS tunnel to port `8787`:

```bash
pnpm ngrok
```

ngrok will print a public URL like `https://<subdomain>.ngrok.app`. Your MCP endpoint will be:

- `https://<subdomain>.ngrok.app/mcp`

### Use the MCP Inspector

```bash
pnpm inspect
```

### Debug the MCP server with Node inspector

```bash
pnpm dev:server:inspect
```

Then attach your debugger to port `9229`.

## How it works (data flow)

```mermaid
sequenceDiagram
participant Widget as VueWidget
participant Host as OpenAIHost
participant MCP as McpServer
Widget->>Host: window.openai.callTool(name,args)
Host->>MCP: MCP_request
MCP-->>Host: Tool_result(content,structuredContent)
Host-->>Widget: globals_update(openai:set_globals)
Widget->>Host: window.openai.setWidgetState(state)
```

Key ideas:

- The widget is bundled into **one HTML file** by Vite (`vite-plugin-singlefile`) and served by MCP as a **resource**:
  - Resource URI: `ui://widget/todo.html`
  - MIME type: `text/html+skybridge`
- Tools include `_meta.openai/outputTemplate = ui://widget/todo.html` so the host knows which UI to render.
- In the widget, `useOpenAiGlobal()` listens to the `openai:set_globals` event and updates reactive values.
- The Todo UI uses:
  - `toolOutput` (via `useWidgetProps`) to hydrate initial state
  - `widgetState` (via `useWidgetState`) for persistent UI state
  - tool results’ `structuredContent.tasks` to update tasks optimistically

## Start a new app from this template

### 1) Rename the server + widget resource

- Server name/version: `server/mcp.ts`
- Widget resource URI + name: `server/mcp/todo/widget.ts`

### 2) Add/modify tools

Create a tool under `server/mcp/<your_app>/` and register it from `server/mcp.ts`.

Important conventions:

- Return a tool result with `structuredContent` for the widget to consume.
- Set `_meta.openai/outputTemplate` to your widget’s `ui://...` resource.

### 3) Update the Vue widget

Your widget should:

- Read host globals via `useOpenAiGlobal` (theme, maxHeight, displayMode, etc.)
- Use `useWidgetState` for UI state you want persisted by the host
- Call tools via `useOpenAiCallTool`

## Add your app to ChatGPT (Apps SDK / Connectors)

These steps follow the OpenAI Apps SDK quickstart guide: [“Add your app to ChatGPT”](https://developers.openai.com/apps-sdk/quickstart#add-your-app-to-chatgpt).
Follow the instructions above to expose your local server to ChatGPT with ngrok.

1. Enable developer mode in ChatGPT:

   - Settings → Apps & Connectors → Advanced settings → enable developer mode

2. Create a connector:

   - Settings → Connectors → Create
   - Paste your public MCP URL (must be HTTPS), including the `/mcp` path, for example:
     - `https://<subdomain>.ngrok.app/mcp`
   - Add a name + description → Create

3. Use the connector in a chat:

   - Start a new chat
   - Click the **+** button → More → select your connector/app
   - Ask it to do something like: “Add a new task called ‘Buy milk’”

4. Iterate:
   - If you change tools/metadata on the server, refresh the connector in Settings → Connectors (select your connector → Refresh).

## Notes

- **Package manager**: PNPM only (`package.json` sets `packageManager: pnpm@...`).
- **Artifacts**: `dist/` and `node_modules/` are ignored by `.gitignore` and not part of the template.
