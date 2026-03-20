"use client";

import { useState, useEffect, useCallback } from "react";
import type { PriceData } from "@/types";
import { fetchPrices, FALLBACK_PRICES } from "@/lib/prices";

const REFRESH_INTERVAL = 60_000; // 60 seconds

export function usePrices() {
  const [prices, setPrices] = useState<PriceData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadPrices = useCallback(async () => {
    try {
      const data = await fetchPrices();
      setPrices(data);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to fetch prices");
      // Fall back to static prices so UI always has data
      if (!prices) {
        setPrices(FALLBACK_PRICES);
      }
    } finally {
      setLoading(false);
    }
  }, [prices]);

  useEffect(() => {
    loadPrices();

    const interval = setInterval(loadPrices, REFRESH_INTERVAL);
    return () => clearInterval(interval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return { prices, loading, error };
}
