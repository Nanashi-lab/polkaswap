"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import SwapCard from "@/components/swap/SwapCard";

function SwapPageContent() {
  const searchParams = useSearchParams();
  const initialFrom = searchParams.get("from") || undefined;
  const initialTo = searchParams.get("to") || undefined;
  const initialAmount = searchParams.get("amount") || undefined;

  return (
    <SwapCard
      initialFrom={initialFrom}
      initialTo={initialTo}
      initialAmount={initialAmount}
    />
  );
}

export default function Home() {
  return (
    <div className="flex min-h-[75vh] flex-col items-center justify-center px-4">
      <h1 className="font-display mb-3 text-balance text-center text-3xl font-bold text-white sm:text-4xl">
        Swap tokens on{" "}
        <span className="bg-gradient-to-r from-pink-400 via-pink-500 to-purple-500 bg-clip-text text-transparent">
          Polkadot Hub
        </span>
      </h1>
      <p className="mb-10 max-w-md text-pretty text-center text-base text-gray-500">
        Fast, low-cost token swaps powered by AI
      </p>
      <Suspense fallback={<SwapCard />}>
        <SwapPageContent />
      </Suspense>
    </div>
  );
}
