import express from "express";
import { randomUUID } from "node:crypto";
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import { createProductCatalogServer } from "./create-server.js";

const app = express();
const port = Number(process.env.PORT ?? 3000);
const transports = new Map();

app.use(express.json());

app.post("/mcp", async (request, response) => {
  try {
    const sessionId = request.headers["mcp-session-id"];
    let transport = sessionId ? transports.get(sessionId) : undefined;

    if (!transport) {
      transport = new StreamableHTTPServerTransport({
        sessionIdGenerator: randomUUID,
        onsessioninitialized: (id) => transports.set(id, transport)
      });
      transport.onclose = () => {
        if (transport.sessionId) transports.delete(transport.sessionId);
      };
      await createProductCatalogServer().connect(transport);
    }

    await transport.handleRequest(request, response, request.body);
  } catch (error) {
    if (!response.headersSent) {
      response.status(500).json({
        jsonrpc: "2.0",
        error: { code: -32603, message: error.message },
        id: null
      });
    }
  }
});

async function handleSessionRequest(request, response) {
  const transport = transports.get(request.headers["mcp-session-id"]);
  if (!transport) {
    response.status(400).send("Invalid or missing MCP session ID.");
    return;
  }
  await transport.handleRequest(request, response);
}

app.get("/mcp", handleSessionRequest);
app.delete("/mcp", handleSessionRequest);
app.get("/health", (_request, response) => response.json({ status: "ok" }));

app.listen(port, () => {
  console.log(`Product Catalog MCP server: http://localhost:${port}/mcp`);
});
