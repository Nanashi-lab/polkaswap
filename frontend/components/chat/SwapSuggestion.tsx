import Link from "next/link";
import { ArrowRight } from "lucide-react";

export interface SwapSuggestionData {
  amount: string;
  from: string;
  to: string;
}

/**
 * Parse swap suggestions from AI response text.
 * Matches patterns like: **Swap 50 DOT -> USDT** or **Swap 50 DOT -> USDT**
 */
export function parseSwapSuggestions(text: string): SwapSuggestionData[] {
  const pattern = /\*\*Swap\s+([\d.]+)\s+(\w+)\s*(?:->|→)\s*(\w+)\*\*/g;
  const results: SwapSuggestionData[] = [];
  let match: RegExpExecArray | null;
  while ((match = pattern.exec(text)) !== null) {
    results.push({
      amount: match[1],
      from: match[2],
      to: match[3],
    });
  }
  return results;
}

/**
 * Remove swap suggestion patterns from text so they can be rendered separately.
 */
export function removeSwapSuggestions(text: string): string {
  return text.replace(/\*\*Swap\s+[\d.]+\s+\w+\s*(?:->|→)\s*\w+\*\*/g, "").trim();
}

export default function SwapSuggestion({ amount, from, to }: SwapSuggestionData) {
  return (
    <Link
      href={`/?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}&amount=${encodeURIComponent(amount)}`}
      className="my-2 flex items-center gap-2.5 rounded-xl border border-pink-500/20 bg-gradient-to-r from-pink-500/10 to-purple-500/10 px-4 py-2.5 text-sm font-medium text-white transition-all duration-150 hover:border-pink-500/40 hover:from-pink-500/15 hover:to-purple-500/15 hover:shadow-[0_0_16px_rgba(230,0,122,0.15)]"
    >
      <ArrowRight className="size-4 shrink-0 text-pink-400" aria-hidden="true" />
      <span>
        Swap {amount} {from} &rarr; {to}
      </span>
    </Link>
  );
}
