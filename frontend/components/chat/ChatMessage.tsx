"use client";

import { motion } from "motion/react";
import { Bot, User, Loader2 } from "lucide-react";
import ReactMarkdown from "react-markdown";
import type { UIMessage } from "ai";
import SwapSuggestion, {
  parseSwapSuggestions,
  removeSwapSuggestions,
} from "./SwapSuggestion";
import { cn } from "@/lib/utils";

const TOOL_LABELS: Record<string, string> = {
  get_prices: "Checking prices...",
  get_balances: "Reviewing balances...",
  search_news: "Searching news...",
};

/**
 * Extract the tool name from a part.
 * In AI SDK v6, static tool parts have type "tool-{name}" and a state field.
 * Dynamic tool parts have type "dynamic-tool" and a toolName field.
 */
function getToolInfo(part: any): { toolName: string; state: string } | null {
  if (part.type === "dynamic-tool") {
    return { toolName: part.toolName ?? "unknown", state: part.state ?? "" };
  }
  // Static tool parts: type is "tool-get_prices", "tool-search_news", etc.
  if (typeof part.type === "string" && part.type.startsWith("tool-") && "state" in part) {
    const toolName = part.type.slice(5); // remove "tool-" prefix
    return { toolName, state: part.state ?? "" };
  }
  return null;
}

export default function ChatMessage({ message }: { message: UIMessage }) {
  const isUser = message.role === "user";

  // For assistant messages, check if there's any visible content to render
  if (!isUser) {
    const hasVisible = message.parts.some((p) => {
      if (p.type === "text" && (p as any).text?.trim()) return true;
      const tool = getToolInfo(p);
      if (tool) return true; // tool parts are visible (either loading or done)
      return false;
    });
    if (!hasVisible) return null;
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2, ease: "easeOut" }}
      className={cn("flex gap-3", isUser ? "justify-end" : "justify-start")}
    >
      {!isUser && (
        <div className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-pink-500/20 to-purple-500/20">
          <Bot className="size-4 text-pink-400" aria-hidden="true" />
        </div>
      )}

      <div
        className={cn(
          "max-w-[80%] rounded-2xl px-4 py-3 text-sm leading-relaxed",
          isUser
            ? "bg-gradient-to-r from-pink-500/20 to-purple-500/20 text-white"
            : "glass-card text-gray-200"
        )}
      >
        {message.parts.map((part, i) => {
          // Text parts
          if (part.type === "text") {
            const text = (part as any).text as string;
            if (!text?.trim()) return null;

            const suggestions = parseSwapSuggestions(text);
            const cleanText = removeSwapSuggestions(text);

            return (
              <div key={i}>
                {cleanText && (
                  <div className="prose prose-invert prose-sm max-w-none prose-headings:text-white prose-strong:text-white prose-code:rounded prose-code:bg-white/10 prose-code:px-1 prose-code:py-0.5 prose-code:text-pink-300 prose-li:text-gray-300 prose-p:text-gray-300">
                    <ReactMarkdown>{cleanText}</ReactMarkdown>
                  </div>
                )}
                {suggestions.map((s, j) => (
                  <SwapSuggestion
                    key={`${s.from}-${s.to}-${s.amount}-${j}`}
                    amount={s.amount}
                    from={s.from}
                    to={s.to}
                  />
                ))}
              </div>
            );
          }

          // Tool parts — type is "tool-{name}" with state field, or "dynamic-tool"
          const tool = getToolInfo(part);
          if (tool) {
            const { toolName, state } = tool;

            // Hide completed tool results — the AI text response covers the output
            if (state === "output-available" || state === "output-error" || state === "output-denied") {
              return null;
            }

            // Show loading indicator for in-progress tool calls
            const label = TOOL_LABELS[toolName] ?? `Running ${toolName}...`;
            return (
              <div
                key={i}
                className="my-1 flex items-center gap-2 text-xs text-gray-500"
              >
                <Loader2 className="size-3 animate-spin" aria-hidden="true" />
                <span>{label}</span>
              </div>
            );
          }

          // Skip any other part types (reasoning, source, file, etc.)
          return null;
        })}
      </div>

      {isUser && (
        <div className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-white/[0.08]">
          <User className="size-4 text-gray-400" aria-hidden="true" />
        </div>
      )}
    </motion.div>
  );
}
