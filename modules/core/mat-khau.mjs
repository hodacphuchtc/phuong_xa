// Băm mật khẩu bằng scrypt (có sẵn trong Node) — không lưu mật khẩu gốc.
import { scryptSync, randomBytes, timingSafeEqual } from "node:crypto";

export function bam(matKhau) {
  const muoi = randomBytes(16);
  const kh = scryptSync(matKhau, muoi, 64);
  return `scrypt$${muoi.toString("hex")}$${kh.toString("hex")}`;
}

export function kiem(matKhau, luu) {
  const [kieu, muoiHex, khHex] = String(luu ?? "").split("$");
  if (kieu !== "scrypt" || !muoiHex || !khHex) return false;
  const kh = Buffer.from(khHex, "hex");
  const t = scryptSync(String(matKhau ?? ""), Buffer.from(muoiHex, "hex"), kh.length);
  return timingSafeEqual(kh, t);
}

// Mật khẩu ngẫu nhiên dễ đọc (bỏ ký tự dễ nhầm 0/O/1/l/I)
export function taoMatKhau(dai = 14) {
  const bang = "abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const b = randomBytes(dai);
  return Array.from(b, (x) => bang[x % bang.length]).join("");
}
