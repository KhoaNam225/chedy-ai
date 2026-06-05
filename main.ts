import { createAgent, tool } from "langchain";
import * as z from "zod";

type GetWeatherToolParams = {
  city: string;
};

const getWeather = tool(
  (input: GetWeatherToolParams) => `Weather in ${input.city} is sunny`,
  {
    name: "getWeather",
    schema: z.object({
      city: z.string().describe("The name of the city"),
    }),
  },
);

const agent = createAgent({
  model: "claude-haiku-4-5",
  tools: [getWeather],
});

const response = await agent.invoke({
  messages: [{ role: "user", content: "What is the weather like in Perth?" }],
});
console.log(response.messages[response.messages.length - 1].content);
