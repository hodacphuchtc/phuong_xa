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
export async function api(method, duong, body) {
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
export function hopThoai(tieuDe, noiDung) {
  const lop = h("div", { class: "hop-thoai", on: { click: (e) => e.target === lop && lop.remove() } }, h("div", {}, h("div", { class: "ngan", style: "justify-content:space-between" }, h("h2", {}, tieuDe), h("button", { class: "btn ph nho", on: { click: () => lop.remove() } }, "Đóng")), noiDung));
  document.body.append(lop); return lop;
}
export function xacNhanDong(msg) { return window.confirm(msg); }

export const traLoi = (r) => h("div", { class: "bong b" }, r.tra_loi, h("div", {}, (r.nguon ?? []).map((s) => h("span", { class: "nguon" }, `Nguồn: ${s.nhan}`), " ")));
export const TRANG = {};
export const dangKyTrang = (k, f) => (TRANG[k] = f);
export const moc = { lamMoi: async () => {}, nguoi: () => null }; // app.mjs gắn vào
