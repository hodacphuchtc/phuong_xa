import { h, get, post, loiHien, thongBao, dangKyTrang, moc } from "/ui.mjs";

// Xác thực qua email: quên mật khẩu · đặt mật khẩu mới bắt buộc (sau mật khẩu tạm) · đổi mật khẩu trong Cài đặt.
let mkHienTai = ""; // mật khẩu vừa gõ ở màn đăng nhập (nhớ trong bộ nhớ trang, KHÔNG lưu đâu) → đỡ phải gõ lại mật khẩu tạm
export const nhoMatKhauVuaGo = (mk) => { mkHienTai = mk; };

const MAT_HIEN = "<svg viewBox=\"0 0 24 24\" width=\"22\" height=\"22\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M1 12s4-7 11-7 11 7 11 7-4 7-11 7S1 12 1 12z\"/><circle cx=\"12\" cy=\"12\" r=\"3\"/></svg>";
const MAT_AN = "<svg viewBox=\"0 0 24 24\" width=\"22\" height=\"22\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M17.94 17.94A10.9 10.9 0 0 1 12 19c-7 0-11-7-11-7a19.8 19.8 0 0 1 5.06-5.94M9.9 4.24A10.9 10.9 0 0 1 12 4c7 0 11 7 11 7a19.9 19.9 0 0 1-3.17 4.19M14.12 14.12a3 3 0 1 1-4.24-4.24M1 1l22 22\"/></svg>";
// Ô mật khẩu có biểu tượng con mắt: bấm để hiện / ẩn mật khẩu.
export const oMatKhau = (placeholder, auto) => {
  const o = h("input", { type: "password", autocomplete: auto, placeholder, enterkeyhint: "done", autocapitalize: "none", autocorrect: "off", spellcheck: "false" });
  const nut = h("button", { type: "button", class: "mat", "aria-label": "Hiện mật khẩu", "aria-pressed": "false", title: "Hiện/ẩn mật khẩu", on: { click: () => { const hien = o.type === "password"; o.type = hien ? "text" : "password"; nut.innerHTML = hien ? MAT_AN : MAT_HIEN; nut.setAttribute("aria-pressed", String(hien)); nut.setAttribute("aria-label", hien ? "Ẩn mật khẩu" : "Hiện mật khẩu"); } } });
  nut.innerHTML = MAT_HIEN;
  return { o, hang: h("div", { class: "o-mk" }, o, nut) };
};

// Màn "Quên mật khẩu": nhập tên đăng nhập HOẶC email → hệ thống gửi mật khẩu tạm vào email đã đăng ký.
export function theQuenMatKhau(quayLai) {
  const dd = h("input", { type: "text", autocomplete: "username", placeholder: "Tên đăng nhập hoặc email", autocapitalize: "none", enterkeyhint: "send" });
  const tin = h("p", { class: "nho", style: "margin:0" });
  const nut = h("button", { class: "btn", type: "button", on: { click: gui } }, "Gửi mật khẩu tạm vào email");
  async function gui() {
    if (!dd.value.trim()) { thongBao("Hãy nhập tên đăng nhập hoặc email.", "loi"); return; }
    nut.disabled = true; nut.textContent = "Đang gửi…";
    try { const r = await post("/api/quen-mat-khau", { dinh_danh: dd.value.trim() }); tin.replaceChildren("Nếu thông tin đúng, mật khẩu tạm đã được gửi tới ", h("b", {}, r.email_che), ". Thư có hiệu lực 30 phút — kiểm tra cả mục Spam."); tin.className = "bn-tom"; }
    catch (e) { loiHien(e); }
    nut.disabled = false; nut.textContent = "Gửi lại";
  }
  dd.addEventListener("keydown", (e) => e.key === "Enter" && gui());
  return h("div", { class: "card" }, h("h2", {}, "Quên mật khẩu"), h("p", { class: "nho" }, "Nhập tên đăng nhập hoặc email. Hệ thống gửi một mật khẩu tạm vào email đã đăng ký; dùng nó để đăng nhập, sau đó đặt mật khẩu mới."),
    h("div", { style: "display:grid;gap:10px" }, dd, nut, tin, h("button", { class: "lk", type: "button", on: { click: quayLai } }, "← Quay lại đăng nhập")));
}

// Biểu mẫu đặt/đổi mật khẩu. batBuoc=true: màn bắt buộc sau khi vào bằng mật khẩu tạm.
export function theDoiMatKhau({ batBuoc = false, xong = () => {} } = {}) {
  const cu = oMatKhau(batBuoc ? "Mật khẩu tạm (trong email)" : "Mật khẩu hiện tại", "current-password");
  const moi = oMatKhau("Mật khẩu mới (từ 8 ký tự, có chữ và số)", "new-password");
  const lai = oMatKhau("Nhập lại mật khẩu mới", "new-password");
  if (batBuoc && mkHienTai) cu.o.value = mkHienTai;
  const nut = h("button", { class: "btn", type: "button", on: { click: luu } }, "Lưu mật khẩu mới");
  async function luu() {
    if (moi.o.value !== lai.o.value) { thongBao("Hai lần nhập mật khẩu mới chưa giống nhau.", "loi"); return; }
    nut.disabled = true;
    try { await post("/api/doi-mat-khau", { mat_khau_cu: cu.o.value, mat_khau_moi: moi.o.value }); mkHienTai = ""; thongBao("Đã đổi mật khẩu."); cu.o.value = moi.o.value = lai.o.value = ""; xong(); }
    catch (e) { loiHien(e); }
    nut.disabled = false;
  }
  lai.o.addEventListener("keydown", (e) => e.key === "Enter" && luu());
  return h("div", { style: "display:grid;gap:10px" }, batBuoc && mkHienTai ? null : cu.hang, moi.hang, lai.hang, nut);
}

// Thẻ Tài khoản: thông tin + email nhận thông báo (kích hoạt/đổi mật khẩu) — người dùng tự đổi, phải nhập mật khẩu hiện tại để xác nhận.
export function theTaiKhoan(toi, lamMoi = () => {}) {
  const email = h("input", { type: "email", inputmode: "email", autocomplete: "email", autocapitalize: "none", spellcheck: "false", placeholder: "Email mới" });
  const mk = oMatKhau("Mật khẩu hiện tại (để xác nhận)", "current-password");
  const nut = h("button", { class: "btn", type: "button", on: { click: luu } }, "Lưu email");
  async function luu() {
    nut.disabled = true;
    try { await post("/api/doi-email", { email: email.value.trim(), mat_khau: mk.o.value }); thongBao("Đã lưu email mới. Thư xác nhận đã gửi tới địa chỉ này."); email.value = mk.o.value = ""; lamMoi(); }
    catch (e) { loiHien(e); }
    nut.disabled = false;
  }
  return h("div", { class: "card" }, h("h2", {}, "👤 Tài khoản"),
    h("p", {}, h("b", {}, toi.ten), " — " + toi.nhan_vai_tro + (toi.don_vi ? " · " + toi.don_vi : "")),
    h("p", { class: "nho" }, "Email nhận thông báo: ", h("b", {}, toi.email ?? "chưa có")),
    h("p", { class: "nho" }, "Email này dùng để nhận mật khẩu tạm khi quên mật khẩu và các thông báo thay đổi tài khoản. Đổi sang địa chỉ khác nếu cần:"),
    h("div", { style: "display:grid;gap:10px;max-width:460px" }, email, mk.hang, nut));
}

// Khung nhiều tab: tabs = [[khoa, nhãn, [phần tử...]], ...]; mở tab đầu tiên.
export function hopTab(tieuDe, tabs) {
  const vung = h("div", {}), nut = {}, thanh = h("div", { class: "bn-ls-tab", role: "tablist" });
  const chon = (k) => { for (const [kk, b] of Object.entries(nut)) b.classList.toggle("on", kk === k); vung.replaceChildren(...tabs.find(([kk]) => kk === k)[2]); };
  for (const [k, nhan] of tabs) thanh.append((nut[k] = h("button", { type: "button", role: "tab", on: { click: () => chon(k) } }, nhan)));
  chon(tabs[0][0]);
  return h("div", {}, h("h1", {}, tieuDe), thanh, vung);
}

// ----- Quản trị hệ thống: Cài đặt (đổi mật khẩu · cấu hình email · tài khoản) -----
dangKyTrang("qt-cai-dat", async (toi) => {
  const cau = await get("/api/quan-tri/email");
  const o = (v, ph, kieu = "text") => h("input", { type: kieu, value: v ?? "", placeholder: ph, autocapitalize: "none", spellcheck: "false" });
  const may = o(cau.cau_hinh.mayChu, "mail.satarobo.vn"), cong = o(cau.cau_hinh.cong, "465", "number"), tk = o(cau.cau_hinh.taiKhoan, "info@satarobo.vn", "email"), ten = o(cau.cau_hinh.tenHienThi, "Sếp — Trợ lý Điều hành");
  const nguon = { "keychain-agent-ceo": "Keychain dùng chung với Agent CEO", "bien-moi-truong": "biến môi trường của máy chủ", "keychain-rieng": "Keychain riêng của Sếp" };
  const trangThai = cau.mat_khau.co ? h("p", { class: "bn-tom" }, "✔ Đã có mật khẩu hộp thư (nguồn: " + (nguon[cau.mat_khau.nguon] ?? cau.mat_khau.nguon) + "). Mật khẩu không hiển thị.") : h("p", { class: "loi" }, "✖ Chưa có mật khẩu hộp thư " + cau.cau_hinh.taiKhoan + ". Hãy nạp vào Keychain Agent CEO (mục mail:" + cau.cau_hinh.taiKhoan + ").");
  const kq = h("p", { class: "nho" });
  const luu = h("button", { class: "btn", type: "button", on: { click: async () => { try { await post("/api/quan-tri/email", { mayChu: may.value, cong: cong.value, taiKhoan: tk.value, tenHienThi: ten.value }); thongBao("Đã lưu cấu hình email."); } catch (e) { loiHien(e); } } } }, "Lưu cấu hình");
  const thu = h("button", { class: "btn ph", type: "button", on: { click: async () => { thu.disabled = true; thu.textContent = "Đang gửi…"; try { const r = await post("/api/quan-tri/email/thu"); kq.textContent = "✔ " + r.thong_diep; kq.className = "bn-tom"; } catch (e) { kq.textContent = "✖ " + e.message; kq.className = "loi"; } thu.disabled = false; thu.textContent = "✉️ Gửi thư thử tới email của tôi"; } } }, "✉️ Gửi thư thử tới email của tôi");
  const lbl = (t, el) => h("label", {}, t, el);
  const theEmail = h("div", { class: "card" }, h("h2", {}, "✉️ Cấu hình email gửi thư"), h("p", { class: "nho" }, "Dùng gửi mật khẩu tạm, kích hoạt tài khoản và thông tin đổi mật khẩu cho mọi người dùng. Mặc định dùng hộp thư công ty."),
    trangThai, h("div", { class: "form" }, lbl("Máy chủ thư (SMTP)", may), lbl("Cổng (SSL/TLS)", cong), lbl("Địa chỉ gửi", tk), lbl("Tên hiển thị người gửi", ten)),
    h("div", { class: "bn-duoi" }, luu, thu), kq);
  const theMk = h("div", { class: "card" }, h("h2", {}, "🔑 Đổi mật khẩu"), theDoiMatKhau());
  const theTk = theTaiKhoan(toi, () => moc.lamMoi?.());
  return hopTab("⚙️ Cài đặt hệ thống", [["mk", "🔑 Đổi mật khẩu", [theMk]], ["email", "✉️ Cấu hình email", [theEmail]], ["tk", "👤 Tài khoản", [theTk]]]);
});
