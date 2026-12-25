import { soNgay } from "../../core/gio.mjs";
// Dựng DỮ LIỆU báo cáo (thuần): các bộ dựng định dạng (html/docx/xlsx/pptx/pdf) chỉ việc trình bày. Số liệu do CODE đếm.
const NHAN_KHOANG = { ngay: "Hôm nay", tuan: "7 ngày gần nhất", thang: "30 ngày gần nhất", quy: "3 tháng gần nhất" };
const dem = (rows, f) => { const m = new Map(); for (const r of rows) { const k = f(r); if (k) m.set(k, (m.get(k) ?? 0) + 1); } return [...m].map(([ten, so]) => ({ ten, so })).sort((a, b) => b.so - a.so || a.ten.localeCompare(b.ten)); };
export function taoBaoCao({ db, ma, khoang, rows, cfg, hom, danhTinh = false }) {
  const donVi = db.prepare("SELECT ten FROM dv_don_vi WHERE ma = ?").get(ma)?.ten ?? ma;
  const tin = rows.map((t) => ({ id: t.id, tieu_de: t.tieu_de, tom_tat: t.tom_tat, anh_huong: t.anh_huong, goi_y: t.goi_y, chu_de: t.chu_de, kenh: cfg.kenh[t.kenh], nguon_ten: t.nguon_ten, link_nguon: t.link_nguon,
    ngay_dang: t.ngay_dang, muc_do: t.muc_do, muc_do_ten: cfg.nhanMucDo[t.muc_do], ...(danhTinh ? { nguoi_phan_anh: t.nguoi_phan_anh, lien_he: t.lien_he } : {}) }));
  const nguoi = new Map();
  if (danhTinh) for (const t of rows) if (t.nguoi_phan_anh || t.lien_he) {
    const k = (t.nguoi_phan_anh ?? "(không rõ tên)") + "|" + (t.lien_he ?? "");
    const o = nguoi.get(k) ?? { ten: t.nguoi_phan_anh ?? "(không rõ tên)", lien_he: t.lien_he ?? "", kenh: cfg.kenh[t.kenh], so_bai: 0, link: t.link_nguon };
    o.so_bai++; nguoi.set(k, o);
  }
  const theoNgay = dem(rows, (t) => t.ngay_dang ?? t.ngay_nap).sort((a, b) => b.ten.localeCompare(a.ten));
  return { ma, donVi, hom, khoang, nhanKhoang: NHAN_KHOANG[khoang] ?? khoang, danhTinh, tin,
    tongHop: { tong: tin.length,
      theoMucDo: Object.entries(cfg.nhanMucDo).map(([k, ten]) => ({ ten, so: rows.filter((t) => t.muc_do === k).length })),
      theoKenh: dem(rows, (t) => cfg.kenh[t.kenh]), theoChuDe: dem(rows, (t) => t.chu_de), theoNguon: dem(rows, (t) => t.nguon_ten), theoNgay,
      nguoiPhanAnh: [...nguoi.values()].sort((a, b) => b.so_bai - a.so_bai) } };
}
export const ngayVN = (s) => (s ? s.split("-").reverse().join("/") : "chưa rõ ngày");
export { soNgay };
