import { streamText, UIMessage, convertToModelMessages, stepCountIs } from "ai";
import { openai } from "@ai-sdk/openai";
import { buildSystemPrompt } from "@/lib/system-prompt";
import { aiTools } from "@/lib/ai-tools";

export async function POST(req: Request) {
  try {
    const { messages, balances, prices, targets } = await req.json() as {
      messages: UIMessage[];
      balances?: Record<string, string>;
      prices?: Record<string, { usd: number; usd_24h_change: number }>;
      targets?: Record<string, number>;
    };

    if (!process.env.OPENAI_API_KEY) {
      return Response.json({ error: "OPENAI_API_KEY not configured" }, { status: 401 });
    }

    const systemPrompt = buildSystemPrompt({
      balances: balances || {},
      prices: prices || {},
      targets: targets || {},
    });

    const modelMessages = await convertToModelMessages(messages);

    const result = streamText({
      model: openai.chat("gpt-4o"),
      system: systemPrompt,
      messages: modelMessages,
      tools: aiTools,
      stopWhen: stepCountIs(5),
      onStepFinish: (step) => {
        console.log("[chat] step done:", step.finishReason, "| text:", step.text?.length, "chars | tools:", step.toolCalls?.map((t: any) => t.toolName));
      },
    });

    return result.toUIMessageStreamResponse();
  } catch (error) {
    console.error("[chat] error:", error);
    return Response.json(
      { error: error instanceof Error ? error.message : "Internal server error" },
      { status: 500 }
    );
  }
}
