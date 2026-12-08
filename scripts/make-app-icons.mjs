// Generates the installable-app icons in public/icons. Run: node scripts/make-app-icons.mjs
import { ImageResponse } from "next/dist/compiled/@vercel/og/index.node.js";
import { writeFile } from "node:fs/promises";
import React from "react";
const h = React.createElement;
const doc = (s, color) => h("svg", { width: s, height: s, viewBox: "0 0 24 24", fill: "none", stroke: color, strokeWidth: 2.1, strokeLinecap: "round", strokeLinejoin: "round" },
  h("path", { d: "M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z" }), h("path", { d: "M14 2v4a2 2 0 0 0 2 2h4" }),
  h("path", { d: "M10 9H8" }), h("path", { d: "M16 13H8" }), h("path", { d: "M16 17H8" }));
async function make(size, maskable, out) {
  // "any": rounded tile on transparent; maskable: full-bleed crimson with the mark in the 60% safe zone
  const el = h("div", { style: { width: size, height: size, display: "flex", alignItems: "center", justifyContent: "center", background: maskable ? "#a51c30" : "transparent" } },
    h("div", { style: { width: size, height: size, borderRadius: maskable ? 0 : size * 0.234, background: "#a51c30", display: "flex", alignItems: "center", justifyContent: "center" } },
      doc(Math.round(size * (maskable ? 0.46 : 0.59)), "#ffffff")));
  const res = new ImageResponse(el, { width: size, height: size });
  await writeFile(out, Buffer.from(await res.arrayBuffer()));
  console.log(out);
}
await make(192, false, "public/icons/icon-192.png");
await make(512, false, "public/icons/icon-512.png");
await make(512, true, "public/icons/maskable-512.png");
