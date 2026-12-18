import { execFileSync } from "node:child_process";
import { mkdirSync, writeFileSync, unlinkSync, existsSync } from "node:fs";
import { join } from "node:path";

// Đọc chữ từ tệp (không dùng gói ngoài): txt/md/csv/json/html trực tiếp; docx/doc/rtf/odt bằng `textutil` (macOS); pdf bằng `pdftotext`.
// Trả { text, doc }: doc=false nghĩa là KHÔNG đọc được chữ (ảnh, bảng tính…) → chỉ lưu đính kèm để người đọc tay.
const THUAN = new Set(["txt", "md", "csv", "tsv", "json", "log"]);
const TEXTUTIL = new Set(["docx", "doc", "rtf", "odt", "html", "htm"]);
export const duoiTep = (ten) => String(ten).toLowerCase().split(".").pop();

export function docChuTuTep(ten, buf, thuMucTam) {
  const duoi = duoiTep(ten);
  if (THUAN.has(duoi)) return { text: buf.toString("utf8"), doc: true };
  if (!TEXTUTIL.has(duoi) && duoi !== "pdf") return { text: "", doc: false, ly_do: `Định dạng .${duoi} chưa đọc được chữ — đã lưu làm tệp đính kèm.` };
  mkdirSync(thuMucTam, { recursive: true });
  const tam = join(thuMucTam, `bn-${Date.now()}-${Math.random().toString(36).slice(2)}.${duoi}`);
  writeFileSync(tam, buf);
  try {
    const out = duoi === "pdf"
      ? execFileSync("pdftotext", ["-layout", "-enc", "UTF-8", tam, "-"], { maxBuffer: 64 << 20, timeout: 60000 })
      : execFileSync("textutil", ["-convert", "txt", "-encoding", "UTF-8", "-stdout", tam], { maxBuffer: 64 << 20, timeout: 60000 });
    const text = out.toString("utf8").replace(/\r/g, "").replace(/[ \t]+\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim();
    return text.length >= 20 ? { text, doc: true } : { text, doc: false, ly_do: "Tệp không có chữ đọc được (có thể là bản quét ảnh) — đã lưu làm tệp đính kèm." };
  } catch (e) {
    return { text: "", doc: false, ly_do: `Không đọc được nội dung (${String(e.message).split("\n")[0].slice(0, 80)}) — đã lưu làm tệp đính kèm.` };
  } finally { if (existsSync(tam)) unlinkSync(tam); }
}
