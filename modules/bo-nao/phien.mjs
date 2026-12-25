// Lưu phiên chat bộ não + tài liệu đã tạo (ADR-007, PLAN 15). CHỈ người tạo xem được; mỗi lần mở kiểm lại chủ, đơn vị, mức được xem.
// Nội dung hỏi–đáp chỉ nằm trong ba bảng bn_phien/bn_tin/bn_tep (nhật ký không ghi nội dung). Dọn theo hạn chỉ đụng tệp có ghi trong bn_tep.
import { existsSync, readFileSync, rmSync, statSync } from "node:fs";
import { join } from "node:path";
import { dangKy } from "../core/dich-vu.mjs";
import { yeuCau, xemHanChe } from "../core/quyen.mjs";
import { homNay } from "../core/gio.mjs";
import * as nhatKy from "../core/nhat-ky.mjs";
import { DINH_DANG } from "../core/xuat/chung.mjs";
import cfgNao from "./cau-hinh.mjs";

const loi = (m, status = 400) => Object.assign(new Error(m), { status });
export const SCHEMA_PHIEN = `
CREATE TABLE IF NOT EXISTS bn_phien (id INTEGER PRIMARY KEY AUTOINCREMENT, ma_don_vi TEXT NOT NULL, nguoi_id INTEGER NOT NULL, ten TEXT NOT NULL,
  ghim INTEGER NOT NULL DEFAULT 0, tao_luc TEXT NOT NULL, dung_luc TEXT NOT NULL);
CREATE INDEX IF NOT EXISTS bn_idx_phien ON bn_phien(nguoi_id, ghim, dung_luc);
CREATE TABLE IF NOT EXISTS bn_tin (id INTEGER PRIMARY KEY AUTOINCREMENT, phien_id INTEGER NOT NULL, cau TEXT NOT NULL, loai TEXT NOT NULL,
  du_lieu TEXT NOT NULL, han_che INTEGER NOT NULL DEFAULT 0, ngay TEXT NOT NULL, luc TEXT NOT NULL);
CREATE INDEX IF NOT EXISTS bn_idx_tin ON bn_tin(phien_id, id);
CREATE TABLE IF NOT EXISTS bn_tep (id INTEGER PRIMARY KEY AUTOINCREMENT, tin_id INTEGER NOT NULL, loai TEXT NOT NULL, ten TEXT NOT NULL,
  dinh_dang TEXT NOT NULL, kich_thuoc INTEGER NOT NULL, tieu_de TEXT, tao_luc TEXT NOT NULL);
CREATE INDEX IF NOT EXISTS bn_idx_tep ON bn_tep(tin_id);
`;

/** `dungTep(n, r, ngay, dinh_dang)` → Buffer|string: dựng lại tệp tra cứu từ câu trả lời đã lưu. */
export function dangKyPhien({ db, route, goc, dungTep, ghiTepDia, coNgoai = () => false }) {
  db.exec(SCHEMA_PHIEN);
  const H = cfgNao.phien;
  const thuMuc = (ma) => join(goc, "OUTPUT", ma, "bo-nao-tra-cuu");
  const chan = (n) => yeuCau(n.vai_tro !== "quan_tri", "Quản trị hệ thống không xem phiên chat.");
  const bayGio = () => new Date().toISOString();
  const dia = (id) => `/api/bo-nao/tai?id=${id}`;
  const the = (t) => ({ ten: t.ten, dinh_dang: t.dinh_dang, kich_thuoc: t.kich_thuoc, tieu_de: t.tieu_de ?? undefined,
    xem_url: t.loai === "xuat" ? `${dia(t.id)}&xem=1` : undefined, tai_url: `${dia(t.id)}&tai=1` });

  const phienCua = (n, id) => db.prepare("SELECT * FROM bn_phien WHERE id = ? AND nguoi_id = ? AND ma_don_vi = ?").get(Number(id) || 0, n.id, n.ma_don_vi);
  const phaiCo = (n, id) => { chan(n); const p = phienCua(n, id); if (!p) throw loi("Không tìm thấy phiên chat.", 404); return p; };

  const khoaTen = (n, phienId) => !xemHanChe(n) && !!db.prepare("SELECT 1 FROM bn_tin WHERE phien_id = ? AND han_che = 1").get(phienId);
  const tenHien = (n, phienId, ten) => (khoaTen(n, phienId) ? "🔒 Phiên có nội dung chỉ Chủ tịch" : ten);

  /** Ghi một lượt vào phiên của chính người dùng (phiên không có hoặc không phải của họ → tạo phiên mới). */
  function ghiTin(n, { phien, cau, loai, duLieu, hanChe }) {
    const hien = String(cau ?? "").trim().slice(0, 500) || "Đính kèm tệp", luc = bayGio();
    let id = phienCua(n, phien)?.id;
    if (!id) id = Number(db.prepare("INSERT INTO bn_phien (ma_don_vi, nguoi_id, ten, tao_luc, dung_luc) VALUES (?,?,?,?,?)").run(n.ma_don_vi, n.id, hien.replace(/^(?:nạp|ghi nhớ|nhớ|lưu bộ não)\s*[:：]\s*/i, "").slice(0, 60), luc, luc).lastInsertRowid);
    else db.prepare("UPDATE bn_phien SET dung_luc = ? WHERE id = ?").run(luc, id);
    const tin = Number(db.prepare("INSERT INTO bn_tin (phien_id, cau, loai, du_lieu, han_che, ngay, luc) VALUES (?,?,?,?,?,?,?)")
      .run(id, hien, loai, JSON.stringify(duLieu), hanChe ? 1 : 0, homNay(), luc).lastInsertRowid);
    return { phien_id: id, tin };
  }

  /** Ghi đè nội dung một lượt (đã qua tinCua), vd thêm phần nguồn ngoài. */
  const capNhatTin = (tinId, duLieu) => db.prepare("UPDATE bn_tin SET du_lieu = ? WHERE id = ?").run(JSON.stringify(duLieu), tinId);

  // Lượt của chính người đó, còn đủ quyền xem.
  function tinCua(n, tinId) {
    chan(n);
    const t = db.prepare("SELECT t.* FROM bn_tin t JOIN bn_phien p ON p.id = t.phien_id WHERE t.id = ? AND p.nguoi_id = ? AND p.ma_don_vi = ?").get(Number(tinId) || 0, n.id, n.ma_don_vi);
    if (!t) throw loi("Không tìm thấy câu trả lời.", 404);
    if (t.han_che && !xemHanChe(n)) throw loi("Bạn không còn quyền xem nội dung “chỉ Chủ tịch”.", 403);
    return t;
  }

  /** Ghi tệp đã tạo vào lượt (mỗi định dạng một dòng), trả thẻ tệp. */
  function ghiTep(tinId, { loai, ten, dinh_dang, kich_thuoc, tieu_de = null }) {
    let id = db.prepare("SELECT id FROM bn_tep WHERE tin_id = ? AND dinh_dang = ?").get(tinId, dinh_dang)?.id;
    if (id) db.prepare("UPDATE bn_tep SET ten = ?, kich_thuoc = ?, tao_luc = ? WHERE id = ?").run(ten, kich_thuoc, bayGio(), id);
    else id = Number(db.prepare("INSERT INTO bn_tep (tin_id, loai, ten, dinh_dang, kich_thuoc, tieu_de, tao_luc) VALUES (?,?,?,?,?,?,?)").run(tinId, loai, ten, dinh_dang, kich_thuoc, tieu_de, bayGio()).lastInsertRowid);
    return the({ id, loai, ten, dinh_dang, kich_thuoc, tieu_de });
  }

  // Xóa tệp trên đĩa của một dòng bn_tep, trừ khi dòng khác còn dùng cùng tên. Kèm bản xem HTML cùng gốc tên.
  function boTepDia(ma, ten, boQuaIds) {
    const conDung = db.prepare("SELECT id FROM bn_tep WHERE ten = ?").all(ten).some((r) => !boQuaIds.has(r.id));
    if (conDung) return;
    rmSync(join(thuMuc(ma), ten), { force: true });
    const goc_ = ten.replace(/\.[a-z]+$/, "");
    if (!ten.endsWith(".html") && !db.prepare("SELECT 1 FROM bn_tep WHERE ten = ?").get(`${goc_}.html`)) rmSync(join(thuMuc(ma), `${goc_}.html`), { force: true });
  }

  function xoaPhien(p) {
    const tep = db.prepare("SELECT b.id, b.ten FROM bn_tep b JOIN bn_tin t ON t.id = b.tin_id WHERE t.phien_id = ?").all(p.id);
    const ids = new Set(tep.map((t) => t.id));
    for (const t of tep) boTepDia(p.ma_don_vi, t.ten, ids);
    db.prepare("DELETE FROM bn_tep WHERE tin_id IN (SELECT id FROM bn_tin WHERE phien_id = ?)").run(p.id);
    db.prepare("DELETE FROM bn_tin WHERE phien_id = ?").run(p.id);
    db.prepare("DELETE FROM bn_phien WHERE id = ?").run(p.id);
  }

  /** Dọn theo hạn: phiên không ghim quá `giuPhienThang` tháng; tệp tra cứu (tạo lại được) quá `giuTepNgay` ngày. */
  function don(hienTai = new Date()) {
    const moc = new Date(hienTai); moc.setMonth(moc.getMonth() - H.giuPhienThang);
    const cu = db.prepare("SELECT * FROM bn_phien WHERE ghim = 0 AND dung_luc < ?").all(moc.toISOString());
    for (const p of cu) xoaPhien(p);
    let tep = 0; const han = hienTai.getTime() - H.giuTepNgay * 86400000;
    for (const t of db.prepare("SELECT b.ten, p.ma_don_vi FROM bn_tep b JOIN bn_tin x ON x.id = b.tin_id JOIN bn_phien p ON p.id = x.phien_id WHERE b.loai = 'xuat'").all()) {
      const goc_ = join(thuMuc(t.ma_don_vi), t.ten.replace(/\.[a-z]+$/, ""));
      for (const duong of new Set([join(thuMuc(t.ma_don_vi), t.ten), `${goc_}.html`])) if (existsSync(duong) && statSync(duong).mtimeMs < han) { rmSync(duong, { force: true }); tep++; }
    }
    return { phien: cu.length, tep };
  }
  dangKy("bo-nao.donPhien", don);

  route("GET", "/api/bo-nao/phien", ({ nguoi: n, query }) => {
    chan(n);
    const tu = Math.max(0, Number(query.tu) || 0);
    const ds = db.prepare("SELECT id, ten, ghim, dung_luc FROM bn_phien WHERE nguoi_id = ? AND ma_don_vi = ? ORDER BY ghim DESC, dung_luc DESC LIMIT ? OFFSET ?").all(n.id, n.ma_don_vi, H.soMoiTrang + 1, tu);
    return { ds: ds.slice(0, H.soMoiTrang).map((p) => ({ ...p, ten: tenHien(n, p.id, p.ten) })), con: ds.length > H.soMoiTrang, giu_thang: H.giuPhienThang, ngoai: coNgoai() };
  });

  route("GET", "/api/bo-nao/phien-chi-tiet", ({ nguoi: n, query }) => {
    const p = phaiCo(n, query.id), layTep = db.prepare("SELECT * FROM bn_tep WHERE tin_id = ? ORDER BY id");
    const tin = db.prepare("SELECT * FROM bn_tin WHERE phien_id = ? ORDER BY id").all(p.id).map((t) => {
      if (t.han_che && !xemHanChe(n)) return { id: t.id, an: true, loai: t.loai, luc: t.luc };
      return { id: t.id, cau: t.cau, loai: t.loai, luc: t.luc, du_lieu: JSON.parse(t.du_lieu), tep: layTep.all(t.id).map(the) };
    });
    return { id: p.id, ten: tenHien(n, p.id, p.ten), ghim: p.ghim, tin };
  });

  route("POST", "/api/bo-nao/phien-sua", ({ nguoi: n, body }) => {
    const p = phaiCo(n, body.id);
    if (body.ten !== undefined) yeuCau(!khoaTen(n, p.id), "Bạn không còn quyền đổi tên phiên này.");
    const ten = String(body.ten ?? p.ten).trim().slice(0, 60) || p.ten, ghim = body.ghim === undefined ? p.ghim : body.ghim ? 1 : 0;
    db.prepare("UPDATE bn_phien SET ten = ?, ghim = ? WHERE id = ?").run(ten, ghim, p.id);
    return { id: p.id, ten: tenHien(n, p.id, ten), ghim };
  });

  route("POST", "/api/bo-nao/phien-xoa", ({ nguoi: n, body }) => {
    xoaPhien(phaiCo(n, body.id));
    nhatKy.ghi(db, { maDonVi: n.ma_don_vi, nguoiId: n.id, loai: "bo-nao.xoa-phien" });
    return { ok: true };
  });

  route("GET", "/api/bo-nao/tai-lieu", ({ nguoi: n, query }) => {
    chan(n);
    const tu = Math.max(0, Number(query.tu) || 0), loc = xemHanChe(n) ? "" : " AND t.han_che = 0";
    const ds = db.prepare(`SELECT b.*, p.id AS phien_id, p.ten AS phien, t.luc FROM bn_tep b JOIN bn_tin t ON t.id = b.tin_id JOIN bn_phien p ON p.id = t.phien_id WHERE p.nguoi_id = ? AND p.ma_don_vi = ?${loc} ORDER BY b.id DESC LIMIT ? OFFSET ?`)
      .all(n.id, n.ma_don_vi, H.soMoiTrang + 1, tu);
    return { ds: ds.slice(0, H.soMoiTrang).map((t) => ({ ...the(t), phien: tenHien(n, t.phien_id, t.phien), luc: t.tao_luc })), con: ds.length > H.soMoiTrang };
  });

  // Tải / xem tệp của một lượt. Tệp tra cứu đã bị dọn (hoặc bản xem HTML chưa có) → dựng lại từ câu trả lời đã lưu.
  route("GET", "/api/bo-nao/tai", async ({ nguoi: n, query }) => {
    chan(n);
    const b = db.prepare("SELECT * FROM bn_tep WHERE id = ?").get(Number(query.id) || 0);
    if (!b) throw loi("Không tìm thấy tệp.", 404);
    const t = tinCua(n, b.tin_id), xemHtml = query.xem && b.dinh_dang !== "pdf", dd = xemHtml ? "html" : b.dinh_dang;
    const ten = xemHtml ? b.ten.replace(/\.[a-z]+$/, ".html") : b.ten, duong = join(thuMuc(n.ma_don_vi), ten);
    if (!existsSync(duong)) {
      if (b.loai !== "xuat") throw loi("Tệp không còn — hãy đính kèm lại biểu mẫu để điền.", 404);
      ghiTepDia(n.ma_don_vi, ten, await dungTep(n, JSON.parse(t.du_lieu), t.ngay, dd));
    }
    return { _bin: readFileSync(duong), _loai: DINH_DANG[dd].loai, _ten: ten };
  });

  return { ghiTin, tinCua, ghiTep, capNhatTin, don };
}
