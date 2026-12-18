#!/usr/bin/env node
/**
 * kiem-tra-co-lap-nao.mjs — canh ranh giới giữa các bộ não theo CÂY PHẠM VI (ADR-004).
 *
 * Bố cục: BO_NAO/don-vi/<ma> (loai "don-vi") · BO_NAO/chung/tinh-tp/<ma> (loai "chung-tinh-tp")
 *         · BO_NAO/chung/quoc-gia (loai "chung-quoc-gia") · bố cục cũ: BO_NAO/<ma> ("don-vi"), BO_NAO/CHUNG ("chung").
 * Phát hiện (exit 1 nếu có):
 *   1. Vault thiếu/sai .nao.json, tên thư mục ≠ maDonVi, trùng mã, sai loại so với vị trí.
 *   2. Symlink/alias bên trong vault.
 *   3. Link thoát khỏi vault: wikilink/markdown trỏ lên thư mục cha, đường dẫn tuyệt đối, ~, file:, tham chiếu BO_NAO.
 *   4. Lẫn danh tính ngang hàng: vault đơn vị A chứa mã/tên của đơn vị B.
 *   5. Nội dung chung chỉ chảy XUỐNG: vault chung (thành phố/cả nước) chứa mã/tên của BẤT KỲ đơn vị nào = cấp dưới lọt lên.
 *   6. Vault đơn vị chứa mã/tên thành phố KHÁC thành phố cha của nó (maCha trong .nao.json).
 * Đơn vị → cấp trên chỉ được trích dẫn bằng chữ (can_cu: ["QG:..."], ["TP:<ma>:..."]). KHÔNG in nội dung ghi chú.
 *
 * Dùng: node scripts/kiem-tra-co-lap-nao.mjs [thư-mục-BO_NAO]   (mặc định ./BO_NAO)
 */
import { existsSync, lstatSync, readFileSync, readdirSync } from "node:fs";
import { join, relative, resolve } from "node:path";

const ROOT = resolve(process.argv[2] ?? join(process.cwd(), "BO_NAO"));
if (!existsSync(ROOT)) { console.error(`❌ Không thấy thư mục ${ROOT}`); process.exit(1); }

const errors = [];
const err = (vault, file, msg) => errors.push(`${vault}${file ? "/" + file : ""} — ${msg}`);
const thuMuc = (p) => { try { return lstatSync(p).isDirectory() || lstatSync(p).isSymbolicLink(); } catch { return false; } };
const con = (p) => (thuMuc(p) ? readdirSync(p, { withFileTypes: true }).filter((d) => (d.isDirectory() || d.isSymbolicLink()) && !d.name.startsWith("_") && !d.name.startsWith(".")).map((d) => d.name) : []);

// Liệt kê vault: { ten (đường dẫn tương đối), dir, loaiDoi (loại phải có theo vị trí), tenThuMuc }
const vaults = [];
for (const d of con(ROOT)) {
  if (d === "don-vi") for (const x of con(join(ROOT, d))) vaults.push({ ten: `don-vi/${x}`, dir: join(ROOT, d, x), loaiDoi: "don-vi", tenTm: x });
  else if (d === "chung") {
    if (con(join(ROOT, d)).includes("quoc-gia")) vaults.push({ ten: "chung/quoc-gia", dir: join(ROOT, d, "quoc-gia"), loaiDoi: "chung-quoc-gia", tenTm: "quoc-gia" });
    for (const x of con(join(ROOT, d, "tinh-tp"))) vaults.push({ ten: `chung/tinh-tp/${x}`, dir: join(ROOT, d, "tinh-tp", x), loaiDoi: "chung-tinh-tp", tenTm: x });
    for (const x of con(join(ROOT, d))) if (x !== "quoc-gia" && x !== "tinh-tp") err(`chung/${x}`, "", "thư mục lạ trong chung/ (chỉ quoc-gia và tinh-tp/<ma>)");
  } else if (d === "CHUNG") vaults.push({ ten: "CHUNG", dir: join(ROOT, d), loaiDoi: "chung", tenTm: "CHUNG" });
  else vaults.push({ ten: d, dir: join(ROOT, d), loaiDoi: "don-vi", tenTm: d }); // bố cục cũ
}
if (vaults.length === 0 && errors.length === 0) { console.log("✅ Chưa có bộ não nào (chỉ có khuôn _MAU) — không có gì để kiểm."); process.exit(0); }

const ids = new Map();
for (const v of vaults) {
  if (lstatSync(v.dir).isSymbolicLink()) { err(v.ten, "", "vault là symlink (cấm)"); continue; }
  const f = join(v.dir, ".nao.json");
  if (!existsSync(f)) { err(v.ten, ".nao.json", "thiếu file danh tính"); continue; }
  let id;
  try { id = JSON.parse(readFileSync(f, "utf8")); } catch { err(v.ten, ".nao.json", "không phải JSON hợp lệ"); continue; }
  if (id.maDonVi !== v.tenTm) err(v.ten, ".nao.json", "maDonVi khác tên thư mục");
  if (!id.tenDonVi) err(v.ten, ".nao.json", "thiếu tenDonVi");
  if (id.loai !== v.loaiDoi) err(v.ten, ".nao.json", `vault ở vị trí này phải có loai "${v.loaiDoi}"`);
  if (v.loaiDoi === "chung-tinh-tp" || v.loaiDoi === "don-vi") {
    if (v.ten.startsWith("don-vi/") || v.loaiDoi === "chung-tinh-tp") if (!id.maCha) err(v.ten, ".nao.json", "thiếu maCha (đơn vị cha trong cây)");
  }
  if (ids.has(v.ten)) err(v.ten, ".nao.json", "trùng danh tính với vault khác");
  ids.set(v.ten, { ...id, _v: v });
}

const TEXT = /\.(md|canvas|json)$/i;
function walk(dir, out = []) {
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, e.name), st = lstatSync(p);
    if (st.isSymbolicLink()) out.push({ p, symlink: true });
    else if (st.isDirectory()) walk(p, out);
    else out.push({ p });
  }
  return out;
}
const norm = (s) => s.normalize("NFC").toLowerCase();
const thoat = (t) => /^(\/|~|file:|[A-Za-z]:[\\/])/.test(t) || /(^|[\\/])\.\.([\\/]|$)/.test(t);
const dsDonVi = [...ids.values()].filter((o) => o._v.loaiDoi === "don-vi");
const dsTinh = [...ids.values()].filter((o) => o._v.loaiDoi === "chung-tinh-tp");

for (const [ten, me] of ids) {
  const loai = me._v.loaiDoi;
  const laChung = loai !== "don-vi";
  // Mã/tên bị CẤM xuất hiện trong vault này
  const cam = [];
  if (laChung) for (const o of dsDonVi) cam.push([o, "cấp dưới lọt lên kho chung (chứa"]);
  else {
    for (const o of dsDonVi) if (o.maDonVi !== me.maDonVi) cam.push([o, "chứa"]);
    for (const o of dsTinh) if (o.maDonVi !== me.maCha) cam.push([o, "chứa thành phố không phải cha của mình"]);
  }
  for (const { p, symlink } of walk(me._v.dir)) {
    const rel = relative(me._v.dir, p);
    if (symlink) { err(ten, rel, "symlink/alias trong vault (cấm)"); continue; }
    if (!TEXT.test(p) || rel === ".nao.json") continue;
    const raw = readFileSync(p, "utf8"), text = norm(raw);
    for (const m of raw.matchAll(/\[\[([^\]|#]+)/g)) if (thoat(m[1].trim())) err(ten, rel, "wikilink thoát khỏi vault");
    for (const m of raw.matchAll(/\]\(\s*<?([^)\s>]+)/g)) { const t = m[1]; if (/^(https?:|mailto:|tel:|#)/i.test(t)) continue; if (thoat(t)) err(ten, rel, "link markdown thoát khỏi vault"); }
    if (/\/(Users|home|Volumes)\/|\bBO_NAO\b/.test(raw)) err(ten, rel, "chứa đường dẫn tuyệt đối/tham chiếu thư mục bộ não khác");
    for (const [o, mota] of cam) {
      if (text.includes(norm(o.maDonVi))) err(ten, rel, laChung ? `${mota} mã đơn vị)` : `${mota} mã đơn vị khác`);
      if (text.includes(norm(o.tenDonVi))) err(ten, rel, laChung ? `${mota} tên đơn vị)` : `${mota} tên đơn vị khác`);
    }
  }
}

console.log(`Kiểm cô lập ${vaults.length} bộ não: ${vaults.map((v) => v.ten).join(", ")}`);
if (errors.length) {
  console.error(`\n❌ ${errors.length} vi phạm cô lập:`);
  for (const e of errors) console.error(`   ❌ ${e}`);
  process.exit(1);
}
console.log("✅ Không link thoát vault, không symlink, không lẫn danh tính; nội dung chung chỉ chảy xuống (cấp trên sạch).");
