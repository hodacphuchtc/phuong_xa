import { h, get, post, loiHien, TRANG, moc } from "/ui.mjs";
import "/trang-a.mjs";
import "/trang-b.mjs";
import "/trang-qt.mjs";
import "/trang-cs.mjs";
import { napTuChat } from "/trang-bn.mjs"; // sau trang-b: ghi đè trang Bộ não

// Thứ tự = mức độ dùng hằng ngày: 5 mục đầu là việc hay làm nhất (hiện sẵn trên thanh dưới điện thoại), phần còn lại gom vào "Thêm".
const MENU_LD = [["chinh-sach", "📰", "Chính sách"], ["bo-nao", "🧠", "Bộ não"], ["hom-nay", "🏠", "Hôm nay"], ["cong-viec", "✅", "Công việc"], ["tro-ly", "💬", "Trợ lý"],
  ["lich", "📅", "Lịch công tác"], ["van-ban", "📄", "Văn bản"], ["chi-tieu", "📈", "Chỉ tiêu"], ["bao-cao", "📊", "Báo cáo"], ["cai-dat", "⚙️", "Cài đặt"]];
const SO_MUC_CHINH = 5;
const MENU_QT = [["qt-don-vi", "🏛", "Đơn vị"], ["qt-chinh-sach", "📰", "Tin chính sách"], ["qt-nhat-ky", "🧾", "Nhật ký truy cập"], ["qt-co-lap", "🛡", "Kiểm tra cô lập"]];
let toi = null;
const goc = () => document.getElementById("goc");

function menuItems(trang, qt) {
  const ds = (qt ? MENU_QT : MENU_LD).filter(([k]) => !(toi.vai_tro === "truong_phong" && ["lich", "bo-nao", "bao-cao"].includes(k)));
  const mui = ([k, ic, ten], khac) => h("a", { class: (trang === k ? "on " : "") + (khac ? "khac" : ""), href: `#/${k}` }, h("i", {}, ic), h("span", {}, ten));
  if (qt) return ds.map((m) => mui(m, false));
  const chinh = ds.slice(0, SO_MUC_CHINH), them = ds.slice(SO_MUC_CHINH);
  const dangTrongThem = them.some(([k]) => k === trang);
  const nutThem = h("button", { class: "menu-them" + (dangTrongThem ? " on" : ""), type: "button", "aria-haspopup": "true", on: { click: () => moTo(them, trang) } }, h("i", {}, "⋯"), h("span", {}, "Thêm"));
  return [...chinh.map((m) => mui(m, false)), h("div", { class: "menu-nhom" }, "Khác"), ...them.map((m) => mui(m, true)), nutThem];
}
// Tờ trượt "Thêm" (chỉ dùng trên điện thoại): các mục ít dùng hơn, nút to dễ chạm
function moTo(them, trang) {
  document.querySelector(".to-them")?.remove();
  const to = h("div", { class: "to-them", on: { click: (e) => e.target === to && to.remove() } }, h("div", {}, h("h2", {}, "Thêm"),
    h("div", { class: "to-luoi" }, them.map(([k, ic, ten]) => h("a", { class: "tile nhan" + (trang === k ? " on" : ""), href: `#/${k}`, on: { click: () => to.remove() } }, h("i", {}, ic), h("span", {}, ten)))),
    h("button", { class: "btn ph", type: "button", on: { click: () => to.remove() } }, "Đóng")));
  document.body.append(to);
}

async function dungVo(trang) {
  const qt = toi.vai_tro === "quan_tri";
  const menu = h("nav", { class: "menu" },
    h("div", { class: "logo" }, h("img", { src: "/ui/nhan-dien/logo/bieu-tuong.svg", alt: "" }), h("div", {}, h("b", {}, "Trợ lý Điều hành"), h("small", {}, "LÃNH ĐẠO PHƯỜNG · XÃ"))),
    qt ? h("span", { class: "nhan-vt" }, "QUẢN TRỊ") : null,
    ...menuItems(trang, qt));
  const chip = qt ? "Quản trị hệ thống" : `${toi.nhan_vai_tro} · ${toi.don_vi}`;
  const timKiem = h("input", { placeholder: qt ? "Quản trị chỉ cấu hình, không xem nội dung" : `Hỏi/tìm trong bộ não ${toi.don_vi}…`, disabled: qt, on: { keydown: (e) => { if (e.key === "Enter" && e.target.value.trim()) { sessionStorage.setItem("cau-hoi", e.target.value.trim()); location.hash = "#/tro-ly"; } } } });
  const top = h("div", { class: "top" }, timKiem, h("span", { class: "chip m" }, chip), h("div", { class: "av", title: toi.ten }, toi.ten.slice(0, 2).toUpperCase()), h("button", { class: "btn ph nho", on: { click: async () => { await post("/api/dang-xuat"); toi = null; location.hash = "#/dang-nhap"; } } }, "Đăng xuất"));
  const noiDung = h("main", {}, top, h("div", { id: "trang" }));
  const lop = h("div", { class: `app${qt ? " admin" : ""}` }, menu, noiDung);
  goc().replaceChildren(lop);
  return document.getElementById("trang");
}

async function dangNhapTrang() {
  const ds = await get("/api/nguoi-dung-demo").catch(() => null);
  const tdn = h("input", { type: "text", autocomplete: "username", placeholder: "Tên đăng nhập" });
  const mk = h("input", { type: "password", autocomplete: "current-password", placeholder: "Mật khẩu" });
  const vao = async () => { try { const r = await post("/api/dang-nhap", { ten_dang_nhap: tdn.value, mat_khau: mk.value }); toi = null; location.hash = r.vai_tro === "quan_tri" ? "#/qt-don-vi" : "#/chinh-sach"; route(); } catch (e) { loiHien(e); } };
  mk.addEventListener("keydown", (e) => { if (e.key === "Enter") vao(); });
  const the = h("div", { class: "card" }, h("h2", {}, "Đăng nhập"), h("div", { style: "display:grid;gap:10px" }, tdn, mk, h("button", { class: "btn", on: { click: vao } }, "Đăng nhập")));
  if (!ds) { goc().replaceChildren(h("div", { class: "dn" }, h("div", { class: "logo" }, h("img", { src: "/ui/nhan-dien/logo/bieu-tuong.svg", alt: "", style: "width:56px;height:56px" }), h("h1", { style: "margin:0" }, "Trợ lý Điều hành")), the)); return; }
  const nhom = {}; for (const u of ds) (nhom[u.don_vi] ??= []).push(u);
  goc().replaceChildren(h("div", { class: "dn" }, h("div", { class: "logo" }, h("img", { src: "/ui/nhan-dien/logo/bieu-tuong.svg", alt: "", style: "width:56px;height:56px" }), h("div", {}, h("h1", { style: "margin:0" }, "Trợ lý Điều hành"), h("small", { class: "nho" }, "Bản chạy thử trên máy này — đăng nhập bằng tài khoản, hoặc chọn một tài khoản MẪU bên dưới"))), the,
    Object.entries(nhom).map(([dv, us]) => h("div", { class: "card" }, h("h2", {}, dv), us.map((u) => h("button", { class: "nd", on: { click: async () => { try { await post("/api/dang-nhap", { id: u.id }); toi = null; location.hash = u.vai_tro === "quan_tri" ? "#/qt-don-vi" : "#/chinh-sach"; route(); } catch (e) { loiHien(e); } } } }, h("span", {}, h("b", {}, u.ten), h("br"), h("span", { class: "nho" }, u.nhan_vai_tro)), h("span", { class: "chip m" }, "Vào")))))));
}


export async function route() {
  const [k, phan] = (location.hash.replace(/^#\//, "") || "chinh-sach").split("?")[0].split("/");
  if (k === "dang-nhap") return dangNhapTrang();
  if (!toi) { try { toi = await get("/api/toi"); } catch { location.hash = "#/dang-nhap"; return; } }
  const qt = toi.vai_tro === "quan_tri";
  const dich = TRANG[k] && (qt === k.startsWith("qt-")) ? k : qt ? "qt-don-vi" : "chinh-sach"; // Chính sách là trang mặc định (CEO 18/12/2026)
  document.querySelectorAll(".hop-thoai, .to-them").forEach((e) => e.remove()); // đóng hộp thoại đang mở khi chuyển trang
  const vung = await dungVo(dich);
  vung.replaceChildren(h("div", { class: "rong" }, "Đang tải…"));
  try { vung.replaceChildren(await TRANG[dich](toi, phan)); } catch (e) { vung.replaceChildren(h("div", { class: "loi" }, e.message)); }
}
addEventListener("hashchange", route);
moc.lamMoi = async () => { toi = await get("/api/toi"); return route(); };
moc.nguoi = () => toi;
route();

// Gắn data-th cho ô bảng theo tiêu đề cột — trên điện thoại bảng hiển thị dạng thẻ có nhãn (app.css).
function ganNhanBang(goc = document) {
  for (const b of goc.querySelectorAll("table.bang")) {
    const hang = [...b.querySelectorAll("tr")], tieuDe = hang.find((r) => r.querySelector("th"));
    if (!tieuDe) continue;
    const nhan = [...tieuDe.children].map((c) => c.textContent.trim());
    for (const r of hang) if (r !== tieuDe) [...r.children].forEach((td, i) => { if (td.tagName === "TD" && !td.dataset.th) td.dataset.th = nhan[i] ?? ""; });
  }
}
let hen = 0;
new MutationObserver(() => { clearTimeout(hen); hen = setTimeout(() => ganNhanBang(), 30); }).observe(document.body, { childList: true, subtree: true });

// Hiệu ứng 3D: thẻ nghiêng nhẹ theo con trỏ (chỉ máy tính có chuột; tắt khi người dùng chọn giảm chuyển động)
if (matchMedia("(hover:hover) and (pointer:fine)").matches && !matchMedia("(prefers-reduced-motion:reduce)").matches) {
  let cu = null;
  const dat = (e, x, y) => { e.style.setProperty("--ry", ((x - 0.5) * 7).toFixed(2) + "deg"); e.style.setProperty("--rx", ((0.5 - y) * 6).toFixed(2) + "deg"); };
  addEventListener("pointermove", (ev) => {
    const t = ev.target.closest?.(".cs-the, .stat, .tile, .bn-the");
    if (cu && cu !== t) { cu.style.removeProperty("--rx"); cu.style.removeProperty("--ry"); }
    cu = t ?? null;
    if (t) { const r = t.getBoundingClientRect(); dat(t, (ev.clientX - r.left) / r.width, (ev.clientY - r.top) / r.height); }
  }, { passive: true });
}
