import { createServer, IncomingMessage, ServerResponse } from "node:http";
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import { createTodoServer } from "./mcp.js";
import { logger } from "./logger.js";
import { randomUUID } from "node:crypto";

const port = Number(process.env.PORT ?? 8787);
const MCP_PATH = "/mcp";

type Session = {
  sessionId: string;
  transport: StreamableHTTPServerTransport;
  server: ReturnType<typeof createTodoServer>;
  lastActiveAt: number;
};

const sessions = new Map<string, Session>();
const SESSION_TTL_MS = 30 * 60 * 1000; // 30 minutes

function cleanupExpiredSessions() {
  const now = Date.now();
  for (const [sessionId, session] of sessions.entries()) {
    if (now - session.lastActiveAt < SESSION_TTL_MS) continue;
    sessions.delete(sessionId);
    session.transport
      .close()
      .catch((err) => logger.error("Transport close error", err));
    session.server
      .close()
      .catch((err) => logger.error("Server close error", err));
  }
}

// Cheap periodic cleanup to avoid unbounded memory growth in dev.
setInterval(cleanupExpiredSessions, 60 * 1000).unref();

async function createSession(): Promise<StreamableHTTPServerTransport> {
  const server = createTodoServer();

  // In stateful mode, each transport instance represents exactly one MCP session.
  // It must persist across requests so the client can reuse Mcp-Session-Id.
  const transport = new StreamableHTTPServerTransport({
    sessionIdGenerator: () => randomUUID(),
    enableJsonResponse: true,
    onsessioninitialized: (sessionId) => {
      sessions.set(sessionId, {
        sessionId,
        server,
        transport,
        lastActiveAt: Date.now(),
      });
    },
    onsessionclosed: async (sessionId) => {
      const session = sessions.get(sessionId);
      if (session) sessions.delete(sessionId);
      await transport.close();
      await server.close();
    },
  });

  await server.connect(transport);
  return transport;
}

const httpServer = createServer(
  async (req: IncomingMessage, res: ServerResponse) => {
    if (!req.url) {
      res.writeHead(400).end("Missing URL");
      return;
    }

    const url = new URL(req.url, `http://${req.headers.host ?? "localhost"}`);

    const requestId = Math.random().toString(36).substring(7);
    logger.info(`[${requestId}] ${req.method} ${url.pathname}`);

    // Log headers for debugging
    logger.debug(`[${requestId}] Headers:`, JSON.stringify(req.headers));

    if (req.method === "OPTIONS" && url.pathname === MCP_PATH) {
      res.writeHead(204, {
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Methods": "POST, GET, OPTIONS",
        "Access-Control-Allow-Headers": "content-type, mcp-session-id",
        "Access-Control-Expose-Headers": "Mcp-Session-Id",
        // Cache preflight so dev tools don't look like "double calls"
        "Access-Control-Max-Age": "86400",
      });
      res.end();
      return;
    }

    if (req.method === "GET" && url.pathname === "/") {
      res
        .writeHead(200, { "content-type": "text/plain" })
        .end("Todo MCP server");
      return;
    }

    const MCP_METHODS = new Set(["POST", "GET", "DELETE"]);
    if (
      url.pathname === MCP_PATH &&
      req.method &&
      MCP_METHODS.has(req.method)
    ) {
      res.setHeader("Access-Control-Allow-Origin", "*");
      res.setHeader("Access-Control-Expose-Headers", "Mcp-Session-Id");

      try {
        cleanupExpiredSessions();

        const sessionIdHeader = req.headers["mcp-session-id"];
        const sessionId =
          typeof sessionIdHeader === "string"
            ? sessionIdHeader
            : Array.isArray(sessionIdHeader)
            ? sessionIdHeader[0]
            : undefined;

        const transport = sessionId
          ? sessions.get(sessionId)?.transport
          : await createSession();

        if (sessionId && !transport) {
          res.writeHead(404, { "content-type": "application/json" }).end(
            JSON.stringify({
              jsonrpc: "2.0",
              error: { code: -32001, message: "Session not found" },
              id: null,
            })
          );
          return;
        }

        if (sessionId) {
          const s = sessions.get(sessionId);
          if (s) s.lastActiveAt = Date.now();
        }

        if (!transport) {
          // Should be impossible (handled above), but keeps types happy.
          res.writeHead(500).end("Internal server error");
          return;
        }

        await transport.handleRequest(req, res);
      } catch (error) {
        logger.error("Error handling MCP request:", error);
        if (!res.headersSent) {
          res.writeHead(500).end("Internal server error");
        }
      }
      return;
    }

    res.writeHead(404).end("Not Found");
  }
);

httpServer.listen(port, () => {
  logger.info(
    `Todo MCP server listening on http://localhost:${port}${MCP_PATH}`
  );
});
