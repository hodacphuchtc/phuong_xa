import { homNay } from "./gio.mjs";

// Phân quyền theo vai trò + đơn vị (ADR-002). Đơn vị LUÔN lấy từ phiên đã xác thực (nguoi.ma_don_vi), không từ tham số.
export const VAI_TRO = ["chu_tich", "pho_chu_tich", "van_phong", "truong_phong", "quan_tri"];
export const NHAN_VAI_TRO = {
  chu_tich: "Chủ tịch", pho_chu_tich: "Phó Chủ tịch", van_phong: "Văn phòng", truong_phong: "Trưởng phòng/ban", quan_tri: "Quản trị hệ thống",
};

// Quản trị chỉ cấu hình, KHÔNG xem nội dung (ADR-002 mục 7).
export const xemNoiDung = (n) => n.vai_tro !== "quan_tri";
// ADR-004 (thay ADR-002 mục 7, CEO 18/12/2026): quản trị ĐỌC THẲNG nội dung RIÊNG của đơn vị (không cần mở khóa khẩn cấp),
// nhưng mọi lần đọc ghi nhật ký (nhatKy.ghiDocRieng) để Chủ tịch đơn vị xem được. Các module cũ (cong-viec...) vẫn dùng xemNoiDung.
export const xemNoiDungRieng = (n) => n.vai_tro === "quan_tri";
export function xemHanChe(n) {
  if (n.vai_tro === "chu_tich") return true;
  if (n.vai_tro === "pho_chu_tich" && n.uy_quyen_den && n.uy_quyen_den >= homNay()) return true; // ủy quyền có thời hạn
  return false;
}
export const coThe = {
  nhapLieu: (n) => ["chu_tich", "pho_chu_tich", "van_phong"].includes(n.vai_tro),
  giaoViec: (n) => ["chu_tich", "pho_chu_tich", "van_phong"].includes(n.vai_tro),
  duyetGiao: (n) => ["chu_tich", "pho_chu_tich"].includes(n.vai_tro), // duyệt đề xuất giao việc (từ file/văn bản): CHỈ lãnh đạo
  xacNhanHoanThanh: (n) => ["chu_tich", "pho_chu_tich"].includes(n.vai_tro),
  duyetTrichXuat: (n) => ["chu_tich", "pho_chu_tich", "van_phong"].includes(n.vai_tro),
  capNhatTienDo: (n) => ["chu_tich", "pho_chu_tich", "van_phong", "truong_phong"].includes(n.vai_tro),
  quanTri: (n) => n.vai_tro === "quan_tri",
  docNoiDungRieng: (n) => n.vai_tro === "quan_tri",
  xemToanDonVi: (n) => ["chu_tich", "pho_chu_tich", "van_phong"].includes(n.vai_tro),
};

// Lọc độ mật: trả mệnh đề SQL cho cột do_mat.
export function dkDoMat(n, cot = "do_mat") {
  return xemHanChe(n) ? "1=1" : `${cot} <> 'han-che'`;
}

export class LoiQuyen extends Error {
  constructor(msg = "Bạn không có quyền thực hiện thao tác này.") { super(msg); this.status = 403; }
}
export function yeuCau(dieuKien, msg) { if (!dieuKien) throw new LoiQuyen(msg); }
