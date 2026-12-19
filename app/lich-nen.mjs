// Lịch nền TRONG máy chủ (không cần launchd riêng): mỗi phút kiểm tra; tới giờ thì
//  • hằng ngày 07:00: nhắc việc (Telegram) cho từng người có việc sắp/đã quá hạn;
//  • thứ 5 (07:00): tạo báo cáo TUẦN (5 định dạng) cho Chủ tịch + báo qua Telegram;
//  • ngày 19 (07:00): tạo báo cáo THÁNG tương tự.
// Mỗi mốc chỉ chạy MỘT lần/kỳ (nhớ ở data/lich-nen.json) và bù ngay trong ngày nếu máy chủ bật muộn. Không có token Telegram thì chỉ tạo tệp, không gửi gì.
import { readFileSync, writeFileSync, mkdirSync, existsSync } from "node:fs";
import { dirname } from "node:path";
import { goi } from "../modules/core/dich-vu.mjs";
import cfg from "../modules/core/cau-hinh.mjs";

const p2 = (n) => String(n).padStart(2, "0");
export const ngayCuaMay = (d) => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
const phutCua = (gio) => { const [h, m] = gio.split(":").map(Number); return h * 60 + m; };
const tuanCua = (d) => { const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())); t.setUTCDate(t.getUTCDate() - ((t.getUTCDay() + 6) % 7)); return t.toISOString().slice(0, 10); }; // thứ 2 của tuần

/** Hàm thuần: những việc cần chạy lúc `bay_gio` biết trạng thái đã chạy. Trả mảng {loai, khoa}. */
export function viecDenGio(bayGio, daChay = {}) {
  const ra = [], phut = bayGio.getHours() * 60 + bayGio.getMinutes(), homNay = ngayCuaMay(bayGio), c = cfg.baoCaoKy;
  if (phut >= phutCua(c.tuan.gio) && daChay.nhac !== homNay) ra.push({ loai: "nhac", khoa: homNay });
  if (bayGio.getDay() === c.tuan.thuBatDau && phut >= phutCua(c.tuan.gio) && daChay.tuan !== tuanCua(bayGio)) ra.push({ loai: "tuan", khoa: tuanCua(bayGio) });
  if (bayGio.getDate() === c.thang.ngayMoc && phut >= phutCua(c.thang.gio) && daChay.thang !== homNay.slice(0, 7)) ra.push({ loai: "thang", khoa: homNay.slice(0, 7) });
  return ra;
}

export function tokenCuaNguoi(env, u) {
  const ma = u.ma_don_vi.toUpperCase().replace(/-/g, "_");
  return env[`TELEGRAM_BOT_TOKEN__${ma}__${u.id}`] || null;
}
async function guiTelegram(token, chatId, text) {
  const r = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ chat_id: chatId, text: String(text).slice(0, 3900) }) });
  if (!r.ok) throw new Error(`Telegram ${r.status}`);
}

/** Chạy các việc tới giờ. gui(token, chatId, text) tiêm được để kiểm thử. Trả báo cáo ngắn (không chứa nội dung công việc). */
export async function chayLichNen({ db, bayGio = new Date(), env = process.env, duongTrangThai, gui = guiTelegram, log = console.log }) {
  const tt = existsSync(duongTrangThai) ? JSON.parse(readFileSync(duongTrangThai, "utf8")) : {}, kq = [];
  for (const v of viecDenGio(bayGio, tt)) {
    tt[v.loai] = v.khoa; mkdirSync(dirname(duongTrangThai), { recursive: true }); writeFileSync(duongTrangThai, JSON.stringify(tt)); // ghi TRƯỚC khi chạy: lỗi giữa chừng không lặp vô hạn
    const donVi = db.prepare("SELECT DISTINCT ma_don_vi FROM nd_nguoi_dung WHERE hoat_dong = 1 AND vai_tro IN ('chu_tich','pho_chu_tich','van_phong','truong_phong')").all().map((r) => r.ma_don_vi);
    for (const ma of donVi) {
      try {
        if (v.loai === "nhac") {
          let g = 0; for (const x of goi("cong-viec.nhacViec", ma)) { const u = db.prepare("SELECT * FROM nd_nguoi_dung WHERE id = ?").get(x.nguoi_id), tk = u && tokenCuaNguoi(env, u); if (tk && u.telegram_id) { await gui(tk, u.telegram_id, `⏰ Nhắc việc — ${x.ten}\n${x.noi_dung}`); g++; } }
          kq.push({ loai: "nhac", don_vi: ma, da_gui: g });
        } else {
          const ct = db.prepare("SELECT * FROM nd_nguoi_dung WHERE ma_don_vi = ? AND vai_tro = 'chu_tich' AND hoat_dong = 1 ORDER BY id LIMIT 1").get(ma); if (!ct) continue;
          const tep = []; for (const dd of ["html", "pdf", "docx", "xlsx", "pptx"]) { try { tep.push((await goi("cong-viec.taoBaoCaoKy", ct, v.loai, dd)).ten); } catch (e) { log(`[lich-nen] ${v.loai}.${dd}: ${e.message}`); } }
          const tk = tokenCuaNguoi(env, ct); if (tk && ct.telegram_id && tep.length) await gui(tk, ct.telegram_id, `📑 Báo cáo công việc ${v.loai === "tuan" ? "tuần" : "tháng"} đã được tạo (${tep.length} định dạng). Mở ứng dụng → Công việc → Báo cáo để xem toàn màn hình hoặc tải xuống.`);
          kq.push({ loai: v.loai, don_vi: ma, tep: tep.length });
        }
      } catch (e) { log(`[lich-nen] ${v.loai} ${ma}: ${e.message}`); }
    }
  }
  return kq;
}

export function batDauLichNen(db, duongTrangThai, env = process.env) {
  const chay = () => chayLichNen({ db, duongTrangThai, env }).then((k) => k.length && console.log("[lich-nen]", JSON.stringify(k))).catch((e) => console.error("[lich-nen]", e.message));
  setTimeout(chay, 15000); const t = setInterval(chay, 60000); return () => clearInterval(t);
}
