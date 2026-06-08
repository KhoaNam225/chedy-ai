import { MultiServerMCPClient } from "@langchain/mcp-adapters";
import { createAgent, tool } from "langchain";
import * as z from "zod";

const client = new MultiServerMCPClient({
  playwright: {
    transport: "stdio",
    command: "pnpm",
    args: ["dlx", "@playwright/mcp@latest"],
  },
});

const playwrightTools = await client.getTools();

const agent = createAgent({
  model: "ollama:gemma4:26b-mlx",
  tools: playwrightTools,
});
let thinkingStart = false;
let thinkingEnd = false;

for await (const [token, _] of await agent.stream(
  {
    messages: [
      {
        role: "user",
        content:
          "My address is 13 Belfast St WA, 6062 Australia. I want you to open google maps in a browser and show me the way to BHP building in Perth. Tell me how long to get there by car using the direction feature",
      },
    ],
  },
  { streamMode: "messages" },
)) {
  if (!token.contentBlocks) continue;
  // console.log(token.contentBlocks);
  const reasoning = token.contentBlocks.filter(
    (block) => block.type === "reasoning",
  );
  const text = token.contentBlocks.filter((block) => block.type === "text");

  if (reasoning.length > 0 && !thinkingStart) {
    process.stdout.write("<thinking>\n");
    thinkingStart = true;
  }

  if (reasoning.length > 0) {
    process.stdout.write(`${reasoning[0].reasoning}`);
  }

  if (text.length > 0 && !thinkingEnd) {
    process.stdout.write("\n</thinking>\n");
    thinkingEnd = true;
  }

  if (text.length > 0) {
    process.stdout.write(text[0].text);
  }
}
