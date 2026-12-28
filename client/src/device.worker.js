import { localPrompt } from "./localPrompt";
import { CreateMLCEngine } from "@mlc-ai/web-llm";
let engine;
self.onmessage = async ({
  data: { mode, instruction, question, context, history, language },
}) => {
  try {
    engine ??= await CreateMLCEngine("Qwen2.5-0.5B-Instruct-q4f32_1-MLC", {
      initProgressCallback: ({ progress }) =>
        self.postMessage({
          status:
            progress > 0
              ? "Loading local AI · " + Math.round(progress * 100) + "%"
              : "Preparing local model files. First use can take several minutes…",
        }),
    });
    self.postMessage({ status: "Writing on this device…" });
    const { system, user } = localPrompt({
      mode,
      instruction,
      language,
      question,
      context,
    });
    const response = await engine.chat.completions.create({
      messages: [
        {
          role: "system",
          content: system,
        },
        ...history.slice(-2).flatMap((h) => [
          { role: "user", content: h.question },
          { role: "assistant", content: h.answer },
        ]),
        {
          role: "user",
          content: user,
        },
      ],
      max_tokens: 512,
      temperature: 0,
    });
    const choice = response.choices[0];
    const answer = choice.message.content?.trim();
    if (!answer || choice.finish_reason === "length" || answer.length > 12000)
      throw Error();
    self.postMessage({ answer });
  } catch {
    self.postMessage({ error: true });
  }
};
