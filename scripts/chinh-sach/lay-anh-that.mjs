#!/usr/bin/env node
/**
 * lay-anh-that.mjs — lấy ẢNH THẬT của bài gốc cho các tin đã duyệt chưa có ảnh thật (CEO 18/12/2026):
 * mở bài gốc → lấy ảnh đại diện (og:image) → tải về (chỉ tên miền cho phép, ≤ 8 MB) → CẮT 16:9 TỪ GIỮA (không méo)
 * → lưu OUTPUT/CHUNG/anh-chinh-sach (tin chung) hoặc OUTPUT/<mã>/anh (tin riêng) → ghi "Ảnh: <nguồn>" + link bài gốc.
 *   node scripts/chinh-sach/lay-anh-that.mjs          → chạy thử: chỉ in việc sẽ làm
 *   node scripts/chinh-sach/lay-anh-that.mjs --ghi    → tải + cắt + đăng ký vào data/app.db
 */
import { join } from "node:path";
import { mkdirSync, writeFileSync, rmSync } from "node:fs";
import { moDb, khoiTaoCore } from "../../modules/core/db.mjs";
import { xoaTatCa, goi } from "../../modules/core/dich-vu.mjs";
import * as chinhSach from "../../modules/chinh-sach/index.mjs";
import { nguonTin } from "../../modules/chinh-sach/cau-hinh.mjs";
import { mienHopLe } from "../../modules/chinh-sach/quet.mjs";
import { timAnhDaiDien, duoiTheoLoai, cat169, laAnhMacDinh } from "../../modules/chinh-sach/anh-that.mjs";

const ghi = process.argv.includes("--ghi");
const GOC = process.cwd(), MIEN = nguonTin.mienChoPhep, MIEN_ANH = [...MIEN, ...(nguonTin.mienAnhThem ?? [])], TOI_DA = 8 << 20;
xoaTatCa();
const db = moDb(join(GOC, "data", "app.db")); khoiTaoCore(db);
chinhSach.khoiTao({ db, route: () => {}, goc: GOC });
const UA = { "User-Agent": "Mozilla/5.0 (TroLyDieuHanh; lay-anh-bai-goc)" };

async function layTrang(url) {
  const r = await fetch(url, { redirect: "follow", signal: AbortSignal.timeout(20000), headers: UA });
  if (!r.ok || !mienHopLe(r.url, MIEN)) throw new Error(`trang: HTTP ${r.status}/miền`);
  return { html: (await r.text()).slice(0, 2_000_000), url: r.url };
}
async function layAnh(url) {
  if (!mienHopLe(url, MIEN_ANH)) throw new Error("ảnh ở tên miền ngoài danh sách cho phép");
  const r = await fetch(url, { redirect: "follow", signal: AbortSignal.timeout(30000), headers: UA });
  if (!r.ok || !mienHopLe(r.url, MIEN_ANH)) throw new Error(`ảnh: HTTP ${r.status}/miền`);
  const duoi = duoiTheoLoai(r.headers.get("content-type"));
  if (!duoi) throw new Error("không phải ảnh jpg/png/webp");
  const buf = Buffer.from(await r.arrayBuffer());
  if (buf.length > TOI_DA) throw new Error("ảnh quá lớn");
  return { buf, duoi };
}

const ds = db.prepare(`SELECT t.id, t.ma_so_huu, t.pham_vi, t.link_nguon, t.nguon_ten FROM cs_tin t
  WHERE t.trang_thai = 'da-duyet' AND t.link_nguon IS NOT NULL AND NOT EXISTS (SELECT 1 FROM cs_anh a WHERE a.tin_id = t.id AND a.loai = 'that') ORDER BY t.id DESC`).all();
if (!ds.length) { console.log("Mọi tin đã duyệt đều có ảnh thật (hoặc không có tin)."); process.exit(0); }
let ok = 0, khong = 0;
for (const t of ds) {
  try {
    const { html, url } = await layTrang(t.link_nguon);
    const anhUrl = timAnhDaiDien(html, url);
    if (!anhUrl) throw new Error("bài không có ảnh đại diện");
    if (laAnhMacDinh(anhUrl)) throw new Error("ảnh đại diện là ảnh mặc định của trang, không phải ảnh của bài");
    if (!ghi) { console.log(`#${t.id} sẽ lấy ${anhUrl}`); continue; }
    const { buf, duoi } = await layAnh(anhUrl);
    const rel = t.pham_vi === "lan-xuong" ? "OUTPUT/CHUNG/anh-chinh-sach" : `OUTPUT/${t.ma_so_huu}/anh`;
    mkdirSync(join(GOC, rel), { recursive: true }); mkdirSync(join(GOC, "data", "tmp"), { recursive: true });
    const tam = join(GOC, "data", "tmp", `anh-${t.id}${duoi}`), ra = join(GOC, rel, `tin-${t.id}-that.jpg`);
    writeFileSync(tam, buf);
    try { const kt = cat169(tam, ra); console.log(`✅ #${t.id} ${kt.rong}x${kt.cao} ← ${new URL(anhUrl).host}`); } finally { rmSync(tam, { force: true }); }
    goi("chinh-sach.ganAnhThat", t.id, { duongDan: `${rel}/tin-${t.id}-that.jpg`, ghiNguon: `Ảnh: ${t.nguon_ten ?? new URL(t.link_nguon).host}`, linkGoc: t.link_nguon });
    ok++;
  } catch (e) { khong++; console.log(`✖ #${t.id} bỏ qua: ${String(e.message).slice(0, 90)}`); }
}
console.log(ghi ? `Xong: ${ok} ảnh thật, ${khong} tin không lấy được.` : "(chạy thử — thêm --ghi để tải + cắt + đăng ký)");
