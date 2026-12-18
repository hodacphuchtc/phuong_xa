// Nhật ký truy cập: CHỈ ghi mã đơn vị, người, loại sự kiện, mã đối tượng — KHÔNG ghi nội dung (ADR-002 mục 7).
export function ghi(db, { maDonVi = null, nguoiId = null, loai, doiTuong = null }) {
  db.prepare("INSERT INTO nk_nhat_ky (ts, ma_don_vi, nguoi_id, loai, doi_tuong) VALUES (?,?,?,?,?)")
    .run(new Date().toISOString(), maDonVi, nguoiId, loai, doiTuong == null ? null : String(doiTuong));
}
export function gan(db, maDonVi, gioiHan = 100) {
  return db.prepare("SELECT ts, nguoi_id, loai, doi_tuong FROM nk_nhat_ky WHERE ma_don_vi IS ? ORDER BY id DESC LIMIT ?").all(maDonVi, gioiHan);
}

// ADR-004: quản trị đọc thẳng nội dung riêng của đơn vị — KHÔNG chặn, nhưng LUÔN ghi (mã + loại, không nội dung)
// để Chủ tịch đơn vị đó xem được "ai đã mở".
export const LOAI_DOC_RIENG = "quan-tri.doc-rieng";
export function ghiDocRieng(db, nguoi, maDonVi, doiTuong = null) {
  ghi(db, { maDonVi, nguoiId: nguoi.id, loai: LOAI_DOC_RIENG, doiTuong });
}
export function daMo(db, maDonVi, gioiHan = 50) {
  return db.prepare("SELECT n.ts, n.doi_tuong, u.ten AS nguoi FROM nk_nhat_ky n LEFT JOIN nd_nguoi_dung u ON u.id = n.nguoi_id WHERE n.ma_don_vi = ? AND n.loai = ? ORDER BY n.id DESC LIMIT ?")
    .all(maDonVi, LOAI_DOC_RIENG, gioiHan);
}
