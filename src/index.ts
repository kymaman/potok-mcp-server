#!/usr/bin/env node
import http from "node:http";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import { PotokClient } from "./client.js";
import { registerPotokTools } from "./tools.js";

export function createPotokServer(apiKeyProvider: () => string, baseUrl?: string) {
  const server = new McpServer({
    name: "potok-mcp-server",
    version: "1.0.0",
  });
  registerPotokTools(server, () => new PotokClient({ apiKey: apiKeyProvider(), baseUrl }));
  return server;
}

function parseBearer(authHeader?: string): string {
  if (!authHeader) return "";
  const m = authHeader.match(/^Bearer\s+(.+)$/i);
  return m ? m[1].trim() : "";
}

async function runStdio() {
  const key = process.env.POTOK_API_KEY || "";
  if (!key.trim()) {
    console.error("POTOK_API_KEY environment variable is required for stdio mode.");
    process.exit(1);
  }
  const server = createPotokServer(() => key, process.env.POTOK_API_URL);
  const transport = new StdioServerTransport();
  await server.connect(transport);
}

async function runHttp(port: number) {
  const baseUrl = process.env.POTOK_API_URL;
  const httpServer = http.createServer(async (req, res) => {
    const url = new URL(req.url || "/", `http://${req.headers.host || "localhost"}`);
    if (req.method === "GET" && url.pathname === "/health") {
      res.writeHead(200, { "Content-Type": "text/plain" });
      res.end("ok");
      return;
    }
    if (url.pathname !== "/mcp") {
      res.writeHead(404, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ error: "not_found" }));
      return;
    }

    const token = parseBearer(req.headers.authorization) || String(req.headers["x-api-key"] || "").trim();
    if (!token) {
      res.writeHead(401, { "Content-Type": "application/json", "WWW-Authenticate": "Bearer" });
      res.end(JSON.stringify({ error: "unauthorized" }));
      return;
    }

    let body = "";
    req.setEncoding("utf-8");
    for await (const chunk of req) body += chunk;

    let parsed: unknown;
    try {
      parsed = body ? JSON.parse(body) : undefined;
    } catch {
      res.writeHead(400, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ error: "bad_json" }));
      return;
    }

    const server = createPotokServer(() => token, baseUrl);
    const transport = new StreamableHTTPServerTransport({ sessionIdGenerator: undefined });
    res.on("close", () => {
      transport.close().catch(() => {});
      server.close().catch(() => {});
    });
    await server.connect(transport);
    await transport.handleRequest(req, res, parsed);
  });

  httpServer.listen(port, () => {
    console.error(`Potok MCP HTTP server listening on http://127.0.0.1:${port}/mcp`);
  });
}

const args = process.argv.slice(2);
const isHttp = args.includes("--http");
const portIdx = args.indexOf("--port");
const port = portIdx >= 0 && args[portIdx + 1] ? Number(args[portIdx + 1]) : Number(process.env.PORT || 3100);

if (process.env.POTOK_MCP_NO_AUTOSTART !== "1") {
  if (isHttp) {
    runHttp(port).catch((err) => {
      console.error(err);
      process.exit(1);
    });
  } else {
    runStdio().catch((err) => {
      console.error(err);
      process.exit(1);
    });
  }
}
