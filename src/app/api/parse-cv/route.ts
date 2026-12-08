import { connection } from "next/server";
import { CV_SCHEMA, CV_SYSTEM_PROMPT } from "@/lib/import/ai-schema";

/**
 * Optional AI step for CV import. Receives the CV *text* (extracted in the browser),
 * asks Groq for structured JSON, and returns it. The file itself never reaches the server.
 *
 * Env:
 *   GROQ_API_KEY            required to enable the AI step
 *   GROQ_MODEL              default openai/gpt-oss-120b (the larger, more accurate model)
 *   GROQ_FALLBACK_MODEL     default openai/gpt-oss-20b, used when the main model is out of quota or failing
 *   GROQ_BASE_URL           default https://api.groq.com/openai/v1 (any OpenAI-compatible API works)
 *   AI_CONVERSIONS_PER_DAY  default 5 per visitor
 *   AI_REQUESTS_PER_HOUR    default 30 per visitor (a long CV is sent in 2–3 parts)
 *   UPSTASH_REDIS_REST_URL + UPSTASH_REDIS_REST_TOKEN (or Vercel KV's KV_REST_API_URL + KV_REST_API_TOKEN):
 *                           optional; makes the daily limit exact across all server instances
 */

const MAX_CHARS = 40_000;
// Allow time for a rate-limit wait plus a retry (Vercel's Hobby plan allows up to 60 s).
export const maxDuration = 60;

const PRIMARY = process.env.GROQ_MODEL ?? "openai/gpt-oss-120b";
const FALLBACK = process.env.GROQ_FALLBACK_MODEL ?? "openai/gpt-oss-20b";
const PER_DAY = Number(process.env.AI_CONVERSIONS_PER_DAY) || 5;

/* ───────────── per-visitor limits ───────────── */

// Hourly request limit: in memory (per server instance), a guard against bursts.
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

// Daily conversion limit: Redis when configured (exact), otherwise memory (per server instance).
const REDIS_URL = (process.env.UPSTASH_REDIS_REST_URL ?? process.env.KV_REST_API_URL ?? "").replace(/\/$/, "");
const REDIS_TOKEN = process.env.UPSTASH_REDIS_REST_TOKEN ?? process.env.KV_REST_API_TOKEN ?? "";
const daily = new Map<string, number>();

const dayKey = (ip: string) => `cv-ai:${new Date().toISOString().slice(0, 10)}:${ip}`;

async function redis(commands: (string | number)[][]): Promise<unknown[] | null> {
  if (!REDIS_URL || !REDIS_TOKEN) return null;
  try {
    const res = await fetch(`${REDIS_URL}/pipeline`, {
      method: "POST",
      headers: { Authorization: `Bearer ${REDIS_TOKEN}`, "Content-Type": "application/json" },
      body: JSON.stringify(commands),
      signal: AbortSignal.timeout(3000),
    });
    if (!res.ok) return null;
    return ((await res.json()) as { result: unknown }[]).map((r) => r.result);
  } catch {
    return null; // a Redis hiccup never blocks a conversion
  }
}

async function usedToday(ip: string): Promise<number> {
  const r = await redis([["GET", dayKey(ip)]]);
  if (r) return Number(r[0] ?? 0);
  return daily.get(dayKey(ip)) ?? 0;
}

/** Counted only after a successful conversion, so a failed attempt doesn't use one up. */
async function countConversion(ip: string): Promise<number> {
  const key = dayKey(ip);
  const r = await redis([["INCR", key], ["EXPIRE", key, 26 * 60 * 60]]);
  if (r) return Number(r[0]);
  if (daily.size > 20_000) daily.clear();
  const n = (daily.get(key) ?? 0) + 1;
  daily.set(key, n);
  return n;
}

/** The visitor's address: Vercel sets x-real-ip itself, so it can't be spoofed there. */
function clientIp(req: Request): string {
  const h = req.headers;
  return (h.get("x-real-ip") ?? h.get("x-vercel-forwarded-for") ?? h.get("x-forwarded-for") ?? "").split(",")[0].trim() || "local";
}

/* ───────────── routes ───────────── */

/** Lets the browser know whether to offer "Improve with AI", and how many conversions are left today. */
export async function GET(req: Request) {
  await connection(); // read env at request time, not at build time
  const enabled = Boolean(process.env.GROQ_API_KEY);
  const remaining = enabled ? Math.max(0, PER_DAY - (await usedToday(clientIp(req)))) : 0;
  return Response.json({ enabled, perDay: PER_DAY, remaining });
}

export async function POST(req: Request) {
  const key = process.env.GROQ_API_KEY;
  if (!key) return Response.json({ error: "ai_disabled" }, { status: 503 });

  const ip = clientIp(req);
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

  // A conversion is the first part of a CV; later parts of the same CV ride on it.
  if (!continued && (await usedToday(ip)) >= PER_DAY) {
    return Response.json({ error: "daily_limit", perDay: PER_DAY }, { status: 429 });
  }

  const base = (process.env.GROQ_BASE_URL ?? "https://api.groq.com/openai/v1").replace(/\/$/, "");

  const anchor = headings.length
    ? `\n\nSection headings detected automatically, in order:\n${headings.map((h, i) => `${i + 1}. ${h}`).join("\n")}\nReturn one section for EACH real heading in this list, in this order, with ALL of its entries, and add any real section the list missed. Never merge two sections and never drop one (summaries and personal details excepted: leave those out). A few listed items may not be real headings (for example a wrapped line of text, a job-title tagline or a quoted title); put that text where it belongs instead.`
    : "";
  const part = continued ? "This is a later part of a longer CV, without the header: leave every personal field as \"\".\n" : "";
  const user = `${part}CV text (columns separated by " | ", bullets start with "• "):\n\n<cv>\n${text}\n</cv>${anchor}`;

  const call = (model: string, mode: "schema" | "json") =>
    fetch(`${base}/chat/completions`, {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      signal: AbortSignal.timeout(40_000),
      body: JSON.stringify({
        model,
        temperature: 0,
        // A little reasoning on the main model helps it sort sections; the fallback keeps it short.
        ...(model.startsWith("openai/gpt-oss") ? { reasoning_effort: model === PRIMARY ? "medium" : "low" } : {}),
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

  const done = async (cv: unknown, model: string) => {
    const remaining = continued ? undefined : Math.max(0, PER_DAY - (await countConversion(ip)));
    return Response.json({ cv, model, remaining });
  };

  try {
    let model = PRIMARY;
    let mode: "schema" | "json" = "schema";
    let waits = 0; // waits for the per-minute token budget
    let fails = 0; // malformed / schema-invalid generations
    /** Switch to the fallback model once; false when already on it. */
    const fallBack = () => {
      if (model === FALLBACK || FALLBACK === PRIMARY) return false;
      console.warn(`[parse-cv] switching to fallback model ${FALLBACK}`);
      model = FALLBACK;
      mode = "schema";
      waits = 0;
      fails = 0;
      return true;
    };

    while (true) {
      if (Date.now() - started > 52_000) return Response.json({ error: "provider_error" }, { status: 502 });
      let res: Response;
      try {
        res = await call(model, mode);
      } catch (e) {
        // Timeout or network error: try the smaller, faster model
        console.error("[parse-cv] request failed", model, e instanceof Error ? e.name : e);
        if (fallBack()) continue;
        throw e;
      }

      if (res.status === 429) {
        // Per-minute budget: wait for the reset if it's short. Otherwise (e.g. daily quota) use the fallback model.
        const wait = Math.ceil(resetSeconds(res)) + 1;
        if (waits < 3 && wait <= 20 && Date.now() - started + wait * 1000 < 45_000) {
          waits++;
          await sleep(wait * 1000);
          continue;
        }
        if (fallBack()) continue;
        return Response.json({ error: "rate_limited" }, { status: 429 });
      }
      if (!res.ok) {
        // Log only the error code: the provider's message can contain the person's CV text.
        const err = (await res.json().catch(() => ({}))) as { error?: { code?: string; type?: string } };
        const code = err.error?.code ?? err.error?.type ?? "unknown";
        console.error(`[parse-cv] provider error (${model}, ${mode}, fail ${fails + 1})`, res.status, code);
        if (res.status === 400 && fails < 2 && /json_validate_failed|invalid_request/.test(code)) {
          fails++;
          mode = "json"; // plain JSON mode is more forgiving; aiToResumeParts() repairs the shape
          continue;
        }
        if (fallBack()) continue;
        return Response.json({ error: "provider_error" }, { status: 502 });
      }
      const json = (await res.json()) as { choices?: { message?: { content?: string } }[] };
      const content = json.choices?.[0]?.message?.content;
      try {
        if (content) return await done(JSON.parse(content), model);
      } catch {
        /* malformed JSON: retry below */
      }
      if (++fails > 2) {
        if (fallBack()) continue;
        return Response.json({ error: "provider_error" }, { status: 502 });
      }
      mode = "json";
    }
  } catch (e) {
    console.error("[parse-cv] request failed", e instanceof Error ? e.message : e);
    return Response.json({ error: "provider_error" }, { status: 502 });
  }
}
