import { homNay, kyBaoCao } from "../core/gio.mjs";
import { dangKy } from "../core/dich-vu.mjs";
import { coThe, yeuCau } from "../core/quyen.mjs";
import * as nhatKy from "../core/nhat-ky.mjs";
import { danhGia, xuHuong, duBao } from "./tinh.mjs";

export const SCHEMA = `
CREATE TABLE IF NOT EXISTS ct_chi_tieu (id INTEGER PRIMARY KEY AUTOINCREMENT, ma_don_vi TEXT NOT NULL, ma TEXT NOT NULL, ten TEXT NOT NULL,
  linh_vuc TEXT NOT NULL, don_vi_tinh TEXT, loai TEXT NOT NULL DEFAULT 'luy-ke', chieu TEXT NOT NULL DEFAULT 'tang-tot', ke_hoach_nam REAL,
  nam INTEGER NOT NULL, cha_id INTEGER, phong_phu_trach_id INTEGER, UNIQUE (ma_don_vi, ma, nam));
CREATE TABLE IF NOT EXISTS ct_so_lieu (id INTEGER PRIMARY KEY AUTOINCREMENT, chi_tieu_id INTEGER NOT NULL REFERENCES ct_chi_tieu(id),
  ky TEXT NOT NULL, phong_id INTEGER, gia_tri REAL NOT NULL, nguon TEXT NOT NULL, bao_cao_id INTEGER, ngay_nhap TEXT NOT NULL);
CREATE INDEX IF NOT EXISTS ct_idx_sl ON ct_so_lieu(chi_tieu_id, ky);
`;
const loi = (msg, status = 400) => Object.assign(new Error(msg), { status });

export function khoiTao({ db, route }) {
  db.exec(SCHEMA);
  const phongTen = (ma) => Object.fromEntries(db.prepare("SELECT id, ten FROM dv_phong WHERE ma_don_vi=?").all(ma).map((p) => [p.id, p.ten]));

  const danhMuc = (n) => {
    yeuCau(n.vai_tro !== "quan_tri", "Quản trị hệ thống không xem số liệu.");
    const tatCa = db.prepare("SELECT * FROM ct_chi_tieu WHERE ma_don_vi = ? ORDER BY linh_vuc, ma").all(n.ma_don_vi);
    return coThe.xemToanDonVi(n) ? tatCa : tatCa.filter((c) => c.phong_phu_trach_id === n.phong_id); // trưởng phòng chỉ thấy chỉ tiêu phòng mình
  };
  // Gộp nguồn: ưu tiên số liệu tổng hợp (phong_id NULL); nếu không có thì lấy nguồn của phòng phụ trách; không có nữa thì nguồn mới nhất.
  function chuoi(ct) {
    const rows = db.prepare("SELECT * FROM ct_so_lieu WHERE chi_tieu_id = ? ORDER BY ky, id").all(ct.id);
    const theoKy = new Map();
    for (const r of rows) {
      const cu = theoKy.get(r.ky);
      const uu = (x) => (x.phong_id == null ? 3 : x.phong_id === ct.phong_phu_trach_id ? 2 : 1);
      if (!cu || uu(r) >= uu(cu)) theoKy.set(r.ky, r);
    }
    return [...theoKy.values()].map((r) => ({ ky: r.ky, gia_tri: r.gia_tri, nguon: r.nguon, so_lieu_id: r.id }));
  }
  function danhSach(n, ky = kyBaoCao()) {
    return danhMuc(n).map((ct) => {
      const c = chuoi(ct);
      const dg = danhGia(ct, c, ky);
      return { ...ct, danh_gia: dg, xu_huong: xuHuong(c.filter((x) => x.ky <= ky).map((x) => x.gia_tri)), du_bao: duBao(ct, c, ky),
        chuoi: c, nguon_moi_nhat: c.length ? c[c.length - 1].nguon : null };
    });
  }
  function tao(n, d) {
    yeuCau(coThe.nhapLieu(n), "Chỉ Chủ tịch/Phó Chủ tịch/Văn phòng được khai chỉ tiêu.");
    if (!d.ma || !d.ten || !d.linh_vuc) throw loi("Thiếu mã/tên/lĩnh vực.");
    const r = db.prepare(`INSERT INTO ct_chi_tieu (ma_don_vi, ma, ten, linh_vuc, don_vi_tinh, loai, chieu, ke_hoach_nam, nam, cha_id, phong_phu_trach_id) VALUES (?,?,?,?,?,?,?,?,?,?,?)`)
      .run(n.ma_don_vi, d.ma, d.ten, d.linh_vuc, d.don_vi_tinh ?? null, d.loai ?? "luy-ke", d.chieu ?? "tang-tot", d.ke_hoach_nam ?? null, d.nam ?? Number(homNay().slice(0, 4)), d.cha_id ?? null, d.phong_phu_trach_id ?? null);
    nhatKy.ghi(db, { maDonVi: n.ma_don_vi, nguoiId: n.id, loai: "chi-tieu.tao", doiTuong: r.lastInsertRowid });
    return { id: Number(r.lastInsertRowid) };
  }
  function ghiSoLieu(n, d) {
    yeuCau(coThe.nhapLieu(n) || (n.vai_tro === "truong_phong"), "Không có quyền ghi số liệu.");
    const ct = db.prepare("SELECT * FROM ct_chi_tieu WHERE id = ? AND ma_don_vi = ?").get(+d.chi_tieu_id, n.ma_don_vi);
    if (!ct) throw loi("Không tìm thấy chỉ tiêu.", 404);
    if (!/^\d{4}-\d{2}$/.test(d.ky ?? "")) throw loi("Kỳ phải dạng YYYY-MM.");
    const v = Number(d.gia_tri);
    if (!Number.isFinite(v)) throw loi("Giá trị phải là số.");
    if (!d.nguon) throw loi("Số liệu phải có nguồn (BRD 5.1).");
    if (n.vai_tro === "truong_phong" && d.phong_id !== n.phong_id) throw loi("Trưởng phòng chỉ ghi số liệu của phòng mình.", 403);
    const r = db.prepare("INSERT INTO ct_so_lieu (chi_tieu_id, ky, phong_id, gia_tri, nguon, bao_cao_id, ngay_nhap) VALUES (?,?,?,?,?,?,?)")
      .run(ct.id, d.ky, d.phong_id ?? null, v, d.nguon, d.bao_cao_id ?? null, homNay());
    nhatKy.ghi(db, { maDonVi: n.ma_don_vi, nguoiId: n.id, loai: "so-lieu.ghi", doiTuong: r.lastInsertRowid });
    return { id: Number(r.lastInsertRowid) };
  }
  // Số liệu thô của kỳ (mọi nguồn) — dùng cho đối chiếu ở module bao-cao.
  function soLieuKy(n, ky) {
    yeuCau(coThe.xemToanDonVi(n), "Chỉ lãnh đạo/Văn phòng đối chiếu số liệu.");
    return db.prepare(`SELECT s.*, c.ma, c.ten, c.cha_id, c.phong_phu_trach_id, c.loai, c.ke_hoach_nam FROM ct_so_lieu s JOIN ct_chi_tieu c ON c.id = s.chi_tieu_id
      WHERE c.ma_don_vi = ? AND s.ky = ? ORDER BY c.ma, s.id`).all(n.ma_don_vi, ky);
  }
  function vanDe(n, ky = kyBaoCao()) {
    const tp = phongTen(n.ma_don_vi);
    return danhSach(n, ky).filter((c) => c.danh_gia.co_so_lieu && ["nguy-co", "cham"].includes(c.danh_gia.muc))
      .map((c) => ({ loai: c.danh_gia.muc, chi_tieu_id: c.id, ten: c.ten, linh_vuc: c.linh_vuc, ty_le: c.danh_gia.ty_le_so_voi_ky_vong, phong: tp[c.phong_phu_trach_id] ?? null,
        du_bao: c.du_bao.co_du_bao ? c.du_bao.kha_nang_dat : null, nguon: c.nguon_moi_nhat }));
  }

  dangKy("chi-tieu.danhSach", danhSach);
  dangKy("chi-tieu.danhMuc", danhMuc);
  dangKy("chi-tieu.ghiSoLieu", ghiSoLieu);
  dangKy("chi-tieu.soLieuKy", soLieuKy);
  dangKy("chi-tieu.vanDe", vanDe);

  route("GET", "/api/chi-tieu", ({ nguoi, query }) => danhSach(nguoi, query.ky || kyBaoCao()));
  route("POST", "/api/chi-tieu", ({ nguoi, body }) => tao(nguoi, body));
  route("POST", "/api/so-lieu", ({ nguoi, body }) => ghiSoLieu(nguoi, body));
  return { danhSach };
}
