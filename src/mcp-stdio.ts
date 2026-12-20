import { serveStdio } from "@modelcontextprotocol/server/stdio";
import { createServer } from "./mcp-server.js";

/**
 * Starts the rtl-text-tools MCP server on stdin/stdout.
 * Used by the `rtl-text-tools-mcp` binary and `rtl-text-tools mcp`.
 */
export function startMcpStdioServer(): void {
  serveStdio(createServer);
  console.error("rtl-text-tools MCP server running on stdio");
}
