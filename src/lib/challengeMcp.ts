import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { getMonthlyChallengeTotal, monthlyChallengeSchema } from "./monthlyChallenge.ts";

export function createChallengeMcpServer() {
  const server = new McpServer({ name: "1p-challenge", version: "1.0.0" });
  server.registerTool("monthly_savings", {
    description: "Calculate how much to set aside for the 1p Challenge in one calendar month. Returns the total in integer pence and formatted as GBP. Supply the user's challenge settings if known.",
    inputSchema: monthlyChallengeSchema,
    annotations: { readOnlyHint: true, openWorldHint: false },
  }, (input) => {
    const total = getMonthlyChallengeTotal(input);
    return {
      content: [{ type: "text", text: JSON.stringify(total) }],
      structuredContent: total,
    };
  });
  return server;
}
