import { z } from "zod";

const MatterIntake = z.object({
  matter_id: z.string().min(1),
  practice_area: z.string().min(1),
  signed_document_url: z.string().url(),
  deadline: z.string().datetime(),
});

export type Matter = z.infer<typeof MatterIntake>;
export type Listing = { title: string; url: string; source: string };

export function parseMatter(input: unknown): Matter {
  return MatterIntake.parse(input);
}

export function followUpDecision(matter: Matter, now = new Date()) {
  const deadline = new Date(matter.deadline);
  const days = (deadline.getTime() - now.getTime()) / 86_400_000;
  return {
    matter_id: matter.matter_id,
    priority: days <= 3 ? "follow-up" : "scheduled",
    signed_document_url: matter.signed_document_url,
  } as const;
}

type Envelope<T> = { ok: boolean; data?: T; error?: { code?: string; message?: string }; metadata?: unknown };

class InfraiClient {
  private key: string;
  private baseUrl = "https://api.infrai.cc";

  constructor(key: string) { this.key = key; }

  private async request<T>(path: string, body: Record<string, unknown>): Promise<T> {
    for (let attempt = 0; attempt < 3; attempt += 1) {
      const response = await fetch(`${this.baseUrl}${path}`, {
        method: "POST",
        headers: { Authorization: `Bearer ${this.key}`, "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const envelope = await response.json() as Envelope<T>;
      if (envelope.ok && envelope.data !== undefined) return envelope.data;
      if (response.status === 429 && attempt < 2) {
        const retryAfter = Number(response.headers.get("retry-after") ?? "0");
        const delay = Math.max(retryAfter * 1000, 2 ** attempt * 250);
        await new Promise((resolve) => setTimeout(resolve, delay));
        continue;
      }
      throw new Error(envelope.error?.message ?? envelope.error?.code ?? "Infrai request rejected");
    }
    throw new Error("Infrai request rejected");
  }

  infrai = {
    web: {
      search: (query: string) => this.request<{ results: Array<{ title?: string; url?: string }> }>("/v1/web/search", {
        query, max_results: 10, include_domains: [], exclude_domains: [],
      }),
      scrape: (url: string) => this.request<{ content?: string }>("/v1/web/scrape", { url, format: "markdown" }),
    },
    queue: {
      publish: (queue: string, payload: Record<string, unknown>) => this.request<unknown>("/v1/queue/publish", {
        queue, payload,
      }),
    },
  };
}

export async function collectLegaltech(matterInput: unknown) {
  const matter = parseMatter(matterInput);
  const key = process.env.INFRAI_API_KEY;
  if (!key) throw new Error("INFRAI_API_KEY is required");
  const client = new InfraiClient(key);
  const found = await client.infrai.web.search(`${matter.practice_area} legal technology listing`);
  const listings: Listing[] = [];
  for (const result of found.results ?? []) {
    if (!result.url || !result.title) continue;
    await client.infrai.web.scrape(result.url);
    listings.push({ title: result.title, url: result.url, source: new URL(result.url).hostname });
  }
  const decision = followUpDecision(matter, new Date());
  await client.infrai.queue.publish("legaltech-listings", { matter, listings, decision });
  return { matter_id: matter.matter_id, listings, decision };
}

if (process.argv[1]?.endsWith("legaltech_intake.ts")) {
  const input = {
    matter_id: "demo-001",
    practice_area: "privacy",
    signed_document_url: "https://example.com/signed/demo-001",
    deadline: "2026-01-03T00:00:00.000Z",
  };
  collectLegaltech(input).then((result) => console.log(JSON.stringify(result, null, 2))).catch((error) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  });
}
