#!/usr/bin/env node
/**
 * ve-anh-tin.mjs — vẽ ảnh minh họa "như thật" cho tin đã duyệt CHƯA có ảnh (kể cả ảnh thật), bằng ChatGPT trong hồ sơ GPM "gpm tool"
 * (tài khoản steg.owner — đúng cách AGENT_CEO: scripts/nhuong-quyen/ve-anh-gpt.mjs, luật ve-anh-mac-dinh-gpt.md). CEO 18/12/2026.
 *   node scripts/chinh-sach/ve-anh-tin.mjs                    → chạy thử: in lời nhắc sẽ dùng, KHÔNG gọi GPM
 *   node scripts/chinh-sach/ve-anh-tin.mjs --ve [--toi-da 5]   → vẽ thật, từng ảnh một, dừng khi cần người/hạn mức
 * Lời nhắc chỉ chứa CHỦ ĐỀ chung (không tiêu đề, tên đơn vị, người thật). AI KHÔNG vẽ chữ (dấu tiếng Việt hay sai — chu-trong-anh-viet-hoa-3d.md §5).
 * Ảnh ra được đặt vào khung 16:9 (cắt nhẹ nếu lệch ≤ 20%, ngược lại đặt trọn trên nền mờ), lưu OUTPUT/CHUNG/anh-chinh-sach/ hoặc OUTPUT/<mã>/anh/,
 * đăng ký cs_anh (loai 'ai', da_soat 0): quản trị XEM ẢNH rồi bấm "Đã soát" mới hiện cho lãnh đạo; ảnh AI luôn có nhãn "Ảnh minh họa do AI tạo".
 */
import { join } from "node:path";
import { mkdirSync, rmSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { moDb, khoiTaoCore } from "../../modules/core/db.mjs";
import { loiNhacAnh } from "../../modules/chinh-sach/anh.mjs";
import { cat169 } from "../../modules/chinh-sach/anh-that.mjs";
import { homNay } from "../../modules/core/gio.mjs";
import { SCHEMA } from "../../modules/chinh-sach/index.mjs";

const ve = process.argv.includes("--ve");
const i = process.argv.indexOf("--toi-da");
const toiDa = i >= 0 ? Math.max(1, Math.min(10, +process.argv[i + 1] || 5)) : 5;
const GOC = process.cwd();
const db = moDb(join(GOC, "data", "app.db")); khoiTaoCore(db); db.exec(SCHEMA);
const tins = db.prepare(`SELECT t.id, t.ma_so_huu, t.pham_vi, t.tieu_de, t.tom_tat FROM cs_tin t
  WHERE t.trang_thai = 'da-duyet' AND NOT EXISTS (SELECT 1 FROM cs_anh a WHERE a.tin_id = t.id) ORDER BY t.id DESC LIMIT ?`).all(toiDa);
if (!tins.length) { console.log("Không có tin đã duyệt nào đang thiếu ảnh."); process.exit(0); }
if (ve) { // Cổng bộ nhớ (gpm-dieu-khien.md điều 6): phải "ĐỦ BỘ NHỚ" mới mở GPM
  const g = spawnSync("node", ["../AGENT_ADMIN/ung-dung/lib/kiem-bo-nho.mjs"], { encoding: "utf8" });
  if (!/ĐỦ BỘ NHỚ/.test(g.stdout || "")) { console.error("⛔ Cổng bộ nhớ không cho qua:", (g.stdout || g.stderr || "").trim().slice(0, 200)); process.exit(5); }
}
for (const t of tins) {
  const prompt = loiNhacAnh(t);
  const rel = t.pham_vi === "lan-xuong" ? `OUTPUT/CHUNG/anh-chinh-sach/tin-${t.id}-ai.jpg` : `OUTPUT/${t.ma_so_huu}/anh/tin-${t.id}-ai.jpg`;
  if (!ve) { console.log(`#${t.id} → ${rel}\n   ${prompt}`); continue; }
  mkdirSync(join(GOC, rel, ".."), { recursive: true });
  const tam = join(GOC, "data", "tmp", `ai-${t.id}.png`); mkdirSync(join(GOC, "data", "tmp"), { recursive: true });
  const r = spawnSync("node", ["scripts/gpm/ve-anh-chatgpt.mjs", "ve", "--prompt", prompt, "--ra", tam], { stdio: "inherit" });
  if (r.status !== 0) { console.error(`⛔ Dừng ở tin #${t.id} (mã thoát ${r.status}: 2 cần người · 3 hạn mức · 4 không thấy ảnh). Không thử lại.`); process.exit(r.status ?? 1); }
  try { const kt = cat169(tam, join(GOC, rel), { choPhepCat: 0.2 }); console.log(`✅ #${t.id} ${kt.rong}x${kt.cao} (${kt.phuong_an}) → ${rel} — chờ soát`); } finally { rmSync(tam, { force: true }); }
  db.prepare("INSERT INTO cs_anh (tin_id, duong_dan, prompt_ve, da_soat, tao_ngay, loai, ghi_nguon) VALUES (?,?,?,0,?,'ai','Ảnh minh họa do AI tạo')").run(t.id, rel, prompt, homNay());
}
if (!ve) console.log("\n(chạy thử — chưa gọi GPM. Thêm --ve để vẽ thật.)");
