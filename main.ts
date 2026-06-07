import { createAgent, tool } from "langchain";
import * as z from "zod";

// const client = new MultiServerMCPClient({
//   playwright: {
//     transport: "stdio",
//     command: "pnpm",
//     args: ["dlx", "@playwright/mcp@latest"],
//   },
// });

// const tools = await client.getTools();
const getWeather = tool((input) => `It's always sunny in ${input.city}!`, {
  name: "get_weather",
  description: "Get the weather for a given city",
  schema: z.object({
    city: z.string().describe("The city to get the weather for"),
  }),
});

const agent = createAgent({
  model: "ollama:gemma4:12b-mlx",
  tools: [getWeather],
});
let thinkingStart = false;
let thinkingEnd = false;

for await (const [token, _] of await agent.stream(
  {
    messages: [
      {
        role: "user",
        content:
          "Tell me what you can do related to weather forecast and tell me What's the weather like in Perth?",
      },
    ],
  },
  { streamMode: "messages" },
)) {
  if (!token.contentBlocks) continue;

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
