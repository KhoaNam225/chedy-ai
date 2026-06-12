import { MultiServerMCPClient } from "@langchain/mcp-adapters";
import { ChatOpenRouter } from "@langchain/openrouter";
import * as fs from "fs/promises";
import { createAgent } from "langchain";

const SYSTEM_PROMPT = await fs.readFile("system-prompt.md", "utf-8");

const client = new MultiServerMCPClient({
  playwright: {
    transport: "stdio",
    command: "pnpm",
    args: ["dlx", "@playwright/mcp@latest"],
  },
});

const playwrightTools = await client.getTools();

const model = new ChatOpenRouter({
  model: "google/gemma-4-26b-a4b-it",
  temperature: 0,
});

const agent = createAgent({
  model: model,
  tools: playwrightTools,
  systemPrompt: SYSTEM_PROMPT,
});

const stream = await agent.streamEvents(
  {
    messages: [
      {
        role: "user",
        content:
          "I'm looking for nice SUVs, look up on Gumtree to get some good one for, give me like 10 deals, my budget is around $20k, my current state is WA, find the deal close to me",
      },
    ],
  },
  { version: "v3", recursionLimit: 50 },
);

await Promise.all([
  // Reasoning + text tokens per LLM call
  (async () => {
    for await (const message of stream.messages) {
      for await (const delta of message.reasoning) {
        process.stdout.write(`[thinking] ${delta}`);
      }
      for await (const delta of message.text) {
        process.stdout.write(delta);
      }
    }
  })(),

  // Tool call lifecycle: invocation + result/error
  (async () => {
    for await (const call of stream.toolCalls) {
      process.stdout.write(
        `\n[tool call: ${call.name}] ${JSON.stringify(call.input)}\n`,
      );
      try {
        const output = await call.output;
        const result =
          typeof output === "string" ? output : JSON.stringify(output);
        process.stdout.write(
          `[tool result: ${call.name}] ${result.substring(0, 100)}...\n`,
        );
      } catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        process.stdout.write(`[tool error: ${call.name}] ${message}\n`);
      }
    }
  })(),
]);

process.stdout.write("\n");
await client.close();
