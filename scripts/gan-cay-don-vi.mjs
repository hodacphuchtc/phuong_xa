#!/usr/bin/env node
/**
 * gan-cay-don-vi.mjs — gán CÂY PHẠM VI cho đơn vị trong CSDL THẬT (ADR-004): <phường> → <thành phố> → <cả nước>.
 *   node scripts/gan-cay-don-vi.mjs                       → chạy thử: in việc SẼ làm, không ghi
 *   node scripts/gan-cay-don-vi.mjs --ghi                 → SAO LƯU data/app.db (VACUUM INTO) rồi ghi
 * Mặc định: huong-tra → da-nang ("Thành phố Đà Nẵng") → vn ("Cả nước (Việt Nam)"). Đổi bằng --phuong --thanh-pho --ten-thanh-pho.
 * Chỉ thêm 2 nút cây + gán cha/cấp; KHÔNG đụng người dùng, mật khẩu hay nội dung nào khác. Idempotent.
 */
import { join } from "node:path";
import { mkdirSync, existsSync } from "node:fs";
import { moDb, khoiTaoCore } from "../modules/core/db.mjs";

const arg = (k, mac) => { const i = process.argv.indexOf(k); return i >= 0 ? process.argv[i + 1] : mac; };
const phuong = arg("--phuong", "huong-tra"), tp = arg("--thanh-pho", "da-nang"), tenTp = arg("--ten-thanh-pho", "Thành phố Đà Nẵng"), qg = "vn", tenQg = "Cả nước (Việt Nam)";
const ghi = process.argv.includes("--ghi");
const duong = join(process.cwd(), "data", "app.db");
if (!existsSync(duong)) { console.error("❌ Không thấy data/app.db"); process.exit(1); }
const db = moDb(duong);
db.exec("PRAGMA busy_timeout = 8000");
if (ghi) khoiTaoCore(db);
const cot = db.prepare("PRAGMA table_info(dv_don_vi)").all().map((c) => c.name);
if (!cot.includes("cap")) { console.log("CSDL chưa có cột cap/ma_cha — chạy với --ghi để thêm (không mất dữ liệu)."); if (!ghi) process.exit(0); }
const ph = db.prepare("SELECT ma, ten FROM dv_don_vi WHERE ma = ?").get(phuong);
if (!ph) { console.error(`❌ Không có đơn vị "${phuong}" trong CSDL.`); process.exit(1); }
console.log(`Sẽ: tạo nút "${qg}" (quoc-gia) và "${tp}" (tinh-tp, cha ${qg}); gán "${phuong}" (phuong-xa) cha "${tp}"; đặt cấp "he-thong" cho nút he-thong.`);
if (!ghi) { console.log("(chạy thử — chưa ghi. Thêm --ghi: sao lưu rồi ghi.)"); process.exit(0); }
const sl = join(process.cwd(), "data", "sao-luu"); mkdirSync(sl, { recursive: true });
const tep = join(sl, `app-truoc-gan-cay-${new Date().toISOString().replace(/[:.]/g, "-")}.db`);
db.exec(`VACUUM INTO '${tep.replaceAll("'", "''")}'`);
console.log("Đã sao lưu:", tep.slice(process.cwd().length + 1));
db.exec("BEGIN");
try {
  const ngay = new Date().toISOString().slice(0, 10);
  const them = db.prepare("INSERT INTO dv_don_vi (ma, ten, tao_ngay, cap, ma_cha) VALUES (?,?,?,?,?) ON CONFLICT(ma) DO UPDATE SET cap = excluded.cap, ma_cha = excluded.ma_cha");
  them.run(qg, tenQg, ngay, "quoc-gia", null);
  them.run(tp, tenTp, ngay, "tinh-tp", qg);
  db.prepare("UPDATE dv_don_vi SET cap = 'phuong-xa', ma_cha = ? WHERE ma = ?").run(tp, phuong);
  db.prepare("UPDATE dv_don_vi SET cap = 'he-thong', ma_cha = NULL WHERE ma = 'he-thong'").run();
  db.exec("COMMIT");
} catch (e) { db.exec("ROLLBACK"); console.error("❌ Lỗi, đã hoàn tác:", e.message); process.exit(1); }
for (const r of db.prepare("SELECT ma, cap, ma_cha FROM dv_don_vi ORDER BY ma").all()) console.log(`  ${r.ma} · ${r.cap} · cha=${r.ma_cha ?? "—"}`);
