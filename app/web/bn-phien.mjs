// Danh sách phiên chat + “Tài liệu đã tạo” (ADR-007). Máy chủ lọc theo đúng người đăng nhập.
import { h, get, post, hopThoai, loiHien, thongBao, dangTai, quayNut } from "/ui.mjs";
import { theTep } from "/trang-bn-mau.mjs";

const ngayGio = (iso) => new Date(iso).toLocaleString("vi-VN", { hour: "2-digit", minute: "2-digit", day: "2-digit", month: "2-digit", year: "numeric" });
const nutNho = (chu, nhan, lam, them = "") => h("button", { type: "button", class: "bnc-pn " + them, "aria-label": nhan, title: nhan, on: { click: lam } }, chu);

// Danh sách tải từng đợt, có “Xem thêm”.
function theoDot(hop, lay, dong, trong) {
  let tu = 0, luot = 0;
  async function them(lamLai) {
    const cua = lamLai ? ++luot : luot;
    if (lamLai) tu = 0;
    const r = await lay(tu);
    if (cua !== luot) return;
    if (lamLai) hop.replaceChildren(); else hop.querySelector(".bnc-them-dong")?.remove();
    tu += r.ds.length;
    hop.append(...r.ds.map(dong));
    if (!hop.children.length) hop.append(h("p", { class: "nho" }, trong));
    if (r.con) hop.append(h("button", { type: "button", class: "btn ph nho bnc-them-dong", on: { click: (e) => quayNut(e.currentTarget, "Đang tải…", () => them(false)).catch(loiHien) } }, "Xem thêm"));
  }
  return them;
}

/** `moPhien(id)`, `phienMoi()`, `dangMo()` do cửa sổ chat cung cấp. Trả { cot, thanh, lamMoi }. */
export function khungPhien({ moPhien, phienMoi, dangMo, khiTai }) {
  const dsCot = h("div", { class: "bnc-ds" }, dangTai("Đang tải phiên…"));
  const cacDs = new Set();
  // Danh sách trong hộp thoại đã đóng thì bỏ, không gọi máy chủ cho nó nữa.
  const lamMoi = () => { for (const d of cacDs) { if (d.vung !== dsCot && !d.vung.isConnected) cacDs.delete(d); else d.them(true).catch(loiHien); } };
  const ghiChuHan = new Set(); let giuThang = 0;
  const ghiHan = (dau = "") => { const e = h("p", { class: "nho" }); const ve = () => { e.textContent = dau + (giuThang ? `Phiên không ghim tự xóa sau ${giuThang} tháng không dùng.` : ""); }; ve(); ghiChuHan.add(ve); return e; };
  const layPhien = async (tu) => { const r = await get(`/api/bo-nao/phien?tu=${tu}`); giuThang = r.giu_thang; khiTai?.(r); for (const ve of ghiChuHan) ve(); return r; };

  function hoiTen(p) {
    const o = h("input", { type: "text", maxlength: 60, value: p.ten, "aria-label": "Tên phiên" });
    const luu = h("button", { type: "button", class: "btn", on: { click: () => quayNut(luu, "Đang lưu…", async () => { await post("/api/bo-nao/phien-sua", { id: p.id, ten: o.value }); hop.remove(); lamMoi(); }).catch(loiHien) } }, "Lưu tên");
    const hop = hopThoai("Đổi tên phiên", h("div", { class: "bnc-hoi" }, o, luu));
    o.focus();
  }
  function hoiXoa(p) {
    const xoa = h("button", { type: "button", class: "btn do", on: { click: () => quayNut(xoa, "Đang xóa…", async () => {
      await post("/api/bo-nao/phien-xoa", { id: p.id }); hop.remove(); if (dangMo() === p.id) phienMoi(); lamMoi(); thongBao("Đã xóa phiên.");
    }).catch(loiHien) } }, "Xóa phiên");
    const hop = hopThoai("Xóa phiên chat?", h("div", { class: "bnc-hoi" }, h("p", {}, `“${p.ten}” và các tệp đã tạo trong phiên sẽ bị xóa hẳn, không khôi phục được.`), xoa));
  }

  function danhSach(vung, sauKhiChon) {
    const them = theoDot(vung, layPhien, (p) => h("div", { class: "bnc-p" + (dangMo() === p.id ? " on" : "") },
      h("button", { type: "button", class: "bnc-p-ten", on: { click: () => { sauKhiChon?.(); moPhien(p.id); } } }, h("b", {}, (p.ghim ? "📌 " : "") + p.ten), h("small", {}, ngayGio(p.dung_luc))),
      h("div", { class: "bnc-p-nut" },
        nutNho("📌", p.ghim ? "Bỏ ghim" : "Ghim (không tự xóa)", () => post("/api/bo-nao/phien-sua", { id: p.id, ghim: !p.ghim }).then(lamMoi, loiHien), p.ghim ? "on" : ""),
        nutNho("✎", "Đổi tên", () => hoiTen(p)), nutNho("🗑", "Xóa phiên", () => hoiXoa(p)))), "Chưa có phiên nào. Phiên được lưu khi bạn gửi câu đầu tiên.");
    cacDs.add({ them, vung }); them(true).catch(loiHien);
  }

  function moLichSu() {
    const vung = h("div", { class: "bnc-ds" }, dangTai("Đang tải phiên…"));
    const hop = hopThoai("Lịch sử phiên chat", h("div", {}, ghiHan("Chỉ mình bạn xem được. "), vung));
    danhSach(vung, () => hop.remove());
  }
  function moTaiLieu() {
    const vung = h("div", { class: "bnc-ds" }, dangTai("Đang tải tài liệu…"));
    hopThoai("Tài liệu đã tạo", vung);
    theoDot(vung, (tu) => get(`/api/bo-nao/tai-lieu?tu=${tu}`), (t) => h("div", {}, theTep(t), h("small", { class: "nho" }, `Phiên “${t.phien}” · ${ngayGio(t.luc)}`)), "Chưa có tài liệu nào.")(true).catch(loiHien);
  }

  const nutMoi = () => h("button", { type: "button", class: "btn nho", on: { click: phienMoi } }, "+ Phiên mới");
  const nutTL = () => h("button", { type: "button", class: "btn nho ph", on: { click: moTaiLieu } }, "📁 Tài liệu đã tạo");
  const cot = h("aside", { class: "bnc-cot", "aria-label": "Lịch sử phiên chat" }, nutMoi(), nutTL(), dsCot, ghiHan());
  const thanh = h("div", { class: "bnc-thanh" }, nutMoi(), h("button", { type: "button", class: "btn nho ph", on: { click: moLichSu } }, "🕘 Lịch sử"), nutTL());
  danhSach(dsCot);
  return { cot, thanh, lamMoi };
}
