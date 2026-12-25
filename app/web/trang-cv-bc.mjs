// Tab "Báo cáo" của trang Công việc: chọn tuần/tháng → chọn định dạng (5 tab) → bấm Tạo → Xem toàn màn hình / Tải xuống.
import { h, get, post, thongBao, loiHien, xemToanManHinh, quayNut, dangTai } from "/ui.mjs";

const DD = [["html", "🌐", "HTML", "Trang web, xem ngay, in được."], ["docx", "📝", "Word", "Văn bản .docx để chỉnh sửa, gửi đi."], ["xlsx", "📗", "Excel", "Bảng tính .xlsx, mỗi mục một trang tính."], ["pptx", "📙", "PowerPoint", "Trình chiếu .pptx để báo cáo họp."], ["pdf", "📕", "PDF", "Bản cố định khổ ngang 16:9, để chiếu và in."]];
const kb = (n) => (n > 1048576 ? `${(n / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`);

export async function tabBaoCao() {
  const st = { loai: "tuan", dd: "html", kq: {} };
  const goc = h("div", {});
  async function ve() {
    let xt; try { xt = await get(`/api/cong-viec/bao-cao/xem-truoc?loai=${st.loai}`); } catch (e) { goc.replaceChildren(h("div", { class: "loi" }, e.message)); return; }
    const ds = await get("/api/cong-viec/bao-cao/danh-sach").catch(() => []);
    const d = DD.find((x) => x[0] === st.dd), kq = st.kq[`${st.loai}.${st.dd}`];
    goc.replaceChildren(...[
      h("div", { class: "cv-bc-loai" }, [["tuan", "📅 Báo cáo tuần", "Thứ 5 → thứ 4 · lập vào 07:00 thứ 5"], ["thang", "🗓 Báo cáo tháng", "Rà soát 1→19 · lập vào ngày 19"]].map(([k, t, ph]) =>
        h("button", { class: "cv-bc-the" + (st.loai === k ? " on" : ""), type: "button", on: { click: () => { st.loai = k; ve(); } } }, h("b", {}, t), h("small", {}, ph)))),
      h("div", { class: "card cach" }, h("h2", {}, xt.tieu_de), h("p", { class: "sub" }, xt.phu_de),
        h("div", { class: "cv-bc-tt" }, xt.tom_tat.map(([t, s]) => h("div", {}, h("b", {}, s), h("span", {}, t)))),
        h("details", {}, h("summary", {}, "Xem nhanh các mục sẽ có trong báo cáo"), xt.muc.map((m) => h("p", {}, h("b", {}, `${m.tieu_de}: `), `${m.so} việc`)))),
      h("div", { class: "cv-dd-tabs", role: "tablist" }, DD.map(([k, ic, t]) => h("button", { class: "cv-dd" + (st.dd === k ? " on" : ""), role: "tab", type: "button", on: { click: () => { st.dd = k; ve(); } } }, h("span", { class: "i3d" }, ic), h("span", {}, t)))),
      h("div", { class: "card cv-dd-khung" }, h("h3", {}, `${d[2]} — ${d[3]}`),
        h("button", { class: "btn", type: "button", on: { click: (e) => quayNut(e.currentTarget, "Đang tạo báo cáo…", async () => {
          try { st.kq[`${st.loai}.${st.dd}`] = await post("/api/cong-viec/bao-cao/tao", { loai: st.loai, dinh_dang: st.dd }); thongBao(`Đã tạo ${d[2]}.`); } catch (er) { loiHien(er); } }).finally(ve) } }, kq ? "Tạo lại báo cáo" : "Tạo báo cáo"),
        kq ? h("div", { class: "cv-kq" }, h("p", {}, h("b", {}, kq.ten), ` · ${kb(kq.kich_thuoc)}`),
          h("div", { class: "ngan" }, h("button", { class: "btn ngoc", type: "button", on: { click: () => xemToanManHinh(kq.xem_url, kq.tieu_de, kq.tai_url) } }, "🖥 Xem toàn màn hình"), h("a", { class: "btn ph", href: kq.tai_url, download: "" }, "⬇ Tải xuống")),
          ["docx", "xlsx", "pptx"].includes(kq.dinh_dang) ? h("p", { class: "nho" }, "Xem toàn màn hình hiển thị bản trình bày tương đương; tải xuống để mở đúng tệp trong Word/Excel/PowerPoint.") : null) : h("p", { class: "nho" }, "Báo cáo chỉ được tạo khi bấm nút — số liệu lấy tại thời điểm bấm.")),
      ds.length ? h("div", { class: "card cach" }, h("h3", {}, "Tài liệu đã tạo gần đây"), ds.map((f) => h("div", { class: "row" }, h("div", { class: "t" }, f.ten, h("br"), h("small", {}, `${new Date(f.luc).toLocaleString("vi-VN")} · ${kb(f.kich_thuoc)}`)),
        h("button", { class: "btn nho ngoc", type: "button", on: { click: () => xemToanManHinh(f.xem_url, f.ten, f.tai_url) } }, "Xem"), h("a", { class: "btn nho ph", href: f.tai_url, download: "" }, "Tải")))) : null].filter(Boolean));
  }
  await ve();
  return goc;
}

// Thanh "Xuất tài liệu" nhỏ gọn: 5 nút định dạng; bấm → tạo → hiện Xem toàn màn hình + Tải xuống. taoFn(dinh_dang) trả {ten,kich_thuoc,xem_url,tai_url,tieu_de}.
export function thanhXuat(taoFn, chiDinhDang, veKq) {
  const kq = h("div", { class: "cv-kq" }), goc = h("div", { class: "cv-xuat" });
  const nut = DD.filter(([k]) => !chiDinhDang || chiDinhDang.includes(k)).map(([k, ic, t]) => h("button", { class: "btn nho ph", type: "button", title: `Xuất ${t}`, on: { click: (e) => quayNut(e.currentTarget, "Đang tạo…", async () => {
    try { const r = await taoFn(k); if (veKq) veKq(r); else kq.replaceChildren(h("p", {}, h("b", {}, r.ten), ` · ${kb(r.kich_thuoc)}`), h("div", { class: "ngan" }, h("button", { class: "btn ngoc nho", type: "button", on: { click: () => xemToanManHinh(r.xem_url, r.tieu_de, r.tai_url) } }, "🖥 Xem toàn màn hình"), h("a", { class: "btn ph nho", href: r.tai_url, download: "" }, "⬇ Tải xuống"))); thongBao(`Đã tạo ${t}.`); } catch (er) { loiHien(er); } }) } }, `${ic} ${t}`));
  goc.append(h("div", { class: "ngan" }, h("b", {}, "Xuất tài liệu:"), ...nut), kq);
  return goc;
}
