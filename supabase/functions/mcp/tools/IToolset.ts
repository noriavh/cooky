import type { McpServer } from "@modelcontextprotocol/server";

export interface IToolset {
  Register(server: McpServer): void;
}
