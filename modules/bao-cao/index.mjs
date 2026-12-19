import { homNay, kyBaoCao, congNgay, dinhDangVN, soNgay } from "../core/gio.mjs";
import { dangKy, goi, coDichVu } from "../core/dich-vu.mjs";
import { coThe, yeuCau } from "../core/quyen.mjs";
import * as nhatKy from "../core/nhat-ky.mjs";
import cfg from "../core/cau-hinh.mjs";
import { join } from "node:path";
import { doiChieu, kyTruoc, hanNop } from "./doi-chieu.mjs";
import { docCsv, docXlsx, soVN } from "../core/doc-bang.mjs";

export const SCHEMA = `
CREATE TABLE IF NOT EXISTS bc_bao_cao (id INTEGER PRIMARY KEY AUTOINCREMENT, ma_don_vi TEXT NOT NULL, phong_id INTEGER NOT NULL, ky TEXT NOT NULL,
  han_nop TEXT NOT NULL, ngay_nop TEXT NOT NULL, ten_tep TEXT, nguoi_nap INTEGER, so_dong_doc INTEGER, canh_bao TEXT);
`;
const loi = (msg, status = 400) => Object.assign(new Error(msg), { status });
const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

export function khoiTao({ db, route, goc }) {
  db.exec(SCHEMA);
  const phongTen = (ma) => Object.fromEntries(db.prepare("SELECT id, ten FROM dv_phong WHERE ma_don_vi=?").all(ma).map((p) => [p.id, p.ten]));
  const baoCaos = (ma) => db.prepare("SELECT * FROM bc_bao_cao WHERE ma_don_vi = ?").all(ma);

  // Nạp báo cáo phòng (CSV/XLSX: cột 1 = mã chỉ tiêu, cột cuối = giá trị) → ghi số liệu qua dịch vụ của chi-tieu, mỗi số kèm "tệp + ô".
  function nap(n, d) {
    yeuCau(coThe.nhapLieu(n), "Chỉ Chủ tịch/Phó Chủ tịch/Văn phòng được nạp báo cáo.");
    if (!/^\d{4}-\d{2}$/.test(d.ky ?? "")) throw loi("Kỳ phải dạng YYYY-MM.");
    const ph = phongTen(n.ma_don_vi);
    if (!ph[d.phong_id]) throw loi("Phòng không thuộc đơn vị.", 404);
    const ten = d.ten_tep ?? "bao-cao.csv";
    let rows;
    if (d.csv != null) rows = docCsv(String(d.csv));
    else if (d.tep_base64) rows = /\.xlsx$/i.test(ten) ? docXlsx(Buffer.from(d.tep_base64, "base64"), join(goc, "data", "tmp")) : docCsv(Buffer.from(d.tep_base64, "base64").toString("utf8"));
    else throw loi("Thiếu nội dung báo cáo.");
    const dm = new Map(goi("chi-tieu.danhMuc", n).map((c) => [c.ma.toLowerCase(), c]));
    const canhBao = []; let doc = 0;
    const r = db.prepare("INSERT INTO bc_bao_cao (ma_don_vi, phong_id, ky, han_nop, ngay_nop, ten_tep, nguoi_nap) VALUES (?,?,?,?,?,?,?)")
      .run(n.ma_don_vi, +d.phong_id, d.ky, hanNop(d.ky), d.ngay_nop ?? homNay(), ten, n.id);
    const bcId = Number(r.lastInsertRowid);
    for (const row of rows) {
      const ma = row[0]?.v?.trim().toLowerCase(); const cuoi = row[row.length - 1];
      if (!ma || row.length < 2) continue;
      const ct = dm.get(ma);
      const val = soVN(cuoi.v);
      if (!ct) { if (!Number.isNaN(val)) canhBao.push(`Mã chỉ tiêu lạ "${row[0].v}" (${row[0].ref}) — bỏ qua.`); continue; }
      if (Number.isNaN(val)) { canhBao.push(`Ô ${cuoi.ref} không phải số.`); continue; }
      goi("chi-tieu.ghiSoLieu", n, { chi_tieu_id: ct.id, ky: d.ky, phong_id: +d.phong_id, gia_tri: val, nguon: `${ten} ô ${cuoi.ref}`, bao_cao_id: bcId });
      doc++;
    }
    db.prepare("UPDATE bc_bao_cao SET so_dong_doc = ?, canh_bao = ? WHERE id = ?").run(doc, JSON.stringify(canhBao), bcId);
    nhatKy.ghi(db, { maDonVi: n.ma_don_vi, nguoiId: n.id, loai: "bao-cao.nap", doiTuong: bcId });
    return { id: bcId, so_dong_doc: doc, canh_bao: canhBao };
  }
  function doiChieuKy(n, ky = kyBaoCao()) {
    yeuCau(coThe.xemToanDonVi(n), "Chỉ lãnh đạo/Văn phòng xem đối chiếu.");
    return doiChieu({ ky, hom: homNay(), chiTieus: goi("chi-tieu.danhMuc", n), soLieu: goi("chi-tieu.soLieuKy", n, ky),
      soLieuTruoc: goi("chi-tieu.soLieuKy", n, kyTruoc(ky)), baoCaos: baoCaos(n.ma_don_vi), phongTen: phongTen(n.ma_don_vi) });
  }
  // Bảng đánh giá phòng: công thức điểm cần chú ý công khai để kiểm tra.
  const CONG_THUC = "điểm cần chú ý = 5×tồn đọng + 3×quá hạn + 4×chưa nộp BC + 2×nộp trễ + 3×số liệu lệch/thiếu của phòng (càng cao càng cần chỉ đạo)";
  function danhGiaPhong(n, ky = kyBaoCao()) {
    const tk = goi("cong-viec.thongKePhong", n);
    const co = doiChieuKy(n, ky);
    return tk.map((p) => {
      const cp = co.filter((c) => c.phong_id === p.phong_id);
      const chuaNop = cp.filter((c) => c.loai === "chua-nop").length, nopTre = cp.filter((c) => c.loai === "nop-tre").length;
      const lechPhong = co.filter((c) => ["thieu", "khong-thong-nhat", "tong-khong-khop"].includes(c.loai) && (c.mo_ta.includes(p.ten) || (c.nguon || []).some((x) => x.nguon_phong === p.ten))).length;
      const diem = 5 * p.ton_dong + 3 * p.qua_han + 4 * chuaNop + 2 * nopTre + 3 * lechPhong;
      return { ...p, bao_cao_chua_nop: chuaNop, bao_cao_tre: nopTre, so_lieu_loi: lechPhong, diem_can_chu_y: diem, cong_thuc: CONG_THUC };
    }).sort((a, b) => b.diem_can_chu_y - a.diem_can_chu_y);
  }

  function khoang(loai, hom) {
    const [y, m] = hom.split("-").map(Number);
    const dau = { ngay: hom, tuan: congNgay(hom, -6), thang: `${y}-${String(m).padStart(2, "0")}-01`, quy: `${y}-${String(Math.floor((m - 1) / 3) * 3 + 1).padStart(2, "0")}-01`, "6-thang": `${y}-01-01`, "9-thang": `${y}-01-01`, nam: `${y}-01-01` }[loai];
    if (!dau) throw loi(`Kỳ báo cáo không hợp lệ (hợp lệ: ${cfg.kyBaoCao.join(", ")}).`);
    return { tu: dau, den: hom };
  }
  const NHAN_KY = { ngay: "ngày", tuan: "tuần", thang: "tháng", quy: "quý", "6-thang": "6 tháng đầu năm", "9-thang": "9 tháng đầu năm", nam: "năm" };
  function dieuHanh(n, loai = "tuan") {
    yeuCau(coThe.xemToanDonVi(n), "Chỉ lãnh đạo/Văn phòng xuất báo cáo điều hành.");
    const hom = homNay(), kh = khoang(loai, hom), ky = kyBaoCao(hom);
    const nv = goi("cong-viec.danhSach", n, {});
    const xong = nv.filter((r) => r.ngay_hoan_thanh && r.ngay_hoan_thanh >= kh.tu && r.ngay_hoan_thanh <= kh.den);
    const ct = goi("chi-tieu.danhSach", n, ky);
    const dc = doiChieuKy(n, ky);
    let deXuat = []; if (coDichVu("phan-tich.deXuat")) deXuat = goi("phan-tich.deXuat", n);
    const baoCao = {
      loai, nhan_ky: NHAN_KY[loai], tu: kh.tu, den: kh.den, tao_ngay: hom,
      nhiem_vu: { tong: nv.length, dang_mo: nv.filter((r) => r.dang_mo).length, hoan_thanh_trong_ky: xong.length,
        sap_han: nv.filter((r) => r.nhan === "sap-han"), qua_han: nv.filter((r) => r.nhan === "qua-han"), ton_dong: nv.filter((r) => r.nhan === "ton-dong") },
      chi_tieu: ct.filter((c) => c.danh_gia.co_so_lieu).map((c) => ({ ma: c.ma, ten: c.ten, linh_vuc: c.linh_vuc, thuc_hien: c.danh_gia.thuc_hien, ky_vong: c.danh_gia.ky_vong, ke_hoach_nam: c.ke_hoach_nam,
        ty_le: c.danh_gia.ty_le_so_voi_ky_vong, muc: c.danh_gia.muc, xu_huong: c.xu_huong.nhan, du_bao: c.du_bao.co_du_bao ? c.du_bao : null, nguon: c.nguon_moi_nhat })),
      doi_chieu: dc, danh_gia_phong: danhGiaPhong(n, ky), de_xuat_quyet_dinh: deXuat,
    };
    nhatKy.ghi(db, { maDonVi: n.ma_don_vi, nguoiId: n.id, loai: "bao-cao.xuat", doiTuong: loai });
    return baoCao;
  }
  const MUC = { dat: "Đạt", "theo-ke-hoach": "Theo kế hoạch", "nguy-co": "Có nguy cơ", cham: "Chậm" };
  function html(bc, tenDonVi) {
    const nvRow = (r) => `<tr><td>#${r.id}</td><td>${esc(r.tieu_de)}</td><td>${esc(r.chu_tri_ten ?? "—")}</td><td>${esc(r.han_vn)}</td><td>${esc(r.nhan_chu)}${r.so_ngay_tre ? ` (${r.so_ngay_tre} ngày)` : ""}</td></tr>`;
    const bang = (ds) => (ds.length ? `<table><tr><th>Mã</th><th>Nhiệm vụ</th><th>Chủ trì</th><th>Hạn</th><th>Tình trạng</th></tr>${ds.map(nvRow).join("")}</table>` : "<p><i>Không có.</i></p>");
    return `<!DOCTYPE html><html lang="vi"><head><meta charset="utf-8"><title>Báo cáo điều hành ${esc(bc.nhan_ky)}</title>
<style>body{font-family:'Times New Roman',serif;font-size:14pt;max-width:820px;margin:24px auto;line-height:1.4}h1{text-align:center;font-size:16pt}h2{font-size:14pt;margin-top:18px}table{border-collapse:collapse;width:100%;font-size:12pt}td,th{border:1px solid #444;padding:4px 6px;text-align:left}.nguon{font-size:10pt;color:#555}.mau{color:#b45309}</style></head><body>
<h1>BÁO CÁO ĐIỀU HÀNH ${esc(bc.nhan_ky.toUpperCase())}<br>${esc(tenDonVi)}</h1><p style="text-align:center">Từ ${dinhDangVN(bc.tu)} đến ${dinhDangVN(bc.den)} · Lập ngày ${dinhDangVN(bc.tao_ngay)} · <span class="mau">Hệ thống lập tự động — số liệu có nguồn ở cuối mục</span></p>
<h2>I. Tình hình thực hiện nhiệm vụ</h2><p>Tổng ${bc.nhiem_vu.tong} nhiệm vụ; đang thực hiện ${bc.nhiem_vu.dang_mo}; hoàn thành trong kỳ ${bc.nhiem_vu.hoan_thanh_trong_ky}.</p>
<h3>Tồn đọng kéo dài</h3>${bang(bc.nhiem_vu.ton_dong)}<h3>Quá hạn</h3>${bang(bc.nhiem_vu.qua_han)}<h3>Sắp đến hạn</h3>${bang(bc.nhiem_vu.sap_han)}
<h2>II. Chỉ tiêu kinh tế – xã hội</h2>${bc.chi_tieu.length ? `<table><tr><th>Chỉ tiêu</th><th>Thực hiện</th><th>Kỳ vọng</th><th>Mức</th><th>Dự báo cuối năm</th><th>Nguồn</th></tr>${bc.chi_tieu.map((c) => `<tr><td>${esc(c.ten)}</td><td>${c.thuc_hien}</td><td>${Math.round(c.ky_vong * 100) / 100}</td><td>${MUC[c.muc]}</td><td>${c.du_bao ? `${c.du_bao.du_bao_cuoi_nam} (${c.du_bao.kha_nang_dat === "co-the-dat" ? "có thể đạt" : "khó đạt"}, tin cậy ${c.du_bao.tin_cay})` : "—"}</td><td class="nguon">${esc(c.nguon ?? "")}</td></tr>`).join("")}</table>` : "<p><i>Chưa có số liệu.</i></p>"}
<h2>III. Đối chiếu số liệu báo cáo các phòng</h2>${bc.doi_chieu.length ? `<ul>${bc.doi_chieu.map((c) => `<li><b>${esc(c.nhan)}:</b> ${esc(c.mo_ta)} <span class="nguon">${esc((c.nguon || []).map((x) => x.nguon ?? x.bao_cao).filter(Boolean).join("; "))}</span></li>`).join("")}</ul>` : "<p><i>Không phát hiện sai lệch.</i></p>"}
<h2>IV. Đánh giá các phòng, đơn vị</h2><table><tr><th>Phòng</th><th>Nhiệm vụ</th><th>Hoàn thành đúng hạn</th><th>Quá hạn</th><th>Tồn đọng</th><th>BC trễ/chưa nộp</th><th>Điểm cần chú ý</th></tr>${bc.danh_gia_phong.map((p) => `<tr><td>${esc(p.ten)}</td><td>${p.tong}</td><td>${p.dung_han_pct == null ? "—" : `${p.dung_han_pct}%`}</td><td>${p.qua_han}</td><td>${p.ton_dong}</td><td>${p.bao_cao_tre}/${p.bao_cao_chua_nop}</td><td>${p.diem_can_chu_y}</td></tr>`).join("")}</table>
<p class="nguon">Công thức điểm: ${esc(bc.danh_gia_phong[0]?.cong_thuc ?? "")}</p>
<h2>V. Nội dung đề nghị Chủ tịch xem xét, quyết định</h2><p class="mau"><i>Gợi ý của hệ thống — Chủ tịch quyết định.</i></p>${bc.de_xuat_quyet_dinh.length ? `<ol>${bc.de_xuat_quyet_dinh.map((d) => `<li><b>${esc(d.tieu_de)}</b> — ${esc(d.can_cu)}<br>Lựa chọn: ${esc(d.lua_chon.join(" · "))}</li>`).join("")}</ol>` : "<p><i>Không có.</i></p>"}
</body></html>`;
  }

  dangKy("bao-cao.doiChieu", doiChieuKy);
  dangKy("bao-cao.danhGiaPhong", danhGiaPhong);
  dangKy("bao-cao.vanDe", (n, ky) => doiChieuKy(n, ky).filter((c) => c.muc === "cao").map((c) => ({ loai: c.loai, nhan: c.nhan, mo_ta: c.mo_ta, nguon: c.nguon })));

  route("POST", "/api/bao-cao/nap", ({ nguoi, body }) => nap(nguoi, body));
  route("GET", "/api/bao-cao/doi-chieu", ({ nguoi, query }) => doiChieuKy(nguoi, query.ky || kyBaoCao()));
  route("GET", "/api/bao-cao/danh-gia-phong", ({ nguoi, query }) => danhGiaPhong(nguoi, query.ky || kyBaoCao()));
  route("GET", "/api/bao-cao/dieu-hanh", ({ nguoi, query }) => dieuHanh(nguoi, query.loai || "tuan"));
  route("GET", "/api/bao-cao/xuat", ({ nguoi, query }) => {
    const bc = dieuHanh(nguoi, query.loai || "tuan");
    const ten = db.prepare("SELECT ten FROM dv_don_vi WHERE ma = ?").get(nguoi.ma_don_vi)?.ten ?? nguoi.ma_don_vi;
    return { _html: html(bc, ten), _ten: `bao-cao-dieu-hanh-${bc.loai}-${bc.den}.doc` };
  });
  route("GET", "/api/bao-cao/danh-sach", ({ nguoi }) => { yeuCau(coThe.xemToanDonVi(nguoi)); const ph = phongTen(nguoi.ma_don_vi); return baoCaos(nguoi.ma_don_vi).map((b) => ({ ...b, phong: ph[b.phong_id], canh_bao: JSON.parse(b.canh_bao || "[]") })); });
  return { nap, doiChieuKy };
}
