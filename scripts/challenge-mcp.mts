import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { createChallengeMcpServer } from "../src/lib/challengeMcp.ts";

await createChallengeMcpServer().connect(new StdioServerTransport());
