import { homNay, dinhDangVN } from "../core/gio.mjs";
import { dangKy, goi, coDichVu } from "../core/dich-vu.mjs";
import { coThe, yeuCau } from "../core/quyen.mjs";
import * as nhatKy from "../core/nhat-ky.mjs";
import { trichXuatNhiemVu } from "../core/trich-xuat.mjs";

export const SCHEMA = `
CREATE TABLE IF NOT EXISTS ch_cuoc_hop (id INTEGER PRIMARY KEY AUTOINCREMENT, ma_don_vi TEXT NOT NULL, ten TEXT NOT NULL, ngay TEXT NOT NULL,
  gio TEXT, dia_diem TEXT, bien_ban TEXT);
CREATE TABLE IF NOT EXISTS ch_ket_luan (id INTEGER PRIMARY KEY AUTOINCREMENT, ma_don_vi TEXT NOT NULL, hop_id INTEGER NOT NULL REFERENCES ch_cuoc_hop(id),
  tieu_de TEXT NOT NULL, chu_tri_phong_id INTEGER, phoi_hop TEXT NOT NULL DEFAULT '[]', han TEXT, doan_goc TEXT NOT NULL,
  trang_thai TEXT NOT NULL DEFAULT 'cho-duyet', nhiem_vu_id INTEGER);
`;
const loi = (msg, status = 400) => Object.assign(new Error(msg), { status });
const jp = (s) => { try { return JSON.parse(s || "[]"); } catch { return []; } };

export function khoiTao({ db, route }) {
  db.exec(SCHEMA);
  const phongs = (ma) => db.prepare("SELECT id, ten, ten_ngan FROM dv_phong WHERE ma_don_vi = ?").all(ma).map((p) => ({ ...p, ten_ngan: jp(p.ten_ngan) }));
  const hop = (n, id) => { const r = db.prepare("SELECT * FROM ch_cuoc_hop WHERE id = ? AND ma_don_vi = ?").get(+id, n.ma_don_vi); if (!r) throw loi("Không tìm thấy cuộc họp.", 404); return r; };

  function tao(n, d) {
    yeuCau(coThe.nhapLieu(n), "Chỉ Chủ tịch/Phó Chủ tịch/Văn phòng tạo cuộc họp.");
    if (!d.ten?.trim() || !/^\d{4}-\d{2}-\d{2}$/.test(d.ngay ?? "")) throw loi("Cần tên cuộc họp và ngày (YYYY-MM-DD).");
    const r = db.prepare("INSERT INTO ch_cuoc_hop (ma_don_vi, ten, ngay, gio, dia_diem) VALUES (?,?,?,?,?)").run(n.ma_don_vi, d.ten.trim(), d.ngay, d.gio ?? null, d.dia_diem ?? null);
    nhatKy.ghi(db, { maDonVi: n.ma_don_vi, nguoiId: n.id, loai: "cuoc-hop.tao", doiTuong: r.lastInsertRowid });
    return { id: Number(r.lastInsertRowid) };
  }
  const danhSach = (n) => { yeuCau(n.vai_tro !== "quan_tri"); return db.prepare("SELECT * FROM ch_cuoc_hop WHERE ma_don_vi = ? ORDER BY ngay DESC, id DESC").all(n.ma_don_vi).map((h) => ({ ...h, ngay_vn: dinhDangVN(h.ngay) })); };
  const homNayHop = (n) => db.prepare("SELECT * FROM ch_cuoc_hop WHERE ma_don_vi = ? AND ngay = ? ORDER BY gio").all(n.ma_don_vi, homNay());

  // Tờ trình nội dung họp: dựng TỰ ĐỘNG từ dữ liệu có nguồn (nhiệm vụ tồn, chỉ tiêu lệch, đối chiếu, kết luận kỳ trước).
  function toTrinh(n, id) {
    yeuCau(coThe.xemToanDonVi(n), "Chỉ lãnh đạo/Văn phòng xem tờ trình họp.");
    const h = hop(n, id);
    const nv = goi("cong-viec.danhSach", n, { dang_mo: true });
    const kl = nv.filter((r) => r.nguon_loai === "ket-luan-hop");
    return {
      cuoc_hop: { ...h, ngay_vn: dinhDangVN(h.ngay) },
      theo_doi_ket_luan_truoc: kl.map((r) => ({ id: r.id, tieu_de: r.tieu_de, nhan: r.nhan_chu, chu_tri: r.chu_tri_ten, han: r.han_vn, tien_do: r.tien_do })),
      nhiem_vu_can_bao_cao: nv.filter((r) => r.canh_bao).map((r) => ({ id: r.id, tieu_de: r.tieu_de, nhan: r.nhan_chu, chu_tri: r.chu_tri_ten, han: r.han_vn, so_ngay_tre: r.so_ngay_tre })),
      chi_tieu_can_luu_y: goi("chi-tieu.vanDe", n),
      so_lieu_can_lam_ro: goi("bao-cao.vanDe", n),
      de_xuat_quyet_dinh: coDichVu("phan-tich.deXuat") ? goi("phan-tich.deXuat", n) : [],
      nguon: "Tự động từ sổ nhiệm vụ, chỉ tiêu và đối chiếu báo cáo — mỗi mục có mã để truy xuất.",
    };
  }
  // Biên bản → dự thảo kết luận (các ý giao việc) — luôn chờ duyệt.
  function bienBan(n, id, text) {
    yeuCau(coThe.nhapLieu(n), "Không có quyền ghi biên bản.");
    const h = hop(n, id);
    if (!text?.trim()) throw loi("Thiếu nội dung biên bản.");
    db.prepare("UPDATE ch_cuoc_hop SET bien_ban = ? WHERE id = ?").run(text, h.id);
    db.prepare("DELETE FROM ch_ket_luan WHERE hop_id = ? AND trang_thai = 'cho-duyet'").run(h.id);
    const items = trichXuatNhiemVu(text, { ngayVanBan: h.ngay, phongs: phongs(n.ma_don_vi) });
    const ins = db.prepare("INSERT INTO ch_ket_luan (ma_don_vi, hop_id, tieu_de, chu_tri_phong_id, phoi_hop, han, doan_goc) VALUES (?,?,?,?,?,?,?)");
    for (const i of items) ins.run(n.ma_don_vi, h.id, i.tieu_de, i.chu_tri_phong_id, JSON.stringify(i.phoi_hop_ids), i.han, i.doan_goc);
    const du_thao = items.map((i, k) => `${k + 1}. ${i.chu_tri_ten ? `Giao ${i.chu_tri_ten} chủ trì` : "Giao đơn vị chủ trì (chưa xác định)"}${i.phoi_hop_ten.length ? `, ${i.phoi_hop_ten.join(", ")} phối hợp` : ""}: ${i.tieu_de}${i.han ? ` — hoàn thành trước ngày ${dinhDangVN(i.han)}` : ""}.`).join("\n");
    nhatKy.ghi(db, { maDonVi: n.ma_don_vi, nguoiId: n.id, loai: "cuoc-hop.bien-ban", doiTuong: h.id });
    return { so_ket_luan: items.length, du_thao_ket_luan: du_thao, nhan: "Dự thảo — Chủ tịch xem xét, duyệt trước khi thành nhiệm vụ" };
  }
  function ketLuan(n, id) {
    yeuCau(coThe.xemToanDonVi(n));
    const h = hop(n, id); const tp = Object.fromEntries(phongs(n.ma_don_vi).map((p) => [p.id, p.ten]));
    return db.prepare("SELECT * FROM ch_ket_luan WHERE hop_id = ? ORDER BY id").all(h.id).map((k) => ({ ...k, phoi_hop: jp(k.phoi_hop), chu_tri_ten: tp[k.chu_tri_phong_id] ?? null, han_vn: dinhDangVN(k.han) }));
  }
  function duyetKetLuan(n, kid, sua = {}) {
    yeuCau(coThe.duyetTrichXuat(n), "Không có quyền duyệt kết luận.");
    const k = db.prepare("SELECT * FROM ch_ket_luan WHERE id = ? AND ma_don_vi = ?").get(+kid, n.ma_don_vi);
    if (!k) throw loi("Không tìm thấy kết luận.", 404);
    if (k.trang_thai !== "cho-duyet") throw loi("Kết luận đã được xử lý.", 409);
    const nvId = goi("cong-viec.tao", n, { tieu_de: sua.tieu_de ?? k.tieu_de, chu_tri_phong_id: sua.chu_tri_phong_id ?? k.chu_tri_phong_id, phoi_hop: sua.phoi_hop ?? jp(k.phoi_hop),
      han: sua.han !== undefined ? sua.han : k.han, nguon_loai: "ket-luan-hop", nguon_ref: `HOP#${k.hop_id}`, doan_goc: k.doan_goc });
    db.prepare("UPDATE ch_ket_luan SET trang_thai='da-duyet', nhiem_vu_id=? WHERE id=?").run(nvId, k.id);
    nhatKy.ghi(db, { maDonVi: n.ma_don_vi, nguoiId: n.id, loai: "cuoc-hop.duyet-ket-luan", doiTuong: k.id });
    return { nhiem_vu_id: nvId };
  }

  dangKy("cuoc-hop.homNay", homNayHop);
  route("GET", "/api/cuoc-hop", ({ nguoi }) => danhSach(nguoi));
  route("POST", "/api/cuoc-hop", ({ nguoi, body }) => tao(nguoi, body));
  route("GET", "/api/cuoc-hop/:id/to-trinh", ({ nguoi, params }) => toTrinh(nguoi, params.id));
  route("POST", "/api/cuoc-hop/:id/bien-ban", ({ nguoi, params, body }) => bienBan(nguoi, params.id, body.text));
  route("GET", "/api/cuoc-hop/:id/ket-luan", ({ nguoi, params }) => ketLuan(nguoi, params.id));
  route("POST", "/api/ket-luan/:id/duyet", ({ nguoi, params, body }) => duyetKetLuan(nguoi, params.id, body));
  return { tao, toTrinh };
}
