import { execFileSync } from "node:child_process";
import { mkdirSync, writeFileSync, unlinkSync, existsSync } from "node:fs";

const ten = (i) => { let s = ""; i++; while (i > 0) { const r = (i - 1) % 26; s = String.fromCharCode(65 + r) + s; i = Math.floor((i - 1) / 26); } return s; };
const gx = (s) => s.replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&apos;/g, "'");

// Số kiểu Việt Nam: "1.234,5" · "1234,5" · "12,5" · "1.234" (nghìn) · "12.5" (thập phân kiểu quốc tế).
export function soVN(raw) {
  if (raw == null) return NaN;
  let s = String(raw).trim().replace(/\s|%/g, "");
  if (!s || !/^[-+]?[\d.,]+$/.test(s)) return NaN;
  if (s.includes(".") && s.includes(",")) s = s.replace(/\./g, "").replace(",", ".");
  else if (s.includes(",")) s = s.replace(",", ".");
  else if (/^[-+]?\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, "");
  return Number(s);
}

// Trả [{ref:'B3', gia_tri:'…'}][] theo hàng — dùng cho ghi nguồn "tệp, ô".
export function docCsv(text) {
  const dong = text.replace(/\r/g, "").split("\n").filter((l) => l.trim());
  const delim = [";", "\t", ","].find((d) => dong[0]?.includes(d)) ?? ",";
  return dong.map((l, r) => l.split(delim).map((c, i) => ({ ref: `${ten(i)}${r + 1}`, v: c.trim().replace(/^"|"$/g, "") })));
}
export function docXlsx(buf, thuMucTam) {
  mkdirSync(thuMucTam, { recursive: true });
  const tam = `${thuMucTam}/bc-${Date.now()}-${Math.random().toString(36).slice(2)}.xlsx`;
  writeFileSync(tam, buf);
  try {
    const doc = (f) => { try { return execFileSync("unzip", ["-p", tam, f], { maxBuffer: 64 << 20 }).toString("utf8"); } catch { return ""; } };
    const chuoi = [...doc("xl/sharedStrings.xml").matchAll(/<si>([\s\S]*?)<\/si>/g)].map((m) => gx([...m[1].matchAll(/<t[^>]*>([\s\S]*?)<\/t>/g)].map((x) => x[1]).join("")));
    const sheet = doc("xl/worksheets/sheet1.xml");
    const rows = [];
    for (const r of sheet.matchAll(/<row[^>]*>([\s\S]*?)<\/row>/g)) {
      const cells = [];
      for (const c of r[1].matchAll(/<c ([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) {
        const ref = /r="([A-Z]+\d+)"/.exec(c[1])?.[1]; const t = /t="(\w+)"/.exec(c[1])?.[1];
        const val = /<v>([\s\S]*?)<\/v>/.exec(c[2] ?? "")?.[1];
        let v = "";
        if (t === "s") v = chuoi[+val] ?? ""; else if (t === "inlineStr") v = gx(/<t[^>]*>([\s\S]*?)<\/t>/.exec(c[2] ?? "")?.[1] ?? ""); else v = gx(val ?? "");
        if (ref) cells.push({ ref, v });
      }
      if (cells.length) rows.push(cells);
    }
    return rows;
  } finally { if (existsSync(tam)) unlinkSync(tam); }
}
