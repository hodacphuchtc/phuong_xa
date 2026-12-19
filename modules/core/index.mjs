import { execFileSync } from "node:child_process";
import { homNay, datNgayGiaLap } from "./gio.mjs";
import { coThe, yeuCau, NHAN_VAI_TRO, VAI_TRO } from "./quyen.mjs";
import * as nhatKy from "./nhat-ky.mjs";
import { khoiTaoCore } from "./db.mjs";
import { GOC_DU_AN } from "./cau-hinh.mjs";
import { kiem as kiemMatKhau } from "./mat-khau.mjs";
import { chuoiPhamVi, kiemCap } from "./pham-vi.mjs";
import { khoiTaoXacThuc, emailHopLe } from "./xac-thuc.mjs";

const loi = (msg, status = 400) => Object.assign(new Error(msg), { status });
const SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/;

export function khoiTao({ db, route, demo = false, taoVault = false }) {
  khoiTaoCore(db);
  const ngayLuu = db.prepare("SELECT gia_tri FROM cfg_cai_dat WHERE khoa = 'ngay_gia_lap'").get();
  if (ngayLuu?.gia_tri) datNgayGiaLap(ngayLuu.gia_tri);

  const nguoiPublic = (u) => ({ id: u.id, ten: u.ten, vai_tro: u.vai_tro, nhan_vai_tro: NHAN_VAI_TRO[u.vai_tro], ma_don_vi: u.ma_don_vi, phong_id: u.phong_id, phai_doi_mk: !!u.phai_doi_mk });

  // Đăng nhập demo CHỈ bật khi chạy local (demo=true, server chỉ lắng nghe 127.0.0.1). Bản thật: thay bằng xác thực thật (ADR-003).
  route("GET", "/api/nguoi-dung-demo", () => {
    if (!demo) throw loi("Đăng nhập demo đang tắt.", 404);
    return db.prepare(`SELECT u.id, u.ten, u.vai_tro, d.ten AS don_vi FROM nd_nguoi_dung u JOIN dv_don_vi d ON d.ma = u.ma_don_vi WHERE u.hoat_dong = 1 ORDER BY d.ten, u.id`).all()
      .map((u) => ({ ...u, nhan_vai_tro: NHAN_VAI_TRO[u.vai_tro] }));
  }, { congKhai: true });
  // Đăng nhập thật: tên đăng nhập + mật khẩu (băm scrypt). Khoá 60 giây sau 5 lần sai liên tiếp.
  const sai = new Map();
  route("POST", "/api/dang-nhap", ({ body, taoPhien }) => {
    if (body.ten_dang_nhap !== undefined) {
      const ten = String(body.ten_dang_nhap).trim().toLowerCase();
      const s = sai.get(ten);
      if (s && s.n >= 5 && Date.now() < s.den) throw loi("Sai quá nhiều lần. Vui lòng thử lại sau 1 phút.", 429);
      const u = db.prepare("SELECT * FROM nd_nguoi_dung WHERE ten_dang_nhap = ? AND hoat_dong = 1").get(ten);
      const dungChinh = !!u && kiemMatKhau(body.mat_khau, u.mat_khau_bam);
      // mật khẩu TẠM (quên mật khẩu/kích hoạt) còn hạn cũng đăng nhập được, nhưng bắt buộc đổi mật khẩu ngay
      const dungTam = !dungChinh && !!u?.mk_tam_bam && u.mk_tam_het_han > new Date().toISOString() && kiemMatKhau(body.mat_khau, u.mk_tam_bam);
      if (!dungChinh && !dungTam) {
        sai.set(ten, { n: (s && Date.now() < s.den ? s.n : 0) + 1, den: Date.now() + 60000 });
        throw loi("Tên đăng nhập hoặc mật khẩu không đúng.", 401);
      }
      sai.delete(ten);
      if (dungTam) { db.prepare("UPDATE nd_nguoi_dung SET phai_doi_mk = 1 WHERE id = ?").run(u.id); u.phai_doi_mk = 1; }
      nhatKy.ghi(db, { maDonVi: u.ma_don_vi, nguoiId: u.id, loai: "dang-nhap" });
      return { _cookie: taoPhien(u.id), ...nguoiPublic(u) };
    }
    if (!demo) throw loi("Đăng nhập demo đang tắt.", 404);
    const u = db.prepare("SELECT * FROM nd_nguoi_dung WHERE id = ? AND hoat_dong = 1").get(+body.id);
    if (!u) throw loi("Không tìm thấy người dùng.", 404);
    nhatKy.ghi(db, { maDonVi: u.ma_don_vi, nguoiId: u.id, loai: "dang-nhap" });
    return { _cookie: taoPhien(u.id), ...nguoiPublic(u) };
  }, { congKhai: true });
  khoiTaoXacThuc({ db, route, loi });
  route("POST", "/api/dang-xuat", () => ({ _cookie: "" }), { congKhai: true });
  route("GET", "/api/toi", ({ nguoi }) => {
    const d = db.prepare("SELECT ten FROM dv_don_vi WHERE ma = ?").get(nguoi.ma_don_vi);
    const p = nguoi.phong_id ? db.prepare("SELECT ten FROM dv_phong WHERE id = ?").get(nguoi.phong_id) : null;
    return { ...nguoiPublic(nguoi), email: nguoi.email ?? null, chuoi_pham_vi: chuoiPhamVi(db, nguoi.ma_don_vi), don_vi: d?.ten, phong: p?.ten ?? null, hom_nay: homNay(),
      quyen: Object.fromEntries(Object.entries(coThe).map(([k, f]) => [k, f(nguoi)])) };
  });
  // Chủ tịch xem ai (quản trị) đã mở nội dung riêng của đơn vị mình (ADR-004). Đơn vị lấy từ phiên.
  route("GET", "/api/nhat-ky-truy-cap", ({ nguoi }) => {
    yeuCau(nguoi.vai_tro === "chu_tich", "Chỉ Chủ tịch xem nhật ký truy cập nội dung riêng.");
    return nhatKy.daMo(db, nguoi.ma_don_vi);
  });
  route("GET", "/api/phong", ({ nguoi }) => db.prepare("SELECT id, ten FROM dv_phong WHERE ma_don_vi = ? ORDER BY id").all(nguoi.ma_don_vi));
  route("GET", "/api/ngay-he-thong", () => ({ hom_nay: homNay() }));
  route("POST", "/api/ngay-he-thong", ({ nguoi, body }) => {
    yeuCau(demo && (coThe.xemToanDonVi(nguoi) || coThe.quanTri(nguoi)), "Chỉ dùng khi demo.");
    datNgayGiaLap(body.ngay || null);
    db.prepare("INSERT INTO cfg_cai_dat (khoa, gia_tri) VALUES ('ngay_gia_lap', ?) ON CONFLICT(khoa) DO UPDATE SET gia_tri = excluded.gia_tri").run(body.ngay || "");
    return { hom_nay: homNay() };
  });

  // ---- Quản trị: cấu hình; đọc nội dung RIÊNG là quyền riêng + có nhật ký (ADR-004) ----
  route("GET", "/api/quan-tri/don-vi", ({ nguoi }) => {
    yeuCau(coThe.quanTri(nguoi));
    return db.prepare(`SELECT d.ma, d.ten, d.cap, d.ma_cha, d.tao_ngay, (SELECT COUNT(*) FROM nd_nguoi_dung u WHERE u.ma_don_vi = d.ma) AS so_nguoi,
      (SELECT COUNT(*) FROM dv_phong p WHERE p.ma_don_vi = d.ma) AS so_phong FROM dv_don_vi d WHERE d.ma <> 'he-thong' ORDER BY d.ten`).all();
  });
  route("POST", "/api/quan-tri/don-vi", ({ nguoi, body }) => {
    yeuCau(coThe.quanTri(nguoi));
    if (!SLUG.test(body.ma ?? "") || !body.ten?.trim()) throw loi("Mã đơn vị chỉ gồm a-z, 0-9, gạch ngang; cần tên đơn vị.");
    if (body.ma === "chung" || body.ma === "he-thong") throw loi("Mã dành riêng.");
    if (db.prepare("SELECT 1 FROM dv_don_vi WHERE ma = ?").get(body.ma)) throw loi("Mã đơn vị đã tồn tại.", 409);
    const cap = body.cap ?? "phuong-xa", maCha = body.ma_cha ?? null;
    const loiCap = kiemCap(db, cap, maCha);
    if (loiCap) throw loi(loiCap);
    db.prepare("INSERT INTO dv_don_vi (ma, ten, tao_ngay, cap, ma_cha) VALUES (?,?,?,?,?)").run(body.ma, body.ten.trim(), homNay(), cap, maCha);
    let vault = "bo-qua";
    if (taoVault && cap === "phuong-xa") { try { execFileSync("node", ["scripts/tao-don-vi.mjs", body.ma, body.ten.trim(), "--cap", "phuong-xa", "--cha", maCha], { cwd: GOC_DU_AN, stdio: "pipe" }); vault = "da-tao"; } catch (e) { vault = `loi: ${String(e.stderr ?? e.message).slice(0, 120)}`; } }
    nhatKy.ghi(db, { maDonVi: body.ma, nguoiId: nguoi.id, loai: "don-vi.tao", doiTuong: body.ma });
    return { ma: body.ma, vault };
  });
  route("GET", "/api/quan-tri/nguoi-dung", ({ nguoi, query }) => {
    yeuCau(coThe.quanTri(nguoi));
    return db.prepare("SELECT id, ma_don_vi, ten, vai_tro, phong_id, hoat_dong, uy_quyen_den FROM nd_nguoi_dung WHERE ma_don_vi = ? ORDER BY id").all(query.ma_don_vi ?? "");
  });
  route("POST", "/api/quan-tri/nguoi-dung", ({ nguoi, body }) => {
    yeuCau(coThe.quanTri(nguoi));
    if (!VAI_TRO.includes(body.vai_tro) || body.vai_tro === "quan_tri") throw loi("Vai trò không hợp lệ.");
    if (!db.prepare("SELECT 1 FROM dv_don_vi WHERE ma = ?").get(body.ma_don_vi)) throw loi("Đơn vị không tồn tại.", 404);
    if (body.phong_id && !db.prepare("SELECT 1 FROM dv_phong WHERE id = ? AND ma_don_vi = ?").get(+body.phong_id, body.ma_don_vi)) throw loi("Phòng không thuộc đơn vị.");
    if (body.vai_tro === "truong_phong" && !body.phong_id) throw loi("Trưởng phòng phải gắn với một phòng.");
    if (!emailHopLe(body.email)) throw loi("Người dùng mới phải có email hợp lệ (dùng để kích hoạt và lấy lại mật khẩu).", 422);
    if (db.prepare("SELECT 1 FROM nd_nguoi_dung WHERE lower(email) = ?").get(String(body.email).trim().toLowerCase())) throw loi("Email này đã thuộc một tài khoản khác.", 409);
    const r = db.prepare("INSERT INTO nd_nguoi_dung (ma_don_vi, ten, vai_tro, phong_id, telegram_id, uy_quyen_den, email) VALUES (?,?,?,?,?,?,?)")
      .run(body.ma_don_vi, body.ten, body.vai_tro, body.phong_id ?? null, body.telegram_id ?? null, body.uy_quyen_den ?? null, String(body.email).trim());
    nhatKy.ghi(db, { maDonVi: body.ma_don_vi, nguoiId: nguoi.id, loai: "nguoi-dung.tao", doiTuong: r.lastInsertRowid });
    return { id: Number(r.lastInsertRowid) };
  });
  route("POST", "/api/quan-tri/phong", ({ nguoi, body }) => {
    yeuCau(coThe.quanTri(nguoi));
    if (!db.prepare("SELECT 1 FROM dv_don_vi WHERE ma = ?").get(body.ma_don_vi) || !body.ten?.trim()) throw loi("Thiếu đơn vị/tên phòng.");
    const r = db.prepare("INSERT INTO dv_phong (ma_don_vi, ten, ten_ngan) VALUES (?,?,?)").run(body.ma_don_vi, body.ten.trim(), JSON.stringify(body.ten_ngan ?? []));
    return { id: Number(r.lastInsertRowid) };
  });
  route("GET", "/api/quan-tri/nhat-ky", ({ nguoi, query }) => { yeuCau(coThe.quanTri(nguoi)); return nhatKy.gan(db, query.ma_don_vi ?? null); });
  route("POST", "/api/quan-tri/kiem-co-lap", ({ nguoi }) => {
    yeuCau(coThe.quanTri(nguoi));
    try { return { ok: true, ket_qua: execFileSync("node", ["scripts/kiem-tra-co-lap-nao.mjs"], { cwd: GOC_DU_AN, stdio: "pipe" }).toString().trim() }; }
    catch (e) { return { ok: false, ket_qua: String(e.stderr || e.stdout || e.message).trim().slice(0, 2000) }; }
  });
}
