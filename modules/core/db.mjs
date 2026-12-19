import { DatabaseSync } from "node:sqlite";
import { mkdirSync } from "node:fs";
import { dirname } from "node:path";

// Mỗi module một vùng bảng riêng (tiền tố): core = dv_/nd_/nk_/cfg_, cong-viec = cv_, van-ban = vb_,
// chi-tieu = ct_, bao-cao = bc_, cuoc-hop = ch_. Module chỉ ghi bảng của mình (rule 1).
export function moDb(duongDan = ":memory:") {
  if (duongDan !== ":memory:") mkdirSync(dirname(duongDan), { recursive: true });
  const db = new DatabaseSync(duongDan);
  db.exec("PRAGMA foreign_keys = ON; PRAGMA journal_mode = WAL;");
  return db;
}

export const SCHEMA_CORE = `
CREATE TABLE IF NOT EXISTS dv_don_vi (ma TEXT PRIMARY KEY, ten TEXT NOT NULL, tao_ngay TEXT,
  cap TEXT NOT NULL DEFAULT 'phuong-xa', ma_cha TEXT REFERENCES dv_don_vi(ma));
CREATE TABLE IF NOT EXISTS dv_phong (id INTEGER PRIMARY KEY AUTOINCREMENT, ma_don_vi TEXT NOT NULL REFERENCES dv_don_vi(ma),
  ten TEXT NOT NULL, ten_ngan TEXT NOT NULL DEFAULT '[]');
CREATE TABLE IF NOT EXISTS nd_nguoi_dung (id INTEGER PRIMARY KEY AUTOINCREMENT, ma_don_vi TEXT NOT NULL REFERENCES dv_don_vi(ma),
  ten TEXT NOT NULL, vai_tro TEXT NOT NULL, phong_id INTEGER REFERENCES dv_phong(id), telegram_id TEXT,
  uy_quyen_den TEXT, hoat_dong INTEGER NOT NULL DEFAULT 1);
CREATE TABLE IF NOT EXISTS nk_nhat_ky (id INTEGER PRIMARY KEY AUTOINCREMENT, ts TEXT NOT NULL, ma_don_vi TEXT, nguoi_id INTEGER,
  loai TEXT NOT NULL, doi_tuong TEXT);
CREATE TABLE IF NOT EXISTS cfg_cai_dat (khoa TEXT PRIMARY KEY, gia_tri TEXT);
`;

export function khoiTaoCore(db) {
  db.exec(SCHEMA_CORE);
  // Di trú nhẹ: thêm cột đăng nhập thật (tên đăng nhập + mật khẩu băm) nếu CSDL cũ chưa có.
  const cot = db.prepare("PRAGMA table_info(nd_nguoi_dung)").all().map((c) => c.name);
  if (!cot.includes("ten_dang_nhap")) db.exec("ALTER TABLE nd_nguoi_dung ADD COLUMN ten_dang_nhap TEXT");
  if (!cot.includes("mat_khau_bam")) db.exec("ALTER TABLE nd_nguoi_dung ADD COLUMN mat_khau_bam TEXT");
  // Email + mật khẩu tạm (quên mật khẩu / kích hoạt). Mọi người dùng PHẢI có email (tạo qua script/API đều bắt buộc). Rollback: DROP COLUMN từng cột.
  for (const [c, kieu] of [["email", "TEXT"], ["phai_doi_mk", "INTEGER NOT NULL DEFAULT 0"], ["mk_tam_bam", "TEXT"], ["mk_tam_het_han", "TEXT"]]) if (!cot.includes(c)) db.exec(`ALTER TABLE nd_nguoi_dung ADD COLUMN ${c} ${kieu}`);
  // Cây phạm vi (ADR-004): cap + ma_cha. Rollback: ALTER TABLE dv_don_vi DROP COLUMN ma_cha; ... DROP COLUMN cap;
  const cotDv = db.prepare("PRAGMA table_info(dv_don_vi)").all().map((c) => c.name);
  if (!cotDv.includes("cap")) db.exec("ALTER TABLE dv_don_vi ADD COLUMN cap TEXT NOT NULL DEFAULT 'phuong-xa'");
  if (!cotDv.includes("ma_cha")) db.exec("ALTER TABLE dv_don_vi ADD COLUMN ma_cha TEXT REFERENCES dv_don_vi(ma)");
  db.exec("CREATE UNIQUE INDEX IF NOT EXISTS nd_ten_dn ON nd_nguoi_dung(ten_dang_nhap) WHERE ten_dang_nhap IS NOT NULL");
  db.exec("CREATE UNIQUE INDEX IF NOT EXISTS nd_email ON nd_nguoi_dung(lower(email)) WHERE email IS NOT NULL");
}
