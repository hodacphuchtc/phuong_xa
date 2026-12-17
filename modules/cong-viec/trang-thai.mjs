import cfg from "../core/cau-hinh.mjs";
import { soNgay } from "../core/gio.mjs";

// Nhãn trạng thái hiển thị của một nhiệm vụ tại ngày `hom`. Hàm thuần — ngưỡng đọc từ config/nghiep-vu.json.
export function nhanNhiemVu(nv, hom) {
  const c = cfg.nhiemVu;
  if (nv.trang_thai === "hoan-thanh") {
    if (!nv.han || !nv.ngay_hoan_thanh) return "hoan-thanh-dung-han";
    return nv.ngay_hoan_thanh <= nv.han ? "hoan-thanh-dung-han" : "hoan-thanh-tre";
  }
  if (!nv.han) return "thuong-xuyen";
  const tre = soNgay(hom, nv.han); // >0: đã quá hạn
  if (tre > 0) return tre >= c.tonDongNgay ? "ton-dong" : "qua-han";
  if (nv.trang_thai === "cho-xac-nhan") return "cho-xac-nhan";
  if (-tre <= c.sapHanNgay) return "sap-han";
  return nv.trang_thai === "dang-thuc-hien" ? "dang-thuc-hien" : "chua-thuc-hien";
}
export const nhanChu = (nhan) => cfg.nhiemVu.nhan[nhan] ?? nhan;
export const dangMo = (nhan) => !nhan.startsWith("hoan-thanh");
export const canhBao = (nhan) => ["sap-han", "qua-han", "ton-dong"].includes(nhan);
