import { Firecrawl } from "@mendable/firecrawl-js";

export interface NewsResult {
  title: string;
  url: string;
  description: string;
}

export async function searchNews(
  query: string,
  limit: number = 5
): Promise<NewsResult[]> {
  const apiKey = process.env.FIRECRAWL_API_KEY;
  if (!apiKey) {
    console.error("[news] FIRECRAWL_API_KEY not set");
    return [];
  }

  try {
    console.log("[news] Searching:", query, "with key:", apiKey.slice(0, 6) + "...");
    const client = new Firecrawl({ apiKey });
    const response = await client.search(query, { limit });

    console.log("[news] Response keys:", Object.keys(response));

    // v2 returns { web: [...], news: [...] }
    const results = response.web || response.news || [];

    return results.slice(0, limit).map((item: any) => ({
      title: item.title || "Untitled",
      url: item.url || "",
      description: item.description || item.snippet || "",
    }));
  } catch (error) {
    console.error("[news] Firecrawl error:", error);
    return [];
  }
}
