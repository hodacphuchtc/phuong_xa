#!/usr/bin/env node
/**
 * tao-don-vi.mjs — khởi tạo bộ não (vault Obsidian) theo CÂY PHẠM VI (ADR-004).
 *
 *   node scripts/tao-don-vi.mjs <ma> "<Tên>" [--cap phuong-xa] --cha <ma-thanh-pho>   → BO_NAO/don-vi/<ma>      (+ INPUT/OUTPUT riêng)
 *   node scripts/tao-don-vi.mjs <ma> "<Tên>" --cap tinh-tp --cha <ma-quoc-gia>         → BO_NAO/chung/tinh-tp/<ma>
 *   node scripts/tao-don-vi.mjs <ma> "<Tên>" --cap quoc-gia                            → BO_NAO/chung/quoc-gia
 *   node scripts/tao-don-vi.mjs --chung                                                → (cũ) BO_NAO/CHUNG — chỉ để tương thích
 *
 * Kế thừa: thêm phường/thành phố mới chỉ tạo vault RIÊNG của nó; nội dung chung của cấp trên được dùng bằng THAM CHIẾU
 * (tính từ cây trong CSDL lúc truy vấn), không sao chép. Không ghi đè: đã tồn tại thì dừng.
 * Thư mục gốc = thư mục hiện tại (process.cwd()).
 */
import { existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const ROOT = process.cwd();
const SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const CAP = ["phuong-xa", "tinh-tp", "quoc-gia"];
const thamSo = (ten) => { const i = process.argv.indexOf(ten); return i >= 0 ? process.argv[i + 1] : undefined; };
const viTri = process.argv.slice(2).filter((a, i, arr) => !a.startsWith("--") && !(i > 0 && arr[i - 1].startsWith("--")));
const chungCu = process.argv[2] === "--chung";
const cap = chungCu ? "quoc-gia-cu" : thamSo("--cap") ?? "phuong-xa";
const [ma, ten] = chungCu ? ["CHUNG", "Kho văn bản chung"] : viTri;
const cha = thamSo("--cha") ?? "";

const dung = () => {
  console.error('Dùng: node scripts/tao-don-vi.mjs <ma> "<Tên>" [--cap phuong-xa|tinh-tp|quoc-gia] [--cha <ma-cha>]');
  process.exit(1);
};
if (!chungCu) {
  if (!ma || !ten || !SLUG.test(ma) || !CAP.includes(cap)) dung();
  if (ma === "chung" || ma === "he-thong") { console.error("❌ Mã dành riêng."); process.exit(1); }
  if (cap !== "quoc-gia" && !SLUG.test(cha)) { console.error(`❌ Cấp ${cap} cần --cha <mã đơn vị cha>.`); process.exit(1); }
  if (cap === "quoc-gia" && cha) { console.error("❌ Cấp quốc gia không có đơn vị cha."); process.exit(1); }
}

const KHUON = { "phuong-xa": "_MAU", "tinh-tp": "_MAU_CHUNG_TINH", "quoc-gia": "_MAU_CHUNG_QG", "quoc-gia-cu": "_MAU_CHUNG" };
const DICH = { "phuong-xa": ["don-vi", ma], "tinh-tp": ["chung", "tinh-tp", ma], "quoc-gia": ["chung", "quoc-gia"], "quoc-gia-cu": ["CHUNG"] };
const mau = join(ROOT, "BO_NAO", KHUON[cap]);
const dich = join(ROOT, "BO_NAO", ...DICH[cap]);
if (!existsSync(mau)) { console.error(`❌ Thiếu khuôn ${mau}`); process.exit(1); }
if (existsSync(dich)) { console.error(`❌ Đã tồn tại ${dich.slice(ROOT.length + 1)} — không ghi đè.`); process.exit(1); }
if (cap === "phuong-xa" && existsSync(join(ROOT, "BO_NAO", ma))) { console.error(`❌ Đã tồn tại BO_NAO/${ma} (bố cục cũ) — không tạo trùng.`); process.exit(1); }

const ngay = new Date().toLocaleDateString("vi-VN", { day: "2-digit", month: "2-digit", year: "numeric" });
// Quốc gia: thư mục là "quoc-gia" nên danh tính cũng là "quoc-gia" (máy canh đòi maDonVi = tên thư mục); mã trong CSDL có thể khác (vd vn).
const maNao = cap === "quoc-gia" ? "quoc-gia" : ma;
const vars = { MA_DON_VI: maNao, TEN_DON_VI: ten, MA_CHA: cha, NGAY: ngay };
const jsonEsc = (s) => JSON.stringify(s).slice(1, -1);
const thay = (text, escape) => text.replace(/\{\{([A-Z_]+)\}\}/g, (m, k) => (k in vars ? (escape ? jsonEsc(vars[k]) : vars[k]) : m));
function chep(src, dst) {
  mkdirSync(dst, { recursive: true });
  for (const name of readdirSync(src)) {
    const s = join(src, name), d = join(dst, name);
    if (statSync(s).isDirectory()) chep(s, d);
    else writeFileSync(d, thay(readFileSync(s, "utf8"), name.endsWith(".json")));
  }
}
chep(mau, dich);

// .gitkeep trong thư mục lá: bộ đồng bộ TRUYEN_DATA chỉ chép TỆP, thư mục rỗng không sang được máy Air.
const taoLa = (goc, ds) => { for (const s of ds) { const d = join(ROOT, goc, ...s); mkdirSync(d, { recursive: true }); if (!existsSync(join(d, ".gitkeep"))) writeFileSync(join(d, ".gitkeep"), ""); } };
if (cap === "phuong-xa") { taoLa("INPUT", [[ma, "van-ban-den"], [ma, "tai-lieu-tham-khao"]]); taoLa("OUTPUT", [[ma, "bao-cao"], [ma, "van-ban-di"], [ma, "anh"]]); }
else if (cap === "tinh-tp") taoLa("INPUT", [["CHUNG", "tinh-tp", ma, "van-ban-nguon"], ["CHUNG", "tinh-tp", ma, "cho-duyet"]]);
else { const g = cap === "quoc-gia" ? ["CHUNG", "quoc-gia"] : ["CHUNG"]; taoLa("INPUT", [[...g, "van-ban-nguon"], [...g, "cho-duyet"]]); }

console.log(`✅ Đã tạo ${dich.slice(ROOT.length + 1)}  (cấp ${cap}${cha ? `, cha ${cha}` : ""})`);
if (cap !== "quoc-gia-cu") console.log("   Nhớ thêm dòng tương ứng vào cây đơn vị trong CSDL (giao diện Quản trị → Đơn vị, hoặc POST /api/quan-tri/don-vi).");
console.log(`   Mở bằng Obsidian: Open folder as vault → ${dich.slice(ROOT.length + 1)}`);
