import { MultiServerMCPClient } from "@langchain/mcp-adapters";
import * as fs from "fs/promises";
import * as z from "zod";

const client = new MultiServerMCPClient({
  playwright: {
    transport: "stdio",
    command: "pnpm",
    args: ["dlx", "@playwright/mcp@latest"],
  },
});

const tools = await client.getTools();

const schemas = tools.map((tool) => ({
  name: tool.name,
  description: tool.description,
  inputSchema: tool.schema,
}));

await fs.writeFile(
  "playwright-tool-schemas.json",
  JSON.stringify(schemas, null, 2),
  "utf-8",
);

await client.close();

console.log(
  `Wrote ${tools.length} tool schemas to playwright-tool-schemas.json`,
);
