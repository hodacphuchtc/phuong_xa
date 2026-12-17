import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import cfg from "./cau-hinh.mjs";

// Phiên đăng nhập = cookie ký HMAC. Khóa ký sinh ngẫu nhiên lần đầu, lưu trong data/ (gitignore, không phải .env).
export function taoKhoa(duongDan) {
  if (!duongDan) return randomBytes(32);
  if (existsSync(duongDan)) return Buffer.from(readFileSync(duongDan, "utf8").trim(), "hex");
  mkdirSync(dirname(duongDan), { recursive: true });
  const k = randomBytes(32);
  writeFileSync(duongDan, k.toString("hex"), { mode: 0o600 });
  return k;
}
const ky = (khoa, s) => createHmac("sha256", khoa).update(s).digest("hex");
export function taoCookie(khoa, nguoiId, now = Date.now()) {
  const han = now + cfg.phien.hanGio * 3600e3;
  const goc = `${nguoiId}.${han}`;
  return `${goc}.${ky(khoa, goc)}`;
}
export function docCookie(khoa, gt, now = Date.now()) {
  if (!gt) return null;
  const [id, han, sig] = String(gt).split(".");
  if (!id || !han || !sig) return null;
  const dung = ky(khoa, `${id}.${han}`);
  if (dung.length !== sig.length || !timingSafeEqual(Buffer.from(dung), Buffer.from(sig))) return null;
  if (Number(han) < now) return null;
  return Number(id);
}
