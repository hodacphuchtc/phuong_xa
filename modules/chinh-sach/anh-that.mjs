import { execFileSync, spawnSync } from "node:child_process";
import { unlinkSync } from "node:fs";
import { mienHopLe } from "./quet.mjs";

// Ảnh THẬT của bài gốc (CEO 18/12/2026): lấy ảnh đại diện của bài từ nguồn chính thống, cắt về 16:9 TỪ GIỮA (không kéo giãn,
// không làm méo), ghi nguồn + link bài gốc. Dùng công cụ `sips` có sẵn trên macOS (không cần gói ngoài).

const META = /<meta\s+[^>]*?(?:property|name)\s*=\s*["'](og:image(?::secure_url)?|twitter:image(?::src)?)["'][^>]*>/gi;
const GIA_TRI = /content\s*=\s*["']([^"']+)["']/i;
// Ảnh đại diện (og:image / twitter:image) của trang; trả URL tuyệt đối https hoặc null.
export function timAnhDaiDien(html, urlTrang) {
  for (const m of String(html).matchAll(META)) {
    const v = GIA_TRI.exec(m[0])?.[1]?.trim().replaceAll("&amp;", "&");
    if (!v) continue;
    try { const u = new URL(v, urlTrang); if (u.protocol === "https:") return u.href; } catch { /* bỏ qua */ }
  }
  return null;
}
const DUOI_ANH = { "image/jpeg": ".jpg", "image/jpg": ".jpg", "image/png": ".png", "image/webp": ".webp" };
export const duoiTheoLoai = (loai) => DUOI_ANH[String(loai ?? "").split(";")[0].trim().toLowerCase()] ?? null;

// Hình chữ nhật cắt: lớn nhất có tỉ lệ `ti` (rộng/cao) nằm gọn trong ảnh, đặt GIỮA. Không thay đổi tỉ lệ pixel.
export function hinhCat(rong, cao, ti = 16 / 9) {
  if (!(rong > 0 && cao > 0)) throw new Error("Kích thước ảnh không hợp lệ.");
  let w = rong, h = Math.round(rong / ti);
  if (h > cao) { h = cao; w = Math.round(cao * ti); }
  return { w, h, x: Math.floor((rong - w) / 2), y: Math.floor((cao - h) / 2) };
}
export function doKichThuoc(tep) {
  const o = execFileSync("sips", ["-g", "pixelWidth", "-g", "pixelHeight", tep], { encoding: "utf8" });
  return { rong: +/pixelWidth:\s*(\d+)/.exec(o)?.[1], cao: +/pixelHeight:\s*(\d+)/.exec(o)?.[1] };
}
// Cắt 16:9 từ giữa → JPEG, cạnh dài tối đa `canhToiDa` (thu nhỏ ĐỀU hai chiều). Trả {rong, cao}.
// KHUNG 16:9 theo bài học của AGENT_CEO (anh-tin-khong-cat-dau.md, CEO chốt 29/11/2026): cắt chính giữa từng làm ảnh người MẤT ĐẦU.
// Nên: lệch ít (≤ choPhepCat) mới cắt; lệch nhiều thì đặt TRỌN ảnh vào khung trên nền mờ cùng ảnh (không cắt, không méo).
const FFMPEG = "ffmpeg";
export function phuongAn(rong, cao, choPhepCat) {
  const ti = rong / cao, chuan = 16 / 9;
  if (Math.abs(ti - chuan) / chuan <= 0.005) return "giu";             // đã đúng 16:9
  const bo = ti > chuan ? 1 - chuan / ti : 1 - ti / chuan;              // tỉ lệ bị cắt bỏ nếu cắt
  return bo <= choPhepCat ? "cat" : "tron-khung";
}
export function cat169(tepVao, tepRa, { rong = 1280, cao = 720, chatLuong = 82, choPhepCat = 0.06 } = {}) {
  const k = doKichThuoc(tepVao), pa = phuongAn(k.rong, k.cao, choPhepCat);
  const q = String(Math.max(2, Math.round((100 - chatLuong) / 6)));
  const loc = pa === "tron-khung"
    ? ["-filter_complex", `[0:v]split[a][b];[a]scale=${rong}:${cao}:force_original_aspect_ratio=increase,crop=${rong}:${cao},gblur=sigma=28,eq=brightness=-0.18[bg];[b]scale=${rong}:${cao}:force_original_aspect_ratio=decrease[fg];[bg][fg]overlay=(W-w)/2:(H-h)/2`]
    : ["-vf", `scale=${rong}:${cao}:force_original_aspect_ratio=increase:flags=lanczos,crop=${rong}:${cao}`];
  const chay = (vao) => spawnSync(FFMPEG, ["-v", "error", "-y", "-i", vao, ...loc, "-frames:v", "1", "-q:v", q, tepRa], { encoding: "utf8" });
  let r = chay(tepVao);
  if (r.status !== 0) { // định dạng ffmpeg không đọc (vd webp lạ) → đổi sang PNG bằng sips rồi thử lại
    const tam = tepRa + ".png";
    try { execFileSync("sips", ["-s", "format", "png", tepVao, "--out", tam], { stdio: "pipe" }); r = chay(tam); } finally { try { unlinkSync(tam); } catch { /* không có */ } }
  }
  if (r.status !== 0) throw new Error("ffmpeg lỗi: " + String(r.stderr).slice(0, 160));
  return { ...doKichThuoc(tepRa), phuong_an: pa, goc: k };
}
export const anhTuMienChoPhep = (url, mien) => mienHopLe(url, mien);

// Ảnh mặc định của trang (logo, "ảnh đại diện" chung…) KHÔNG phải ảnh của bài → không dùng làm ảnh tin thật.
export function laAnhMacDinh(url) {
  let x = String(url); try { x = decodeURIComponent(x); } catch { /* giữ nguyên */ }
  return /logo|favicon|placeholder|default|anh-dai-dien|ảnh-đại-diện|no-image|noimage|banner-chung/i.test(x);
}
