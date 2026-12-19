import { execFileSync } from "node:child_process";
import { mkdirSync, writeFileSync, unlinkSync, existsSync } from "node:fs";
import { join } from "node:path";
import { docCsv, docXlsx } from "./doc-bang.mjs";

// Đọc chữ từ tệp (không dùng gói ngoài). Dùng chung cho Bộ não và Giao việc theo file.
//  txt/md/json/log trực tiếp · docx/doc/rtf/odt/html bằng `textutil` (macOS) · pdf bằng `pdftotext` · xlsx/csv → bảng (kèm `bang`) · pptx bằng `unzip`.
// Trả { text, doc, bang?, anh?, quet?, ly_do? }: doc=false nghĩa là KHÔNG đọc được chữ → chỉ lưu đính kèm (anh=ảnh, quet=PDF quét: cần AI nhìn ảnh).
const THUAN = new Set(["txt", "md", "tsv", "json", "log"]);
const TEXTUTIL = new Set(["docx", "doc", "rtf", "odt", "html", "htm"]);
export const DUOI_ANH = new Set(["jpg", "jpeg", "png", "webp", "gif", "heic"]);
export const duoiTep = (ten) => String(ten).toLowerCase().split(".").pop();
const gx = (s) => s.replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&apos;/g, "'");
const cotSo = (col) => [...col].reduce((s, ch) => s * 26 + ch.charCodeAt(0) - 64, 0) - 1;
// {ref,v}[][] → chuỗi[][] theo đúng cột (ô trống = "")
export const bangTuO = (hang) => hang.map((cells) => { const m = []; for (const c of cells) m[cotSo(c.ref.replace(/\d+/g, ""))] = c.v; return Array.from(m, (v) => v ?? ""); });

export function docChuTuTep(ten, buf, thuMucTam) {
  const duoi = duoiTep(ten);
  if (THUAN.has(duoi)) return { text: buf.toString("utf8"), doc: true };
  if (DUOI_ANH.has(duoi)) return { text: "", doc: false, anh: true, ly_do: "Tệp ảnh — chưa đọc được chữ (cần AI đọc ảnh hoặc gõ lại) — đã lưu làm tệp đính kèm." };
  if (duoi === "csv") { const bang = bangTuO(docCsv(buf.toString("utf8"))); return { text: bang.map((r) => r.join(" | ")).join("\n"), doc: bang.length > 0, bang }; }
  if (!TEXTUTIL.has(duoi) && !["pdf", "xlsx", "pptx"].includes(duoi)) return { text: "", doc: false, ly_do: `Định dạng .${duoi} chưa đọc được chữ — đã lưu làm tệp đính kèm.` };
  mkdirSync(thuMucTam, { recursive: true });
  const tam = join(thuMucTam, `bn-${Date.now()}-${Math.random().toString(36).slice(2)}.${duoi}`);
  writeFileSync(tam, buf);
  try {
    if (duoi === "xlsx") {
      const bang = bangTuO(docXlsx(buf, thuMucTam));
      return { text: bang.map((r) => r.join(" | ")).join("\n"), doc: bang.length > 0, bang, ...(bang.length ? {} : { ly_do: "Bảng tính không có dữ liệu ở trang đầu." }) };
    }
    if (duoi === "pptx") {
      const ds = execFileSync("unzip", ["-Z1", tam], { maxBuffer: 8 << 20, timeout: 30000 }).toString().split("\n").filter((f) => /^ppt\/slides\/slide\d+\.xml$/.test(f)).sort((a, b) => +a.match(/\d+/)[0] - +b.match(/\d+/)[0]);
      const text = ds.map((f, i) => { const x = execFileSync("unzip", ["-p", tam, f], { maxBuffer: 32 << 20, timeout: 30000 }).toString("utf8");
        return `Trang trình chiếu ${i + 1}:\n${gx(x.replace(/<\/a:p>/g, "\n").replace(/<[^>]+>/g, "")).replace(/\n{2,}/g, "\n").trim()}`; }).join("\n\n");
      return text.length >= 20 ? { text, doc: true } : { text, doc: false, ly_do: "Bản trình chiếu không có chữ đọc được." };
    }
    const out = duoi === "pdf"
      ? execFileSync("pdftotext", ["-layout", "-enc", "UTF-8", tam, "-"], { maxBuffer: 64 << 20, timeout: 60000 })
      : execFileSync("textutil", ["-convert", "txt", "-encoding", "UTF-8", "-stdout", tam], { maxBuffer: 64 << 20, timeout: 60000 });
    const text = out.toString("utf8").replace(/\r/g, "").replace(/[ \t]+\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim();
    return text.length >= 20 ? { text, doc: true } : { text, doc: false, ...(duoi === "pdf" ? { quet: true } : {}), ly_do: "Tệp không có chữ đọc được (có thể là bản quét ảnh) — đã lưu làm tệp đính kèm." };
  } catch (e) {
    return { text: "", doc: false, ly_do: `Không đọc được nội dung (${String(e.message).split("\n")[0].slice(0, 80)}) — đã lưu làm tệp đính kèm.` };
  } finally { if (existsSync(tam)) unlinkSync(tam); }
}
