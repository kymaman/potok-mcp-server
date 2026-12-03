import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { PotokClient } from "../src/client.js";
import { registerPotokTools } from "../src/tools.js";

function makeMockFetch() {
  const secretToken = "ptk_live_secret_token_never_leak_1234567890";
  const mockFetch: typeof fetch = async (input, init) => {
    const url = String(input);
    const auth = (init?.headers as Record<string, string>)?.Authorization || "";
    if (auth !== `Bearer ${secretToken}`) {
      return new Response(JSON.stringify({ error: "invalid_api_key" }), { status: 401 });
    }
    if (url.endsWith("/api/v1/workspace")) {
      return new Response(JSON.stringify({ plan: "free", available_on_free: true, scopes: ["read", "upload"] }), { status: 200 });
    }
    if (url.includes("/api/v1/transcriptions/1700000000_aa0001/export?format=md")) {
      return new Response("# Созвон по запуску\n\nТекст встречи.\n", { status: 200 });
    }
    if (url.includes("/api/v1/transcriptions/1700000000_aa0001")) {
      return new Response(JSON.stringify({
        job_id: "1700000000_aa0001",
        title: "Созвон по запуску",
        created: "2026-11-27T01:00:00+03:00",
        duration: 120,
        source: "telegram",
        text: "Текст встречи.",
      }), { status: 200 });
    }
    return new Response(JSON.stringify({ error: "not_found" }), { status: 404 });
  };
  return { mockFetch, secretToken };
}

describe("Potok MCP Server", () => {
  it("lists 12 tools, calls workspace, exports markdown with Obsidian frontmatter, and never leaks tokens", async () => {
    const { mockFetch, secretToken } = makeMockFetch();
    const server = new McpServer({ name: "potok-test", version: "1.0.0" });
    registerPotokTools(server, () => new PotokClient({ apiKey: secretToken, baseUrl: "https://api.potok.now", fetchImpl: mockFetch }));

    const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();
    const client = new Client({ name: "test-client", version: "1.0.0" });
    await Promise.all([server.connect(serverTransport), client.connect(clientTransport)]);

    const list = await client.listTools();
    expect(list.tools.length).toBe(12);
    expect(list.tools.some((t) => t.name === "potok_export_transcription")).toBe(true);

    const ws = await client.callTool({ name: "potok_get_workspace", arguments: {} });
    const wsText = (ws.content as Array<{ text: string }>)[0].text;
    expect(JSON.parse(wsText).available_on_free).toBe(true);

    const dir = mkdtempSync(path.join(tmpdir(), "potok-mcp-"));
    try {
      const outPath = path.join(dir, "meeting.md");
      const exp = await client.callTool({
        name: "potok_export_transcription",
        arguments: { job_id: "1700000000_aa0001", format: "md", output_path: outPath },
      });
      const expObj = JSON.parse((exp.content as Array<{ text: string }>)[0].text);
      expect(expObj.saved).toBe(true);
      const md = readFileSync(outPath, "utf-8");
      expect(md).toContain('id: "1700000000_aa0001"');
      expect(md).toContain("Текст встречи.");
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }

    // Invalid token must return sanitized error without leaking key
    const badServer = new McpServer({ name: "potok-bad", version: "1.0.0" });
    registerPotokTools(badServer, () => new PotokClient({ apiKey: "ptk_live_wrong_secret_1234567890", baseUrl: "https://api.potok.now", fetchImpl: mockFetch }));
    const [c2t, s2t] = InMemoryTransport.createLinkedPair();
    const c2 = new Client({ name: "test-bad", version: "1.0.0" });
    await Promise.all([badServer.connect(s2t), c2.connect(c2t)]);
    const failRes = await c2.callTool({ name: "potok_get_workspace", arguments: {} });
    expect(failRes.isError).toBe(true);
    const errText = (failRes.content as Array<{ text: string }>)[0].text;
    expect(errText).not.toContain("ptk_live_wrong_secret");
  });
});
