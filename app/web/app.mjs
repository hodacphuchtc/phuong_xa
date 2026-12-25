import { h, get, post, loiHien, TRANG, moc } from "/ui.mjs";
import "/trang-a.mjs";
import "/trang-b.mjs";
import "/trang-qt.mjs";
import "/trang-cs.mjs";
import { theQuenMatKhau, theDoiMatKhau, nhoMatKhauVuaGo, oMatKhau } from "/trang-xt.mjs";
import { napTuChat } from "/trang-bn.mjs"; // sau trang-b: ghi đè trang Bộ não
import "/trang-cv.mjs"; // sau trang-a: ghi đè trang Công việc (tổng quan · bảng · lịch · Gantt · báo cáo)

// Thứ tự = mức độ dùng hằng ngày: 5 mục đầu là việc hay làm nhất (hiện sẵn trên thanh dưới điện thoại), phần còn lại gom vào "Thêm".
const MENU_LD = [["chinh-sach", "📰", "Thông tin"], ["bo-nao", "🧠", "Bộ não"], ["hom-nay", "🏠", "Hôm nay"], ["cong-viec", "✅", "Công việc"], ["tro-ly", "💬", "Trợ lý"],
  ["lich", "📅", "Lịch công tác"], ["van-ban", "📄", "Văn bản"], ["chi-tieu", "📈", "Chỉ tiêu"], ["bao-cao", "📊", "Báo cáo"], ["cai-dat", "⚙️", "Cài đặt"]];
// Tạm ẩn khỏi MENU (trang vẫn còn, ô tìm đầu trang vẫn dùng #/tro-ly). Bật lại = xóa khóa khỏi danh sách.
const TAM_AN = ["hom-nay", "tro-ly", "lich", "van-ban", "chi-tieu", "bao-cao"];
const SO_MUC_CHINH = 5;
const MENU_QT = [["qt-don-vi", "🏛", "Đơn vị"], ["qt-chinh-sach", "📰", "Tin chính sách"], ["qt-nhat-ky", "🧾", "Nhật ký truy cập"], ["qt-co-lap", "🛡", "Kiểm tra cô lập"], ["qt-cai-dat", "⚙️", "Cài đặt"]];
let toi = null;
const goc = () => document.getElementById("goc");
let demChoDuyet = 0; // số đề xuất giao việc chờ duyệt → chấm đỏ ở mục Công việc

function menuItems(trang, qt) {
  const ds = (qt ? MENU_QT : MENU_LD).filter(([k]) => qt || !TAM_AN.includes(k)).filter(([k]) => !(toi.vai_tro === "truong_phong" && ["lich", "bo-nao", "bao-cao"].includes(k)));
  const mui = ([k, ic, ten], khac) => h("a", { class: (trang === k ? "on " : "") + (khac ? "khac" : ""), href: `#/${k}` }, h("i", {}, ic), h("span", {}, ten), k === "cong-viec" && demChoDuyet > 0 ? h("b", { class: "menu-dem", "aria-label": `${demChoDuyet} đề xuất chờ duyệt` }, demChoDuyet > 99 ? "99+" : String(demChoDuyet)) : null);
  if (qt) return ds.map((m) => mui(m, false));
  const chinh = ds.slice(0, SO_MUC_CHINH), them = ds.slice(SO_MUC_CHINH);
  const dangTrongThem = them.some(([k]) => k === trang);
  const nutThem = h("button", { class: "menu-them" + (dangTrongThem ? " on" : ""), type: "button", "aria-haspopup": "true", on: { click: () => moTo(them, trang) } }, h("i", {}, "⋯"), h("span", {}, "Thêm"));
  if (!them.length) return chinh.map((m) => mui(m, false)); // không còn mục phụ: bỏ luôn nhóm "Khác" và nút "Thêm"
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
  demChoDuyet = toi?.quyen?.duyetTrichXuat ? (await get("/api/de-xuat-nv/dem").catch(() => ({ cho_duyet: 0 }))).cho_duyet : 0;
  const qt = toi.vai_tro === "quan_tri";
  const menu = h("nav", { class: "menu" },
    h("div", { class: "logo" }, h("img", { src: "/ui/nhan-dien/logo/bieu-tuong.svg", alt: "" }), h("div", {}, h("b", {}, "Trợ lý Điều hành"), h("small", {}, "LÃNH ĐẠO PHƯỜNG · XÃ"))),
    qt ? h("span", { class: "nhan-vt" }, "QUẢN TRỊ") : null,
    ...menuItems(trang, qt));
  const chip = qt ? "Quản trị hệ thống" : `${toi.nhan_vai_tro} · ${toi.don_vi}`;
  const timKiem = h("input", { name: "tim-kiem-bo-nao", type: "search", autocomplete: "off", "data-1p-ignore": "", "data-lpignore": "true", placeholder: qt ? "Quản trị chỉ cấu hình, không xem nội dung" : trang === "chinh-sach" ? "Tìm trong tin chính sách…" : `Hỏi/tìm trong bộ não ${toi.don_vi}…`, disabled: qt, on: { keydown: (e) => { if (e.key === "Enter" && e.target.value.trim()) { if (trang === "chinh-sach") { location.hash = "#/chinh-sach?tim=" + encodeURIComponent(e.target.value.trim()); return; } sessionStorage.setItem("cau-hoi", e.target.value.trim()); location.hash = "#/tro-ly"; } } } });
  const top = h("div", { class: "top" }, ["bo-nao", "cong-viec", "cai-dat"].includes(trang) && !qt ? h("span", { class: "tk-trong", "aria-hidden": "true" }) : timKiem, h("span", { class: "chip m" }, chip), h("div", { class: "av", title: toi.ten }, toi.ten.slice(0, 2).toUpperCase()), h("button", { class: "btn ph nho", on: { click: async () => { await post("/api/dang-xuat"); toi = null; location.hash = "#/dang-nhap"; } } }, "Đăng xuất"));
  const noiDung = h("main", {}, top, h("div", { id: "trang" }));
  const lop = h("div", { class: `app${qt ? " admin" : ""}` }, menu, noiDung);
  goc().replaceChildren(lop);
  return document.getElementById("trang");
}

async function dangNhapTrang() {
  const ds = await get("/api/nguoi-dung-demo").catch(() => null);
  const tdn = h("input", { type: "text", autocomplete: "username", placeholder: "Tên đăng nhập", autocapitalize: "none", autocorrect: "off", spellcheck: "false", enterkeyhint: "next" });
  const mkO = oMatKhau("Mật khẩu", "current-password"), mk = mkO.o; // có biểu tượng con mắt hiện/ẩn mật khẩu
  const vao = async () => { try { const r = await post("/api/dang-nhap", { ten_dang_nhap: tdn.value, mat_khau: mk.value }); toi = null; nhoMatKhauVuaGo(r.phai_doi_mk ? mk.value : ""); location.hash = r.phai_doi_mk ? "#/doi-mat-khau" : r.vai_tro === "quan_tri" ? "#/qt-don-vi" : "#/chinh-sach"; route(); } catch (e) { loiHien(e); } };
  mk.addEventListener("keydown", (e) => { if (e.key === "Enter") vao(); });
  const the = h("div", { class: "card" }, h("h2", {}, "Đăng nhập"), h("div", { style: "display:grid;gap:10px" }, tdn, mkO.hang, h("button", { class: "btn", on: { click: vao } }, "Đăng nhập"), h("button", { class: "lk", type: "button", on: { click: () => the.replaceWith(theQuenMatKhau(() => dangNhapTrang())) } }, "Quên mật khẩu?")));
  if (!ds) { // bản thật: màn hình đăng nhập có ảnh nền (máy tính: ảnh trái + thẻ phải; điện thoại: ảnh toàn màn hình, thẻ ở dưới)
    goc().replaceChildren(h("div", { class: "dn-man" },
      h("div", { class: "dn-anh", role: "img", "aria-label": "Lãnh đạo làm chủ công nghệ với bộ não số" }, h("div", { class: "dn-loi" }, h("b", {}, "Bộ não thứ hai của người lãnh đạo"), h("span", {}, "Điều hành công việc · trợ lý pháp lý · cập nhật chính sách mỗi ngày"))),
      h("div", { class: "dn-form" }, h("div", { class: "dn-tren" }, h("b", {}, h("span", { class: "t1" }, "Bộ não thứ 2"), h("span", { class: "t2" }, "Của người lãnh đạo")), h("p", {}, h("span", {}, "Điều hành công việc + Trợ lý pháp lý"), h("span", {}, "Cập nhật chính sách mỗi ngày"))), h("div", { class: "dn dn-the" }, h("div", { class: "logo" }, h("img", { src: "/ui/nhan-dien/logo/bieu-tuong.svg", alt: "", style: "width:56px;height:56px" }), h("div", {}, h("h1", { style: "margin:0" }, "Sếp"), h("small", { class: "nho" }, "Trợ lý Điều hành"))), the)))); return; }
  const nhom = {}; for (const u of ds) (nhom[u.don_vi] ??= []).push(u);
  goc().replaceChildren(h("div", { class: "dn" }, h("div", { class: "logo" }, h("img", { src: "/ui/nhan-dien/logo/bieu-tuong.svg", alt: "", style: "width:56px;height:56px" }), h("div", {}, h("h1", { style: "margin:0" }, "Trợ lý Điều hành"), h("small", { class: "nho" }, "Bản chạy thử trên máy này — đăng nhập bằng tài khoản, hoặc chọn một tài khoản MẪU bên dưới"))), the,
    Object.entries(nhom).map(([dv, us]) => h("div", { class: "card" }, h("h2", {}, dv), us.map((u) => h("button", { class: "nd", on: { click: async () => { try { await post("/api/dang-nhap", { id: u.id }); toi = null; location.hash = u.vai_tro === "quan_tri" ? "#/qt-don-vi" : "#/chinh-sach"; route(); } catch (e) { loiHien(e); } } } }, h("span", {}, h("b", {}, u.ten), h("br"), h("span", { class: "nho" }, u.nhan_vai_tro)), h("span", { class: "chip m" }, "Vào")))))));
}


export async function route() {
  const [k, phan] = (location.hash.replace(/^#\//, "") || "chinh-sach").split("?")[0].split("/");
  if (k === "dang-nhap" || !toi) { document.querySelectorAll(".xem-fs").forEach((e) => e.remove()); document.body.classList.remove("dang-xem-fs"); } // không để tài liệu còn hiện sau đăng xuất
  if (k === "dang-nhap") return dangNhapTrang();
  if (!toi) { try { toi = await get("/api/toi"); } catch { location.hash = "#/dang-nhap"; return; } }
  if (toi.phai_doi_mk && k !== "doi-mat-khau") { location.hash = "#/doi-mat-khau"; return; } // đang dùng mật khẩu tạm: phải đặt mật khẩu mới trước
  if (k === "doi-mat-khau" && !toi.phai_doi_mk) { location.hash = "#/chinh-sach"; return; }
  if (k === "doi-mat-khau") { goc().replaceChildren(h("div", { class: "dn" }, h("div", { class: "logo" }, h("img", { src: "/ui/nhan-dien/logo/bieu-tuong.svg", alt: "", style: "width:56px;height:56px" }), h("h1", { style: "margin:0" }, "Đặt mật khẩu mới")), h("div", { class: "card" }, h("p", { class: "nho" }, "Bạn đang dùng mật khẩu tạm. Hãy đặt mật khẩu mới để tiếp tục."), theDoiMatKhau({ batBuoc: true, xong: () => { toi = null; location.hash = "#/chinh-sach"; route(); } })))); return; }
  const qt = toi.vai_tro === "quan_tri";
  const an = !qt && k !== "tro-ly" && TAM_AN.includes(k); // trang tạm ẩn: gõ tay đường dẫn cũng không vào được
  const dich = !an && TRANG[k] && (qt === k.startsWith("qt-")) ? k : qt ? "qt-don-vi" : "chinh-sach"; // Chính sách là trang mặc định (CEO 18/12/2026)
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
