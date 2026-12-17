import cfg from "../core/cau-hinh.mjs";
import { soNgay, congNgay } from "../core/gio.mjs";

const uu = (ct, r) => (r.phong_id == null ? 3 : r.phong_id === ct.phong_phu_trach_id ? 2 : 1);
export const kyTruoc = (ky) => { const [y, m] = ky.split("-").map(Number); return m === 1 ? `${y - 1}-12` : `${y}-${String(m - 1).padStart(2, "0")}`; };
export function hanNop(ky) { // ngày N của tháng sau kỳ
  const [y, m] = ky.split("-").map(Number);
  const ns = m === 12 ? `${y + 1}-01` : `${y}-${String(m + 1).padStart(2, "0")}`;
  return `${ns}-${String(cfg.baoCao.hanNopNgayThangSau).padStart(2, "0")}`;
}
const chonGiaTri = (rows, ct) => rows.reduce((b, r) => (!b || uu(ct, r) >= uu(ct, b) ? r : b), null);
const lech = (a, b) => (Math.max(Math.abs(a), Math.abs(b)) === 0 ? 0 : (Math.abs(a - b) / Math.max(Math.abs(a), Math.abs(b))) * 100);

// Hàm thuần: nhận dữ liệu đã nạp, trả danh sách cờ kèm NGUỒN để kiểm tra (BRD 5.1).
export function doiChieu({ ky, hom, chiTieus, soLieu, soLieuTruoc, baoCaos, phongTen }) {
  const tol = cfg.doiChieu.saiLechChoPhepPhanTram, bt = cfg.doiChieu.batThuongSoVoiKyTruocPhanTram;
  const co = []; const ghi = (loai, muc, mo_ta, nguon, extra = {}) => co.push({ loai, nhan: cfg.doiChieu.nhan[loai], muc, mo_ta, nguon, ...extra });
  const theoCt = new Map(); for (const r of soLieu) (theoCt.get(r.chi_tieu_id) ?? theoCt.set(r.chi_tieu_id, []).get(r.chi_tieu_id)).push(r);
  const truocCt = new Map(); for (const r of soLieuTruoc) (truocCt.get(r.chi_tieu_id) ?? truocCt.set(r.chi_tieu_id, []).get(r.chi_tieu_id)).push(r);
  const han = hanNop(ky);
  const nopCuaPhong = new Map(baoCaos.filter((b) => b.ky === ky).map((b) => [b.phong_id, b]));

  // 1) Nộp trễ / chưa nộp (theo phòng có chỉ tiêu phụ trách)
  const phongPhaiNop = [...new Set(chiTieus.map((c) => c.phong_phu_trach_id).filter(Boolean))];
  for (const pid of phongPhaiNop) {
    const b = nopCuaPhong.get(pid);
    if (!b) { if (soNgay(hom, han) > 0) ghi("chua-nop", "cao", `${phongTen[pid]} chưa nộp báo cáo kỳ ${ky} (hạn ${han}).`, [], { phong_id: pid }); }
    else if (b.ngay_nop > han) ghi("nop-tre", "trung-binh", `${phongTen[pid]} nộp ngày ${b.ngay_nop}, quá hạn ${han} ${soNgay(b.ngay_nop, han)} ngày.`, [{ bao_cao: b.ten_tep ?? `BC#${b.id}` }], { phong_id: pid });
  }
  for (const ct of chiTieus) {
    const rows = theoCt.get(ct.id) ?? [];
    // 2) Thiếu số liệu: phòng đã nộp báo cáo nhưng không có số cho chỉ tiêu mình phụ trách (và không có số tổng hợp)
    const pt = ct.phong_phu_trach_id;
    if (pt && nopCuaPhong.has(pt) && !rows.some((r) => r.phong_id === pt || r.phong_id == null))
      ghi("thieu", "cao", `${phongTen[pt]} đã nộp báo cáo nhưng thiếu số liệu "${ct.ten}" kỳ ${ky}.`, [{ bao_cao: nopCuaPhong.get(pt).ten_tep }], { chi_tieu_ma: ct.ma });
    // 3) Không thống nhất giữa các nguồn
    const khac = rows.filter((r, i) => rows.findIndex((x) => x.phong_id === r.phong_id) === i);
    if (khac.length >= 2) {
      let max = 0; for (let i = 0; i < khac.length; i++) for (let j = i + 1; j < khac.length; j++) max = Math.max(max, lech(khac[i].gia_tri, khac[j].gia_tri));
      if (max > tol) ghi("khong-thong-nhat", "cao", `"${ct.ten}" kỳ ${ky}: các nguồn báo cáo khác nhau (lệch tối đa ${Math.round(max * 10) / 10}%).`,
        khac.map((r) => ({ nguon: r.nguon, gia_tri: r.gia_tri, nguon_phong: phongTen[r.phong_id] ?? "Tổng hợp" })), { chi_tieu_ma: ct.ma });
    }
    // 4) Bất thường so với kỳ trước
    const cur = rows.length ? chonGiaTri(rows, ct) : null, prev = (truocCt.get(ct.id) ?? []).length ? chonGiaTri(truocCt.get(ct.id), ct) : null;
    if (cur && prev && prev.gia_tri !== 0 && lech(cur.gia_tri, prev.gia_tri) > bt && ct.loai === "luy-ke")
      ghi("bat-thuong", "trung-binh", `"${ct.ten}": ${prev.gia_tri} → ${cur.gia_tri} (biến động ${Math.round((Math.abs(cur.gia_tri - prev.gia_tri) / Math.abs(prev.gia_tri)) * 100)}%) so với kỳ trước.`,
        [{ nguon: cur.nguon, gia_tri: cur.gia_tri }, { nguon: prev.nguon, gia_tri: prev.gia_tri }], { chi_tieu_ma: ct.ma });
  }
  // 5) Tổng không khớp thành phần
  for (const cha of chiTieus) {
    const con = chiTieus.filter((c) => c.cha_id === cha.id);
    if (!con.length) continue;
    const rc = theoCt.get(cha.id)?.length ? chonGiaTri(theoCt.get(cha.id), cha) : null;
    const rcon = con.map((c) => (theoCt.get(c.id)?.length ? chonGiaTri(theoCt.get(c.id), c) : null));
    if (!rc || rcon.some((x) => !x)) continue;
    const tong = rcon.reduce((s, r) => s + r.gia_tri, 0);
    if (lech(rc.gia_tri, tong) > tol) ghi("tong-khong-khop", "cao", `"${cha.ten}" kỳ ${ky} = ${rc.gia_tri} nhưng tổng các thành phần = ${tong}.`,
      [{ nguon: rc.nguon, gia_tri: rc.gia_tri }, ...rcon.map((r) => ({ nguon: r.nguon, gia_tri: r.gia_tri }))], { chi_tieu_ma: cha.ma });
  }
  const thuTu = { cao: 0, "trung-binh": 1 };
  return co.sort((a, b) => thuTu[a.muc] - thuTu[b.muc]);
}
export { congNgay };
