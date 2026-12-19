#!/usr/bin/env node
/**
 * ung-vien-tin.mjs — gom ỨNG VIÊN tin phản ánh/tiêu cực về phường từ nguồn MIỄN PHÍ, KHÔNG ĐĂNG NHẬP (không rủi ro khóa nick):
 *   • Google News RSS (bài báo mới nhất theo từ khóa)   • kênh Telegram CÔNG KHAI (bản xem trước t.me/s/<kênh>)
 *   node scripts/chinh-sach/ung-vien-tin.mjs            → in bảng ứng viên + ghi data/tin-ngay/ung-vien-YYYY-MM-DD.json
 * Ứng viên CHỈ là gợi ý (tiêu đề, nguồn, ngày). Lệnh /quet_tin_tieu_cuc đọc bài thật rồi mới nạp. Không đưa nội dung ra ngoài, chỉ gọi 2 máy chủ cố định.
 */
import { writeFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import { cfg, loaiTruTheoDonVi } from "../../modules/phan-anh/cau-hinh.mjs";
import { lamSach } from "../../modules/phan-anh/chuan-hoa.mjs";

const DV = process.argv.find((a) => a.startsWith("--don-vi="))?.slice(10) ?? "huong-tra";
const mf = cfg.nguonMienPhi, hom = new Date().toLocaleDateString("sv-SE");
const UA = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 Version/17.0 Safari/605.1.15";
const loaiTru = loaiTruTheoDonVi[DV] ?? [];
const quanTam = [...cfg.mucDo.cao, ...cfg.mucDo.trungBinh, ...mf.tuKhoaQuanTam].map((k) => new RegExp(`(?<![\\p{L}])${k.replace(/[.*+?^${}()|[\]\\]/g, "\\const quanTam = [...cfg.mucDo.cao, ...cfg.mucDo.trungBinh, ...mf.tuKhoaQuanTam];")}(?![\\p{L}])`, "iu"));
const nhacPhuong = /hương trà|an sơn|hòa hương|tam ngọc/i;
const lay = async (url) => { const r = await fetch(url, { headers: { "User-Agent": UA }, signal: AbortSignal.timeout(20000) }); if (!r.ok) throw new Error("HTTP " + r.status); return r.text(); };
const the = (blk, t) => (new RegExp(`<${t}(?:\\s[^>]*)?>([\\s\\S]*?)</${t}>`, "i").exec(blk) ?? [])[1] ?? "";
const dsUv = new Map(), bao = []; let huLoai = 0;
// Cảnh báo: "phường Hương Trà" còn là tên một phường của thành phố HUẾ — bài của báo/cổng Huế KHÔNG phải phường Hương Trà (Đà Nẵng) → loại.
const laHue = (ten, host, tieu) => /huengaynay|hue\.gov|thuathienhue|huế|thừa thiên/i.test(`${ten} ${host} ${tieu}`);
// Link Google News đã mã hóa → giải ra link bài thật (gọi 1 điểm công khai của Google, không đăng nhập).
async function giaiLink(link) {
  try {
    const id = /articles\/([^?]+)/.exec(link)?.[1]; if (!id) return null;
    const html = await lay(`https://news.google.com/articles/${id}?hl=vi&gl=VN&ceid=VN:vi`);
    const sg = /data-n-a-sg="([^"]+)"/.exec(html)?.[1], ts = /data-n-a-ts="([^"]+)"/.exec(html)?.[1]; if (!sg || !ts) return null;
    const inner = `["garturlreq",[["X","X",["X","X"],null,null,1,1,"US:en",null,1,null,null,null,null,null,0,1],"X","X",1,[1,1,1],1,1,null,0,0,null,0],"${id}",${ts},"${sg}"]`;
    const r = await fetch("https://news.google.com/_/DotsSplashUi/data/batchexecute", { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded;charset=UTF-8", "User-Agent": UA }, body: "f.req=" + encodeURIComponent(JSON.stringify([[["Fbv4je", inner, null, "generic"]]])), signal: AbortSignal.timeout(20000) });
    const t = (await r.text()).split("garturlres")[1] ?? ""; const u = /(https?:\/\/[^"\\]+)/.exec(t)?.[1];
    return u && /^https:\/\//.test(u) ? u : null;
  } catch { return null; }
}

if (mf.googleNews?.bat) for (const q of mf.googleNews.truyVan) {
  try {
    const xml = await lay(`https://news.google.com/rss/search?q=${encodeURIComponent(q + ` when:${mf.googleNews.ngay}d`)}&hl=vi&gl=VN&ceid=VN:vi`);
    let n = 0;
    for (const m of xml.matchAll(/<item>([\s\S]*?)<\/item>/g)) {
      const b = m[1], tieu = lamSach(the(b, "title")), nguonUrl = /<source[^>]*url="([^"]+)"/.exec(b)?.[1] ?? "", ten = lamSach(the(b, "source"));
      let host = ""; try { host = new URL(nguonUrl).hostname.toLowerCase(); } catch { /* không có */ }
      if (loaiTru.some((d) => host === d || host.endsWith("." + d))) continue; // cổng riêng của phường: bỏ
      if (laHue(ten, host, tieu)) { huLoai++; continue; }
      const ngay = new Date(the(b, "pubDate")); if (Number.isNaN(ngay.getTime())) continue;
      const k = tieu.toLowerCase().replace(/\s*-\s*[^-]*$/, "");
      if (dsUv.has(k)) continue;
      const t = tieu.toLowerCase();
      dsUv.set(k, { kenh: "bao", nguon: ten || host, ngay: new Date(ngay.getTime() + 7 * 3600e3).toISOString().slice(0, 10), tieu_de: tieu.replace(/\s+-\s+[^-]+$/, ""), nghi_tieu_cuc: quanTam.some((w) => w.test(t)), nhac_phuong: nhacPhuong.test(tieu), cach_lay: "google-news", _gn: the(b, "link") }); n++;
    }
    bao.push(`Google News «${q.slice(0, 40)}…»: ${n} bài mới`);
  } catch (e) { bao.push(`Google News «${q.slice(0, 30)}…»: lỗi ${e.message}`); }
}
if (mf.telegram?.bat) for (const kenh of mf.telegram.kenh ?? []) {
  if (!/^[A-Za-z0-9_]{4,32}$/.test(kenh)) { bao.push(`Telegram ${kenh}: tên kênh không hợp lệ`); continue; }
  try {
    const html = await lay(`https://t.me/s/${kenh}`); let n = 0;
    for (const m of html.matchAll(/data-post="([^"]+)"[\s\S]*?tgme_widget_message_text[^>]*>([\s\S]*?)<\/div>[\s\S]*?datetime="([^"]+)"/g)) {
      const van = lamSach(m[2]); if (!/hương trà|an sơn|hòa hương|tam ngọc/i.test(van)) continue;
      dsUv.set("tg:" + m[1], { kenh: "mang-xa-hoi", nguon: "Telegram @" + kenh, ngay: m[3].slice(0, 10), tieu_de: van.slice(0, 140), link: `https://t.me/${m[1]}`, nghi_tieu_cuc: quanTam.some((w) => w.test(van)), nhac_phuong: true, cach_lay: "telegram" }); n++;
    }
    bao.push(`Telegram @${kenh}: ${n} tin nhắc tới phường`);
  } catch (e) { bao.push(`Telegram @${kenh}: lỗi ${e.message}`); }
}
for (const u of dsUv.values()) if (u._gn) { if (u.nhac_phuong || u.nghi_tieu_cuc) { u.link = await giaiLink(u._gn); await new Promise((r) => setTimeout(r, 400)); } delete u._gn; }
bao.push(`Loại ${huLoai} bài của báo/cổng Huế (trùng tên "Hương Trà")`);
const ds = [...dsUv.values()].filter((u) => !u.link || !laHue(u.nguon, new URL(u.link).hostname, u.tieu_de)).sort((a, b) => Number(b.nhac_phuong && b.nghi_tieu_cuc) - Number(a.nhac_phuong && a.nghi_tieu_cuc) || Number(b.nhac_phuong) - Number(a.nhac_phuong) || Number(b.nghi_tieu_cuc) - Number(a.nghi_tieu_cuc) || b.ngay.localeCompare(a.ngay));
mkdirSync(join(process.cwd(), "data", "tin-ngay"), { recursive: true });
writeFileSync(join(process.cwd(), "data", "tin-ngay", `ung-vien-${hom}.json`), JSON.stringify({ don_vi: DV, ngay: hom, ung_vien: ds }, null, 1));
console.log(bao.join("\n")); console.log(`Ứng viên: ${ds.length} (nghi tiêu cực: ${ds.filter((x) => x.nghi_tieu_cuc).length}) → data/tin-ngay/ung-vien-${hom}.json`);
for (const u of ds.slice(0, 15)) console.log(`${u.link ? "🔗" : "  "}${u.nhac_phuong ? "📍" : "  "}${u.nghi_tieu_cuc ? "⚠" : " "} ${u.ngay} · ${u.nguon} · ${u.tieu_de.slice(0, 90)}`);
