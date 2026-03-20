"use client";

import { useState, useRef, useEffect } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Send, Sparkles, TrendingUp, Wallet, Bot } from "lucide-react";
import { useChat } from "@ai-sdk/react";
import { useTokenBalances } from "@/hooks/useTokenBalances";
import { useAllocationTargets } from "@/hooks/useAllocationTargets";
import { usePrices } from "@/hooks/usePrices";
import ChatMessage from "@/components/chat/ChatMessage";
import { cn } from "@/lib/utils";

const SUGGESTIONS = [
  { icon: TrendingUp, text: "What should I do with my portfolio?" },
  { icon: Wallet, text: "What's happening in Polkadot?" },
  { icon: Sparkles, text: "Help me plan a swap" },
];

export default function AIPage() {
  const { messages, sendMessage, status, error } = useChat();
  const [input, setInput] = useState("");
  const scrollRef = useRef<HTMLDivElement>(null);

  const { balances } = useTokenBalances();
  const { targets } = useAllocationTargets();
  const { prices } = usePrices();

  // "submitted" = request sent, waiting for first chunk
  // "streaming" = actively receiving chunks
  // "ready" = idle
  // "error" = something failed
  const isBusy = status === "streaming" || status === "submitted";

  useEffect(() => {
    scrollRef.current?.scrollTo({
      top: scrollRef.current.scrollHeight,
      behavior: "smooth",
    });
  }, [messages, status]);

  function buildBody() {
    return {
      balances: Object.fromEntries(
        Object.entries(balances).map(([k, v]) => [k.toUpperCase(), v.formatted])
      ),
      prices: prices || {},
      targets: targets || {},
    };
  }

  function handleSend(text: string) {
    if (!text.trim() || isBusy) return;
    setInput("");
    sendMessage({ text: text.trim() }, { body: buildBody() });
  }

  // Show "thinking" bubble when waiting for response and last message is from user
  const showThinking =
    isBusy &&
    messages.length > 0 &&
    // Show if last message is user, OR if last assistant message has no text yet
    (messages[messages.length - 1].role === "user" ||
      (messages[messages.length - 1].role === "assistant" &&
        !messages[messages.length - 1].parts.some(
          (p) => p.type === "text" && (p as any).text?.trim()
        )));

  const isEmpty = messages.length === 0;

  return (
    <div className="mx-auto flex h-[calc(100dvh-130px)] max-w-3xl flex-col px-4">
      {/* Header */}
      <div className="shrink-0 pb-4 pt-2">
        <h1 className="font-display text-balance text-2xl font-bold text-white">
          AI Assistant
        </h1>
        <p className="text-pretty text-sm text-gray-500">
          Powered by GPT-4o with real-time portfolio and market data
        </p>
      </div>

      {/* Messages area */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto pb-4">
        {isEmpty && !isBusy ? (
          <div className="flex h-full flex-col items-center justify-center">
            <div className="mb-8 flex size-16 items-center justify-center rounded-2xl bg-gradient-to-br from-pink-500/10 to-purple-500/10">
              <Sparkles className="size-8 text-pink-400" aria-hidden="true" />
            </div>
            <h2 className="font-display mb-2 text-balance text-xl font-bold text-white">
              How can I help?
            </h2>
            <p className="mb-8 max-w-sm text-pretty text-center text-sm text-gray-500">
              Ask about token prices, portfolio strategy, swap timing, or
              Polkadot ecosystem news.
            </p>
            <div className="flex flex-col gap-3 sm:flex-row">
              {SUGGESTIONS.map((s) => (
                <button
                  key={s.text}
                  onClick={() => handleSend(s.text)}
                  className="glass-card flex items-center gap-3 rounded-2xl px-4 py-3 text-left text-sm text-gray-300 transition-colors duration-150 hover:bg-white/[0.06]"
                >
                  <s.icon
                    className="size-4 shrink-0 text-pink-400"
                    aria-hidden="true"
                  />
                  <span className="text-pretty">{s.text}</span>
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <AnimatePresence initial={false}>
              {messages.map((msg) => (
                <ChatMessage key={msg.id} message={msg} />
              ))}
            </AnimatePresence>

            {/* Thinking/streaming indicator */}
            {showThinking && (
              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                className="flex gap-3"
              >
                <div className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-pink-500/20 to-purple-500/20">
                  <Bot
                    className="size-4 text-pink-400"
                    aria-hidden="true"
                  />
                </div>
                <div className="glass-card flex items-center gap-1.5 rounded-2xl px-4 py-3">
                  <span
                    className="size-2 animate-pulse rounded-full bg-gray-400"
                    style={{ animationDelay: "0ms" }}
                  />
                  <span
                    className="size-2 animate-pulse rounded-full bg-gray-400"
                    style={{ animationDelay: "150ms" }}
                  />
                  <span
                    className="size-2 animate-pulse rounded-full bg-gray-400"
                    style={{ animationDelay: "300ms" }}
                  />
                </div>
              </motion.div>
            )}
          </div>
        )}
      </div>

      {/* Error display — detailed for debugging */}
      {error && (
        <div className="shrink-0 px-1 pb-2">
          <div className="rounded-xl border border-red-500/20 bg-red-500/10 px-4 py-3">
            <p className="text-sm font-medium text-red-400">Chat error</p>
            <p className="mt-1 text-xs text-red-400/80">
              {error.message || "Something went wrong. Please try again."}
            </p>
          </div>
        </div>
      )}

      {/* Input */}
      <div className="shrink-0 pb-6 pt-2">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSend(input);
          }}
          className="glass-card flex items-center gap-3 rounded-2xl px-4 py-3"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask about prices, portfolio, or Polkadot..."
            className="min-w-0 flex-1 bg-transparent text-sm text-white outline-none placeholder:text-gray-600"
            disabled={isBusy}
          />
          <button
            type="submit"
            disabled={!input.trim() || isBusy}
            aria-label="Send message"
            className={cn(
              "flex size-9 items-center justify-center rounded-xl transition-colors duration-150",
              input.trim() && !isBusy
                ? "bg-gradient-to-r from-pink-500 to-purple-600 text-white"
                : "bg-white/[0.04] text-gray-600"
            )}
          >
            <Send className="size-4" aria-hidden="true" />
          </button>
        </form>
      </div>
    </div>
  );
}
