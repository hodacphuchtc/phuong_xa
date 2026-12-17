// Nhật ký truy cập: CHỈ ghi mã đơn vị, người, loại sự kiện, mã đối tượng — KHÔNG ghi nội dung (ADR-002 mục 7).
export function ghi(db, { maDonVi = null, nguoiId = null, loai, doiTuong = null }) {
  db.prepare("INSERT INTO nk_nhat_ky (ts, ma_don_vi, nguoi_id, loai, doi_tuong) VALUES (?,?,?,?,?)")
    .run(new Date().toISOString(), maDonVi, nguoiId, loai, doiTuong == null ? null : String(doiTuong));
}
export function gan(db, maDonVi, gioiHan = 100) {
  return db.prepare("SELECT ts, nguoi_id, loai, doi_tuong FROM nk_nhat_ky WHERE ma_don_vi IS ? ORDER BY id DESC LIMIT ?").all(maDonVi, gioiHan);
}
