// Cảnh báo sinh nhật nhân sự hôm nay + soạn lời chúc Zalo (3 tin/người: sao chép, chỉnh sửa, lưu).
import { h, get, post, thongBao, loiHien, hopThoai } from "/ui.mjs";

async function saoChep(text) {
  try { await navigator.clipboard.writeText(text); }
  catch { const t = h("textarea", { style: "position:fixed;opacity:0" }, text); document.body.append(t); t.select(); document.execCommand("copy"); t.remove(); }
  thongBao("Đã sao chép — dán vào Zalo để gửi.");
}

/** Nút cảnh báo đỏ; trả null nếu hôm nay không ai sinh nhật (hoặc không đủ quyền). */
export async function nutSinhNhat() {
  const kq = await get("/api/nhan-su/sinh-nhat").catch(() => null);
  if (!kq?.nguoi?.length) return null;
  const ten = kq.nguoi.map((n) => n.ho_ten).join(", ");
  return h("button", { class: "cv-sn", type: "button", title: "Bấm để xem 3 mẫu tin chúc mừng Zalo cho từng người", on: { click: () => moHop(kq) } },
    h("span", { class: "cv-sn-ic", "aria-hidden": "true" }, "🎂"), h("span", {}, h("b", {}, `Hôm nay sinh nhật ${kq.nguoi.length} nhân sự`), h("small", {}, ten)));
}

function moHop(kq) {
  const goc = h("div", {});
  goc.append(h("p", { class: "nho" }, "Mỗi người có 3 mẫu tin Zalo từ Ban lãnh đạo. Bấm “Sao chép” rồi dán vào Zalo, hoặc sửa lại cho hợp rồi “Lưu” (bản đã lưu được giữ lại trong năm nay)."));
  for (const n of kq.nguoi) {
    const the = h("div", { class: "card cach cv-sn-nguoi" }, h("h3", {}, `🎂 ${n.ho_ten}`), h("div", { class: "nho" }, `${n.ma_nv} · ${n.phong}${n.so_dien_thoai ? ` · Zalo/ĐT: ${n.so_dien_thoai}` : ""}`));
    for (const t of n.tin) {
      const o = h("textarea", { class: "cv-sn-tin", rows: "4", maxlength: "700", "aria-label": `Tin ${t.so} cho ${n.ho_ten}` }, t.noi_dung);
      const dem = h("span", { class: "nho" }, `${t.noi_dung.length} ký tự`), nhanDa = h("span", { class: "nhan" }, t.da_sua ? "Đã chỉnh sửa" : "");
      o.addEventListener("input", () => (dem.textContent = `${o.value.length} ký tự`));
      the.append(h("div", { class: "cv-sn-mau" }, h("div", { class: "ngan" }, h("b", {}, `Tin ${t.so} — ${t.ten}`), nhanDa), o,
        h("div", { class: "ngan" }, h("button", { class: "btn nho ngoc", type: "button", on: { click: () => saoChep(o.value) } }, "📋 Sao chép"),
          h("button", { class: "btn nho", type: "button", on: { click: async () => { try { const r = await post(`/api/nhan-su/${n.id}/loi-chuc`, { so: t.so, noi_dung: o.value }); o.value = r.noi_dung; nhanDa.textContent = r.da_sua ? "Đã chỉnh sửa" : ""; thongBao("Đã lưu."); } catch (e) { loiHien(e); } } } }, "💾 Lưu chỉnh sửa"),
          h("button", { class: "btn nho ph", type: "button", on: { click: async () => { try { const r = await post(`/api/nhan-su/${n.id}/loi-chuc`, { so: t.so, noi_dung: "" }); o.value = r.noi_dung; dem.textContent = `${o.value.length} ký tự`; nhanDa.textContent = ""; thongBao("Đã khôi phục mẫu."); } catch (e) { loiHien(e); } } } }, "↺ Khôi phục mẫu"), dem)));
    }
    goc.append(the);
  }
  hopThoai("🎂 Sinh nhật hôm nay — mẫu tin chúc mừng Zalo", goc).firstElementChild.style.maxWidth = "min(820px, 100%)";
}
