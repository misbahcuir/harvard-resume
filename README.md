# Crimson Resume: Harvard-style resume builder

A Next.js app where anyone can build a Harvard-style resume or academic CV, choose a template, and download it as **PDF** or **Word (.docx)**. There are no accounts and no server: every resume is saved in the visitor's browser (`localStorage`).

## Run it

```bash
npm install      # also copies fonts into public/fonts
npm run dev      # http://localhost:3000
npm run build    # production build
```

## How it's built

| Piece | Where |
| --- | --- |
| Data model | `src/lib/types.ts` |
| Templates (one style config each) | `src/lib/templates.ts` |
| Local storage (Zustand + persist) | `src/lib/store.ts` |
| Live HTML preview | `src/components/resume/ResumeDocument.tsx` |
| PDF export (@react-pdf/renderer, vector text) | `src/lib/export/pdf.tsx` |
| Word export (docx) | `src/lib/export/docx.ts` |
| CV import: text extraction (pdf.js, mammoth) | `src/lib/import/extract.ts` |
| CV import: rule-based section parser | `src/lib/import/parse.ts` |
| Optional AI step (Groq) | `src/app/api/parse-cv/route.ts`, `src/lib/import/ai-schema.ts` |
| Upload dialog | `src/components/ImportDialog.tsx` |
| Pages | `src/app/page.tsx` (landing), `src/app/resumes` (saved resumes), `src/app/editor` |

Every template is a `TemplateStyle` config read by all three renderers (preview, PDF, DOCX), so the downloads match the preview. To add a template, add an entry in `templates.ts`. Its sample references are in `reference/`.

**CV import** runs entirely in the browser and needs no API: the uploaded PDF, DOCX or TXT is read into lines, then rules sort them into sections, entries, dates, locations and bullets. Scanned (image-only) PDFs and old `.doc` files aren't supported.

### Optional: "Improve with AI" (free, via Groq)

After a CV is read in the browser, people can opt in to **Improve with AI**. Only the extracted *text* (never the file) is sent to `/api/parse-cv`, which asks Groq's `openai/gpt-oss-120b` (falling back to `openai/gpt-oss-20b` when it's out of quota or failing) for structured JSON in the resume format. Summary, profile and objective sections and personal details (date of birth, father's name…) are left out, as Harvard-style resumes have none. If AI is off, busy or over its limit, the standard in-browser result is used.

1. Create a free key at <https://console.groq.com/keys> (no credit card). In Groq's Data Controls you can also turn on Zero Data Retention.
2. Put it in `.env.local` locally (see `.env.example`) or in your host's environment variables: `GROQ_API_KEY=...`
3. Restart the server. The button appears automatically when the key is set.

How it stays reliable: the in-browser reader's section headings are sent along as anchors, long CVs are sent in parts of about 3,500 characters cut at section boundaries, malformed answers are retried in plain JSON mode, and any section the AI still drops is put back from the in-browser reading (`mergeWithRules`). On the free tier (8,000 tokens per minute), a long 4-page CV takes about 1–1.5 minutes.

Each visitor gets 5 AI conversions per day (`AI_CONVERSIONS_PER_DAY`) and 30 AI requests per hour (`AI_REQUESTS_PER_HOUR`), to protect the free quota. The daily count lives in server memory by default; set `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN` (free Upstash Redis) to make it exact across all server instances.

To check conversion quality, run `node scripts/import-eval/run.mjs` against the dev server: it converts 10 fictional CVs in common formats and scores the sections. This feature needs a host that runs server code (e.g. Vercel's free plan). Without a key, the site still works and the button is hidden.

Text fields support `*italic*` and `**bold**`.

Fonts: the preview and PDF use open fonts that match the metrics of the originals (Carlito ≈ Calibri, Tinos ≈ Times New Roman, Arimo ≈ Arial, EB Garamond). The Word file names the original fonts so it looks native in Word.
