import { createAgent, tool } from "langchain";
import { MultiServerMCPClient } from "@langchain/mcp-adapters";
import * as z from "zod";

const client = new MultiServerMCPClient({
  playwright: {
    transport: "stdio",
    command: "pnpm",
    args: ["dlx", "@playwright/mcp@latest"],
  },
});

const tools = await client.getTools();

const agent = createAgent({
  model: "claude-haiku-4-5",
});

console.log("Tools >>> ", tools);
