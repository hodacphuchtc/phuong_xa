#!/usr/bin/env node
/**
 * kiem-ranh-gioi-module.mjs — máy canh module-boundaries (rule 1, 2, 4) cho mã JS trong modules/.
 *  - Rule 2: modules/A KHÔNG import modules/B (chỉ được import ../core/** hoặc chính nó). Liên module đi qua core/dich-vu.
 *  - Rule 1: câu SQL ghi (INSERT/UPDATE/DELETE) trong module chỉ nhắm bảng có tiền tố của module đó.
 *  - Rule 4: không hardcode ngưỡng nghiệp vụ đã khai ở config (soát vài hằng số đặc trưng).
 */
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";

const GOC = process.cwd(), MOD = join(GOC, "modules");
const TIEN_TO = { "cong-viec": ["cv_"], "van-ban": ["vb_"], "chi-tieu": ["ct_"], "bao-cao": ["bc_"], "cuoc-hop": ["ch_"], "phan-tich": [], "chinh-sach": ["cs_"], "nhan-su": ["ns_"], "phan-anh": ["pa_"], "bo-nao": ["bn_"], core: ["dv_", "nd_", "nk_", "cfg_"] };
const loi = [];
const duyet = (d) => readdirSync(d).flatMap((n) => { const p = join(d, n); return statSync(p).isDirectory() ? duyet(p) : p.endsWith(".mjs") ? [p] : []; });
for (const m of readdirSync(MOD).filter((n) => statSync(join(MOD, n)).isDirectory())) {
  for (const f of duyet(join(MOD, m))) {
    const t = readFileSync(f, "utf8"), r = relative(GOC, f);
    for (const x of t.matchAll(/from\s+["']([^"']+)["']|import\(\s*["']([^"']+)["']\s*\)/g)) {
      const p = x[1] ?? x[2];
      if (!p.startsWith(".")) continue;
      const m2 = /\.\.\/([a-z-]+)\//.exec(p);
      if (m2 && m2[1] !== m && m2[1] !== "core") loi.push(`${r}: import module khác (${p}) — rule 2`);
    }
    for (const x of t.matchAll(/(?:INSERT\s+INTO|(?<!DO\s)UPDATE|DELETE\s+FROM)\s+(?!SET\b)([a-z_]+)/gi)) {
      const bang = x[1].toLowerCase();
      if (!(TIEN_TO[m] ?? []).some((tt) => bang.startsWith(tt))) loi.push(`${r}: ghi bảng "${bang}" ngoài vùng của module ${m} — rule 1`);
    }
    if (/\b(sapHanNgay|tonDongNgay)\s*=\s*\d/.test(t) || /(?:<|>)=?\s*30\b.*ton/i.test(t)) loi.push(`${r}: có vẻ hardcode ngưỡng nghiệp vụ — rule 4`);
  }
}
if (loi.length) { console.error(`❌ ${loi.length} vi phạm ranh giới module:\n${loi.map((x) => "   ❌ " + x).join("\n")}`); process.exit(1); }
console.log("✅ Ranh giới module: không import chéo, chỉ ghi bảng của mình, không hardcode ngưỡng.");
