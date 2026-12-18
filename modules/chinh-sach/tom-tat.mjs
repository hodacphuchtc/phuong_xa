// Làm sạch văn bản từ nguồn ngoài (KHÔNG TIN CẬY) và rút gọn — hàm thuần, không gọi AI.
const THUC_THE = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " };
export function lamSach(s) {
  return String(s ?? "")
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/<(script|style)[\s\S]*?<\/\1>/gi, " ")
    .replace(/<[^>]*>/g, " ")
    .replace(/&(#x?[0-9a-f]+|[a-z]+);/gi, (m, k) => {
      if (k[0] === "#") { const c = k[1].toLowerCase() === "x" ? parseInt(k.slice(2), 16) : parseInt(k.slice(1), 10); return c > 31 && c < 0x10ffff ? String.fromCodePoint(c) : " "; }
      return THUC_THE[k.toLowerCase()] ?? " ";
    })
    .replace(/<(script|style)[\s\S]*?<\/\1>/gi, " ") // thẻ lộ ra sau khi giải mã thực thể (&lt;script&gt;)
    .replace(/<[^>]*>/g, " ")
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, " ")
    .replace(/\s+/g, " ").trim().normalize("NFC");
}
// Cắt ở ranh giới câu/từ, tối đa `toiDa` ký tự.
export function rutGon(text, toiDa) {
  const t = lamSach(text);
  if (t.length <= toiDa) return t;
  const cau = t.slice(0, toiDa).match(/^[\s\S]*[.!?](?=\s|$)/);
  if (cau && cau[0].length >= toiDa * 0.5) return cau[0].trim();
  return t.slice(0, toiDa - 1).replace(/\s+\S*$/, "").trim() + "…";
}
