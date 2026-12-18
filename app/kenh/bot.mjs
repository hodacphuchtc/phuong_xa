import { goi } from "../../modules/core/dich-vu.mjs";

// Kênh Telegram. Danh tính = telegram_id đã đăng ký (allowlist). Người lạ → null (IM LẶNG, không lộ bot tồn tại).
// xuLyLenh là hàm thuần theo (db, telegramId, text) nên kiểm thử được mà không cần token thật.
const TRO_GIUP = "Lệnh:\n/viec — việc cần chú ý\n/capnhat <mã> <tiến độ %> [ghi chú]\n/xong <mã> [bằng chứng]\n/xacnhan <mã> (Chủ tịch)\n/hoi <câu hỏi>";

const TRO_GIUP_QT = "Quản trị — hỏi theo tên phường:\n/hoi <tên phường> <câu hỏi>\nví dụ: /hoi Phường Hương Trà việc quá hạn\n/hoi Phường Hương Trà thông tin đăng nhập\nMọi lần đọc nội dung riêng của phường đều ghi nhật ký cho Chủ tịch phường đó.";

export async function xuLyLenh(db, telegramId, text) {
  if (!telegramId) return null;
  const n = db.prepare("SELECT * FROM nd_nguoi_dung WHERE telegram_id = ? AND hoat_dong = 1").get(String(telegramId));
  if (!n) return null;
  const [lenh, ...rest] = String(text ?? "").trim().split(/\s+/);
  try {
    switch ((lenh ?? "").toLowerCase().replace(/@\w+$/, "")) {
      case "/start": case "/help": return `Xin chào ${n.ten}.\n${n.vai_tro === "quan_tri" ? TRO_GIUP_QT : TRO_GIUP}`;
      case "/viec": {
        const ds = goi("cong-viec.danhSach", n, { dang_mo: true }).filter((r) => r.canh_bao || r.nhan === "cho-xac-nhan");
        return ds.length ? ds.slice(0, 10).map((r) => `#${r.id} ${r.tieu_de.slice(0, 70)} — ${r.nhan_chu}${r.han ? ` (hạn ${r.han_vn})` : ""}`).join("\n") : "Không có việc cần chú ý.";
      }
      case "/capnhat": {
        const [id, pct, ...gc] = rest;
        if (!id || pct == null) return "Cú pháp: /capnhat <mã> <tiến độ %> [ghi chú]";
        const r = goi("cong-viec.capNhatTienDo", n, id.replace("#", ""), pct, gc.join(" "));
        return `Đã cập nhật #${r.id}: ${r.tien_do}% — ${r.nhan_chu}.`;
      }
      case "/xong": {
        const [id, ...bc] = rest;
        if (!id) return "Cú pháp: /xong <mã> [bằng chứng]";
        const r = goi("cong-viec.baoHoanThanh", n, id.replace("#", ""), bc.join(" "));
        return `Đã báo hoàn thành #${r.id} — chờ Chủ tịch xác nhận.`;
      }
      case "/xacnhan": {
        const r = goi("cong-viec.xacNhan", n, (rest[0] ?? "").replace("#", ""), true);
        return `Đã xác nhận hoàn thành #${r.id}.`;
      }
      case "/hoi": {
        const kq = goi("phan-tich.hoi", n, rest.join(" "));
        return `${kq.tra_loi}${kq.nguon.length ? `\nNguồn: ${kq.nguon.slice(0, 3).map((s) => s.nhan).join("; ")}` : ""}`;
      }
      default: return n.vai_tro === "quan_tri" ? TRO_GIUP_QT : TRO_GIUP;
    }
  } catch (e) {
    return `Không thực hiện được: ${e.message}`; // lỗi nghiệp vụ nói rõ cho người đã xác thực
  }
}

// Vòng nhận tin thật qua Telegram (chỉ chạy khi có token trong biến môi trường; KHÔNG đọc file .env).
// Một token ↔ MỘT lãnh đạo: TELEGRAM_BOT_TOKEN__<MA_DON_VI>__<ID_NGUOI_DUNG>, vd TELEGRAM_BOT_TOKEN__HUONG_TRA__2.
export function batDauBotThat(db, env = process.env) {
  const dung = [];
  for (const [k, token] of Object.entries(env)) {
    const m = /^TELEGRAM_BOT_TOKEN__([A-Z0-9_]+?)__(\d+)$/.exec(k);
    if (!m || !token) continue;
    const u = db.prepare("SELECT * FROM nd_nguoi_dung WHERE id = ? AND hoat_dong = 1").get(+m[2]);
    if (!u || u.ma_don_vi.toUpperCase().replace(/-/g, "_") !== m[1] || !u.telegram_id) { console.warn(`[bot] bỏ qua ${k}: không khớp người dùng/đơn vị.`); continue; }
    let offset = 0, chay = true;
    (async () => {
      while (chay) {
        try {
          const r = await (await fetch(`https://api.telegram.org/bot${token}/getUpdates?timeout=25&offset=${offset}`)).json();
          for (const up of r.result ?? []) {
            offset = up.update_id + 1;
            const from = String(up.message?.from?.id ?? ""), chat = up.message?.chat?.id;
            if (from !== String(u.telegram_id) || !up.message?.text) continue; // sai người → im lặng
            const tra = await xuLyLenh(db, from, up.message.text);
            if (tra) await fetch(`https://api.telegram.org/bot${token}/sendMessage`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ chat_id: chat, text: tra }) });
          }
        } catch { await new Promise((ok) => setTimeout(ok, 5000)); }
      }
    })();
    dung.push(() => { chay = false; });
  }
  return () => dung.forEach((f) => f());
}
