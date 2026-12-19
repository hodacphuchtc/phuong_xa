// Chuẩn hóa + phân tích dòng import nhân sự — HÀM THUẦN (không đụng CSDL), có test.
import cfg from "../core/cau-hinh.mjs";
import { homNay } from "../core/gio.mjs";

export const boDau = (s) => String(s ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "d").replace(/Đ/g, "D");
export const gonTen = (s) => String(s ?? "").normalize("NFC").replace(/\s+/g, " ").trim();
export const khoaTen = (s) => boDau(gonTen(s)).toLowerCase();
export const khoaTrung = (hoTen, ngaySinh) => `${khoaTen(hoTen)}|${ngaySinh}`;

export function maNv(n) { return `${cfg.nhanSu.tienTo}${String(n).padStart(cfg.nhanSu.soChuSo, "0")}`; }
export function soTuMa(ma) {
  const t = cfg.nhanSu.tienTo, m = new RegExp(`^${t.replace(/[.]/g, "\\.")}(\\d{${cfg.nhanSu.soChuSo},})$`).exec(String(ma ?? "").trim().toUpperCase());
  return m ? Number(m[1]) : null;
}

// Ngày sinh: dd/mm/yyyy · d/m/yyyy · yyyy-mm-dd · số ngày của Excel. Trả {iso} hoặc {loi}.
export function docNgaySinh(v) {
  let s = String(v ?? "").trim(); if (!s) return { loi: "Thiếu ngày sinh." };
  let y, m, d, k;
  if (/^\d{4,6}(\.0+)?$/.test(s) && Number(s) > 1000 && Number(s) < 80000) { const t = new Date(Date.UTC(1899, 11, 30) + Math.floor(Number(s)) * 864e5); [y, m, d] = [t.getUTCFullYear(), t.getUTCMonth() + 1, t.getUTCDate()]; }
  else if ((k = /^(\d{1,2})[/.\-](\d{1,2})[/.\-](\d{4})$/.exec(s))) [d, m, y] = [+k[1], +k[2], +k[3]];
  else if ((k = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(s))) [y, m, d] = [+k[1], +k[2], +k[3]];
  else return { loi: `Ngày sinh “${s}” sai dạng (dùng dd/mm/yyyy).` };
  const t = new Date(Date.UTC(y, m - 1, d));
  if (t.getUTCFullYear() !== y || t.getUTCMonth() !== m - 1 || t.getUTCDate() !== d) return { loi: `Ngày sinh “${s}” không có thật.` };
  const iso = `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
  if (y < cfg.nhanSu.namSinhToiThieu || iso > homNay()) return { loi: `Ngày sinh “${s}” không hợp lý.` };
  return { iso };
}
export function docGioiTinh(v) {
  const k = khoaTen(v);
  if (["nam", "m", "male"].includes(k)) return { gt: "Nam" };
  if (["nu", "f", "female"].includes(k)) return { gt: "Nữ" };
  if (["khac", "other"].includes(k)) return { gt: "Khác" };
  return { loi: k ? `Giới tính “${gonTen(v)}” không hợp lệ (Nam/Nữ/Khác).` : "Thiếu giới tính." };
}

// SĐT luôn là CHỮ: bỏ khoảng/chấm/gạch, +84/84 → 0, 9 chữ số (Excel làm rụng số 0 đầu) → thêm 0. Hợp lệ: 0 + 9–10 chữ số. Rỗng = không có.
export function docSdt(v) {
  let s = String(v ?? "").trim(); if (!s) return { sdt: "" };
  if (/^\d+(\.\d+)?e\+?\d+$/i.test(s)) s = Number(s).toFixed(0); // Excel ép thành 9.01E+8
  else if (/^\d+\.0+$/.test(s)) s = s.replace(/\.0+$/, "");
  const g = s.replace(/[\s.\-()]/g, "");
  let t = g.replace(/^\+84/, "0"); if (/^84\d{9,10}$/.test(t)) t = "0" + t.slice(2); if (/^[1-9]\d{8}$/.test(t)) t = "0" + t;
  return /^0\d{9,10}$/.test(t) ? { sdt: t } : { loi: `Số điện thoại “${s}” không hợp lệ (10 chữ số, bắt đầu bằng 0).` };
}
export function docEmail(v) {
  const s = String(v ?? "").trim().toLowerCase(); if (!s) return { email: "" };
  return s.length <= 120 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s) ? { email: s } : { loi: `Email “${s}” không hợp lệ.` };
}

const COT = { ho_ten: ["ho va ten", "ho ten", "ten"], gioi_tinh: ["gioi tinh"], ngay_sinh: ["ngay sinh", "ngay thang nam sinh"], phong: ["phong ban", "phong", "don vi"], ma_nv: ["ma nv", "ma nhan vien"], sdt: ["so dien thoai", "dien thoai", "sdt"], email: ["email", "e-mail", "thu dien tu"] };
const khoaCot = (s) => khoaTen(s).replace(/\(.*?\)/g, "").replace(/[*:]/g, "").replace(/\s+/g, " ").trim();
export const DONG_MAU = "(du lieu mau"; // so sánh sau khi bỏ dấu

/**
 * rows: mảng các hàng (mảng ô chuỗi), hàng đầu là tiêu đề. ctx: { phongs:[{id,ten,ten_ngan[]}], daCo:[{id,ma_nv,ho_ten,ngay_sinh,gioi_tinh,phong_id,hoat_dong}] }
 * Trả [{dong, ho_ten, gioi_tinh, ngay_sinh, phong_id, phong_ten, ma_nv, trang_thai: "moi"|"trung"|"loi", ly_do, cu?}].
 */
export function phanTichImport(rows, ctx) {
  if (!rows.length) throw Object.assign(new Error("Tệp rỗng."), { status: 400 });
  const tieuDe = rows[0].map(khoaCot), idx = {};
  for (const [k, ds] of Object.entries(COT)) idx[k] = tieuDe.findIndex((t) => ds.includes(t));
  for (const k of ["ho_ten", "gioi_tinh", "ngay_sinh", "phong"]) if (idx[k] < 0) throw Object.assign(new Error("Sai mẫu: thiếu cột “Họ và tên / Giới tính / Ngày sinh / Phòng ban”. Hãy tải file mẫu."), { status: 400 });
  const phongTheoTen = new Map(); for (const p of ctx.phongs) for (const t of [p.ten, ...(p.ten_ngan ?? [])]) phongTheoTen.set(khoaTen(t), p);
  const theoKhoa = new Map(ctx.daCo.map((r) => [khoaTrung(r.ho_ten, r.ngay_sinh), r])), theoMa = new Map(ctx.daCo.map((r) => [r.ma_nv, r]));
  const trongFile = new Set(), maTrongFile = new Set(), kq = [];
  rows.slice(1).forEach((r, i) => {
    const dong = i + 2, o = (k) => (idx[k] >= 0 ? gonTen(r[idx[k]]) : "");
    if (r.every((c) => !String(c ?? "").trim())) return;
    if (khoaTen(o("ho_ten")).includes(DONG_MAU)) return; // dòng ví dụ của file mẫu
    const x = { dong, ho_ten: o("ho_ten"), gioi_tinh: null, ngay_sinh: null, phong_id: null, phong_ten: o("phong"), sdt: "", email: "", ma_nv: o("ma_nv").toUpperCase() || null, trang_thai: "moi", ly_do: [] };
    if (!x.ho_ten) x.ly_do.push("Thiếu họ và tên."); else if (x.ho_ten.length > 80) x.ly_do.push("Họ và tên quá dài.");
    const gt = docGioiTinh(o("gioi_tinh")); gt.loi ? x.ly_do.push(gt.loi) : (x.gioi_tinh = gt.gt);
    const ns = docNgaySinh(r[idx.ngay_sinh]); ns.loi ? x.ly_do.push(ns.loi) : (x.ngay_sinh = ns.iso);
    if (idx.sdt >= 0) { const d = docSdt(r[idx.sdt]); d.loi ? x.ly_do.push(d.loi) : (x.sdt = d.sdt); }
    if (idx.email >= 0) { const d = docEmail(r[idx.email]); d.loi ? x.ly_do.push(d.loi) : (x.email = d.email); }
    const ph = phongTheoTen.get(khoaTen(x.phong_ten)); if (!x.phong_ten) x.ly_do.push("Thiếu phòng ban."); else if (!ph) x.ly_do.push(`Phòng “${x.phong_ten}” chưa có trong đơn vị.`); else { x.phong_id = ph.id; x.phong_ten = ph.ten; }
    if (x.ma_nv && soTuMa(x.ma_nv) == null) x.ly_do.push(`Mã “${x.ma_nv}” sai dạng (${maNv(1)}).`);
    if (!x.ly_do.length) {
      const k = khoaTrung(x.ho_ten, x.ngay_sinh);
      if (trongFile.has(k)) x.ly_do.push("Trùng với một dòng phía trên trong cùng tệp.");
      else { trongFile.add(k); const cu = theoKhoa.get(k);
        if (x.ma_nv && maTrongFile.has(x.ma_nv)) x.ly_do.push("Mã nhân viên bị lặp trong tệp.");
        else if (x.ma_nv && theoMa.get(x.ma_nv) && theoMa.get(x.ma_nv) !== cu) x.ly_do.push(`Mã ${x.ma_nv} đang thuộc một người khác.`);
        else if (x.ma_nv && cu && cu.ma_nv !== x.ma_nv) x.ly_do.push(`Người này đã có mã ${cu.ma_nv}, không đổi mã qua import.`);
        else { if (x.ma_nv) maTrongFile.add(x.ma_nv); if (cu) { x.trang_thai = "trung"; x.cu = { id: cu.id, ma_nv: cu.ma_nv, sdt: cu.so_dien_thoai ?? "", email: cu.email ?? "", gioi_tinh: cu.gioi_tinh, phong_id: cu.phong_id, phong_ten: (ctx.phongs.find((p) => p.id === cu.phong_id)?.ten) ?? "—", hoat_dong: cu.hoat_dong }; } } }
    }
    if (x.ly_do.length) x.trang_thai = "loi";
    x.ly_do = x.ly_do.join(" "); kq.push(x);
  });
  if (kq.length > cfg.nhanSu.toiDaDongImport) throw Object.assign(new Error(`Tối đa ${cfg.nhanSu.toiDaDongImport} dòng mỗi lần nhập.`), { status: 413 });
  if (!kq.length) throw Object.assign(new Error("Tệp không có dòng dữ liệu nào."), { status: 400 });
  return kq;
}
