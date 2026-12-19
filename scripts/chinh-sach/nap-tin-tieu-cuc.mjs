#!/usr/bin/env node
/**
 * nap-tin-tieu-cuc.mjs — nạp tin TIÊU CỰC / PHẢN ÁNH của người dân (đã đọc, có nguồn) vào mục riêng, sau khi kiểm link.
 *   node scripts/chinh-sach/nap-tin-tieu-cuc.mjs data/tin-ngay/tieu-cuc-YYYY-MM-DD.json          → chạy thử (kiểm link, KHÔNG ghi)
 *   node scripts/chinh-sach/nap-tin-tieu-cuc.mjs data/tin-ngay/tieu-cuc-YYYY-MM-DD.json --ghi    → ghi vào data/app.db (tối đa 10 tin mới nhất/ngày; KHÔNG duyệt trước)
 * Nguồn KHÔNG cần chính thống (báo, diễn đàn, mạng xã hội công khai) nhưng bắt buộc link https + tên nguồn; cổng riêng của đơn vị bị loại.
 * Mạng xã hội hay chặn máy tự mở (đăng nhập/403): chấp nhận mã 401/403/429 riêng cho kênh mạng xã hội, đánh dấu "chưa kiểm được".
 */
import { join } from "node:path";
import { readFileSync } from "node:fs";
import { isIP } from "node:net";
import { moDb, khoiTaoCore } from "../../modules/core/db.mjs";
import { xoaTatCa, goi } from "../../modules/core/dich-vu.mjs";
import * as phanAnh from "../../modules/phan-anh/index.mjs";
import * as boNao from "../../modules/bo-nao/index.mjs";

const tep = process.argv.slice(2).find((a) => !a.startsWith("--"));
if (!tep) { console.error("Cần đường dẫn tệp JSON."); process.exit(2); }
const ghi = process.argv.includes("--ghi");
const bo = JSON.parse(readFileSync(tep, "utf8"));
const DV = bo.don_vi ?? "huong-tra";

function hostHopLe(link) { // chỉ https, tên miền thật (không IP, không localhost/nội bộ) — tránh bị lái sang địa chỉ nội bộ
  try { const u = new URL(link); const h = u.hostname.toLowerCase(); return u.protocol === "https:" && !u.username && !u.password && h.includes(".") && !isIP(h) && !/(^|\.)(localhost|local|internal|invalid)$/.test(h); } catch { return false; }
}
async function kiemLink(t) {
  if (!hostHopLe(t.link)) return "link không phải https tên miền công khai";
  try {
    const r = await fetch(t.link, { redirect: "follow", signal: AbortSignal.timeout(20000), headers: { "User-Agent": "Mozilla/5.0 (kiem-link TroLyDieuHanh)" } });
    if (!hostHopLe(r.url)) return "chuyển hướng ra địa chỉ không hợp lệ";
    if (r.ok) return null;
    if (t.kenh === "mang-xa-hoi" && [401, 403, 429, 999].includes(r.status)) return null; // nền tảng chặn máy — giữ lại, người đọc tự mở
    return `HTTP ${r.status}`;
  } catch (e) { return String(e.message).slice(0, 60); }
}
const muc = [], loi = [];
for (const t of bo.tin ?? []) {
  const l = await kiemLink(t);
  if (l) { loi.push(`${t.link} — ${l}`); continue; }
  muc.push({ ma_don_vi: DV, tieu_de: t.tieu_de, tom_tat: t.tom_tat, anh_huong: t.anh_huong, goi_y: t.goi_y, chu_de: t.chu_de, kenh: t.kenh, nguon_ten: t.nguon, link: t.link, ngay: t.ngay, nguoi_phan_anh: t.nguoi, lien_he: t.lien_he });
}
console.log(`Link dùng được: ${muc.length}/${(bo.tin ?? []).length}`);
for (const l of loi) console.log("  ✖ bỏ qua:", l);
if (!ghi) { console.log("(chạy thử — chưa ghi. Thêm --ghi để nạp.)"); process.exit(0); }
xoaTatCa();
const db = moDb(join(process.cwd(), "data", "app.db")); khoiTaoCore(db);
phanAnh.khoiTao({ db, route: () => {} }); boNao.khoiTao({ db, route: () => {}, goc: process.cwd() });
console.log("Kết quả nạp:", JSON.stringify(goi("phan-anh.napTin", muc)));
try { const r = await goi("phan-anh.luuBoNaoTuDong", DV); console.log("Lưu vào bộ não:", JSON.stringify({ ten: r.ten, trung: r.trung, bo_qua: r.bo_qua })); } catch (e) { console.log("Lưu vào bộ não: lỗi —", e.message); }
console.log("Dọn tin cũ:", JSON.stringify(goi("phan-anh.donTinCu")));
