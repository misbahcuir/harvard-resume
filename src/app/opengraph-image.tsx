import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";

export const alt = "Crimson Resume: free Harvard-style resume and CV builder";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const font = (file: string) => readFile(join(process.cwd(), "public/fonts", file));

export default async function OpengraphImage() {
  const [serif, serifBold, sans] = await Promise.all([
    font("eb-garamond-latin-400-normal.woff"),
    font("eb-garamond-latin-700-normal.woff"),
    font("arimo-latin-700-normal.woff"),
  ]);

  const line = (w: string) => <div style={{ height: 9, width: w, background: "#e7e2dc", borderRadius: 5, marginTop: 12 }} />;

  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", background: "#faf8f5", padding: 72, fontFamily: "Garamond" }}>
        <div style={{ display: "flex", flexDirection: "column", justifyContent: "center", flex: 1, paddingRight: 48 }}>
          <div style={{ display: "flex", alignItems: "center", fontFamily: "Arimo", fontSize: 30, color: "#1c1917" }}>
            <div style={{ width: 52, height: 52, borderRadius: 14, background: "#a51c30", marginRight: 16 }} />
            Crimson Resume
          </div>
          <div style={{ display: "flex", flexDirection: "column", marginTop: 44, fontSize: 76, lineHeight: 1.05, color: "#1c1917" }}>
            <span>Your story,</span>
            <span style={{ color: "#a51c30", fontWeight: 700 }}>set in the Harvard style.</span>
          </div>
          <div style={{ marginTop: 32, fontSize: 32, color: "#57534e" }}>Free resume &amp; CV builder · PDF and Word</div>
        </div>
        <div
          style={{
            width: 340,
            display: "flex",
            flexDirection: "column",
            background: "#fff",
            border: "1px solid #e7e2dc",
            borderRadius: 10,
            padding: 32,
            boxShadow: "0 30px 60px -30px rgba(28,25,23,0.35)",
          }}
        >
          <div style={{ display: "flex", justifyContent: "center", fontSize: 26, fontWeight: 700, color: "#000" }}>Jordan A. Rivera</div>
          <div style={{ height: 2, background: "#000", marginTop: 8 }} />
          {["Education", "Experience", "Leadership", "Skills"].map((h) => (
            <div key={h} style={{ display: "flex", flexDirection: "column", marginTop: 18 }}>
              <div style={{ fontSize: 16, fontWeight: 700, color: "#000", borderBottom: "1px solid #000", paddingBottom: 2 }}>{h}</div>
              {line("100%")}
              {line("78%")}
            </div>
          ))}
        </div>
      </div>
    ),
    {
      ...size,
      fonts: [
        { name: "Garamond", data: serif, weight: 400, style: "normal" },
        { name: "Garamond", data: serifBold, weight: 700, style: "normal" },
        { name: "Arimo", data: sans, weight: 700, style: "normal" },
      ],
    },
  );
}
