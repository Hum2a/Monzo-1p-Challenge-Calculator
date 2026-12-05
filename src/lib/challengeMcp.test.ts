import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";
import { expect, it } from "vitest";
import { GET, POST } from "../../app/api/mcp/route";

const endpoint = new URL("https://calculator.example/api/mcp");

it.each([
  ["stdio", () => new StdioClientTransport({
    command: process.execPath,
    args: ["--experimental-strip-types", "scripts/challenge-mcp.mts"],
  })],
  ["HTTP", () => new StreamableHTTPClientTransport(endpoint, {
    fetch: (url, init) => {
      const request = new Request(url, init);
      return request.method === "GET" ? GET(request) : POST(request);
    },
  })],
] as const)("discovers and calls the savings tool over %s", async (_name, makeTransport) => {
  const client = new Client({ name: "challenge-test", version: "1.0.0" });
  try {
    await client.connect(makeTransport());
    const { tools } = await client.listTools();
    expect(tools.map(({ name }) => name)).toEqual(["monthly_savings"]);
    expect(await client.callTool({ name: "monthly_savings", arguments: { month: "2027-01" } }))
      .toMatchObject({ structuredContent: { totalPence: 496, totalGBP: "£4.96" } });
    expect(await client.callTool({ name: "monthly_savings", arguments: { rateSwitch: { day: 365, basePence: 2 } } }))
      .toMatchObject({ isError: true });
  } finally {
    await client.close();
  }
}, 20_000);

it("rejects requests from a foreign browser origin", async () => {
  const response = await POST(new Request(endpoint, { method: "POST", headers: { origin: "https://other.example" } }));
  expect(response.status).toBe(403);
});
