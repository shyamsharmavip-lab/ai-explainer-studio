import { NextResponse } from "next/server";

export const revalidate = 1800; // Cache live RSS feeds for 30 minutes

interface NicheConfig {
  slug: string;
  label: string;
  badgeIcon: string;
  accentHex: string;
  feedUrl: string;
  curatedTopics: string[];
}

const NICHES: NicheConfig[] = [
  {
    slug: "salesforce_agentforce",
    label: "Salesforce & Agentforce",
    badgeIcon: "☁",
    accentHex: "#00A1E0",
    feedUrl: "https://developer.salesforce.com/blogs/feed",
    curatedTopics: [
      "How Agentforce Reasoning Engine chooses Apex Actions",
      "Salesforce Data Cloud Zero-Copy architecture explained",
      "Governor Limits in Salesforce Apex triggers made simple",
      "Record-Triggered Flows vs Apex Triggers: when to use which",
    ],
  },
  {
    slug: "microsoft",
    label: "Microsoft & Azure",
    badgeIcon: "⊞",
    accentHex: "#0078D4",
    feedUrl: "https://devblogs.microsoft.com/feed/",
    curatedTopics: [
      "How Microsoft Semantic Kernel orchestrates AI agents",
      "Azure Functions cold start vs Flex Consumption explained",
      "How .NET Minimal APIs handle high-throughput microservices",
      "Azure Cosmos DB partitioning strategy for scale",
    ],
  },
  {
    slug: "ai_llm_ml",
    label: "AI, LLMs & ML",
    badgeIcon: "🧠",
    accentHex: "#6366F1",
    feedUrl: "https://huggingface.co/blog/feed.xml",
    curatedTopics: [
      "How KV-Cache speeds up LLM token generation",
      "RAG vs Fine-Tuning: which one your app actually needs",
      "How LoRA fine-tunes billion-parameter models on 1 GPU",
      "How FlashAttention cuts Transformer memory from O(N²) to O(N)",
    ],
  },
  {
    slug: "claude_agents",
    label: "Claude & Agents",
    badgeIcon: "✦",
    accentHex: "#D97757",
    feedUrl: "https://www.anthropic.com/news/rss.xml",
    curatedTopics: [
      "How Claude Model Context Protocol (MCP) connects tools",
      "Prompt Caching in Claude: cut API latency by 80%",
      "Building deterministic guardrails for Claude coding agents",
      "Claude Extended Thinking: how step-by-step reasoning works",
    ],
  },
  {
    slug: "dev_math",
    label: "Math for Devs",
    badgeIcon: "∑",
    accentHex: "#0284C7",
    feedUrl: "https://hnrss.org/newest?q=mathematics+programming",
    curatedTopics: [
      "Cosine Similarity explained visually for Vector Databases",
      "Big-O Time Complexity: O(1) vs O(log n) vs O(n log n)",
      "Modular Arithmetic behind HTTPS encryption and hashing",
      "Eigenvalues & Matrix Multiplication in neural networks",
    ],
  },
  {
    slug: "fresher_guide",
    label: "Fresher Tech Launchpad",
    badgeIcon: "🚀",
    accentHex: "#059669",
    feedUrl: "https://dev.to/feed/tag/beginners",
    curatedTopics: [
      "REST vs GraphQL vs gRPC: what freshers must know",
      "How Git Rebase vs Git Merge works in real teams",
      "What happens in the 50ms after you hit Enter on a URL",
      "System Design 101: Load Balancers, Caching & DB Indexing",
    ],
  },
];

function extractFeedTitles(xml: string, limit = 4): string[] {
  const titles: string[] = [];
  const itemRegex = /<(?:item|entry)[\s\S]*?<title[^>]*>(?:<!\[CDATA\[)?([\s\S]*?)(?:\]\]>)?<\/title>/gi;
  let match: RegExpExecArray | null;
  while ((match = itemRegex.exec(xml)) !== null && titles.length < limit) {
    const clean = match[1]
      .replace(/&amp;/g, "&")
      .replace(/&quot;/g, '"')
      .replace(/&#39;/g, "'")
      .replace(/<[^>]+>/g, "")
      .trim();
    if (clean && clean.length > 10) {
      titles.push(clean);
    }
  }
  return titles;
}

export async function GET() {
  const results = await Promise.all(
    NICHES.map(async (niche) => {
      let liveHeadlines: string[] = [];
      try {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 4500);
        const res = await fetch(niche.feedUrl, {
          signal: controller.signal,
          headers: { "User-Agent": "CloudAndCode60-SurveyBot/1.0" },
        });
        clearTimeout(timer);
        if (res.ok) {
          const xml = await res.text();
          liveHeadlines = extractFeedTitles(xml, 3);
        }
      } catch {
        // Fallback smoothly to curated high-signal topics if an RSS feed times out
      }

      const items = [
        ...liveHeadlines.map((title) => ({ title, source: "LIVE TREND" as const })),
        ...niche.curatedTopics.map((title) => ({ title, source: "CURATED 60s" as const })),
      ];

      return {
        slug: niche.slug,
        label: niche.label,
        badgeIcon: niche.badgeIcon,
        accentHex: niche.accentHex,
        items,
      };
    })
  );

  return NextResponse.json({
    updatedAt: new Date().toISOString(),
    niches: results,
  });
}