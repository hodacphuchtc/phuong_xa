import { isIP } from "node:net";
import { lookup } from "node:dns/promises";
import { execFileSync } from "node:child_process";
import { mkdirSync, writeFileSync, unlinkSync, existsSync } from "node:fs";
import { join } from "node:path";

// Đọc LINK do Chủ tịch dán vào (CEO 18/12/2026: mọi link https công khai, CÓ RÀO AN TOÀN).
// Rào: chỉ https cổng 443, không địa chỉ nội bộ/loopback/link-local/CGNAT/riêng (kể cả sau chuyển hướng và sau khi phân giải DNS),
// không đăng nhập hộ ai, giới hạn dung lượng + thời gian; nội dung trả về là DỮ LIỆU KHÔNG TIN CẬY (chỉ để làm ghi chú).
export function laDiaChiRieng(ip) {
  const v = isIP(ip);
  if (v === 4) {
    const [a, b, c] = ip.split(".").map(Number);
    return a === 0 || a === 10 || a === 127 || (a === 100 && b >= 64 && b <= 127) || (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31)
      || (a === 192 && b === 0 && c === 0) || (a === 192 && b === 168) || (a === 198 && (b === 18 || b === 19)) || a >= 224;
  }
  if (v === 6) {
    const x = ip.toLowerCase();
    if (x === "::" || x === "::1") return true;
    const m = /^::ffff:(\d+\.\d+\.\d+\.\d+)$/.exec(x); if (m) return laDiaChiRieng(m[1]);
    return /^f[cd]/.test(x) || /^fe[89ab]/.test(x) || x.startsWith("ff");
  }
  return true; // không nhận ra → coi là không an toàn
}

export async function kiemTraDiaChi(urlStr, { lookupFn = lookup } = {}) {
  let u; try { u = new URL(urlStr); } catch { throw new Error("Đường link không hợp lệ."); }
  if (u.protocol !== "https:") throw new Error("Chỉ đọc link https.");
  if (u.username || u.password) throw new Error("Link có chứa tài khoản/mật khẩu — không đọc.");
  if (u.port && u.port !== "443") throw new Error("Chỉ đọc link cổng 443.");
  const host = u.hostname.replace(/^\[|\]$/g, "");
  if (/^(localhost|.*\.local|.*\.internal|.*\.localhost)$/i.test(host)) throw new Error("Không đọc địa chỉ nội bộ.");
  const ips = isIP(host) ? [host] : (await lookupFn(host, { all: true })).map((r) => r.address);
  if (!ips.length || ips.some(laDiaChiRieng)) throw new Error("Địa chỉ này thuộc mạng nội bộ — không đọc.");
  return u;
}

const THUC_THE = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " };
const giaiMa = (s) => s.replace(/&(#x?[0-9a-f]+|[a-z]+);/gi, (m, k) => {
  if (k[0] === "#") { const c = k[1].toLowerCase() === "x" ? parseInt(k.slice(2), 16) : parseInt(k.slice(1), 10); return c > 31 && c < 0x10ffff ? String.fromCodePoint(c) : " "; }
  return THUC_THE[k.toLowerCase()] ?? " ";
});
const meta = (html, ten) => { const m = new RegExp(`<meta\\s+[^>]*?(?:property|name)\\s*=\\s*["']${ten}["'][^>]*>`, "i").exec(html); return m ? giaiMa(/content\s*=\s*["']([^"']*)["']/i.exec(m[0])?.[1] ?? "").trim() : ""; };

// HTML → chữ đọc được: bỏ script/style/menu/chân trang; ưu tiên <article>/<main>.
export function htmlThanhChu(html) {
  const tieuDe = (meta(html, "og:title") || giaiMa(/<title[^>]*>([\s\S]*?)<\/title>/i.exec(html)?.[1] ?? "")).replace(/\s+/g, " ").trim();
  const ngay = (meta(html, "article:published_time") || /<time[^>]*datetime\s*=\s*["']([^"']+)["']/i.exec(html)?.[1] || "").slice(0, 10);
  let thanBai = /<article[\s\S]*?<\/article>/i.exec(html)?.[0] ?? /<main[\s\S]*?<\/main>/i.exec(html)?.[0] ?? /<body[\s\S]*?<\/body>/i.exec(html)?.[0] ?? html;
  thanBai = thanBai.replace(/<(script|style|noscript|svg|nav|header|footer|aside|form|iframe)[\s\S]*?<\/\1>/gi, " ")
    .replace(/<!--[\s\S]*?-->/g, " ").replace(/<(br|\/p|\/div|\/li|\/h[1-6]|\/tr|\/section)[^>]*>/gi, "\n").replace(/<[^>]*>/g, " ");
  const text = giaiMa(thanBai).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, " ").replace(/[ \t\u00a0]+/g, " ").replace(/ *\n */g, "\n").replace(/\n{3,}/g, "\n\n").trim();
  return { tieuDe, ngay: /^\d{4}-\d{2}-\d{2}$/.test(ngay) ? ngay : null, text };
}

export async function docLink(urlStr, { fetchFn = fetch, lookupFn = lookup, toiDaByte = 3 << 20, thuMucTam = "/tmp" } = {}) {
  let cur = urlStr;
  for (let i = 0; i < 5; i++) {
    const u = await kiemTraDiaChi(cur, { lookupFn });
    const res = await fetchFn(u.href, { redirect: "manual", signal: AbortSignal.timeout(20000), headers: { "User-Agent": "Mozilla/5.0 (TroLyDieuHanh; doc-link)", Accept: "text/html,application/pdf,text/plain" } });
    if (res.status >= 300 && res.status < 400) { const to = res.headers.get("location"); if (!to) throw new Error("Chuyển hướng không có đích."); cur = new URL(to, u).href; continue; }
    if (!res.ok) throw new Error(`Trang trả mã ${res.status} — có thể cần đăng nhập hoặc đã bị xóa.`);
    const loai = (res.headers.get("content-type") ?? "").toLowerCase();
    const chunks = []; let n = 0;
    for await (const c of res.body) { n += c.length; if (n > toiDaByte) throw new Error("Trang quá lớn."); chunks.push(c); }
    const buf = Buffer.concat(chunks);
    if (loai.includes("pdf")) {
      mkdirSync(thuMucTam, { recursive: true });
      const tam = join(thuMucTam, `lk-${Date.now()}.pdf`); writeFileSync(tam, buf);
      try { return { urlCuoi: u.href, tieuDe: "", ngay: null, text: execFileSync("pdftotext", ["-layout", "-enc", "UTF-8", tam, "-"], { maxBuffer: 64 << 20, timeout: 60000 }).toString("utf8").trim(), loai: "pdf" }; }
      finally { if (existsSync(tam)) unlinkSync(tam); }
    }
    if (loai && !/(html|text\/plain|xml)/.test(loai)) throw new Error("Link không phải trang chữ/PDF.");
    const s = buf.toString("utf8");
    const r = loai.includes("plain") ? { tieuDe: "", ngay: null, text: s.trim() } : htmlThanhChu(s);
    return { urlCuoi: u.href, ...r, loai: "html" };
  }
  throw new Error("Chuyển hướng quá nhiều lần.");
}
