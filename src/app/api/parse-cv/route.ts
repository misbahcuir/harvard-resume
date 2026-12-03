import { connection } from "next/server";
import { CV_SCHEMA, CV_SYSTEM_PROMPT } from "@/lib/import/ai-schema";

/**
 * Optional AI step for CV import. Receives the CV *text* (extracted in the browser),
 * asks Groq for structured JSON, and returns it. The file itself never reaches the server.
 *
 * Env: GROQ_API_KEY (required to enable), GROQ_MODEL (default openai/gpt-oss-20b),
 *      GROQ_BASE_URL (default https://api.groq.com/openai/v1, any OpenAI-compatible API works).
 */

const MAX_CHARS = 40_000;
// Allow time for a rate-limit wait plus a retry (Vercel's Hobby plan allows up to 60 s).
export const maxDuration = 60;
// Requests per visitor (IP) per hour; a long CV is sent in 2–3 parts. Protects the free quota.
const RATE_LIMIT = { windowMs: 60 * 60 * 1000, max: Number(process.env.AI_REQUESTS_PER_HOUR) || 30 };
const hits = new Map<string, number[]>();

function rateLimited(ip: string): boolean {
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < RATE_LIMIT.windowMs);
  if (recent.length >= RATE_LIMIT.max) {
    hits.set(ip, recent);
    return true;
  }
  recent.push(now);
  hits.set(ip, recent);
  if (hits.size > 5000) hits.clear(); // keep memory bounded
  return false;
}

/** Lets the browser know whether to offer "Improve with AI". */
export async function GET() {
  await connection(); // read env at request time, not at build time
  return Response.json({ enabled: Boolean(process.env.GROQ_API_KEY) });
}

export async function POST(req: Request) {
  const key = process.env.GROQ_API_KEY;
  if (!key) return Response.json({ error: "ai_disabled" }, { status: 503 });

  const ip = (req.headers.get("x-forwarded-for") ?? "").split(",")[0].trim() || "local";
  if (rateLimited(ip)) return Response.json({ error: "rate_limited" }, { status: 429 });

  let text = "";
  let headings: string[] = [];
  let continued = false;
  try {
    const body = (await req.json()) as { text?: unknown; headings?: unknown; continued?: unknown };
    continued = body.continued === true;
    text = typeof body.text === "string" ? body.text : "";
    // Section headings found by the in-browser reader: anchors so the model doesn't skip or merge sections.
    if (Array.isArray(body.headings))
      headings = body.headings.filter((h): h is string => typeof h === "string" && h.trim().length > 0 && h.length <= 80).slice(0, 40);
  } catch {
    return Response.json({ error: "bad_request" }, { status: 400 });
  }
  if (text.trim().length < 40) return Response.json({ error: "too_short" }, { status: 400 });
  if (text.length > MAX_CHARS) text = text.slice(0, MAX_CHARS);

  const base = (process.env.GROQ_BASE_URL ?? "https://api.groq.com/openai/v1").replace(/\/$/, "");
  const model = process.env.GROQ_MODEL ?? "openai/gpt-oss-20b";

  const anchor = headings.length
    ? `\n\nSection headings detected automatically, in order:\n${headings.map((h, i) => `${i + 1}. ${h}`).join("\n")}\nReturn one section for EACH real heading in this list, in this order, with ALL of its entries, and add any real section the list missed. Never merge two sections and never drop one. A few listed items may not be real headings (for example a wrapped line of text or a quoted title); put that text where it belongs instead.`
    : "";
  const part = continued ? "This is a later part of a longer CV, without the header: leave every personal field as \"\".\n" : "";
  const user = `${part}CV text (columns separated by " | ", bullets start with "• "):\n\n<cv>\n${text}\n</cv>${anchor}`;
  const call = (mode: "schema" | "json") =>
    fetch(`${base}/chat/completions`, {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      signal: AbortSignal.timeout(45_000),
      body: JSON.stringify({
        model,
        temperature: 0,
        // Extraction needs little "thinking"; low effort leaves the token budget for the JSON itself.
        ...(model.startsWith("openai/gpt-oss") ? { reasoning_effort: "low" } : {}),
        max_completion_tokens: 16_000,
        messages: [
          {
            role: "system",
            content: mode === "schema" ? CV_SYSTEM_PROMPT : `${CV_SYSTEM_PROMPT}\n\nReply with JSON only, matching this JSON Schema:\n${JSON.stringify(CV_SCHEMA)}`,
          },
          { role: "user", content: user },
        ],
        // Best-effort schema mode first; plain JSON mode as the fallback (aiToResumeParts() repairs the shape).
        response_format: mode === "schema" ? { type: "json_schema", json_schema: { name: "cv", strict: false, schema: CV_SCHEMA } } : { type: "json_object" },
      }),
    });

  const started = Date.now();
  const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
  /** Seconds until Groq's per-minute budget resets ("retry-after: 7" or "x-ratelimit-reset-tokens: 13.4s" / "1m2s"). */
  const resetSeconds = (res: Response) => {
    const ra = Number(res.headers.get("retry-after"));
    if (ra > 0) return ra;
    const m = (res.headers.get("x-ratelimit-reset-tokens") ?? "").match(/(?:(\d+)m)?([\d.]+)s/);
    return m ? Number(m[1] ?? 0) * 60 + Number(m[2]) : 0;
  };

  try {
    let mode: "schema" | "json" = "schema";
    let waits = 0; // waits for Groq's per-minute token budget
    let fails = 0; // malformed / schema-invalid generations
    while (true) {
      const res = await call(mode);
      if (res.status === 429) {
        // Free tier allows ~8k tokens/minute: wait for the reset if it's short, then try again.
        const wait = Math.ceil(resetSeconds(res)) + 1;
        if (waits < 3 && wait <= 25 && Date.now() - started + wait * 1000 < 50_000) {
          waits++;
          await sleep(wait * 1000);
          continue;
        }
        return Response.json({ error: "rate_limited" }, { status: 429 });
      }
      if (!res.ok) {
        // Log only the error code: the provider's message can contain the person's CV text.
        const err = (await res.json().catch(() => ({}))) as { error?: { code?: string; type?: string } };
        const code = err.error?.code ?? err.error?.type ?? "unknown";
        console.error(`[parse-cv] provider error (${mode}, fail ${fails + 1})`, res.status, code);
        if (res.status === 400 && fails < 2 && /json_validate_failed|invalid_request/.test(code)) {
          fails++;
          mode = "json"; // plain JSON mode is more forgiving; aiToResumeParts() repairs the shape
          continue;
        }
        return Response.json({ error: "provider_error" }, { status: 502 });
      }
      const json = (await res.json()) as { choices?: { message?: { content?: string } }[] };
      const content = json.choices?.[0]?.message?.content;
      try {
        if (content) return Response.json({ cv: JSON.parse(content) });
      } catch {
        /* malformed JSON: retry below */
      }
      if (++fails > 2) return Response.json({ error: "provider_error" }, { status: 502 });
      mode = "json";
    }
  } catch (e) {
    console.error("[parse-cv] request failed", e instanceof Error ? e.message : e);
    return Response.json({ error: "provider_error" }, { status: 502 });
  }
}
