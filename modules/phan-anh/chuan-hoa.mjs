import { createHash } from "node:crypto";
// Làm sạch văn bản từ nguồn ngoài (KHÔNG TIN CẬY): bỏ thẻ/thực thể, rút gọn. Hàm thuần.
export function lamSach(s) {
  return String(s ?? "")
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/<(script|style)[\s\S]*?<\/\1>/gi, " ").replace(/<[^>]*>/g, " ")
    .replace(/&(amp|lt|gt|quot|apos|nbsp);/gi, (m, k) => ({ amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " })[k.toLowerCase()])
    .replace(/<(script|style)[\s\S]*?<\/\1>/gi, " ").replace(/<[^>]*>/g, " ")
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, " ").replace(/\s+/g, " ").trim().normalize("NFC");
}
export function rutGon(text, toiDa) {
  const t = lamSach(text);
  if (t.length <= toiDa) return t;
  const cau = t.slice(0, toiDa).match(/^[\s\S]*[.!?](?=\s|$)/);
  if (cau && cau[0].length >= toiDa * 0.5) return cau[0].trim();
  return t.slice(0, toiDa - 1).replace(/\s+\S*$/, "").trim() + "…";
}
export const chuanKhoa = (s) => lamSach(s).toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
export const maBam = (link) => createHash("sha256").update(String(link).trim().replace(/#.*$/, "")).digest("hex").slice(0, 32);
export function tenMien(link) { try { const u = new URL(link); return u.protocol === "https:" && !u.username && !u.password ? u.hostname.toLowerCase() : null; } catch { return null; } }
// Mức độ do CODE tính theo từ khóa trong config (không để AI chấm): cao > trung-binh > thap
export function mucDo(van, tuKhoa) {
  const t = String(van).toLowerCase();
  if (tuKhoa.cao.some((k) => t.includes(k))) return "cao";
  if (tuKhoa.trungBinh.some((k) => t.includes(k))) return "trung-binh";
  return "thap";
}
