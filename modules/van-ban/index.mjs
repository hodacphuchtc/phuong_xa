import { execFileSync } from "node:child_process";
import { mkdirSync, writeFileSync, unlinkSync, existsSync } from "node:fs";
import { join } from "node:path";
import { homNay, dinhDangVN } from "../core/gio.mjs";
import { dangKy, goi } from "../core/dich-vu.mjs";
import { coThe, dkDoMat, yeuCau, xemHanChe } from "../core/quyen.mjs";
import * as nhatKy from "../core/nhat-ky.mjs";
import { kiemTraNap } from "../core/cong-do-mat.mjs";
import { anDanh } from "../core/an-danh.mjs";
import { trichXuatNhiemVu } from "../core/trich-xuat.mjs";
import { timTrongVault } from "../core/vault.mjs";
import { duongNao } from "../core/duong-nao.mjs";

export const SCHEMA = `
CREATE TABLE IF NOT EXISTS vb_van_ban (id INTEGER PRIMARY KEY AUTOINCREMENT, ma_don_vi TEXT NOT NULL, so_hieu TEXT, trich_yeu TEXT NOT NULL,
  ngay TEXT NOT NULL, co_quan TEXT, do_mat TEXT NOT NULL, noi_dung TEXT NOT NULL, ten_tep TEXT, ngay_nap TEXT NOT NULL, nguoi_nap INTEGER);
CREATE TABLE IF NOT EXISTS vb_de_xuat (id INTEGER PRIMARY KEY AUTOINCREMENT, ma_don_vi TEXT NOT NULL, van_ban_id INTEGER NOT NULL REFERENCES vb_van_ban(id),
  tieu_de TEXT NOT NULL, chu_tri_phong_id INTEGER, phoi_hop TEXT NOT NULL DEFAULT '[]', han TEXT, do_tin_cay TEXT, doan_goc TEXT NOT NULL,
  trang_thai TEXT NOT NULL DEFAULT 'cho-duyet', nhiem_vu_id INTEGER);
`;
const loi = (msg, status = 400) => Object.assign(new Error(msg), { status });
const jp = (s) => { try { return JSON.parse(s || "[]"); } catch { return []; } };

// Đọc chữ từ .docx (unzip nằm sẵn trên macOS) hoặc .txt/.md; PDF chưa hỗ trợ — báo rõ, không đoán.
export function docChuTuTep(ten, buf, thuMucTam) {
  const duoi = ten.toLowerCase().split(".").pop();
  if (["txt", "md", "csv"].includes(duoi)) return buf.toString("utf8");
  if (duoi === "docx") {
    mkdirSync(thuMucTam, { recursive: true });
    const tam = join(thuMucTam, `up-${Date.now()}-${Math.random().toString(36).slice(2)}.docx`);
    writeFileSync(tam, buf);
    try {
      const xml = execFileSync("unzip", ["-p", tam, "word/document.xml"], { maxBuffer: 64 << 20 }).toString("utf8");
      return xml.replace(/<\/w:p>/g, "\n").replace(/<w:tab\/>/g, "\t").replace(/<[^>]+>/g, "")
        .replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&apos;/g, "'");
    } finally { if (existsSync(tam)) unlinkSync(tam); }
  }
  throw loi(`Định dạng .${duoi} chưa hỗ trợ — dùng .docx, .txt hoặc dán nội dung.`);
}

export function khoiTao({ db, route, goc }) {
  db.exec(SCHEMA);
  const phongs = (ma) => db.prepare("SELECT id, ten, ten_ngan FROM dv_phong WHERE ma_don_vi = ?").all(ma).map((p) => ({ ...p, ten_ngan: jp(p.ten_ngan) }));
  const tenPhong = (ma) => Object.fromEntries(phongs(ma).map((p) => [p.id, p.ten]));

  function nap(n, d) {
    yeuCau(coThe.nhapLieu(n), "Chỉ Chủ tịch/Phó Chủ tịch/Văn phòng được nạp văn bản.");
    let noiDung = d.noi_dung;
    if (!noiDung && d.tep_base64) noiDung = docChuTuTep(d.ten_tep ?? "tep.txt", Buffer.from(d.tep_base64, "base64"), join(goc, "data", "tmp"));
    if (!noiDung?.trim()) throw loi("Thiếu nội dung văn bản.");
    if (!d.trich_yeu?.trim()) throw loi("Thiếu trích yếu.");
    const cong = kiemTraNap({ do_mat: d.do_mat, noi_dung: noiDung, ten_tep: d.ten_tep ?? "" });
    if (!cong.ok) { nhatKy.ghi(db, { maDonVi: n.ma_don_vi, nguoiId: n.id, loai: "van-ban.tu-choi-do-mat" }); throw loi(cong.ly_do, 422); }
    if (d.do_mat === "han-che") yeuCau(xemHanChe(n), "Chỉ Chủ tịch được nạp văn bản mức hạn chế.");
    const ngay = d.ngay ?? homNay();
    const r = db.prepare(`INSERT INTO vb_van_ban (ma_don_vi, so_hieu, trich_yeu, ngay, co_quan, do_mat, noi_dung, ten_tep, ngay_nap, nguoi_nap) VALUES (?,?,?,?,?,?,?,?,?,?)`)
      .run(n.ma_don_vi, d.so_hieu ?? null, d.trich_yeu.trim(), ngay, d.co_quan ?? null, d.do_mat, noiDung, d.ten_tep ?? null, homNay(), n.id);
    const id = Number(r.lastInsertRowid);
    nhatKy.ghi(db, { maDonVi: n.ma_don_vi, nguoiId: n.id, loai: "van-ban.nap", doiTuong: id });
    const soDeXuat = trichXuat(n, id);
    return { id, so_de_xuat: soDeXuat };
  }
  function trichXuat(n, id) {
    const vb = layVb(n, id);
    // Bản đưa cho bộ trích xuất đã ẩn danh hóa — khi thay bằng AI ngoài, đây là đầu vào duy nhất được gửi đi.
    const items = trichXuatNhiemVu(anDanh(vb.noi_dung), { ngayVanBan: vb.ngay, phongs: phongs(n.ma_don_vi) });
    db.prepare("DELETE FROM vb_de_xuat WHERE van_ban_id = ? AND trang_thai = 'cho-duyet'").run(vb.id);
    const ins = db.prepare(`INSERT INTO vb_de_xuat (ma_don_vi, van_ban_id, tieu_de, chu_tri_phong_id, phoi_hop, han, do_tin_cay, doan_goc) VALUES (?,?,?,?,?,?,?,?)`);
    for (const i of items) ins.run(n.ma_don_vi, vb.id, i.tieu_de, i.chu_tri_phong_id, JSON.stringify(i.phoi_hop_ids), i.han, i.do_tin_cay, i.doan_goc);
    return items.length;
  }
  function layVb(n, id) {
    const r = db.prepare(`SELECT * FROM vb_van_ban WHERE id = ? AND ma_don_vi = ? AND ${dkDoMat(n)}`).get(+id, n.ma_don_vi);
    if (!r) throw loi("Không tìm thấy văn bản (hoặc bạn không có quyền xem).", 404);
    return r;
  }
  function danhSach(n) {
    yeuCau(n.vai_tro !== "quan_tri", "Quản trị hệ thống không xem nội dung văn bản.");
    return db.prepare(`SELECT v.id, v.so_hieu, v.trich_yeu, v.ngay, v.co_quan, v.do_mat, v.ten_tep,
      (SELECT COUNT(*) FROM vb_de_xuat d WHERE d.van_ban_id = v.id AND d.trang_thai='cho-duyet') AS cho_duyet,
      (SELECT COUNT(*) FROM vb_de_xuat d WHERE d.van_ban_id = v.id AND d.trang_thai='da-duyet') AS da_duyet
      FROM vb_van_ban v WHERE ma_don_vi = ? AND ${dkDoMat(n, "v.do_mat")} ORDER BY ngay DESC, id DESC`).all(n.ma_don_vi)
      .map((v) => ({ ...v, ngay_vn: dinhDangVN(v.ngay) }));
  }
  function deXuat(n, trangThai = "cho-duyet") {
    yeuCau(coThe.duyetTrichXuat(n), "Không có quyền xem đề xuất trích xuất.");
    const tp = tenPhong(n.ma_don_vi);
    return db.prepare(`SELECT d.*, v.so_hieu, v.trich_yeu FROM vb_de_xuat d JOIN vb_van_ban v ON v.id = d.van_ban_id
      WHERE d.ma_don_vi = ? AND d.trang_thai = ? AND ${dkDoMat(n, "v.do_mat")} ORDER BY d.id`).all(n.ma_don_vi, trangThai)
      .map((d) => ({ ...d, phoi_hop: jp(d.phoi_hop), chu_tri_ten: tp[d.chu_tri_phong_id] ?? null, phoi_hop_ten: jp(d.phoi_hop).map((i) => tp[i]).filter(Boolean), han_vn: dinhDangVN(d.han) }));
  }
  function duyet(n, id, sua = {}) {
    yeuCau(coThe.duyetTrichXuat(n), "Không có quyền duyệt.");
    const d = db.prepare("SELECT d.*, v.do_mat, v.so_hieu FROM vb_de_xuat d JOIN vb_van_ban v ON v.id = d.van_ban_id WHERE d.id = ? AND d.ma_don_vi = ?").get(+id, n.ma_don_vi);
    if (!d) throw loi("Không tìm thấy đề xuất.", 404);
    if (d.do_mat === "han-che") yeuCau(xemHanChe(n), "Chỉ Chủ tịch duyệt đề xuất từ văn bản hạn chế.");
    if (d.trang_thai !== "cho-duyet") throw loi("Đề xuất đã được xử lý.", 409);
    const nvId = goi("cong-viec.tao", n, {
      tieu_de: sua.tieu_de ?? d.tieu_de, chu_tri_phong_id: sua.chu_tri_phong_id ?? d.chu_tri_phong_id, phoi_hop: sua.phoi_hop ?? jp(d.phoi_hop),
      han: sua.han !== undefined ? sua.han : d.han, nguon_loai: "van-ban", nguon_ref: `VB#${d.van_ban_id}${d.so_hieu ? ` ${d.so_hieu}` : ""}`,
      do_mat: d.do_mat === "han-che" ? "han-che" : "noi-bo", doan_goc: d.doan_goc,
    });
    db.prepare("UPDATE vb_de_xuat SET trang_thai='da-duyet', nhiem_vu_id=? WHERE id=?").run(nvId, d.id);
    nhatKy.ghi(db, { maDonVi: n.ma_don_vi, nguoiId: n.id, loai: "van-ban.duyet-de-xuat", doiTuong: d.id });
    return { nhiem_vu_id: nvId };
  }
  function bo(n, id) {
    yeuCau(coThe.duyetTrichXuat(n), "Không có quyền.");
    const r = db.prepare("UPDATE vb_de_xuat SET trang_thai='bo-qua' WHERE id=? AND ma_don_vi=? AND trang_thai='cho-duyet'").run(+id, n.ma_don_vi);
    if (!r.changes) throw loi("Không tìm thấy đề xuất đang chờ.", 404);
    return { ok: true };
  }
  // Tra cứu: văn bản trong CSDL + vault đơn vị (BO_NAO/<ma>) + vault CHUNG; mỗi kết quả có nguồn. Vault bị khóa vào đúng gốc.
  function tim(n, cau) {
    yeuCau(n.vai_tro !== "quan_tri", "Quản trị hệ thống không tra cứu nội dung.");
    const kws = String(cau ?? "").normalize("NFC").toLowerCase().split(/\s+/).filter((w) => w.length > 1);
    const kq = [];
    for (const v of db.prepare(`SELECT id, so_hieu, trich_yeu, noi_dung FROM vb_van_ban WHERE ma_don_vi = ? AND ${dkDoMat(n)}`).all(n.ma_don_vi)) {
      const t = `${v.trich_yeu} ${v.noi_dung}`.normalize("NFC").toLowerCase();
      const diem = kws.reduce((s, w) => s + (t.includes(w) ? 1 : 0), 0);
      if (kws.length && diem >= Math.max(1, Math.ceil(kws.length / 2))) {
        const i = Math.max(0, t.indexOf(kws.find((w) => t.includes(w))));
        kq.push({ diem, nguon: `Văn bản đơn vị · ${v.so_hieu ?? `#${v.id}`}`, loai: "van-ban", ref: v.id, trich: v.noi_dung.replace(/\s+/g, " ").slice(Math.max(0, i - 30), i + 200) });
      }
    }
    // Bộ não theo cây (ADR-004): vault đơn vị mình + vault chung thành phố + vault chung cả nước; chỉ đọc đúng các gốc này.
    for (const g of duongNao(db, n, goc)) {
      for (const k of timTrongVault(g.duong, cau, { xemHanChe: xemHanChe(n), vaiTro: n.vai_that ?? n.vai_tro, nguon: g.nhan })) kq.push({ ...k, loai: g.cap === "phuong-xa" ? "vault" : "chung", ref: k.tep });
    }
    nhatKy.ghi(db, { maDonVi: n.ma_don_vi, nguoiId: n.id, loai: "tra-cuu" }); // không ghi nội dung câu hỏi
    return kq.sort((a, b) => b.diem - a.diem).slice(0, 8);
  }

  dangKy("van-ban.tim", tim);
  dangKy("van-ban.thongKe", (n) => ({ tong: danhSach(n).length, cho_duyet: coThe.duyetTrichXuat(n) ? deXuat(n).length : 0 }));

  route("GET", "/api/van-ban", ({ nguoi }) => danhSach(nguoi));
  route("POST", "/api/van-ban", ({ nguoi, body }) => nap(nguoi, body));
  route("GET", "/api/van-ban/:id", ({ nguoi, params }) => { const v = layVb(nguoi, params.id); nhatKy.ghi(db, { maDonVi: nguoi.ma_don_vi, nguoiId: nguoi.id, loai: "van-ban.xem", doiTuong: v.id }); return v; });
  route("POST", "/api/van-ban/:id/trich-xuat", ({ nguoi, params }) => { yeuCau(coThe.duyetTrichXuat(nguoi)); return { so_de_xuat: trichXuat(nguoi, params.id) }; });
  route("GET", "/api/de-xuat-nv", ({ nguoi, query }) => deXuat(nguoi, query.trang_thai ?? "cho-duyet"));
  route("POST", "/api/de-xuat-nv/:id/duyet", ({ nguoi, params, body }) => duyet(nguoi, params.id, body));
  route("POST", "/api/de-xuat-nv/:id/bo", ({ nguoi, params }) => bo(nguoi, params.id));
  route("GET", "/api/tra-cuu", ({ nguoi, query }) => tim(nguoi, query.q));
  return { nap, tim };
}
