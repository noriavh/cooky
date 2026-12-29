import type { CallToolResult } from "@modelcontextprotocol/server";

export class JsonAnswer {
  constructor(private readonly value: unknown) {}

  Result(): CallToolResult {
    return { content: [{ type: "text", text: JSON.stringify(this.value) }] };
  }
}
