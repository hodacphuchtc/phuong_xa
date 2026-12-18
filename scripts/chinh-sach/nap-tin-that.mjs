#!/usr/bin/env node
/**
 * nap-tin-that.mjs — nạp tin THẬT (đã đọc và đối chiếu) từ tệp JSON vào HÀNG CHỜ DUYỆT, sau khi KIỂM LINK SỐNG từng bài.
 *   node scripts/chinh-sach/nap-tin-that.mjs [tệp.json]            → chạy thử: kiểm link, KHÔNG ghi CSDL
 *   node scripts/chinh-sach/nap-tin-that.mjs [tệp.json] --ghi      → ghi vào data/app.db: tối đa 5/5/10 tin mới nhất mỗi ngày; tin sạch tự hiện, tin còn lại vào hàng chờ
 * Link không mở được (không phải 2xx) thì bị bỏ qua và báo rõ. Không tự duyệt.
 */
import { join } from "node:path";
import { readFileSync } from "node:fs";
import { moDb, khoiTaoCore } from "../../modules/core/db.mjs";
import { xoaTatCa, goi } from "../../modules/core/dich-vu.mjs";
import * as chinhSach from "../../modules/chinh-sach/index.mjs";
import { nguonTin } from "../../modules/chinh-sach/cau-hinh.mjs";
import { maBam, mienHopLe } from "../../modules/chinh-sach/quet.mjs";

const tep = process.argv.slice(2).find((a) => !a.startsWith("--")) ?? join(process.cwd(), "scripts/chinh-sach/tin-that-2026-12-18.json");
const ghi = process.argv.includes("--ghi");
const bo = JSON.parse(readFileSync(tep, "utf8"));
const MIEN = nguonTin.mienChoPhep; // allowlist chung trong config/nguon-tin.json

async function songKhong(url) {
  if (!mienHopLe(url, MIEN)) return "tên miền ngoài danh sách cho phép";
  try {
    const r = await fetch(url, { redirect: "follow", signal: AbortSignal.timeout(20000), headers: { "User-Agent": "Mozilla/5.0 (kiem-link TroLyDieuHanh)" } });
    if (!mienHopLe(r.url, MIEN)) return "chuyển hướng ra ngoài danh sách";
    return r.ok ? null : `HTTP ${r.status}`;
  } catch (e) { return String(e.message).slice(0, 60); }
}

const muc = [], loi = [];
for (const t of bo.tin) {
  const l = await songKhong(t.link);
  if (l) { loi.push(`${t.link} — ${l}`); continue; }
  muc.push({ ma_so_huu: t.o, pham_vi: t.pv, tieu_de: t.tieu_de, tom_tat: t.tom_tat, chu_de: t.cd, so_hieu_vb: t.so_hieu ?? null, ngay_ban_hanh: t.ngay, ngay_hieu_luc: t.hieu_luc ?? null,
    link_nguon: t.link, nguon_ma: "kiem-chung-thu-cong", nguon_ten: bo.nguon[t.n], diem_chinh: t.diem, ma_bam_nguon: maBam("kiem-chung-thu-cong", t.link) });
}
console.log(`Link sống: ${muc.length}/${bo.tin.length}`);
for (const l of loi) console.log("  ✖ bỏ qua:", l);
if (!ghi) { console.log("(chạy thử — chưa ghi. Thêm --ghi để đưa vào hàng chờ duyệt.)"); process.exit(0); }
xoaTatCa();
const db = moDb(join(process.cwd(), "data", "app.db")); khoiTaoCore(db);
chinhSach.khoiTao({ db, route: () => {}, goc: process.cwd() });
// Hạn mức/ngày (5 cả nước · 5 thành phố · 10 phường) và tự duyệt tin sạch theo config/nguon-tin.json
console.log("Kết quả nạp:", JSON.stringify(goi("chinh-sach.napHangCho", muc, { hanMuc: true, tuDuyet: nguonTin.tuDuyet?.bat === true })));
