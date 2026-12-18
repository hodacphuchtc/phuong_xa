#!/usr/bin/env node
/**
 * don-tin-cu.mjs — XÓA tin cũ hơn giuTinNgay (config/chinh-sach.json, mặc định 30 ngày) kể cả ảnh; và/hoặc xóa tin theo tên miền nguồn.
 *   node scripts/chinh-sach/don-tin-cu.mjs                         → chạy thử: liệt kê cái SẼ xóa
 *   node scripts/chinh-sach/don-tin-cu.mjs --ghi                   → xóa tin cũ (+ ảnh) trong data/app.db
 *   node scripts/chinh-sach/don-tin-cu.mjs --ghi --go-mien a.vn    → thêm: xóa mọi tin có link thuộc a.vn (lặp được)
 * Lịch quét hằng ngày (chay-quet-ngay.sh) gọi lệnh này với --ghi sau mỗi lần cập nhật.
 */
import { join } from "node:path";
import { moDb, khoiTaoCore } from "../../modules/core/db.mjs";
import { xoaTatCa, goi } from "../../modules/core/dich-vu.mjs";
import { homNay, congNgay } from "../../modules/core/gio.mjs";
import * as chinhSach from "../../modules/chinh-sach/index.mjs";
import { cfg } from "../../modules/chinh-sach/cau-hinh.mjs";

const a = process.argv.slice(2), ghi = a.includes("--ghi");
const miens = a.flatMap((x, i) => (x === "--go-mien" ? [a[i + 1]] : []));
xoaTatCa();
const db = moDb(join(process.cwd(), "data", "app.db")); db.exec("PRAGMA busy_timeout = 8000"); khoiTaoCore(db);
chinhSach.khoiTao({ db, route: () => {}, goc: process.cwd() });
const han = congNgay(homNay(), -cfg.giuTinNgay);
const cu = db.prepare("SELECT id, tieu_de, COALESCE(ngay_ban_hanh, ngay_nap) AS ngay FROM cs_tin WHERE COALESCE(ngay_ban_hanh, ngay_nap) < ? ORDER BY ngay").all(han);
console.log(`Tin cũ hơn ${cfg.giuTinNgay} ngày (trước ${han}): ${cu.length}`);
if (!ghi) { for (const t of cu) console.log(`  #${t.id} ${t.ngay} ${t.tieu_de.slice(0, 70)}`); for (const m of miens) console.log(`(sẽ xóa thêm tin thuộc ${m})`); console.log("(chạy thử — thêm --ghi để xóa)"); process.exit(0); }
for (const m of miens) console.log(`Xóa theo nguồn ${m}:`, JSON.stringify(goi("chinh-sach.goNguon", m)));
console.log("Xóa tin cũ:", JSON.stringify(goi("chinh-sach.donTinCu")));
