import { xemHanChe, xemNoiDungRieng } from "./quyen.mjs";

// Cây phạm vi (ADR-004): quốc gia → tỉnh/thành phố → phường/xã. Cấp là DỮ LIỆU (dv_don_vi.cap/ma_cha), không hardcode nút nào.
export const CAP = ["quoc-gia", "tinh-tp", "phuong-xa"];
const CAP_CHA = { "tinh-tp": "quoc-gia", "phuong-xa": "tinh-tp" }; // cấp con → cấp cha bắt buộc
export const PHAM_VI = ["lan-xuong", "rieng-don-vi", "han-che"];
const TOI_DA = 6;

// [ma, cha, ông, ...] — luôn tính từ DB theo đơn vị của PHIÊN ĐÃ XÁC THỰC, không nhận từ tham số yêu cầu.
export function chuoiPhamVi(db, ma) {
  const kq = [];
  const st = db.prepare("SELECT ma_cha FROM dv_don_vi WHERE ma = ?");
  for (let cur = ma, i = 0; cur && i < TOI_DA && !kq.includes(cur); i++) {
    const r = st.get(cur);
    if (!r) break;
    kq.push(cur);
    cur = r.ma_cha;
  }
  return kq;
}

// Kiểm cấp/cha hợp lệ khi tạo đơn vị. Trả chuỗi lỗi hoặc null.
export function kiemCap(db, cap, maCha) {
  if (!CAP.includes(cap)) return "Cấp không hợp lệ (quoc-gia | tinh-tp | phuong-xa).";
  if (cap === "quoc-gia") return maCha ? "Cấp quốc gia không có đơn vị cha." : null;
  const cha = maCha && db.prepare("SELECT cap FROM dv_don_vi WHERE ma = ?").get(maCha);
  if (!cha) return "Đơn vị cha không tồn tại.";
  if (cha.cap !== CAP_CHA[cap]) return `Đơn vị cấp ${cap} phải thuộc cấp ${CAP_CHA[cap]}.`;
  return null;
}

// MỘT quy tắc hiển thị cho mọi nội dung có (ma_so_huu, pham_vi):
//   lan-xuong    → nút sở hữu + mọi nút con cháu (người dùng thuộc nút nào trong chuỗi phạm vi của mình)
//   rieng-don-vi → người của đúng nút sở hữu
//   han-che      → Chủ tịch nút đó (hoặc Phó đang được ủy quyền)
//   quản trị     → đọc thẳng (ADR-004); NGƯỜI GỌI phải ghi nhật ký qua nhatKy.ghiDocRieng.
export function dkPhamVi(db, nguoi, { cotChu = "ma_so_huu", cotPv = "pham_vi" } = {}) {
  if (xemNoiDungRieng(nguoi)) return { sql: "1=1", params: [] };
  const chuoi = chuoiPhamVi(db, nguoi.ma_don_vi);
  const xo = chuoi.length ? chuoi.map(() => "?").join(",") : "NULL";
  const parts = [`(${cotPv} = 'lan-xuong' AND ${cotChu} IN (${xo}))`, `(${cotPv} = 'rieng-don-vi' AND ${cotChu} = ?)`];
  const params = [...chuoi, nguoi.ma_don_vi];
  if (xemHanChe(nguoi)) { parts.push(`(${cotPv} = 'han-che' AND ${cotChu} = ?)`); params.push(nguoi.ma_don_vi); }
  return { sql: `(${parts.join(" OR ")})`, params };
}

// Cùng quy tắc, cho MỘT bản ghi (test đối chiếu với dkPhamVi).
export function nhinThay(db, nguoi, { ma_so_huu, pham_vi }) {
  if (!PHAM_VI.includes(pham_vi)) return false;
  if (xemNoiDungRieng(nguoi)) return true;
  if (pham_vi === "lan-xuong") return chuoiPhamVi(db, nguoi.ma_don_vi).includes(ma_so_huu);
  if (ma_so_huu !== nguoi.ma_don_vi) return false;
  return pham_vi === "rieng-don-vi" || xemHanChe(nguoi);
}
