import { homNay, dinhDangVN, soNgay } from "../core/gio.mjs";
import { dangKy, goi, coDichVu } from "../core/dich-vu.mjs";
import { coThe, dkDoMat, yeuCau, xemHanChe } from "../core/quyen.mjs";
import * as nhatKy from "../core/nhat-ky.mjs";
import cfg from "../core/cau-hinh.mjs";
import { nhanNhiemVu, nhanChu, dangMo, canhBao } from "./trang-thai.mjs";
import { giaoKhoang } from "./bao-cao-ky.mjs";
import { ketQuaTimKiem } from "./dashboard.mjs";
import { dangKyBaoCao } from "./api-bao-cao.mjs";

export const SCHEMA = `
CREATE TABLE IF NOT EXISTS cv_nhiem_vu (id INTEGER PRIMARY KEY AUTOINCREMENT, ma_don_vi TEXT NOT NULL, tieu_de TEXT NOT NULL,
  nguon_loai TEXT NOT NULL DEFAULT 'nhap-tay', nguon_ref TEXT, chu_tri_phong_id INTEGER, phoi_hop TEXT NOT NULL DEFAULT '[]',
  han TEXT, trang_thai TEXT NOT NULL DEFAULT 'chua-thuc-hien', tien_do INTEGER NOT NULL DEFAULT 0, do_mat TEXT NOT NULL DEFAULT 'noi-bo',
  linh_vuc TEXT, ngay_tao TEXT NOT NULL, ngay_hoan_thanh TEXT, bang_chung TEXT, doan_goc TEXT);
CREATE TABLE IF NOT EXISTS cv_tien_do (id INTEGER PRIMARY KEY AUTOINCREMENT, nv_id INTEGER NOT NULL REFERENCES cv_nhiem_vu(id),
  ngay TEXT NOT NULL, nguoi_id INTEGER, pct INTEGER, noi_dung TEXT);
CREATE INDEX IF NOT EXISTS cv_idx_dv ON cv_nhiem_vu(ma_don_vi, trang_thai);
`;

const jp = (s) => { try { return JSON.parse(s || "[]"); } catch { return []; } };

export function khoiTao({ db, route }) {
  db.exec(SCHEMA);
  // Di trú nhẹ (GĐ 10): ngày bắt đầu cho lịch/Gantt. Rollback: ALTER TABLE cv_nhiem_vu DROP COLUMN ngay_bat_dau.
  const cotCv = db.prepare("PRAGMA table_info(cv_nhiem_vu)").all().map((c) => c.name);
  if (!cotCv.includes("ngay_bat_dau")) db.exec("ALTER TABLE cv_nhiem_vu ADD COLUMN ngay_bat_dau TEXT");
  // GĐ 11 — cá nhân đầu mối (nhan_su_id → ns_nhan_su, KHÔNG ràng buộc khóa ngoại chéo module) + đánh giá khi xác nhận. Rollback: DROP COLUMN từng cột.
  for (const [c, kieu] of [["nhan_su_id", "INTEGER"], ["danh_gia", "TEXT"], ["nhan_xet", "TEXT"], ["da_xoa", "INTEGER NOT NULL DEFAULT 0"], ["ngay_xoa", "TEXT"], ["nguoi_xoa_id", "INTEGER"]]) if (!cotCv.includes(c)) db.exec(`ALTER TABLE cv_nhiem_vu ADD COLUMN ${c} ${kieu}`);
  const phongs = (ma) => Object.fromEntries(db.prepare("SELECT id, ten FROM dv_phong WHERE ma_don_vi = ?").all(ma).map((p) => [p.id, p.ten]));

  function dkPhamVi(n) {
    const p = ["ma_don_vi = ?", "da_xoa = 0", dkDoMat(n)]; const a = [n.ma_don_vi]; // việc đã xóa = coi như không tồn tại (mọi danh sách, thống kê, báo cáo, nhắc việc)
    if (!coThe.xemToanDonVi(n)) {
      p.push("(chu_tri_phong_id IS ? OR EXISTS (SELECT 1 FROM json_each(phoi_hop) WHERE value = ?))"); a.push(n.phong_id ?? -1, n.phong_id ?? -1);
    }
    return { sql: p.join(" AND "), a };
  }
  function lam(n, rows) {
    const hom = homNay(); const ph = phongs(n.ma_don_vi);
    const ns = coDichVu("nhan-su.tenTheoId") ? goi("nhan-su.tenTheoId", n.ma_don_vi) : {};
    return rows.map((r) => {
      const nhan = nhanNhiemVu(r, hom);
      const phoi = jp(r.phoi_hop);
      return { ...r, phoi_hop: phoi, nhan, nhan_chu: nhanChu(nhan), han_vn: dinhDangVN(r.han), canh_bao: canhBao(nhan), dang_mo: dangMo(nhan),
        so_ngay_tre: r.han && !r.trang_thai.startsWith("hoan") ? Math.max(0, soNgay(hom, r.han)) : 0,
        chu_tri_ten: ph[r.chu_tri_phong_id] ?? null, nhan_su_ten: ns[r.nhan_su_id] ?? null, phoi_hop_ten: phoi.map((i) => ph[i]).filter(Boolean) };
    });
  }
  function danhSach(n, { nhan, phong_id, q, dang_mo: dm, tu, den, nhan_su_id } = {}) {
    yeuCau(n.vai_tro !== "quan_tri", "Quản trị hệ thống không xem nội dung nhiệm vụ.");
    const k = dkPhamVi(n); let sql = `SELECT * FROM cv_nhiem_vu WHERE ${k.sql}`; const a = [...k.a];
    if (phong_id) { sql += " AND chu_tri_phong_id = ?"; a.push(+phong_id); }
    if (nhan_su_id) { sql += " AND nhan_su_id = ?"; a.push(+nhan_su_id); }
    if (q) { sql += " AND tieu_de LIKE ?"; a.push(`%${q}%`); }
    let rows = lam(n, db.prepare(sql + " ORDER BY COALESCE(han,'9999-12-31'), id").all(...a));
    if (nhan) rows = rows.filter((r) => r.nhan === nhan);
    if (dm) rows = rows.filter((r) => r.dang_mo);
    if (tu || den) { const t = tu || "0000-01-01", d = den || "9999-12-31"; rows = rows.filter((r) => giaoKhoang(r, t, d) || (r.ngay_hoan_thanh && r.ngay_hoan_thanh >= t && r.ngay_hoan_thanh <= d)); }
    return rows;
  }
  // Cá nhân đầu mối: phải là nhân sự ĐANG HOẠT ĐỘNG của đúng đơn vị; có đầu mối mà chưa có phòng chủ trì → lấy phòng của người đó.
  function dauMoi(n, d, hienTai = null) {
    if (d.nhan_su_id === undefined) return { nhan_su_id: hienTai, phong: d.chu_tri_phong_id };
    if (!d.nhan_su_id) return { nhan_su_id: null, phong: d.chu_tri_phong_id };
    const p = coDichVu("nhan-su.lay") ? goi("nhan-su.lay", n.ma_don_vi, d.nhan_su_id) : null;
    if (!p || !p.hoat_dong) throw Object.assign(new Error("Cá nhân đầu mối phải là nhân sự đang hoạt động của đơn vị (Cài đặt → Nhân sự)."), { status: 400 });
    return { nhan_su_id: p.id, phong: d.chu_tri_phong_id ?? p.phong_id };
  }
  function tao(n, d) {
    yeuCau(coThe.giaoViec(n), "Chỉ Chủ tịch/Phó Chủ tịch/Văn phòng được giao việc.");
    if (!d.tieu_de?.trim()) throw Object.assign(new Error("Thiếu nội dung nhiệm vụ."), { status: 400 });
    kiemNgay(d);
    const dm = dauMoi(n, d);
    if (!dm.nhan_su_id && (d.nguon_loai ?? "nhap-tay") === "nhap-tay" && coDichVu("nhan-su.coNhanSu") && goi("nhan-su.coNhanSu", n.ma_don_vi)) throw Object.assign(new Error("Hãy chọn cá nhân đầu mối chịu trách nhiệm xử lý và báo cáo."), { status: 400 });
    const mat = d.do_mat ?? "noi-bo";
    if (!cfg.doMat.hopLe.includes(mat)) throw Object.assign(new Error("Độ mật không hợp lệ."), { status: 400 });
    if (mat === "han-che") yeuCau(xemHanChe(n), "Chỉ Chủ tịch được tạo nhiệm vụ mức hạn chế.");
    const r = db.prepare(`INSERT INTO cv_nhiem_vu (ma_don_vi, tieu_de, nguon_loai, nguon_ref, chu_tri_phong_id, phoi_hop, han, trang_thai, do_mat, linh_vuc, ngay_tao, doan_goc, ngay_bat_dau, nhan_su_id)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)`).run(n.ma_don_vi, d.tieu_de.trim(), d.nguon_loai ?? "nhap-tay", d.nguon_ref ?? null, dm.phong ?? null,
      JSON.stringify(d.phoi_hop ?? []), d.han ?? null, "chua-thuc-hien", mat, d.linh_vuc ?? null, homNay(), d.doan_goc ?? null, d.ngay_bat_dau || null, dm.nhan_su_id);
    nhatKy.ghi(db, { maDonVi: n.ma_don_vi, nguoiId: n.id, loai: "nhiem-vu.tao", doiTuong: r.lastInsertRowid });
    return Number(r.lastInsertRowid);
  }
  function kiemNgay(d) {
    for (const [k, t] of [["han", "Hạn"], ["ngay_bat_dau", "Ngày bắt đầu"]]) if (d[k] && !/^\d{4}-\d{2}-\d{2}$/.test(d[k])) throw Object.assign(new Error(`${t} phải dạng YYYY-MM-DD.`), { status: 400 });
    if (d.han && d.ngay_bat_dau && d.ngay_bat_dau > d.han) throw Object.assign(new Error("Ngày bắt đầu không được sau hạn."), { status: 400 });
  }
  // Sửa/giao lại: chỉ các trường được phép; việc đã hoàn thành thì khóa.
  function sua(n, id, d) {
    yeuCau(coThe.giaoViec(n), "Chỉ Chủ tịch/Phó Chủ tịch/Văn phòng được sửa/giao lại.");
    const r = lay(n, id);
    if (r.trang_thai === "hoan-thanh") throw Object.assign(new Error("Nhiệm vụ đã hoàn thành."), { status: 409 });
    const moi = { han: d.han !== undefined ? d.han || null : r.han, ngay_bat_dau: d.ngay_bat_dau !== undefined ? d.ngay_bat_dau || null : r.ngay_bat_dau };
    kiemNgay(moi);
    const tieuDe = d.tieu_de !== undefined ? String(d.tieu_de).trim() : r.tieu_de; if (!tieuDe) throw Object.assign(new Error("Thiếu nội dung nhiệm vụ."), { status: 400 });
    const ph = phongs(n.ma_don_vi);
    const dm = dauMoi(n, d, r.nhan_su_id);
    const chuTri = d.chu_tri_phong_id !== undefined ? (d.chu_tri_phong_id ? +d.chu_tri_phong_id : null) : (dm.nhan_su_id !== r.nhan_su_id && dm.phong && !r.chu_tri_phong_id ? +dm.phong : r.chu_tri_phong_id);
    if (chuTri && !ph[chuTri]) throw Object.assign(new Error("Phòng chủ trì không thuộc đơn vị."), { status: 400 });
    const phoi = d.phoi_hop !== undefined ? (Array.isArray(d.phoi_hop) ? d.phoi_hop.map(Number).filter((i) => ph[i]) : []) : jp(r.phoi_hop);
    db.prepare("UPDATE cv_nhiem_vu SET tieu_de=?, chu_tri_phong_id=?, phoi_hop=?, han=?, ngay_bat_dau=?, nhan_su_id=? WHERE id=?").run(tieuDe, chuTri, JSON.stringify(phoi), moi.han, moi.ngay_bat_dau, dm.nhan_su_id, r.id);
    nhatKy.ghi(db, { maDonVi: n.ma_don_vi, nguoiId: n.id, loai: "nhiem-vu.sua", doiTuong: r.id });
    return lam(n, [db.prepare("SELECT * FROM cv_nhiem_vu WHERE id = ?").get(r.id)])[0];
  }
  function lay(n, id) {
    const k = dkPhamVi(n);
    const r = db.prepare(`SELECT * FROM cv_nhiem_vu WHERE id = ? AND ${k.sql}`).get(+id, ...k.a);
    if (!r) throw Object.assign(new Error("Không tìm thấy nhiệm vụ (hoặc bạn không có quyền xem)."), { status: 404 });
    return r;
  }
  // Xóa việc: chỉ Chủ tịch/Phó. Đánh dấu da_xoa (giữ vết trong CSDL để truy nguyên, KHÔNG hiện ở đâu nữa, KHÔNG tính thống kê); nhật ký chỉ ghi mã việc.
  function xoa(n, id) {
    yeuCau(coThe.duyetGiao(n), "Chỉ Chủ tịch/Phó Chủ tịch được xóa nhiệm vụ.");
    const r = lay(n, id);
    db.prepare("UPDATE cv_nhiem_vu SET da_xoa = 1, ngay_xoa = ?, nguoi_xoa_id = ? WHERE id = ?").run(homNay(), n.id, r.id);
    nhatKy.ghi(db, { maDonVi: n.ma_don_vi, nguoiId: n.id, loai: "nhiem-vu.xoa", doiTuong: r.id });
    return { ok: true, id: r.id };
  }
  function capNhatTienDo(n, id, pct, noiDung) {
    yeuCau(coThe.capNhatTienDo(n), "Không có quyền cập nhật tiến độ.");
    const r = lay(n, id);
    if (r.trang_thai === "hoan-thanh") throw Object.assign(new Error("Nhiệm vụ đã hoàn thành."), { status: 409 });
    const p = Math.max(0, Math.min(100, Math.round(Number(pct))));
    if (Number.isNaN(p)) throw Object.assign(new Error("Tiến độ phải là số 0–100."), { status: 400 });
    db.prepare("UPDATE cv_nhiem_vu SET tien_do = ?, trang_thai = CASE WHEN trang_thai='chua-thuc-hien' THEN 'dang-thuc-hien' ELSE trang_thai END WHERE id = ?").run(p, r.id);
    db.prepare("INSERT INTO cv_tien_do (nv_id, ngay, nguoi_id, pct, noi_dung) VALUES (?,?,?,?,?)").run(r.id, homNay(), n.id, p, noiDung ?? null);
    nhatKy.ghi(db, { maDonVi: n.ma_don_vi, nguoiId: n.id, loai: "nhiem-vu.tien-do", doiTuong: r.id });
    return lam(n, [db.prepare("SELECT * FROM cv_nhiem_vu WHERE id = ?").get(r.id)])[0];
  }
  function baoHoanThanh(n, id, bangChung) {
    yeuCau(coThe.capNhatTienDo(n), "Không có quyền.");
    const r = lay(n, id);
    if (r.trang_thai === "hoan-thanh") throw Object.assign(new Error("Nhiệm vụ đã hoàn thành."), { status: 409 });
    db.prepare("UPDATE cv_nhiem_vu SET trang_thai='cho-xac-nhan', tien_do=100, bang_chung=? WHERE id=?").run(bangChung ?? null, r.id);
    nhatKy.ghi(db, { maDonVi: n.ma_don_vi, nguoiId: n.id, loai: "nhiem-vu.bao-hoan-thanh", doiTuong: r.id });
    return lam(n, [db.prepare("SELECT * FROM cv_nhiem_vu WHERE id = ?").get(r.id)])[0];
  }
  const DANH_GIA = ["tot", "dat", "can-co-gang"];
  function xacNhan(n, id, dongY, lyDo, danhGia, nhanXet) {
    yeuCau(coThe.xacNhanHoanThanh(n), "Chỉ Chủ tịch/Phó Chủ tịch được xác nhận hoàn thành.");
    const r = lay(n, id);
    if (r.trang_thai !== "cho-xac-nhan") throw Object.assign(new Error("Nhiệm vụ chưa được báo hoàn thành."), { status: 409 });
    if (dongY && danhGia && !DANH_GIA.includes(danhGia)) throw Object.assign(new Error("Đánh giá không hợp lệ."), { status: 400 });
    if (dongY) db.prepare("UPDATE cv_nhiem_vu SET trang_thai='hoan-thanh', ngay_hoan_thanh=?, danh_gia=?, nhan_xet=? WHERE id=?").run(homNay(), danhGia || null, nhanXet ? String(nhanXet).slice(0, 500) : null, r.id);
    else {
      db.prepare("UPDATE cv_nhiem_vu SET trang_thai='dang-thuc-hien', tien_do=90 WHERE id=?").run(r.id);
      db.prepare("INSERT INTO cv_tien_do (nv_id, ngay, nguoi_id, pct, noi_dung) VALUES (?,?,?,?,?)").run(r.id, homNay(), n.id, 90, `Trả lại: ${lyDo ?? ""}`);
    }
    nhatKy.ghi(db, { maDonVi: n.ma_don_vi, nguoiId: n.id, loai: dongY ? "nhiem-vu.xac-nhan" : "nhiem-vu.tra-lai", doiTuong: r.id });
    return lam(n, [db.prepare("SELECT * FROM cv_nhiem_vu WHERE id = ?").get(r.id)])[0];
  }

  function thongKe(n) {
    const rows = danhSach(n);
    const dem = {}; for (const r of rows) dem[r.nhan] = (dem[r.nhan] ?? 0) + 1;
    return { tong: rows.length, dem, dang_mo: rows.filter((r) => r.dang_mo).length, canh_bao: rows.filter((r) => r.canh_bao).length };
  }
  function thongKePhong(n) {
    yeuCau(coThe.xemToanDonVi(n), "Chỉ lãnh đạo/Văn phòng xem tổng hợp theo phòng.");
    const rows = danhSach(n); const ph = phongs(n.ma_don_vi); const kq = [];
    for (const [id, ten] of Object.entries(ph)) {
      const mine = rows.filter((r) => r.chu_tri_phong_id === +id);
      const xong = mine.filter((r) => r.nhan.startsWith("hoan-thanh"));
      const dungHan = xong.filter((r) => r.nhan === "hoan-thanh-dung-han").length;
      kq.push({ phong_id: +id, ten, tong: mine.length, dang_mo: mine.filter((r) => r.dang_mo).length, hoan_thanh: xong.length,
        dung_han_pct: xong.length ? Math.round((dungHan / xong.length) * 100) : null,
        qua_han: mine.filter((r) => r.nhan === "qua-han").length, ton_dong: mine.filter((r) => r.nhan === "ton-dong").length,
        sap_han: mine.filter((r) => r.nhan === "sap-han").length, nguon: mine.map((r) => ({ loai: "nhiem-vu", id: r.id })) });
    }
    return kq;
  }
  function vanDe(n) {
    return danhSach(n, { dang_mo: true }).filter((r) => r.nhan === "ton-dong" || r.nhan === "qua-han")
      .map((r) => ({ loai: r.nhan, nhiem_vu_id: r.id, tieu_de: r.tieu_de, chu_tri_ten: r.chu_tri_ten, so_ngay_tre: r.so_ngay_tre, han_vn: r.han_vn }));
  }
  // Nhắc việc: trả danh sách {nguoi_id, telegram_id, noi_dung} cho các nhiệm vụ sắp/đang quá hạn theo từng người phụ trách.
  function nhacViec(maDonVi) {
    const hom = homNay(); const out = [];
    const nguoi = db.prepare("SELECT * FROM nd_nguoi_dung WHERE ma_don_vi = ? AND hoat_dong = 1").all(maDonVi);
    for (const u of nguoi) {
      if (u.vai_tro === "quan_tri") continue;
      const ds = danhSach(u, { dang_mo: true }).filter((r) => r.canh_bao || (r.han && cfg.nhiemVu.nhacTruocNgay.includes(soNgay(r.han, hom))));
      if (!ds.length) continue;
      out.push({ nguoi_id: u.id, telegram_id: u.telegram_id, ten: u.ten,
        noi_dung: ds.slice(0, 8).map((r) => `#${r.id} ${r.tieu_de.slice(0, 70)} — ${r.nhan_chu}${r.han ? ` (hạn ${r.han_vn})` : ""}${r.nhan_su_ten ? ` · đầu mối ${r.nhan_su_ten.split(" · ")[0]}` : ""}`).join("\n") });
    }
    return out;
  }

  // Cho module nhân sự: việc đang mở mà người này là đầu mối; bỏ đầu mối khi ngừng hoạt động.
  dangKy("cong-viec.dauMoiDangMo", (n, nsId) => db.prepare("SELECT id, tieu_de FROM cv_nhiem_vu WHERE ma_don_vi = ? AND nhan_su_id = ? AND trang_thai <> 'hoan-thanh' AND da_xoa = 0").all(n.ma_don_vi, +nsId));
  dangKy("cong-viec.boDauMoi", (n, nsId) => db.prepare("UPDATE cv_nhiem_vu SET nhan_su_id = NULL WHERE ma_don_vi = ? AND nhan_su_id = ? AND trang_thai <> 'hoan-thanh'").run(n.ma_don_vi, +nsId));
  dangKy("cong-viec.tao", (n, d) => tao(n, d));
  dangKy("cong-viec.danhSach", danhSach);
  // Thống kê theo kỳ + bộ lọc, đúng quyền của người hỏi (cùng cách tính với trang Công việc). chu_tri_id: lọc theo phòng CHỦ TRÌ.
  dangKy("cong-viec.thongKeKy", (n, p = {}) => ({ ...ketQuaTimKiem(danhSach(n, p.chu_tri_id ? { phong_id: p.chu_tri_id } : {}), homNay(), p), phong: Object.entries(phongs(n.ma_don_vi)).map(([id, ten]) => ({ id: +id, ten })) }));
  dangKy("cong-viec.thongKe", thongKe);
  dangKy("cong-viec.thongKePhong", thongKePhong);
  dangKy("cong-viec.vanDe", vanDe);
  dangKy("cong-viec.nhacViec", nhacViec);
  dangKy("cong-viec.capNhatTienDo", capNhatTienDo);
  dangKy("cong-viec.baoHoanThanh", baoHoanThanh);
  dangKy("cong-viec.xacNhan", xacNhan);

  route("GET", "/api/nhiem-vu", ({ nguoi, query }) => danhSach(nguoi, query));
  route("GET", "/api/nhiem-vu/:id", ({ nguoi, params }) => {
    const r = lam(nguoi, [lay(nguoi, params.id)])[0];
    r.lich_su = db.prepare("SELECT ngay, pct, noi_dung FROM cv_tien_do WHERE nv_id = ? ORDER BY id").all(r.id);
    return r;
  });
  route("POST", "/api/nhiem-vu", ({ nguoi, body }) => ({ id: tao(nguoi, body) }));
  route("POST", "/api/nhiem-vu/:id/xoa", ({ nguoi, params }) => xoa(nguoi, params.id));
  route("POST", "/api/nhiem-vu/:id/sua", ({ nguoi, params, body }) => sua(nguoi, params.id, body));
  dangKyBaoCao({ db, route, danhSach });
  route("POST", "/api/nhiem-vu/:id/tien-do", ({ nguoi, params, body }) => capNhatTienDo(nguoi, params.id, body.pct, body.noi_dung));
  route("POST", "/api/nhiem-vu/:id/bao-hoan-thanh", ({ nguoi, params, body }) => baoHoanThanh(nguoi, params.id, body.bang_chung));
  route("POST", "/api/nhiem-vu/:id/xac-nhan", ({ nguoi, params, body }) => xacNhan(nguoi, params.id, body.dong_y !== false, body.ly_do, body.danh_gia, body.nhan_xet));
  route("GET", "/api/thong-ke/phong", ({ nguoi }) => thongKePhong(nguoi));
  return { danhSach, tao, thongKe };
}
