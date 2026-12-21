// Nhân sự: hồ sơ để GIAO VIỆC (không đăng nhập). Mã HT.NV.001…; nhập tay hoặc import .xlsx/.csv có xem trước + hỏi ghi đè khi trùng.
import { join } from "node:path";
import { existsSync, readFileSync } from "node:fs";
import { dangKy, goi, coDichVu } from "../core/dich-vu.mjs";
import { coThe, yeuCau } from "../core/quyen.mjs";
import * as nhatKy from "../core/nhat-ky.mjs";
import { homNay, dinhDangVN } from "../core/gio.mjs";
import { docCsv, docXlsx } from "../core/doc-bang.mjs";
import cfg from "../core/cau-hinh.mjs";
import { maNv, soTuMa, gonTen, khoaTen, khoaTrung, docNgaySinh, docGioiTinh, docSdt, docEmail, phanTichImport } from "./chuan.mjs";
import { taoFileMau } from "./mau.mjs";
import { laSinhNhat, taoLoiChuc, CAU_HINH as LOI_CHUC } from "./loi-chuc.mjs";

const loi = (m, status = 400) => Object.assign(new Error(m), { status });
export const SCHEMA = `
CREATE TABLE IF NOT EXISTS ns_nhan_su (id INTEGER PRIMARY KEY AUTOINCREMENT, ma_don_vi TEXT NOT NULL, ma_nv TEXT NOT NULL, ho_ten TEXT NOT NULL, gioi_tinh TEXT NOT NULL,
  ngay_sinh TEXT NOT NULL, phong_id INTEGER NOT NULL, hoat_dong INTEGER NOT NULL DEFAULT 1, ngay_tao TEXT NOT NULL, ngay_sua TEXT NOT NULL, UNIQUE (ma_don_vi, ma_nv));
CREATE INDEX IF NOT EXISTS ns_idx_dv ON ns_nhan_su(ma_don_vi, hoat_dong);
CREATE TABLE IF NOT EXISTS ns_loi_chuc (nhan_su_id INTEGER NOT NULL, nam INTEGER NOT NULL, so INTEGER NOT NULL, noi_dung TEXT NOT NULL, ngay_sua TEXT NOT NULL, PRIMARY KEY (nhan_su_id, nam, so));
`;

export function khoiTao({ db, route, goc }) {
  db.exec(SCHEMA);
  // Thêm cột liên hệ cho bảng đã có từ trước (chỉ THÊM cột, không đổi dữ liệu cũ).
  const cot = new Set(db.prepare("PRAGMA table_info(ns_nhan_su)").all().map((c) => c.name));
  if (!cot.has("so_dien_thoai")) db.exec("ALTER TABLE ns_nhan_su ADD COLUMN so_dien_thoai TEXT NOT NULL DEFAULT ''");
  if (!cot.has("email")) db.exec("ALTER TABLE ns_nhan_su ADD COLUMN email TEXT NOT NULL DEFAULT ''");
  const phongs = (ma) => db.prepare("SELECT id, ten, ten_ngan FROM dv_phong WHERE ma_don_vi = ? ORDER BY id").all(ma).map((p) => ({ ...p, ten_ngan: JSON.parse(p.ten_ngan || "[]") }));
  const tenPhong = (ma) => Object.fromEntries(phongs(ma).map((p) => [p.id, p.ten]));
  const quyen = (n) => { yeuCau(coThe.giaoViec(n), "Chỉ Chủ tịch/Phó Chủ tịch/Văn phòng quản lý nhân sự."); };
  const dongDb = (r, ph) => ({ id: r.id, ma_nv: r.ma_nv, ho_ten: r.ho_ten, gioi_tinh: r.gioi_tinh, so_dien_thoai: r.so_dien_thoai ?? "", email: r.email ?? "", ngay_sinh: r.ngay_sinh, ngay_sinh_vn: dinhDangVN(r.ngay_sinh), phong_id: r.phong_id, phong: ph[r.phong_id] ?? "—", hoat_dong: !!r.hoat_dong });
  function tiepTheo(ma) {
    const all = db.prepare("SELECT ma_nv FROM ns_nhan_su WHERE ma_don_vi = ?").all(ma).map((r) => soTuMa(r.ma_nv) ?? 0);
    return maNv(Math.max(0, ...all) + 1);
  }
  const giaoDich = (f) => { db.exec("BEGIN IMMEDIATE"); try { const r = f(); db.exec("COMMIT"); return r; } catch (e) { try { db.exec("ROLLBACK"); } catch { /* đã rollback */ } throw e; } };
  const them = (n, x, ma) => { const t = homNay(); const m = x.ma_nv || tiepTheo(ma);
    const r = db.prepare("INSERT INTO ns_nhan_su (ma_don_vi, ma_nv, ho_ten, gioi_tinh, ngay_sinh, phong_id, so_dien_thoai, email, ngay_tao, ngay_sua) VALUES (?,?,?,?,?,?,?,?,?,?)").run(ma, m, x.ho_ten, x.gioi_tinh, x.ngay_sinh, x.phong_id, x.sdt ?? "", x.email ?? "", t, t); return { id: Number(r.lastInsertRowid), ma_nv: m }; };

  // Ghi vào bộ não của đơn vị: danh sách (mã · tên · giới tính · phòng) mức nội bộ; ngày sinh tách riêng, chỉ Chủ tịch (hạn chế).
  function dongBoBoNao(n) {
    if (!coDichVu("bo-nao.ghiDe") || process.env.KHONG_GHI_BO_NAO === "1") return { ghi: false, ly_do: "Chưa có bộ não." }; // KHONG_GHI_BO_NAO=1: dùng khi chạy thử/kiểm thử để không ghi vào vault thật
    const ph = tenPhong(n.ma_don_vi), ds = db.prepare("SELECT * FROM ns_nhan_su WHERE ma_don_vi = ? AND hoat_dong = 1 ORDER BY ma_nv").all(n.ma_don_vi);
    const bang = (cot, hang) => `| ${cot.join(" | ")} |\n|${cot.map(() => "---").join("|")}|\n${hang.map((h) => `| ${h.join(" | ")} |`).join("\n")}`;
    const nguonRef = `Cập nhật nhân sự ngày ${dinhDangVN(homNay())}`;
    try {
      goi("bo-nao.ghiDe", n, { thuMuc: cfg.nhanSu.thuMucVault, tenTep: "nhan-su", tieuDe: "Danh sách nhân sự", doMat: "noi-bo", nguonRef,
        noiDung: `Tổng ${ds.length} nhân sự đang công tác. Nguồn: hệ thống (Cài đặt → Nhân sự).\n\n${bang(["Mã", "Họ và tên", "Giới tính", "Phòng ban"], ds.map((r) => [r.ma_nv, r.ho_ten, r.gioi_tinh, ph[r.phong_id] ?? "—"]))}` });
      goi("bo-nao.ghiDe", n, { thuMuc: cfg.nhanSu.thuMucVault, tenTep: "nhan-su-ngay-sinh", tieuDe: "Nhân sự — ngày sinh, liên hệ (chỉ Chủ tịch)", doMat: "han-che", nguonRef,
        noiDung: bang(["Mã", "Họ và tên", "Ngày sinh", "Số điện thoại", "Email"], ds.map((r) => [r.ma_nv, r.ho_ten, dinhDangVN(r.ngay_sinh), r.so_dien_thoai || "—", r.email || "—"])) });
      return { ghi: true };
    } catch (e) { return { ghi: false, ly_do: e.message }; }
  }

  function danhSach(n, { q, phong_id, tat_ca } = {}) {
    quyen(n); const ph = tenPhong(n.ma_don_vi); let sql = "SELECT * FROM ns_nhan_su WHERE ma_don_vi = ?"; const a = [n.ma_don_vi];
    if (!tat_ca) sql += " AND hoat_dong = 1"; if (phong_id) { sql += " AND phong_id = ?"; a.push(+phong_id); }
    let rows = db.prepare(sql + " ORDER BY ma_nv").all(...a).map((r) => dongDb(r, ph));
    if (q) { const k = khoaTen(q), ks = String(q).replace(/[\s.\-]/g, ""); // không phân biệt hoa/thường/dấu; SĐT tìm được cả khi gõ liền hoặc thiếu số 0
      rows = rows.filter((r) => khoaTen(`${r.ho_ten} ${r.ma_nv} ${r.email} ${r.phong} ${r.gioi_tinh}`).includes(k) || r.ngay_sinh_vn.includes(k) || (ks.length >= 3 && r.so_dien_thoai.includes(ks.replace(/^0/, "")))); }
    return rows;
  }
  function kiem(n, d, id = null) {
    const ho_ten = gonTen(d.ho_ten); if (!ho_ten) throw loi("Thiếu họ và tên."); if (ho_ten.length > 80) throw loi("Họ và tên quá dài.");
    const gt = docGioiTinh(d.gioi_tinh); if (gt.loi) throw loi(gt.loi);
    const ns = docNgaySinh(d.ngay_sinh); if (ns.loi) throw loi(ns.loi);
    const sd = docSdt(d.so_dien_thoai); if (sd.loi) throw loi(sd.loi);
    const em = docEmail(d.email); if (em.loi) throw loi(em.loi);
    const pid = +d.phong_id; if (!tenPhong(n.ma_don_vi)[pid]) throw loi("Phòng ban không thuộc đơn vị.");
    const trung = db.prepare("SELECT id, ma_nv, ho_ten, ngay_sinh FROM ns_nhan_su WHERE ma_don_vi = ?").all(n.ma_don_vi).find((r) => r.id !== id && khoaTrung(r.ho_ten, r.ngay_sinh) === khoaTrung(ho_ten, ns.iso));
    if (trung) throw Object.assign(loi(`Đã có người cùng họ tên và ngày sinh (${trung.ma_nv}). Hãy sửa người đó hoặc dùng import để ghi đè.`, 409), { trung_ma: trung.ma_nv });
    return { ho_ten, gioi_tinh: gt.gt, ngay_sinh: ns.iso, phong_id: pid, sdt: sd.sdt, email: em.email };
  }
  function tao(n, d) {
    quyen(n); const x = kiem(n, d);
    const r = giaoDich(() => them(n, x, n.ma_don_vi));
    nhatKy.ghi(db, { maDonVi: n.ma_don_vi, nguoiId: n.id, loai: "nhan-su.tao", doiTuong: r.ma_nv });
    return { ...r, bo_nao: dongBoBoNao(n) };
  }
  function sua(n, id, d) {
    quyen(n); const cu = db.prepare("SELECT * FROM ns_nhan_su WHERE id = ? AND ma_don_vi = ?").get(+id, n.ma_don_vi); if (!cu) throw loi("Không tìm thấy nhân sự.", 404);
    const x = kiem(n, { ...cu, ...d }, cu.id); // cột liên hệ cũ được giữ nếu d không gửi
    db.prepare("UPDATE ns_nhan_su SET ho_ten=?, gioi_tinh=?, ngay_sinh=?, phong_id=?, so_dien_thoai=?, email=?, ngay_sua=? WHERE id=?").run(x.ho_ten, x.gioi_tinh, x.ngay_sinh, x.phong_id, x.sdt, x.email, homNay(), cu.id);
    nhatKy.ghi(db, { maDonVi: n.ma_don_vi, nguoiId: n.id, loai: "nhan-su.sua", doiTuong: cu.ma_nv });
    return { ma_nv: cu.ma_nv, bo_nao: dongBoBoNao(n) };
  }
  // Ngừng/bật lại hoạt động. Ngừng người đang là đầu mối việc đang mở → trả danh sách việc, chỉ làm khi xác nhận (đầu mối các việc đó bị bỏ trống).
  function datHoatDong(n, id, bat, xacNhan) {
    quyen(n); const cu = db.prepare("SELECT * FROM ns_nhan_su WHERE id = ? AND ma_don_vi = ?").get(+id, n.ma_don_vi); if (!cu) throw loi("Không tìm thấy nhân sự.", 404);
    if (!bat) { const viec = coDichVu("cong-viec.dauMoiDangMo") ? goi("cong-viec.dauMoiDangMo", n, cu.id) : [];
      if (viec.length && !xacNhan) return { can_xac_nhan: true, viec };
      if (viec.length) goi("cong-viec.boDauMoi", n, cu.id); }
    db.prepare("UPDATE ns_nhan_su SET hoat_dong=?, ngay_sua=? WHERE id=?").run(bat ? 1 : 0, homNay(), cu.id);
    nhatKy.ghi(db, { maDonVi: n.ma_don_vi, nguoiId: n.id, loai: bat ? "nhan-su.bat" : "nhan-su.ngung", doiTuong: cu.ma_nv });
    return { ok: true, bo_nao: dongBoBoNao(n) };
  }

  // Xóa HẲN: theo danh sách id đã chọn, hoặc tat_ca (toàn bộ nhân sự của đơn vị). Luôn cần xac_nhan khi xóa toàn bộ hoặc khi có người đang là đầu mối việc chưa xong (đầu mối các việc đó bị bỏ trống).
  function xoa(n, b) {
    quyen(n); const tatCa = b.tat_ca === true;
    let ids = tatCa ? db.prepare("SELECT id FROM ns_nhan_su WHERE ma_don_vi = ?").all(n.ma_don_vi).map((r) => r.id) : [...new Set((Array.isArray(b.ids) ? b.ids : []).map(Number).filter(Number.isInteger))];
    if (!ids.length) throw loi(tatCa ? "Danh sách nhân sự đang trống." : "Chưa chọn nhân sự nào để xóa.");
    if (ids.length > 5000) throw loi("Quá nhiều mục một lần.");
    const co = new Set(db.prepare("SELECT id FROM ns_nhan_su WHERE ma_don_vi = ?").all(n.ma_don_vi).map((r) => r.id)); ids = ids.filter((i) => co.has(i)); // chỉ xóa người của đơn vị mình
    if (!ids.length) throw loi("Không tìm thấy nhân sự đã chọn.", 404);
    const viec = coDichVu("cong-viec.dauMoiDangMo") ? ids.flatMap((i) => goi("cong-viec.dauMoiDangMo", n, i)) : [];
    if ((tatCa || viec.length) && !b.xac_nhan) return { can_xac_nhan: true, so_nguoi: ids.length, viec: viec.slice(0, 10), so_viec: viec.length };
    giaoDich(() => { for (const i of ids) { if (coDichVu("cong-viec.boDauMoi")) goi("cong-viec.boDauMoi", n, i); db.prepare("DELETE FROM ns_loi_chuc WHERE nhan_su_id = ?").run(i); db.prepare("DELETE FROM ns_nhan_su WHERE id = ? AND ma_don_vi = ?").run(i, n.ma_don_vi); } });
    nhatKy.ghi(db, { maDonVi: n.ma_don_vi, nguoiId: n.id, loai: "nhan-su.xoa", doiTuong: `so-luong=${ids.length};${tatCa ? "toan-bo" : "da-chon"}` });
    return { da_xoa: ids.length, bo_nao: dongBoBoNao(n) };
  }

  // Sinh nhật HÔM NAY của nhân sự đang công tác + 3 tin chúc Zalo mỗi người (bản đã chỉnh sửa trong năm nay ghi đè bản mặc định).
  function sinhNhat(n) { quyen(n); return tinhSinhNhat(n.ma_don_vi); }
  // Lõi tính toán theo MÃ ĐƠN VỊ (không kiểm quyền): dùng cho API và cho lịch 4:00 sáng (dịch vụ nhan-su.sinhNhatNgay).
  function tinhSinhNhat(maDonVi) {
    const hom = homNay(), nam = +hom.slice(0, 4), ph = tenPhong(maDonVi);
    const donVi = db.prepare("SELECT ten FROM dv_don_vi WHERE ma = ?").get(maDonVi)?.ten ?? "đơn vị";
    const tatCa = db.prepare("SELECT * FROM ns_nhan_su WHERE ma_don_vi = ? AND hoat_dong = 1 ORDER BY ho_ten").all(maDonVi);
    const nguoi = tatCa.filter((r) => laSinhNhat(r.ngay_sinh, hom)).map((r) => {
      const sua = new Map(db.prepare("SELECT so, noi_dung FROM ns_loi_chuc WHERE nhan_su_id = ? AND nam = ?").all(r.id, nam).map((x) => [x.so, x.noi_dung]));
      const tin = taoLoiChuc({ id: r.id, ho_ten: r.ho_ten, gioi_tinh: r.gioi_tinh, phong: ph[r.phong_id] }, donVi, nam).map((t) => ({ ...t, mac_dinh: t.noi_dung, noi_dung: sua.get(t.so) ?? t.noi_dung, da_sua: sua.has(t.so) }));
      return { id: r.id, ma_nv: r.ma_nv, ho_ten: r.ho_ten, gioi_tinh: r.gioi_tinh, phong: ph[r.phong_id] ?? "—", so_dien_thoai: r.so_dien_thoai ?? "", tin };
    });
    // Sắp tới: 7 ngày kế tiếp (để Tổng quan luôn có mục Sinh nhật, kể cả hôm nay không ai).
    const sapToi = [];
    for (let k = 1; k <= 7; k++) {
      const d = new Date(Date.parse(hom + "T12:00:00Z") + k * 86400000).toISOString().slice(0, 10);
      for (const r of tatCa) if (laSinhNhat(r.ngay_sinh, d)) sapToi.push({ id: r.id, ho_ten: r.ho_ten, phong: ph[r.phong_id] ?? "—", ngay_vn: d.slice(8) + "/" + d.slice(5, 7), con_lai: k });
    }
    return { ngay: hom, nguoi, sap_toi: sapToi, thong_ke: { tong: tatCa.length, sinh_nhat_thang: tatCa.filter((r) => r.ngay_sinh.slice(5, 7) === hom.slice(5, 7)).length } };
  }
  dangKy("nhan-su.sinhNhatNgay", (maDonVi) => tinhSinhNhat(maDonVi));
  dangKy("nhan-su.donViCoNhanSu", () => db.prepare("SELECT DISTINCT ma_don_vi FROM ns_nhan_su WHERE hoat_dong = 1").all().map((r) => r.ma_don_vi));
  // Lưu bản chỉnh sửa của một tin (năm nay). noi_dung rỗng hoặc trùng bản mặc định = khôi phục mẫu.
  function luuLoiChuc(n, id, b) {
    quyen(n); const so = Number(b.so); if (!Number.isInteger(so) || so < 1 || so > LOI_CHUC.kieu.length) throw loi("Tin số mấy?");
    const r = sinhNhat(n).nguoi.find((x) => x.id === +id); if (!r) throw loi("Người này hôm nay không có sinh nhật.", 404);
    const nd = String(b.noi_dung ?? "").replace(/\r/g, "").trim(); if (nd.length > LOI_CHUC.toiDaKyTu) throw loi(`Tin quá dài (tối đa ${LOI_CHUC.toiDaKyTu} ký tự).`);
    const md = r.tin.find((t) => t.so === so).mac_dinh, nam = +homNay().slice(0, 4);
    if (!nd || nd === md) db.prepare("DELETE FROM ns_loi_chuc WHERE nhan_su_id = ? AND nam = ? AND so = ?").run(r.id, nam, so);
    else db.prepare("INSERT INTO ns_loi_chuc (nhan_su_id, nam, so, noi_dung, ngay_sua) VALUES (?,?,?,?,?) ON CONFLICT(nhan_su_id, nam, so) DO UPDATE SET noi_dung = excluded.noi_dung, ngay_sua = excluded.ngay_sua").run(r.id, nam, so, nd, homNay());
    nhatKy.ghi(db, { maDonVi: n.ma_don_vi, nguoiId: n.id, loai: "nhan-su.sua-loi-chuc", doiTuong: r.ma_nv });
    return { ok: true, noi_dung: nd && nd !== md ? nd : md, da_sua: !!nd && nd !== md };
  }

  function docTep(n, b) {
    quyen(n); const ten = String(b.ten_tep ?? ""); if (!/\.(xlsx|csv)$/i.test(ten)) throw loi("Chỉ nhận tệp .xlsx hoặc .csv (tải file mẫu để điền).");
    const buf = Buffer.from(String(b.tep_base64 ?? ""), "base64"); if (!buf.length) throw loi("Tệp rỗng."); if (buf.length > cfg.nhanSu.toiDaByteImport) throw loi("Tệp quá lớn (tối đa 2 MB).", 413);
    const bangTho = /\.xlsx$/i.test(ten) ? docXlsx(buf, join(goc, "data", "tmp")) : docCsv(buf.toString("utf8"));
    const rows = bangTho.map((hang) => { const m = []; for (const c of hang) { const col = c.ref.replace(/\d+/g, ""); const i = [...col].reduce((s, ch) => s * 26 + ch.charCodeAt(0) - 64, 0) - 1; m[i] = c.v; } return Array.from(m, (v) => v ?? ""); });
    return phanTichImport(rows, { phongs: phongs(n.ma_don_vi), daCo: db.prepare("SELECT * FROM ns_nhan_su WHERE ma_don_vi = ?").all(n.ma_don_vi) });
  }
  const tomTat = (kq) => ({ moi: kq.filter((r) => r.trang_thai === "moi").length, trung: kq.filter((r) => r.trang_thai === "trung").length, loi: kq.filter((r) => r.trang_thai === "loi").length });
  function xemTruoc(n, b) { const kq = docTep(n, b); return { dong: kq, tom_tat: tomTat(kq) }; }
  // Xác nhận: phân tích LẠI tệp phía máy chủ (không tin dữ liệu dòng từ trình duyệt). quyet: { "<số dòng>": "ghi-de" | "bo-qua" }; dòng trùng không có quyết định = bỏ qua. Dòng lỗi luôn bị bỏ.
  function xacNhanImport(n, b) {
    const kq = docTep(n, b), quyet = b.quyet ?? {}; let moi = 0, ghiDe = 0, boQua = 0;
    giaoDich(() => {
      for (const x of kq) {
        if (x.trang_thai === "loi") continue;
        if (x.trang_thai === "moi") { them(n, x, n.ma_don_vi); moi++; }
        else if (quyet[x.dong] === "ghi-de") { db.prepare("UPDATE ns_nhan_su SET gioi_tinh=?, phong_id=?, so_dien_thoai=?, email=?, hoat_dong=1, ngay_sua=? WHERE id=?").run(x.gioi_tinh, x.phong_id, x.sdt || x.cu.sdt, x.email || x.cu.email, homNay(), x.cu.id); ghiDe++; }
        else boQua++;
      }
    });
    nhatKy.ghi(db, { maDonVi: n.ma_don_vi, nguoiId: n.id, loai: "nhan-su.import", doiTuong: `moi=${moi};ghi-de=${ghiDe};bo-qua=${boQua};loi=${kq.filter((r) => r.trang_thai === "loi").length}` });
    return { moi, ghi_de: ghiDe, bo_qua: boQua, loi: kq.filter((r) => r.trang_thai === "loi").length, bo_nao: moi + ghiDe ? dongBoBoNao(n) : null };
  }

  dangKy("nhan-su.chon", (n) => { quyen(n); const ph = tenPhong(n.ma_don_vi); return db.prepare("SELECT id, ma_nv, ho_ten, phong_id FROM ns_nhan_su WHERE ma_don_vi = ? AND hoat_dong = 1 ORDER BY ho_ten").all(n.ma_don_vi).map((r) => ({ id: r.id, ma_nv: r.ma_nv, ho_ten: r.ho_ten, phong_id: r.phong_id, phong: ph[r.phong_id] ?? "—" })); });
  dangKy("nhan-su.lay", (maDonVi, id) => { const r = db.prepare("SELECT id, ma_nv, ho_ten, phong_id, hoat_dong FROM ns_nhan_su WHERE id = ? AND ma_don_vi = ?").get(+id, maDonVi); return r ? { ...r, hoat_dong: !!r.hoat_dong } : null; });
  dangKy("nhan-su.tenTheoId", (maDonVi) => Object.fromEntries(db.prepare("SELECT id, ho_ten, ma_nv FROM ns_nhan_su WHERE ma_don_vi = ?").all(maDonVi).map((r) => [r.id, `${r.ho_ten} · ${r.ma_nv}`])));
  dangKy("nhan-su.coNhanSu", (maDonVi) => !!db.prepare("SELECT 1 FROM ns_nhan_su WHERE ma_don_vi = ? AND hoat_dong = 1 LIMIT 1").get(maDonVi));

  // Ưu tiên file mẫu do đơn vị tự chuẩn bị: OUTPUT/<mã-đơn-vị>/mau-nhap-nhan-su.xlsx (mã lấy từ phiên đăng nhập); không có thì sinh file mẫu chuẩn.
  const fileMauCuaDonVi = (ma) => { if (!/^[a-z0-9-]+$/.test(ma)) return null; const f = join(goc, "OUTPUT", ma, "mau-nhap-nhan-su.xlsx"); return existsSync(f) ? readFileSync(f) : null; };
  route("GET", "/api/nhan-su", ({ nguoi, query }) => danhSach(nguoi, query));
  route("GET", "/api/nhan-su/chon", ({ nguoi }) => goi("nhan-su.chon", nguoi));
  route("POST", "/api/nhan-su", ({ nguoi, body }) => tao(nguoi, body));
  route("POST", "/api/nhan-su/:id/sua", ({ nguoi, params, body }) => sua(nguoi, params.id, body));
  route("GET", "/api/nhan-su/sinh-nhat", ({ nguoi }) => sinhNhat(nguoi));
  route("POST", "/api/nhan-su/:id/loi-chuc", ({ nguoi, params, body }) => luuLoiChuc(nguoi, params.id, body));
  route("POST", "/api/nhan-su/xoa", ({ nguoi, body }) => xoa(nguoi, body));
  route("POST", "/api/nhan-su/:id/hoat-dong", ({ nguoi, params, body }) => datHoatDong(nguoi, params.id, body.bat !== false, !!body.xac_nhan));
  route("GET", "/api/nhan-su/mau", ({ nguoi }) => { quyen(nguoi); return { _bin: fileMauCuaDonVi(nguoi.ma_don_vi) ?? taoFileMau(phongs(nguoi.ma_don_vi).map((p) => p.ten)), _loai: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", _ten: "mau-nhap-nhan-su.xlsx" }; });
  route("POST", "/api/nhan-su/import/xem-truoc", ({ nguoi, body }) => xemTruoc(nguoi, body));
  route("POST", "/api/nhan-su/import/xac-nhan", ({ nguoi, body }) => xacNhanImport(nguoi, body));
  return { danhSach };
}
