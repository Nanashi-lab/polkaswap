import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";

// Use vi.hoisted so the mock fn is available when vi.mock factories run (hoisted above imports)
const { mockStreamText } = vi.hoisted(() => ({
  mockStreamText: vi.fn(),
}));

vi.mock("ai", () => ({
  streamText: mockStreamText,
  convertToModelMessages: vi.fn((msgs: unknown[]) => msgs),
}));

vi.mock("@ai-sdk/openai", () => ({
  openai: vi.fn(() => "mock-gpt-4o-model"),
}));

vi.mock("@/lib/ai-tools", () => ({
  aiTools: { get_prices: {}, get_balances: {}, search_news: {} },
}));

vi.mock("@/lib/system-prompt", () => ({
  buildSystemPrompt: vi.fn(
    (ctx: Record<string, unknown>) =>
      `System prompt with balances: ${JSON.stringify(ctx.balances)}`
  ),
}));

import { POST } from "@/app/api/chat/route";

function createChatRequest(body: Record<string, unknown>): Request {
  return new Request("http://localhost/api/chat", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

describe("POST /api/chat", () => {
  const originalEnv = process.env.OPENAI_API_KEY;

  beforeEach(() => {
    vi.clearAllMocks();
    process.env.OPENAI_API_KEY = "test-key";
    mockStreamText.mockReturnValue({
      toUIMessageStreamResponse: () => new Response("streamed-content"),
    });
  });

  afterEach(() => {
    if (originalEnv !== undefined) {
      process.env.OPENAI_API_KEY = originalEnv;
    } else {
      delete process.env.OPENAI_API_KEY;
    }
  });

  it("returns 200 with valid messages", async () => {
    const req = createChatRequest({
      messages: [{ id: "1", role: "user", parts: [{ type: "text", text: "Hello" }] }],
      balances: { DOT: "100" },
      prices: {},
      targets: {},
    });

    const res = await POST(req);
    expect(res.status).toBe(200);
  });

  it("returns 401 without OPENAI_API_KEY", async () => {
    delete process.env.OPENAI_API_KEY;

    const req = createChatRequest({
      messages: [{ id: "1", role: "user", parts: [{ type: "text", text: "Hello" }] }],
    });

    const res = await POST(req);
    expect(res.status).toBe(401);

    const body = await res.json();
    expect(body.error).toContain("OPENAI_API_KEY");
  });

  it("calls streamText with system prompt containing portfolio data", async () => {
    const req = createChatRequest({
      messages: [{ id: "1", role: "user", parts: [{ type: "text", text: "What should I swap?" }] }],
      balances: { DOT: "150.5", USDT: "1000" },
      prices: {},
      targets: {},
    });

    await POST(req);

    expect(mockStreamText).toHaveBeenCalledWith(
      expect.objectContaining({
        system: expect.stringContaining("DOT"),
      })
    );
  });

  it("calls streamText with maxSteps: 2 to enforce Firecrawl API call limit", async () => {
    const req = createChatRequest({
      messages: [{ id: "1", role: "user", parts: [{ type: "text", text: "Search news" }] }],
      balances: {},
      prices: {},
      targets: {},
    });

    await POST(req);

    expect(mockStreamText).toHaveBeenCalledWith(
      expect.objectContaining({ maxSteps: 2 })
    );
  });

  it("calls streamText with aiTools", async () => {
    const req = createChatRequest({
      messages: [{ id: "1", role: "user", parts: [{ type: "text", text: "Hello" }] }],
      balances: {},
      prices: {},
      targets: {},
    });

    await POST(req);

    expect(mockStreamText).toHaveBeenCalledWith(
      expect.objectContaining({
        tools: expect.objectContaining({
          get_prices: expect.anything(),
          get_balances: expect.anything(),
          search_news: expect.anything(),
        }),
      })
    );
  });

  it("returns 500 on unexpected error", async () => {
    mockStreamText.mockImplementation(() => {
      throw new Error("Unexpected");
    });

    const req = createChatRequest({
      messages: [{ id: "1", role: "user", parts: [{ type: "text", text: "Hello" }] }],
      balances: {},
      prices: {},
      targets: {},
    });

    const res = await POST(req);
    expect(res.status).toBe(500);
  });
});
