import { createHash } from "node:crypto";
import { lamSach, rutGon } from "./tom-tat.mjs";

// Quét nguồn CÔNG KHAI chính thống. Mọi thứ lấy về là DỮ LIỆU KHÔNG TIN CẬY: chỉ phân tích thành chữ, không thực thi,
// không nghe chỉ dẫn nằm trong nội dung. Kết quả vào hàng chờ duyệt, không tự lên giao diện.

// Chỉ https và tên miền nằm trong allowlist (đúng tên miền hoặc tên miền con).
export function mienHopLe(urlStr, mien) {
  let u; try { u = new URL(urlStr); } catch { return false; }
  if (u.protocol !== "https:" || u.username || u.password) return false;
  const h = u.hostname.toLowerCase();
  return mien.some((m) => h === m || h.endsWith("." + m));
}

export async function layVanBan(url, { mien, gioiHan, fetchFn = fetch }) {
  let cur = url;
  for (let i = 0; i <= gioiHan.toiDaChuyenHuong; i++) {
    if (!mienHopLe(cur, mien)) throw new Error("Địa chỉ nằm ngoài danh sách nguồn cho phép.");
    const ac = new AbortController(); const t = setTimeout(() => ac.abort(), gioiHan.timeoutMs);
    let res;
    try { res = await fetchFn(cur, { redirect: "manual", signal: ac.signal, headers: { "User-Agent": "TroLyDieuHanh-QuetTin/0.1", Accept: "application/rss+xml, application/atom+xml, application/xml, text/xml" } }); }
    finally { clearTimeout(t); }
    if (res.status >= 300 && res.status < 400) { const to = res.headers.get("location"); if (!to) throw new Error("Chuyển hướng không có đích."); cur = new URL(to, cur).href; continue; }
    if (!res.ok) throw new Error(`Nguồn trả mã ${res.status}.`);
    const loai = (res.headers.get("content-type") ?? "").toLowerCase();
    if (loai && !/(xml|text\/)/.test(loai)) throw new Error("Nguồn không trả về văn bản XML/HTML.");
    const buf = Buffer.from(await res.arrayBuffer());
    if (buf.length > gioiHan.toiDaByte) throw new Error("Phản hồi quá lớn.");
    return buf.toString("utf8");
  }
  throw new Error("Chuyển hướng quá nhiều lần.");
}

const the = (blk, ten) => { const m = new RegExp(`<${ten}(?:\\s[^>]*)?>([\\s\\S]*?)</${ten}>`, "i").exec(blk); return m ? m[1] : ""; };
export function ngayIso(s) {
  const d = new Date(String(s ?? "").trim()); if (Number.isNaN(d.getTime())) return null;
  const vn = new Date(d.getTime() + 7 * 3600e3); return vn.toISOString().slice(0, 10); // theo giờ Việt Nam
}
// RSS 2.0 (<item>) hoặc Atom (<entry>). Không dùng thư viện ngoài.
export function docRss(xml, toiDa = 30) {
  const out = [];
  for (const m of String(xml).matchAll(/<(item|entry)\b[\s\S]*?<\/\1>/gi)) {
    const blk = m[0];
    let link = lamSach(the(blk, "link"));
    if (!link) link = /<link[^>]*href=["']([^"']+)["']/i.exec(blk)?.[1] ?? "";
    out.push({ tieu_de: lamSach(the(blk, "title")), link: link.trim(), ngay: ngayIso(the(blk, "pubDate") || the(blk, "updated") || the(blk, "published") || the(blk, "dc:date")), mo_ta: the(blk, "description") || the(blk, "summary") || the(blk, "content") });
    if (out.length >= toiDa) break;
  }
  return out;
}

export const maBam = (nguonMa, link) => createHash("sha256").update(`${nguonMa}|${String(link).trim().replace(/#.*$/, "")}`).digest("hex").slice(0, 32);

// Mục thô → ứng viên hàng chờ. Trả null nếu không đủ điều kiện.
export function chuanHoaMuc(muc, nguon, cfgCs) {
  const tieu = lamSach(muc.tieu_de).slice(0, 300);
  if (!tieu || !muc.link || !mienHopLe(muc.link, nguon.mien)) return null;
  const tomTat = rutGon(muc.mo_ta || tieu, cfgCs.tomTatToiDa);
  const gop = `${tieu} ${tomTat}`.toLowerCase();
  return {
    ma_so_huu: nguon.ma_so_huu, pham_vi: nguon.pham_vi, tieu_de: tieu, tom_tat: tomTat, link_nguon: muc.link, ngay_ban_hanh: muc.ngay, nguon_ma: nguon.ma,
    ma_bam_nguon: maBam(nguon.ma, muc.link),
    canh_bao: cfgCs.dauHieuChiDan.some((k) => gop.includes(k.toLowerCase())) ? "nghi-chi-dan" : null,
  };
}

export async function quetNguon(nguon, { gioiHan, cfgCs, fetchFn }) {
  if (!nguon.bat) return { nguon: nguon.ma, bo_qua: "tat", muc: [] };
  if (!nguon.url) return { nguon: nguon.ma, bo_qua: "chua-co-url", muc: [] };
  try {
    const xml = await layVanBan(nguon.url, { mien: nguon.mien, gioiHan, fetchFn });
    const muc = docRss(xml, gioiHan.toiDaMucMoiNguon).map((m) => chuanHoaMuc(m, nguon, cfgCs)).filter(Boolean);
    return { nguon: nguon.ma, muc };
  } catch (e) { return { nguon: nguon.ma, loi: String(e.message).slice(0, 160), muc: [] }; }
}
