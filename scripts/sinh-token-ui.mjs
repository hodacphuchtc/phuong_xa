#!/usr/bin/env node
/** sinh-token-ui.mjs — sinh UI/tokens.css từ config/thuong-hieu.json (nguồn duy nhất của màu/font). */
import { readFileSync, writeFileSync } from "node:fs";
const c = JSON.parse(readFileSync("config/thuong-hieu.json", "utf8"));
const v = (o) => Object.entries(o).map(([k, x]) => `  --${k.replace(/[A-Z]/g, (m) => "-" + m.toLowerCase())}: ${x};`).join("\n");
const css = `/* SINH TỰ ĐỘNG từ config/thuong-hieu.json — KHÔNG sửa tay. Chạy: node scripts/sinh-token-ui.mjs */
:root {
${v(c.mau)}
  --font: ${c.font.chinh};
  --co-chu: ${c.font.coChuNen}px;
  --goc-nho: ${c["bo-goc"].nho}px; --goc-vua: ${c["bo-goc"].vua}px; --goc-lon: ${c["bo-goc"].lon}px;
}
[data-chu-de="toi"] {
${v(c.mauToi)}
}
`;
writeFileSync("UI/tokens.css", css);
console.log("✅ UI/tokens.css");
