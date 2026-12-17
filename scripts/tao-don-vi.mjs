#!/usr/bin/env node
/**
 * tao-don-vi.mjs — khởi tạo bộ não (vault Obsidian) cho MỘT phường/xã, hoặc vault CHUNG.
 * Mỗi đơn vị một vault: BO_NAO/<ma-don-vi>/ ; vault chung: BO_NAO/CHUNG/ (chỉ đọc với lãnh đạo).
 * Đồng thời tạo INPUT/<ma>/ và OUTPUT/<ma>/ riêng của đơn vị.
 *
 * Dùng:
 *   node scripts/tao-don-vi.mjs <ma-don-vi> "<Tên đơn vị>"     (vd huong-tra "Phường Hương Trà")
 *   node scripts/tao-don-vi.mjs --chung                         (vault văn bản chung)
 * Không ghi đè: đã tồn tại thì dừng.
 */
import { existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const ROOT = process.cwd();
const args = process.argv.slice(2);
const SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const chung = args[0] === "--chung";
const maDonVi = chung ? "CHUNG" : args[0];
const tenDonVi = chung ? "Kho văn bản chung" : args[1];

if (!chung && (!maDonVi || !tenDonVi || !SLUG.test(maDonVi))) {
  console.error('Dùng: node scripts/tao-don-vi.mjs <ma-don-vi> "<Tên đơn vị>"  |  --chung');
  console.error("  mã chỉ gồm a-z, 0-9, dấu gạch ngang (vd huong-tra); \"chung\" là tên dành riêng");
  process.exit(1);
}
if (!chung && maDonVi.toLowerCase() === "chung") {
  console.error("❌ Mã 'chung' là tên dành riêng cho vault văn bản chung.");
  process.exit(1);
}

const mau = join(ROOT, "BO_NAO", chung ? "_MAU_CHUNG" : "_MAU");
const dich = join(ROOT, "BO_NAO", maDonVi);
if (!existsSync(mau)) {
  console.error(`❌ Thiếu khuôn ${mau}`);
  process.exit(1);
}
if (existsSync(dich)) {
  console.error(`❌ Đã tồn tại BO_NAO/${maDonVi} — không ghi đè.`);
  process.exit(1);
}

const ngay = new Date().toLocaleDateString("vi-VN", { day: "2-digit", month: "2-digit", year: "numeric" });
const vars = { MA_DON_VI: maDonVi, TEN_DON_VI: tenDonVi, NGAY: ngay };
const jsonEsc = (s) => JSON.stringify(s).slice(1, -1);
const thay = (text, escape) =>
  text.replace(/\{\{([A-Z_]+)\}\}/g, (m, k) => (k in vars ? (escape ? jsonEsc(vars[k]) : vars[k]) : m));

function chep(src, dst) {
  mkdirSync(dst, { recursive: true });
  for (const name of readdirSync(src)) {
    const s = join(src, name);
    const d = join(dst, name);
    if (statSync(s).isDirectory()) chep(s, d);
    else writeFileSync(d, thay(readFileSync(s, "utf8"), name.endsWith(".json")));
  }
}
chep(mau, dich);

const con = chung ? ["van-ban-nguon", "cho-duyet"] : ["van-ban-den", "tai-lieu-tham-khao"];
const conOut = chung ? [] : ["bao-cao", "van-ban-di"];
// .gitkeep trong từng thư mục lá: bộ đồng bộ TRUYEN_DATA chỉ chép TỆP, thư mục rỗng không sang được máy Air.
for (const [goc, ds] of [["INPUT", con], ["OUTPUT", conOut]])
  for (const s of ds) {
    const d = join(ROOT, goc, maDonVi, s);
    mkdirSync(d, { recursive: true });
    if (!existsSync(join(d, ".gitkeep"))) writeFileSync(join(d, ".gitkeep"), "");
  }

console.log(`✅ Đã tạo BO_NAO/${maDonVi}  (+ INPUT/${maDonVi}${conOut.length ? `, OUTPUT/${maDonVi}` : ""})`);
console.log(`   Mở bằng Obsidian: Open folder as vault → BO_NAO/${maDonVi}`);
