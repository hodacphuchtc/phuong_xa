// Vỏ ứng dụng: gọi API, dựng DOM an toàn (không innerHTML với dữ liệu), định tuyến theo hash.
export const h = (tag, thuoctinh = {}, ...con) => {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(thuoctinh ?? {})) {
    if (v == null || v === false) continue;
    if (k === "on") for (const [s, f] of Object.entries(v)) e.addEventListener(s, f);
    else if (k === "class") e.className = v;
    else if (k === "value") e.value = v;
    else e.setAttribute(k, v === true ? "" : v);
  }
  for (const c of con.flat(Infinity)) if (c != null && c !== false) e.append(c.nodeType ? c : document.createTextNode(String(c)));
  return e;
};
// ---- CHỈ BÁO "ĐANG XỬ LÝ" TOÀN CỤC (rule giao-dien.md điều 13): mọi yêu cầu gọi máy chủ kéo dài > 0,3 giây đều hiện thanh chạy ở đầu trang + nhãn "Đang xử lý…" có vòng quay.
let dangChay = 0, hen = null, chiBao = null;
function capNhatChiBao() {
  if (dangChay > 0 && !hen && !chiBao) hen = setTimeout(() => { hen = null; if (dangChay > 0 && !chiBao) { chiBao = h("div", { class: "xl-toan-cuc", role: "status", "aria-live": "polite" }, h("i", { class: "xl-bar" }), h("span", { class: "xl-nhan" }, h("i", { class: "quay-vong" }), "Đang xử lý…")); document.body.append(chiBao); } }, 300);
  if (dangChay === 0) { clearTimeout(hen); hen = null; chiBao?.remove(); chiBao = null; }
}
/** Chạy tác vụ bất kỳ (đọc tệp, tính toán…) có hiện chỉ báo toàn cục. */
export async function dangXuLy(f) { dangChay++; capNhatChiBao(); try { return await f(); } finally { dangChay--; capNhatChiBao(); } }
/** Nút đang làm việc: khóa nút, hiện vòng quay + chữ, xong trả lại. Dùng cho MỌI nút kích hoạt xử lý > 0,3 giây. */
export async function quayNut(nut, chu, f) {
  const cu = [...nut.childNodes], cuDis = nut.disabled; nut.disabled = true; nut.classList.add("dang-quay"); nut.replaceChildren(h("i", { class: "quay-vong" }), chu);
  try { return await f(); } finally { nut.classList.remove("dang-quay"); nut.disabled = cuDis; nut.replaceChildren(...cu); }
}
/** Khối "đang tải" có vòng quay (thay chữ trơn). */
export const dangTai = (noi = "Đang tải…") => h("div", { class: "rong dang-tai-khoi", role: "status" }, h("i", { class: "quay-vong lon" }), noi);
export async function api(method, duong, body) {
  dangChay++; capNhatChiBao();
  try { return await apiTho(method, duong, body); } finally { dangChay--; capNhatChiBao(); }
}
async function apiTho(method, duong, body) {
  const r = await fetch(duong, { method, headers: { "Content-Type": "application/json", "X-Yeu-Cau": "fetch" }, body: body ? JSON.stringify(body) : undefined });
  const j = await r.json().catch(() => ({}));
  if (r.status === 401 && duong !== "/api/toi") { location.hash = "#/dang-nhap"; throw new Error(j.loi); }
  if (!r.ok) throw Object.assign(new Error(j.loi ?? `Lỗi ${r.status}`), { status: r.status });
  return j;
}
export const get = (d) => api("GET", d);
export const post = (d, b = {}) => api("POST", d, b);
export const nhan = (n, text) => h("span", { class: `nhan ${n}` }, text);
export const NHAN_MUC = { dat: "Đạt", "theo-ke-hoach": "Theo kế hoạch", "nguy-co": "Có nguy cơ", cham: "Chậm" };
export const dinhDang = (v) => (v == null ? "—" : Number(v).toLocaleString("vi-VN", { maximumFractionDigits: 2 }));
export function thongBao(noi, kieu = "tot") { const e = h("div", { class: kieu, style: "position:fixed;right:16px;bottom:16px;z-index:30;max-width:360px;box-shadow:0 4px 18px rgba(0,0,0,.2)" }, noi); document.body.append(e); setTimeout(() => e.remove(), 3500); }
export const loiHien = (e) => thongBao(e.message ?? String(e), "loi");
// Hộp thoại: nút ✕ ở GÓC TRÊN BÊN PHẢI (CEO chỉnh lại 19/12/2026) + phím Esc + bấm ra ngoài đều đóng; Esc chỉ đóng hộp trên cùng.
export function hopThoai(tieuDe, noiDung) {
  const dong = () => { lop.remove(); document.removeEventListener("keydown", phim); };
  const phim = (e) => { if (e.key !== "Escape") return; if (!document.body.contains(lop)) return document.removeEventListener("keydown", phim); const tatCa = document.querySelectorAll(".hop-thoai"); if (tatCa[tatCa.length - 1] === lop) dong(); };
  const lop = h("div", { class: "hop-thoai", on: { click: (e) => e.target === lop && dong() } }, h("div", {}, h("div", { class: "hop-dau" }, h("h2", {}, tieuDe), h("button", { class: "hop-x", type: "button", "aria-label": "Đóng", title: "Đóng (Esc)", on: { click: dong } }, "✕")), noiDung));
  document.addEventListener("keydown", phim);
  document.body.append(lop); return lop;
}
// Xem tài liệu toàn màn hình: lớp phủ che cả trang (+ Fullscreen API nếu được), luôn có nút "Thoát toàn màn hình" và phím Esc; thoát là về đúng màn hình đang xem.
export function xemToanManHinh(url, tieuDe, urlTai) {
  let dong = false;
  const thoat = () => { if (dong) return; dong = true; document.removeEventListener("keydown", phim); document.removeEventListener("fullscreenchange", doiCheDo); if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {}); lop.remove(); document.body.classList.remove("dang-xem-fs"); };
  const phim = (e) => e.key === "Escape" && thoat();
  const doiCheDo = () => { if (!document.fullscreenElement && !lop.classList.contains("nho")) thoat(); };
  // Thu nhỏ: thành cửa sổ nổi ở góc, trang phía sau vẫn dùng được; bấm lại để phóng to.
  const thuPhong = () => { const nho = lop.classList.toggle("nho"); document.body.classList.toggle("dang-xem-fs", !nho); nutNho.textContent = nho ? "⛶ Toàn màn hình" : "🗕 Thu nhỏ";
    if (nho && document.fullscreenElement) document.exitFullscreen?.().catch(() => {}); if (!nho) lop.requestFullscreen?.().catch(() => {}); };
  const nutNho = h("button", { class: "btn nho ph", type: "button", on: { click: thuPhong } }, "🗕 Thu nhỏ");
  const lop = h("div", { class: "xem-fs", role: "dialog", "aria-label": tieuDe },
    h("div", { class: "xem-fs-bar" }, h("b", {}, tieuDe), urlTai ? h("a", { class: "btn nho ngoc", href: urlTai, download: "" }, "⬇ Tải xuống") : null, nutNho,
      h("button", { class: "btn nho do xem-fs-thoat", type: "button", on: { click: thoat } }, "✕ Đóng")),
    h("iframe", { class: "xem-fs-khung", src: url, title: tieuDe, allow: "fullscreen", allowfullscreen: "" }));
  document.body.append(lop); document.body.classList.add("dang-xem-fs");
  document.addEventListener("keydown", phim);
  lop.requestFullscreen?.().then(() => document.addEventListener("fullscreenchange", doiCheDo)).catch(() => {});
  return { dong: thoat };
}
export function xacNhanDong(msg) { return window.confirm(msg); }

export const traLoi = (r) => h("div", { class: "bong b" }, r.tra_loi, h("div", {}, (r.nguon ?? []).map((s) => h("span", { class: "nguon" }, `Nguồn: ${s.nhan}`), " ")));
export const TRANG = {};
export const dangKyTrang = (k, f) => (TRANG[k] = f);
export const moc = { lamMoi: async () => {}, nguoi: () => null }; // app.mjs gắn vào
