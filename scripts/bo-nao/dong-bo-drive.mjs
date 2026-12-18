#!/usr/bin/env node
/**
 * dong-bo-drive.mjs — LỊCH 4H SÁNG: nạp thư mục Google Drive (đã đồng bộ về máy) vào bộ não, rồi xóa tệp đã nạp.
 * Cấu hình: config/bo-nao.json → drive.duongDan (hoặc biến môi trường BO_NAO_DRIVE_DIR). Kết quả ghi vào bảng bn_dong_bo (trang Bộ não hiển thị).
 * Chạy tay: node scripts/bo-nao/dong-bo-drive.mjs
 */
import { join } from "node:path";
import { moDb, khoiTaoCore } from "../../modules/core/db.mjs";
import { SCHEMA } from "../../modules/bo-nao/ghi-nho.mjs";
import { dongBoDrive } from "../../modules/bo-nao/drive.mjs";

const GOC = process.cwd();
const db = moDb(join(GOC, "data", "app.db")); db.exec("PRAGMA busy_timeout = 15000");
khoiTaoCore(db); db.exec(SCHEMA);
try {
  const r = await dongBoDrive({ db, goc: GOC, nguon: "cron" });
  console.log(`${new Date().toLocaleString("vi-VN")} · Drive: ${r.da_cau_hinh ? `${r.so_tep} tệp — nạp ${r.da_nap}, trùng ${r.trung}, bỏ qua ${r.bo_qua}, lỗi ${r.loi}` : r.ghi_chu}`);
  for (const c of r.chi_tiet.filter((x) => x.kieu === "loi")) console.log(`  ✖ ${c.tep}: ${c.ly_do}`);
  process.exit(r.loi ? 1 : 0);
} catch (e) { console.error("✖", e.message); process.exit(1); }
