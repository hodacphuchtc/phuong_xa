#!/usr/bin/env node
/**
 * kiem-tra-co-lap-nao.mjs — canh ranh giới giữa các bộ não: mỗi phường/xã một vault + vault CHUNG.
 *
 * Phát hiện (exit 1 nếu có):
 *   1. Vault thiếu/sai .nao.json, tên thư mục ≠ maDonVi, trùng mã, loại sai (CHUNG phải loai "chung").
 *   2. Symlink/alias bên trong vault (có thể trỏ sang vault khác).
 *   3. Link thoát khỏi vault: wikilink/markdown trỏ lên thư mục cha, đường dẫn tuyệt đối, ~, file:, tham chiếu BO_NAO.
 *   4. Lẫn danh tính: vault đơn vị A chứa mã hoặc tên của đơn vị B.
 *   5. Vault CHUNG chứa mã/tên của BẤT KỲ đơn vị nào (kho chung không được lẫn dữ liệu riêng).
 * Đơn vị → CHUNG chỉ được trích dẫn bằng chữ (can_cu: ["CHUNG:<số-hiệu>"]); tên "CHUNG" không bị coi là lẫn.
 * KHÔNG in nội dung ghi chú — chỉ đường dẫn tương đối + loại lỗi.
 *
 * Dùng: node scripts/kiem-tra-co-lap-nao.mjs [thư-mục-BO_NAO]   (mặc định ./BO_NAO)
 */
import { existsSync, lstatSync, readFileSync, readdirSync } from "node:fs";
import { join, relative, resolve } from "node:path";

const ROOT = resolve(process.argv[2] ?? join(process.cwd(), "BO_NAO"));
if (!existsSync(ROOT)) {
  console.error(`❌ Không thấy thư mục ${ROOT}`);
  process.exit(1);
}

const errors = [];
const err = (vault, file, msg) => errors.push(`${vault}${file ? "/" + file : ""} — ${msg}`);

const vaults = readdirSync(ROOT, { withFileTypes: true })
  .filter((d) => (d.isDirectory() || d.isSymbolicLink()) && !d.name.startsWith("_") && !d.name.startsWith("."))
  .map((d) => d.name);

if (vaults.length === 0) {
  console.log("✅ Chưa có bộ não nào (chỉ có khuôn _MAU) — không có gì để kiểm.");
  process.exit(0);
}

// 1) Danh tính từng vault
const ids = new Map();
for (const v of vaults) {
  const dir = join(ROOT, v);
  if (lstatSync(dir).isSymbolicLink()) {
    err(v, "", "vault là symlink (cấm)");
    continue;
  }
  const f = join(dir, ".nao.json");
  if (!existsSync(f)) {
    err(v, ".nao.json", "thiếu file danh tính");
    continue;
  }
  let id;
  try {
    id = JSON.parse(readFileSync(f, "utf8"));
  } catch {
    err(v, ".nao.json", "không phải JSON hợp lệ");
    continue;
  }
  if (id.maDonVi !== v) err(v, ".nao.json", "maDonVi khác tên thư mục");
  if (!id.tenDonVi) err(v, ".nao.json", "thiếu tenDonVi");
  if (v === "CHUNG" ? id.loai !== "chung" : id.loai !== "don-vi")
    err(v, ".nao.json", v === "CHUNG" ? 'vault CHUNG phải có loai "chung"' : 'vault đơn vị phải có loai "don-vi"');
  if (ids.has(id.maDonVi)) err(v, ".nao.json", "trùng maDonVi với vault khác");
  ids.set(v, id);
}

// 2) Duyệt file
const TEXT = /\.(md|canvas|json)$/i;
function walk(dir, out = []) {
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    const st = lstatSync(p);
    if (st.isSymbolicLink()) out.push({ p, symlink: true });
    else if (st.isDirectory()) walk(p, out);
    else out.push({ p });
  }
  return out;
}

const norm = (s) => s.normalize("NFC").toLowerCase();
const thoat = (t) => /^(\/|~|file:|[A-Za-z]:[\\/])/.test(t) || /(^|[\\/])\.\.([\\/]|$)/.test(t);
// Mã/tên đơn vị cần đối chiếu: mọi vault đơn vị (không tính CHUNG)
const donVi = [...ids.values()].filter((o) => o.loai === "don-vi");

for (const v of vaults) {
  const me = ids.get(v);
  if (!me) continue;
  const laChung = me.loai === "chung";
  const others = donVi.filter((o) => o.maDonVi !== me.maDonVi);
  for (const { p, symlink } of walk(join(ROOT, v))) {
    const rel = relative(join(ROOT, v), p);
    if (symlink) {
      err(v, rel, "symlink/alias trong vault (cấm)");
      continue;
    }
    if (!TEXT.test(p) || rel === ".nao.json") continue;
    const raw = readFileSync(p, "utf8");
    const text = norm(raw);

    for (const m of raw.matchAll(/\[\[([^\]|#]+)/g))
      if (thoat(m[1].trim())) err(v, rel, "wikilink thoát khỏi vault");
    for (const m of raw.matchAll(/\]\(\s*<?([^)\s>]+)/g)) {
      const t = m[1];
      if (/^(https?:|mailto:|tel:|#)/i.test(t)) continue;
      if (thoat(t)) err(v, rel, "link markdown thoát khỏi vault");
    }
    if (/\/(Users|home|Volumes)\/|\bBO_NAO\b/.test(raw)) err(v, rel, "chứa đường dẫn tuyệt đối/tham chiếu thư mục bộ não khác");

    for (const o of others) {
      if (text.includes(norm(o.maDonVi))) err(v, rel, laChung ? "kho CHUNG chứa mã đơn vị" : "chứa mã đơn vị khác");
      if (text.includes(norm(o.tenDonVi))) err(v, rel, laChung ? "kho CHUNG chứa tên đơn vị" : "chứa tên đơn vị khác");
    }
  }
}

console.log(`Kiểm cô lập ${vaults.length} bộ não: ${vaults.join(", ")}`);
if (errors.length) {
  console.error(`\n❌ ${errors.length} vi phạm cô lập:`);
  for (const e of errors) console.error(`   ❌ ${e}`);
  process.exit(1);
}
console.log("✅ Không link thoát vault, không symlink, không lẫn danh tính giữa các bộ não (CHUNG sạch).");
