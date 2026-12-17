import { h, get, post, loiHien, traLoi, TRANG, moc } from "/ui.mjs";
import "/trang-a.mjs";
import "/trang-b.mjs";
import "/trang-qt.mjs";

const MENU_LD = [["hom-nay", "🏠", "Hôm nay"], ["tro-ly", "💬", "Trợ lý"], ["cong-viec", "✅", "Công việc"], ["lich", "📅", "Lịch công tác"], ["van-ban", "📄", "Văn bản"], ["chi-tieu", "📈", "Chỉ tiêu"], ["bao-cao", "📊", "Báo cáo"], ["bo-nao", "🧠", "Bộ não"], ["cai-dat", "⚙️", "Cài đặt"]];
const MENU_QT = [["qt-don-vi", "🏛", "Đơn vị"], ["qt-nhat-ky", "🧾", "Nhật ký truy cập"], ["qt-co-lap", "🛡", "Kiểm tra cô lập"]];
let toi = null;
const goc = () => document.getElementById("goc");

async function dungVo(trang) {
  const qt = toi.vai_tro === "quan_tri";
  const menu = h("nav", { class: "menu" },
    h("div", { class: "logo" }, h("img", { src: "/ui/nhan-dien/logo/bieu-tuong.svg", alt: "" }), h("div", {}, h("b", {}, "Trợ lý Điều hành"), h("small", {}, "LÃNH ĐẠO PHƯỜNG · XÃ"))),
    qt ? h("span", { class: "nhan-vt" }, "QUẢN TRỊ") : null,
    (qt ? MENU_QT : MENU_LD).filter(([k]) => !(toi.vai_tro === "truong_phong" && ["lich", "bo-nao", "bao-cao"].includes(k))).map(([k, ic, ten]) => h("a", { class: trang === k ? "on" : "", href: `#/${k}` }, h("i", {}, ic), h("span", {}, ten))));
  const chip = qt ? "Quản trị hệ thống" : `${toi.nhan_vai_tro} · ${toi.don_vi}`;
  const timKiem = h("input", { placeholder: qt ? "Quản trị chỉ cấu hình, không xem nội dung" : `Hỏi/tìm trong bộ não ${toi.don_vi}…`, disabled: qt, on: { keydown: (e) => { if (e.key === "Enter" && e.target.value.trim()) { sessionStorage.setItem("cau-hoi", e.target.value.trim()); location.hash = "#/tro-ly"; } } } });
  const top = h("div", { class: "top" }, timKiem, h("span", { class: "chip m" }, chip), h("div", { class: "av", title: toi.ten }, toi.ten.slice(0, 2).toUpperCase()), h("button", { class: "btn ph nho", on: { click: async () => { await post("/api/dang-xuat"); toi = null; location.hash = "#/dang-nhap"; } } }, "Đăng xuất"));
  const noiDung = h("main", {}, top, h("div", { id: "trang" }));
  const lop = h("div", { class: `app${qt ? " admin" : ""}` }, menu, noiDung);
  if (!qt) lop.append(troLyBen());
  goc().replaceChildren(h("div", { class: "demo-ban" }, `Bản chạy thử trên máy này — dữ liệu MẪU, ngày hệ thống ${toi.hom_nay.split("-").reverse().join("/")}`), lop);
  return document.getElementById("trang");
}

function troLyBen() {
  const log = h("div", { class: "chat" }, h("div", { class: "bong b" }, "Chào anh/chị. Hỏi về nhiệm vụ quá hạn, chỉ tiêu, đối chiếu báo cáo, đánh giá phòng, văn bản… Mọi câu trả lời kèm nguồn."));
  const o = h("input", { placeholder: "Hỏi trợ lý…", on: { keydown: (e) => e.key === "Enter" && gui() } });
  async function gui() {
    const c = o.value.trim(); if (!c) return; o.value = "";
    log.append(h("div", { class: "bong u" }, c));
    try { const r = await post("/api/hoi", { cau: c }); log.append(traLoi(r)); } catch (e) { log.append(h("div", { class: "loi" }, e.message)); }
    log.scrollTop = log.scrollHeight;
  }
  return h("aside", { class: "tro-ly" }, h("h3", {}, h("img", { src: "/ui/nhan-dien/logo/bieu-tuong.svg", width: 22, alt: "" }), " Trợ lý"), log, h("div", { class: "nhap" }, o, h("button", { class: "btn", on: { click: gui } }, "Gửi")));
}

async function dangNhapTrang() {
  const ds = await get("/api/nguoi-dung-demo").catch(() => null);
  const tdn = h("input", { type: "text", autocomplete: "username", placeholder: "Tên đăng nhập" });
  const mk = h("input", { type: "password", autocomplete: "current-password", placeholder: "Mật khẩu" });
  const vao = async () => { try { const r = await post("/api/dang-nhap", { ten_dang_nhap: tdn.value, mat_khau: mk.value }); toi = null; location.hash = r.vai_tro === "quan_tri" ? "#/qt-don-vi" : "#/hom-nay"; route(); } catch (e) { loiHien(e); } };
  mk.addEventListener("keydown", (e) => { if (e.key === "Enter") vao(); });
  const the = h("div", { class: "card" }, h("h2", {}, "Đăng nhập"), h("div", { style: "display:grid;gap:10px" }, tdn, mk, h("button", { class: "btn", on: { click: vao } }, "Đăng nhập")));
  if (!ds) { goc().replaceChildren(h("div", { class: "dn" }, h("div", { class: "logo" }, h("img", { src: "/ui/nhan-dien/logo/bieu-tuong.svg", alt: "", style: "width:56px;height:56px" }), h("h1", { style: "margin:0" }, "Trợ lý Điều hành")), the)); return; }
  const nhom = {}; for (const u of ds) (nhom[u.don_vi] ??= []).push(u);
  goc().replaceChildren(h("div", { class: "dn" }, h("div", { class: "logo" }, h("img", { src: "/ui/nhan-dien/logo/bieu-tuong.svg", alt: "", style: "width:56px;height:56px" }), h("div", {}, h("h1", { style: "margin:0" }, "Trợ lý Điều hành"), h("small", { class: "nho" }, "Bản chạy thử trên máy này — đăng nhập bằng tài khoản, hoặc chọn một tài khoản MẪU bên dưới"))), the,
    Object.entries(nhom).map(([dv, us]) => h("div", { class: "card" }, h("h2", {}, dv), us.map((u) => h("button", { class: "nd", on: { click: async () => { try { await post("/api/dang-nhap", { id: u.id }); toi = null; location.hash = u.vai_tro === "quan_tri" ? "#/qt-don-vi" : "#/hom-nay"; route(); } catch (e) { loiHien(e); } } } }, h("span", {}, h("b", {}, u.ten), h("br"), h("span", { class: "nho" }, u.nhan_vai_tro)), h("span", { class: "chip m" }, "Vào")))))));
}


export async function route() {
  const k = (location.hash.replace(/^#\//, "") || "hom-nay").split("?")[0];
  if (k === "dang-nhap") return dangNhapTrang();
  if (!toi) { try { toi = await get("/api/toi"); } catch { location.hash = "#/dang-nhap"; return; } }
  const qt = toi.vai_tro === "quan_tri";
  const dich = TRANG[k] && (qt === k.startsWith("qt-")) ? k : qt ? "qt-don-vi" : "hom-nay";
  document.querySelectorAll(".hop-thoai").forEach((e) => e.remove()); // đóng hộp thoại đang mở khi chuyển trang
  const vung = await dungVo(dich);
  vung.replaceChildren(h("div", { class: "rong" }, "Đang tải…"));
  try { vung.replaceChildren(await TRANG[dich](toi)); } catch (e) { vung.replaceChildren(h("div", { class: "loi" }, e.message)); }
}
addEventListener("hashchange", route);
moc.lamMoi = async () => { toi = await get("/api/toi"); return route(); };
moc.nguoi = () => toi;
route();
