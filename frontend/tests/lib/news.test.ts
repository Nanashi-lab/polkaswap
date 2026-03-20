import { describe, it, expect, vi, beforeEach } from "vitest";

// Mock FirecrawlApp before importing
vi.mock("@mendable/firecrawl-js", () => {
  const MockFirecrawlApp = vi.fn().mockImplementation(() => ({
    search: vi.fn(),
  }));
  return { default: MockFirecrawlApp };
});

import FirecrawlApp from "@mendable/firecrawl-js";
import { searchNews } from "@/lib/news";

describe("searchNews", () => {
  let mockSearch: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    vi.clearAllMocks();
    // Get the mock instance's search function
    const mockInstance = new FirecrawlApp({ apiKey: "" });
    mockSearch = mockInstance.search as ReturnType<typeof vi.fn>;
    // Reset the constructor mock to return our configured instance
    (FirecrawlApp as unknown as ReturnType<typeof vi.fn>).mockImplementation(
      () => ({
        search: mockSearch,
      })
    );
  });

  it("returns formatted news results", async () => {
    mockSearch.mockResolvedValue({
      success: true,
      data: [
        {
          title: "Polkadot 2.0 Launch",
          url: "https://example.com/polkadot",
          description: "Major upgrade announced",
        },
        {
          title: "DOT Price Analysis",
          url: "https://example.com/dot",
          extract: "Price looking bullish",
        },
      ],
    });

    const results = await searchNews("polkadot news");

    expect(results).toHaveLength(2);
    expect(results[0]).toEqual({
      title: "Polkadot 2.0 Launch",
      url: "https://example.com/polkadot",
      description: "Major upgrade announced",
    });
    // Falls back to extract when description is missing
    expect(results[1].description).toBe("Price looking bullish");
  });

  it("returns empty array on error", async () => {
    mockSearch.mockRejectedValue(new Error("API error"));

    const results = await searchNews("test query");

    expect(results).toEqual([]);
  });

  it("returns empty array when response is not successful", async () => {
    mockSearch.mockResolvedValue({ success: false });

    const results = await searchNews("test query");

    expect(results).toEqual([]);
  });

  it("respects custom limit parameter", async () => {
    mockSearch.mockResolvedValue({ success: true, data: [] });

    await searchNews("polkadot", 3);

    expect(mockSearch).toHaveBeenCalledWith("polkadot", { limit: 3 });
  });
});
