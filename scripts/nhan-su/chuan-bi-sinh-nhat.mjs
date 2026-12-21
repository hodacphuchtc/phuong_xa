#!/usr/bin/env node
/**
 * chuan-bi-sinh-nhat.mjs — LỊCH 4H SÁNG: đọc hồ sơ nhân sự từng đơn vị, lập danh sách sinh nhật HÔM NAY,
 * soạn sẵn 3 tin chúc Zalo/người (kiểm độ dài), thống kê nhân sự. Chỉ ghi nhật ký ĐẾM (không ghi họ tên/ngày sinh) vào data/sinh-nhat.log.
 * Trang "Công việc → Tổng quan" luôn tính lại từ CSDL khi mở, nên việc thêm/sửa nhân sự giữa ngày vẫn hiện đúng.
 * Chạy tay: node scripts/nhan-su/chuan-bi-sinh-nhat.mjs
 */
import { join } from "node:path";
import { dungUngDung } from "../../app/khoi-dong.mjs";
import { goi } from "../../modules/core/dich-vu.mjs";
import { CAU_HINH } from "../../modules/nhan-su/loi-chuc.mjs";

const GOC = process.cwd();
const { db } = dungUngDung({ duongDanDb: process.env.APP_DB || join(GOC, "data", "app.db"), goc: GOC });
db.exec("PRAGMA busy_timeout = 15000");
const gio = new Date().toLocaleString("vi-VN");
try {
  const donVi = goi("nhan-su.donViCoNhanSu");
  if (!donVi.length) console.log(`${gio} · Sinh nhật: chưa có nhân sự nào.`);
  let hong = 0;
  for (const ma of donVi) {
    const kq = goi("nhan-su.sinhNhatNgay", ma);
    const quaDai = kq.nguoi.flatMap((n) => n.tin).filter((t) => t.noi_dung.length > CAU_HINH.toiDaKyTu || !t.noi_dung.trim()).length;
    const thieu = kq.nguoi.filter((n) => n.tin.length !== 3).length;
    hong += quaDai + thieu;
    console.log(`${gio} · [${ma}] ${kq.ngay}: ${kq.nguoi.length} người sinh nhật hôm nay, ${kq.sap_toi.length} người trong 7 ngày tới · ${kq.thong_ke.tong} nhân sự (${kq.thong_ke.sinh_nhat_thang} sinh nhật trong tháng) · ${kq.nguoi.length * 3} tin đã soạn${quaDai || thieu ? ` · ✖ lỗi tin: ${quaDai + thieu}` : ""}`);
  }
  process.exit(hong ? 1 : 0);
} catch (e) { console.error(`${gio} ✖`, e.message); process.exit(1); }
