import { createHmac, randomBytes } from "node:crypto";
import { bam, kiem, taoMatKhau } from "./mat-khau.mjs";
import * as nhatKy from "./nhat-ky.mjs";
import { yeuCau, coThe } from "./quyen.mjs";
import { guiMailThat, cfgMail, matKhauHopThu } from "./gui-mail.mjs";

// Quên mật khẩu · đổi mật khẩu · kích hoạt tài khoản qua EMAIL.
// Nguyên tắc: (1) mật khẩu tạm lưu RIÊNG (mk_tam_bam) có hạn, KHÔNG ghi đè mật khẩu chính → người lạ bấm "quên" không khóa được chủ tài khoản;
// (2) đăng nhập bằng mật khẩu tạm → bắt buộc đổi mật khẩu trước khi dùng; (3) trả lời "quên" luôn giống nhau (không lộ tài khoản nào có thật);
// (4) giới hạn số lần yêu cầu; (5) nhật ký chỉ ghi mã + loại, không ghi mật khẩu.
let guiMail = guiMailThat;
export const datGuiMail = (f) => { guiMail = f ?? guiMailThat; }; // test thay bằng bộ gửi giả

// Cấu hình email = config/email.json + phần quản trị chỉnh trong CSDL (khóa email_cau_hinh). Mật khẩu hộp thư KHÔNG ở đây.
const KHOA_CFG = "email_cau_hinh";
export function cauHinhEmail(db) {
  let o = {}; try { o = JSON.parse(db.prepare("SELECT gia_tri FROM cfg_cai_dat WHERE khoa = ?").get(KHOA_CFG)?.gia_tri ?? "{}"); } catch { /* dùng mặc định */ }
  return { ...cfgMail, ...o };
}
export const cheEmail = (e) => (e ? String(e).replace(/^(.).*(@.*)$/, "$1***$2") : null);
// Che email để người dùng biết thư gửi về hộp nào mà người khác không đoán ra: phần trước @ giữ vài ký tự đầu/cuối, còn lại là *; tên miền giữ nguyên.
export function cheEmail4(e) {
  const t = String(e ?? ""), i = t.lastIndexOf("@"); if (i < 1) return "***";
  const l = t.slice(0, i), d = t.slice(i + 1), k = l.length;
  const [dau, cuoi] = k >= 10 ? [4, 4] : k >= 6 ? [2, 2] : k >= 3 ? [1, 1] : [1, 0];
  return l.slice(0, dau) + "*".repeat(Math.max(k - dau - cuoi, 3)) + (cuoi ? l.slice(-cuoi) : "") + "@" + d;
}
const muoiGia = randomBytes(16); // muối riêng mỗi lần chạy: email GIẢ cho tên không tồn tại luôn ổn định trong phiên chạy nhưng không đoán được
function cheGia(id) {
  const h = createHmac("sha256", muoiGia).update(id).digest("hex"), chu = (a) => [...h.slice(a, a + 4)].map((c) => "abcdefghijklmnop"[parseInt(c, 16)]).join("");
  return `${chu(0)}${"*".repeat(6)}${chu(8)}@gmail.com`;
}
export const emailHopLe = (s) => /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(String(s ?? "").trim()) && String(s).length <= 120;
export function kiemMatKhauMoi(mk, tdn = "") {
  const s = String(mk ?? "");
  if (s.length < 8) return "Mật khẩu mới phải có ít nhất 8 ký tự.";
  if (!/[A-Za-z]/.test(s) || !/\d/.test(s)) return "Mật khẩu mới phải có cả chữ và số.";
  if (tdn && s.toLowerCase().includes(String(tdn).toLowerCase())) return "Mật khẩu không được chứa tên đăng nhập.";
  return null;
}

const NHAN = { quen: { tieuDe: "Sếp — Mật khẩu tạm thời của anh/chị", mo: "Anh/chị vừa yêu cầu lấy lại mật khẩu." }, kich_hoat: { tieuDe: "Sếp — Kích hoạt tài khoản", mo: "Tài khoản của anh/chị trên hệ thống Sếp (Trợ lý Điều hành) đã được tạo." } };
function thuMatKhauTam({ loai, ten, tdn, mk, phut, cfg }) {
  const han = phut >= 120 ? `${Math.round(phut / 60)} giờ` : `${phut} phút`;
  return { tieuDe: NHAN[loai].tieuDe, noiDung: [`Kính gửi ${ten},`, "", NHAN[loai].mo, "", `Địa chỉ: ${cfg.duongDanWeb}`, `Tên đăng nhập: ${tdn}`, `Mật khẩu tạm: ${mk}`, "",
    `Mật khẩu tạm có hiệu lực ${han}. Sau khi đăng nhập, hệ thống sẽ yêu cầu anh/chị đặt mật khẩu mới ngay.`,
    loai === "quen" ? "Nếu không phải anh/chị yêu cầu, hãy bỏ qua thư này — mật khẩu cũ vẫn dùng bình thường." : "", "", "Trân trọng,", cfg.tenHienThi].join("\n") };
}

// Tạo + gửi mật khẩu tạm; CHỈ lưu khi gửi thư thành công.
export async function guiMatKhauTam(db, u, loai) {
  const cfg = cauHinhEmail(db);
  const phut = loai === "kich_hoat" ? cfg.hanKichHoatPhut : cfg.hanMatKhauTamPhut;
  const mk = taoMatKhau(12);
  const t = thuMatKhauTam({ loai, ten: u.ten, tdn: u.ten_dang_nhap, mk, phut, cfg });
  await guiMail({ den: u.email, ...t }, { cfg });
  db.prepare("UPDATE nd_nguoi_dung SET mk_tam_bam = ?, mk_tam_het_han = ? WHERE id = ?").run(bam(mk), new Date(Date.now() + phut * 60000).toISOString(), u.id);
  nhatKy.ghi(db, { maDonVi: u.ma_don_vi, nguoiId: u.id, loai: loai === "kich_hoat" ? "xac-thuc.kich-hoat" : "xac-thuc.quen-mat-khau" });
}

export function khoiTaoXacThuc({ db, route, loi }) {
  const lan = new Map(); let tong = [];
  const motGio = () => Date.now() - 3600000;
  const choPhep = (khoa) => {
    tong = tong.filter((t) => t > motGio()); const ds = (lan.get(khoa) ?? []).filter((t) => t > motGio());
    if (ds.length >= cfgMail.toiDaYeuCauQuenMoiGio || tong.length >= cfgMail.toiDaYeuCauQuenTatCaMoiGio) return false;
    ds.push(Date.now()); tong.push(Date.now()); lan.set(khoa, ds); return true;
  };
  const traLoi = (mask) => ({ ok: true, email_che: mask, thong_diep: `Nếu thông tin đúng, mật khẩu tạm đã được gửi tới ${mask}. Thư có hiệu lực 30 phút — kiểm tra cả mục Spam.` });

  route("POST", "/api/quen-mat-khau", async ({ body }) => {
    const id = String(body?.dinh_danh ?? "").trim().toLowerCase().slice(0, 120);
    if (!id) throw loi("Hãy nhập tên đăng nhập hoặc email.", 400);
    if (!choPhep(id)) throw loi("Bạn yêu cầu quá nhiều lần. Vui lòng thử lại sau 1 giờ.", 429);
    const u = db.prepare("SELECT * FROM nd_nguoi_dung WHERE hoat_dong = 1 AND email IS NOT NULL AND (lower(ten_dang_nhap) = ? OR lower(email) = ?)").get(id, id);
    if (u) { try { await guiMatKhauTam(db, u, "quen"); } catch (e) { console.error("[xac-thuc] gửi thư thất bại:", e.message); } }
    // Luôn cùng một dạng câu trả lời (có địa chỉ che) dù có/không có tài khoản: gõ email → che chính email đó; gõ tên không tồn tại → địa chỉ GIẢ không đoán được.
    return traLoi(u ? cheEmail4(u.email) : id.includes("@") ? cheEmail4(id) : cheGia(id));
  }, { congKhai: true });

  // ----- Quản trị hệ thống: cấu hình email gửi thư (thông số công khai; mật khẩu hộp thư lấy từ Keychain, không hiển thị) -----
  route("GET", "/api/quan-tri/email", ({ nguoi }) => {
    yeuCau(coThe.quanTri(nguoi));
    const c = cauHinhEmail(db), mk = matKhauHopThu(process.env, process.env.LDPX_SMTP_TAI_KHOAN || c.taiKhoan);
    return { cau_hinh: { mayChu: c.mayChu, cong: c.cong, baoMat: c.baoMat, taiKhoan: process.env.LDPX_SMTP_TAI_KHOAN || c.taiKhoan, tenHienThi: c.tenHienThi, duongDanWeb: c.duongDanWeb }, mat_khau: { co: !!mk.mk, nguon: mk.nguon } };
  });
  route("POST", "/api/quan-tri/email", ({ nguoi, body }) => {
    yeuCau(coThe.quanTri(nguoi));
    const b = body ?? {}, o = {};
    if (b.mayChu !== undefined) { if (!/^[a-z0-9]([a-z0-9.-]{0,120}[a-z0-9])?$/i.test(String(b.mayChu).trim())) throw loi("Máy chủ thư không hợp lệ.", 422); o.mayChu = String(b.mayChu).trim(); }
    if (b.cong !== undefined) { const p = Number(b.cong); if (!Number.isInteger(p) || p < 1 || p > 65535) throw loi("Cổng không hợp lệ.", 422); o.cong = p; }
    if (b.taiKhoan !== undefined) { if (!emailHopLe(b.taiKhoan)) throw loi("Địa chỉ gửi không hợp lệ.", 422); o.taiKhoan = String(b.taiKhoan).trim(); }
    if (b.tenHienThi !== undefined) { const t = String(b.tenHienThi).trim(); if (!t || t.length > 80 || /[\r\n<>]/.test(t)) throw loi("Tên hiển thị không hợp lệ.", 422); o.tenHienThi = t; }
    const cu = (() => { try { return JSON.parse(db.prepare("SELECT gia_tri FROM cfg_cai_dat WHERE khoa = ?").get(KHOA_CFG)?.gia_tri ?? "{}"); } catch { return {}; } })();
    db.prepare("INSERT INTO cfg_cai_dat (khoa, gia_tri) VALUES (?, ?) ON CONFLICT(khoa) DO UPDATE SET gia_tri = excluded.gia_tri").run(KHOA_CFG, JSON.stringify({ ...cu, ...o }));
    nhatKy.ghi(db, { maDonVi: nguoi.ma_don_vi, nguoiId: nguoi.id, loai: "quan-tri.email-cau-hinh" });
    return { ok: true };
  });
  route("POST", "/api/quan-tri/email/thu", async ({ nguoi }) => {
    yeuCau(coThe.quanTri(nguoi));
    const u = db.prepare("SELECT email, ten FROM nd_nguoi_dung WHERE id = ?").get(nguoi.id);
    if (!u?.email) throw loi("Tài khoản quản trị chưa có email để nhận thư thử.", 422);
    const cfg = cauHinhEmail(db);
    try { await guiMail({ den: u.email, tieuDe: "Sếp — Thư thử cấu hình email", noiDung: `Kính gửi ${u.ten},\n\nĐây là thư thử từ hệ thống Sếp. Nếu anh/chị đọc được thư này, cấu hình gửi email đã hoạt động.\n\n${cfg.tenHienThi}` }, { cfg }); }
    catch (e) { throw loi("Gửi thư thử thất bại: " + e.message, 502); }
    return { ok: true, thong_diep: `Đã gửi thư thử tới ${cheEmail(u.email)}.` };
  });

  const saiDoi = new Map();
  route("POST", "/api/doi-mat-khau", ({ nguoi, body }) => {
    const s = saiDoi.get(nguoi.id);
    if (s && s.n >= 5 && Date.now() < s.den) throw loi("Sai quá nhiều lần. Thử lại sau 1 phút.", 429);
    const cu = String(body?.mat_khau_cu ?? ""), moi = String(body?.mat_khau_moi ?? "");
    const u = db.prepare("SELECT * FROM nd_nguoi_dung WHERE id = ?").get(nguoi.id);
    const dungChinh = kiem(cu, u.mat_khau_bam);
    const dungTam = !dungChinh && u.mk_tam_bam && u.mk_tam_het_han > new Date().toISOString() && kiem(cu, u.mk_tam_bam);
    if (!dungChinh && !dungTam) { saiDoi.set(nguoi.id, { n: (s && Date.now() < s.den ? s.n : 0) + 1, den: Date.now() + 60000 }); throw loi("Mật khẩu hiện tại không đúng.", 401); }
    const e = kiemMatKhauMoi(moi, u.ten_dang_nhap); if (e) throw loi(e, 422);
    if (kiem(moi, u.mat_khau_bam)) throw loi("Mật khẩu mới phải khác mật khẩu cũ.", 422);
    db.prepare("UPDATE nd_nguoi_dung SET mat_khau_bam = ?, phai_doi_mk = 0, mk_tam_bam = NULL, mk_tam_het_han = NULL WHERE id = ?").run(bam(moi), nguoi.id);
    saiDoi.delete(nguoi.id);
    nhatKy.ghi(db, { maDonVi: nguoi.ma_don_vi, nguoiId: nguoi.id, loai: "xac-thuc.doi-mat-khau" });
    return { ok: true };
  });

  // Người dùng tự đổi email nhận thông báo (kích hoạt / đổi mật khẩu). Phải nhập đúng mật khẩu hiện tại — chặn người cầm phiên đăng nhập bỏ quên chiếm quyền reset.
  route("POST", "/api/doi-email", async ({ nguoi, body }) => {
    const s = saiDoi.get(nguoi.id);
    if (s && s.n >= 5 && Date.now() < s.den) throw loi("Sai quá nhiều lần. Thử lại sau 1 phút.", 429);
    const moi = String(body?.email ?? "").trim();
    if (!emailHopLe(moi)) throw loi("Email không hợp lệ.", 422);
    const u = db.prepare("SELECT * FROM nd_nguoi_dung WHERE id = ?").get(nguoi.id);
    if (!kiem(String(body?.mat_khau ?? ""), u.mat_khau_bam)) { saiDoi.set(nguoi.id, { n: (s && Date.now() < s.den ? s.n : 0) + 1, den: Date.now() + 60000 }); throw loi("Mật khẩu hiện tại không đúng.", 401); }
    if (u.email && u.email.toLowerCase() === moi.toLowerCase()) throw loi("Đó đang là email của bạn.", 422);
    if (db.prepare("SELECT 1 FROM nd_nguoi_dung WHERE lower(email) = ? AND id <> ?").get(moi.toLowerCase(), nguoi.id)) throw loi("Email này đã thuộc một tài khoản khác.", 409);
    const cu = u.email;
    db.prepare("UPDATE nd_nguoi_dung SET email = ?, mk_tam_bam = NULL, mk_tam_het_han = NULL WHERE id = ?").run(moi, nguoi.id);
    saiDoi.delete(nguoi.id);
    nhatKy.ghi(db, { maDonVi: nguoi.ma_don_vi, nguoiId: nguoi.id, loai: "xac-thuc.doi-email" });
    // Báo cho CẢ email mới (xác nhận nhận được thư) và email cũ (cảnh báo nếu không phải mình); lỗi gửi không làm hỏng việc đổi.
    const cfg = cauHinhEmail(db), gui = (den, noiDung) => guiMail({ den, tieuDe: "Sếp — Email nhận thông báo đã thay đổi", noiDung }, { cfg }).catch((e) => console.error("[xac-thuc] gửi thông báo đổi email thất bại:", e.message));
    await gui(moi, `Kính gửi ${u.ten},\n\nEmail này vừa được gắn làm email nhận thông báo (kích hoạt, đổi mật khẩu) của tài khoản ${u.ten_dang_nhap} trên hệ thống Sếp.\n\n${cfg.tenHienThi}`);
    if (cu) await gui(cu, `Kính gửi ${u.ten},\n\nEmail nhận thông báo của tài khoản ${u.ten_dang_nhap} đã được đổi sang một địa chỉ khác. Nếu không phải anh/chị thực hiện, hãy liên hệ quản trị ngay.\n\n${cfg.tenHienThi}`);
    return { ok: true, email: moi };
  });

  // Quản trị: gửi thư kích hoạt (mật khẩu tạm 3 ngày) cho một người dùng có email.
  route("POST", "/api/quan-tri/kich-hoat", async ({ nguoi, body }) => {
    yeuCau(coThe.quanTri(nguoi));
    const u = db.prepare("SELECT * FROM nd_nguoi_dung WHERE id = ? AND hoat_dong = 1").get(+body?.nguoi_dung_id);
    if (!u) throw loi("Không tìm thấy người dùng.", 404);
    if (!u.email || !u.ten_dang_nhap) throw loi("Người dùng chưa có email hoặc tên đăng nhập.", 422);
    try { await guiMatKhauTam(db, u, "kich_hoat"); } catch (e) { throw loi("Gửi thư thất bại: " + e.message, 502); }
    return { ok: true, thong_diep: "Đã gửi thư kích hoạt." };
  });
}
