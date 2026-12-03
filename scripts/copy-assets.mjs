// Copies runtime assets into public/:
//  - .woff fonts used by the PDF exporter (@react-pdf/renderer cannot read woff2)
//  - the pdf.js worker used to read uploaded CVs
import { copyFileSync, existsSync, mkdirSync } from "node:fs";
import { join } from "node:path";

const families = { carlito: "carlito", tinos: "tinos", arimo: "arimo", "eb-garamond": "eb-garamond" };
const variants = ["400-normal", "400-italic", "700-normal", "700-italic"];
const out = join(process.cwd(), "public", "fonts");
mkdirSync(out, { recursive: true });

for (const [pkg, prefix] of Object.entries(families)) {
  for (const v of variants) {
    const file = `${prefix}-latin-${v}.woff`;
    const src = join(process.cwd(), "node_modules", "@fontsource", pkg, "files", file);
    if (existsSync(src)) copyFileSync(src, join(out, file));
    else console.warn(`[copy-fonts] missing ${src}`);
  }
}
copyFileSync(
  join(process.cwd(), "node_modules", "pdfjs-dist", "build", "pdf.worker.min.mjs"),
  join(process.cwd(), "public", "pdf.worker.min.mjs"),
);
console.log("[copy-assets] fonts and pdf.js worker copied to public/");
