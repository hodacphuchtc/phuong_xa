import { h, get, post, thongBao, loiHien } from "/ui.mjs";

// ---------- Mục "Thông tin tiêu cực cần xem xét" (tab Phường — CHỈ Chủ tịch). Dữ liệu: /api/phan-anh/* ----------
const VN = (s) => (s ? s.split("-").reverse().join("/") : "chưa rõ ngày");
const lienKetAnToan = (u) => typeof u === "string" && /^https:\/\//i.test(u);
const MOC = [["ngay", "🔥 Hôm nay"], ["tuan", "📅 7 ngày"], ["thang", "🗓️ 30 ngày"], ["quy", "🗂️ 3 tháng"]];
const MUC = { cao: ["cao", "Mức độ CAO"], "trung-binh": ["tb", "Mức độ TRUNG BÌNH"], thap: ["thap", "Mức độ THẤP"] };
const DINH_DANG = [["html", "HTML", "🌐"], ["docx", "Word", "📄"], ["xlsx", "Excel", "📊"], ["pptx", "PowerPoint", "📽️"], ["pdf", "PDF", "📕"]];

// Người này có được xem mục tiêu cực không? (403 → không). Trả {tuan, cao} hoặc null.
export async function demTieuCuc() { try { return await get("/api/phan-anh/dem"); } catch { return null; } }

const o = (nhan, ds) => ds.length ? h("div", { class: "pa-o" }, h("h4", {}, nhan), h("ul", {}, ds.slice(0, 6).map((x) => h("li", {}, h("span", {}, x.ten), h("b", {}, String(x.so)))))) : null;
function the(t) {
  const [lop, nhan] = MUC[t.muc_do] ?? MUC.thap;
  return h("article", { class: "pa-tin " + lop },
    h("div", { class: "pa-dau" }, h("span", { class: "pa-muc " + lop }, "⚠ " + nhan), h("span", { class: "nho" }, [VN(t.ngay_dang), t.kenh_ten, t.nguon_ten].filter(Boolean).join(" · "))),
    h("h3", {}, t.tieu_de), h("p", { class: "pa-tt" }, t.tom_tat),
    t.anh_huong ? h("p", { class: "pa-d" }, h("b", {}, "Vì sao ảnh hưởng điều hành: "), t.anh_huong) : null,
    t.goi_y ? h("p", { class: "pa-d" }, h("b", {}, "Gợi ý hướng xử lý (tham khảo): "), t.goi_y) : null,
    t.nguoi_phan_anh || t.lien_he ? h("p", { class: "pa-nguoi" }, h("b", {}, "Người phản ánh (thông tin họ đăng công khai): "), t.nguoi_phan_anh || "chưa rõ tên", " · ", t.lien_he || "chưa có liên hệ công khai") : null,
    h("p", { class: "pa-d" }, lienKetAnToan(t.link_nguon) ? h("a", { href: t.link_nguon, target: "_blank", rel: "noopener noreferrer" }, "Mở nguồn ↗") : null,
      h("small", { class: "nho pa-url" }, " " + t.link_nguon)));
}

async function layTep(duongDan) { // tạo tài liệu: tải về dạng blob (kèm tên tệp do máy chủ đặt)
  const r = await fetch(duongDan, { headers: { "X-Yeu-Cau": "fetch" } });
  if (!r.ok) { const j = await r.json().catch(() => ({})); throw new Error(j.loi ?? `Lỗi ${r.status}`); }
  const ten = /filename="([^"]+)"/.exec(r.headers.get("content-disposition") ?? "")?.[1] ?? "bao-cao";
  return { blob: await r.blob(), ten };
}

// Xem toàn màn hình: lớp phủ che cả trang; luôn có "← Quay lại" (về đúng màn hình báo cáo) và nút bật/thoát toàn màn hình.
async function xemToanMan(duongXem, tieuDe) {
  const r = await fetch(duongXem, { headers: { "X-Yeu-Cau": "fetch" } });
  if (!r.ok) throw new Error((await r.json().catch(() => ({}))).loi ?? `Lỗi ${r.status}`);
  const html = await r.text();
  let dong = false;
  const nutFs = h("button", { class: "btn nho ph", type: "button" }, "⛶ Toàn màn hình");
  const capNhat = () => { nutFs.textContent = document.fullscreenElement === lop ? "⤢ Thoát toàn màn hình" : "⛶ Toàn màn hình"; };
  const quayLai = () => { if (dong) return; dong = true; document.removeEventListener("fullscreenchange", capNhat); document.removeEventListener("keydown", phim); if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {}); lop.remove(); document.body.classList.remove("pa-dang-xem"); };
  const phim = (e) => { if (e.key === "Escape" && !document.fullscreenElement) quayLai(); };
  nutFs.addEventListener("click", () => { if (document.fullscreenElement === lop) document.exitFullscreen?.(); else lop.requestFullscreen?.().catch(() => thongBao("Trình duyệt này không hỗ trợ toàn màn hình — đang xem phủ kín trang.", "loi")); });
  const lop = h("div", { class: "pa-xem", role: "dialog", "aria-label": tieuDe },
    h("div", { class: "pa-xem-bar" }, h("button", { class: "btn nho", type: "button", on: { click: quayLai } }, "← Quay lại"), h("b", {}, tieuDe), nutFs),
    h("iframe", { class: "pa-xem-khung", title: tieuDe, sandbox: "allow-popups allow-popups-to-escape-sandbox", srcdoc: html }));
  document.addEventListener("fullscreenchange", capNhat); document.addEventListener("keydown", phim);
  document.body.classList.add("pa-dang-xem"); document.body.append(lop);
}

function bangTao(maDonVi, khoang, kemTen) {
  let dd = "docx", kq = null;
  const hang = h("div", { class: "pa-dd", role: "tablist", "aria-label": "Định dạng tài liệu" }), ket = h("div", { class: "pa-ket" });
  const nutDD = {}, nutTao = h("button", { class: "btn", type: "button" }, "Tạo tài liệu");
  const dong = () => { for (const [k, n] of Object.entries(nutDD)) { n.classList.toggle("on", k === dd); n.setAttribute("aria-selected", String(k === dd)); } };
  const q = (extra = "") => `khoang=${khoang}&danh_tinh=${kemTen.checked ? 1 : 0}${maDonVi ? "&ma_don_vi=" + encodeURIComponent(maDonVi) : ""}${extra}`;
  for (const [k, ten, ic] of DINH_DANG) { nutDD[k] = h("button", { type: "button", role: "tab", on: { click: () => { dd = k; kq = null; ket.replaceChildren(); dong(); } } }, h("i", {}, ic), h("span", {}, ten)); hang.append(nutDD[k]); }
  dong();
  const luuNao = async () => { // lưu bản tổng hợp vào bộ não (độ mật "chỉ Chủ tịch") để truy vấn sau
    try { const r = await post("/api/phan-anh/luu-bo-nao", { khoang, danh_tinh: kemTen.checked, ...(maDonVi ? { ma_don_vi: maDonVi } : {}) });
      thongBao(r.bo_qua ? "Không có tin để lưu." : r.trung ? "Bản này đã có trong bộ não rồi." : "Đã lưu vào bộ não — hỏi ở trang Bộ não/Trợ lý để tra lại (chỉ Chủ tịch thấy)."); } catch (e) { loiHien(e); }
  };
  nutTao.addEventListener("click", async () => {
    nutTao.disabled = true; ket.replaceChildren(h("p", { class: "nho" }, "Đang tạo tài liệu…"));
    try {
      const t = await layTep(`/api/phan-anh/xuat?dinh_dang=${dd}&tai=1&${q()}`);
      if (kq) URL.revokeObjectURL(kq.url);
      kq = { url: URL.createObjectURL(t.blob), ten: t.ten };
      ket.replaceChildren(h("div", { class: "pa-xong" }, h("b", {}, "✅ Đã tạo: " + kq.ten), h("small", { class: "nho" }, ` (${Math.max(1, Math.round(t.blob.size / 1024))} KB)`),
        h("div", { class: "pa-nut" },
          h("button", { class: "btn ngoc", type: "button", on: { click: () => xemToanMan(`/api/phan-anh/xem?${q()}`, "Báo cáo thông tin tiêu cực — bản xem trước").catch(loiHien) } }, "👁 Xem toàn màn hình"),
          h("a", { class: "btn ph", href: kq.url, download: kq.ten }, "⬇ Tải về"),
          h("button", { class: "btn", type: "button", on: { click: luuNao } }, "🧠 Lưu vào bộ não"))));
    } catch (e) { ket.replaceChildren(h("div", { class: "loi" }, e.message)); }
    nutTao.disabled = false;
  });
  return h("section", { class: "pa-tao card" }, h("h2", {}, "Xuất tài liệu"), h("p", { class: "nho" }, "Chọn định dạng rồi bấm “Tạo tài liệu”. Tài liệu lấy đúng các tin đang xem (" + MOC.find(([k]) => k === khoang)[1].replace(/^\S+\s/, "") + ")."),
    hang, h("label", { class: "pa-kem" }, kemTen, " Kèm tên người phản ánh và liên hệ họ đã đăng công khai (mặc định KHÔNG kèm)"), h("div", { class: "pa-nut" }, nutTao), ket);
}

const KENH = [["mang-xa-hoi", "Mạng xã hội (Facebook, Zalo, TikTok…)"], ["dien-dan", "Diễn đàn / nhóm"], ["bao", "Báo chí"], ["khac", "Khác"]];
// Thêm tay: dán link + nội dung phản ánh đã thấy trên mạng xã hội (không đăng nhập tự động — không rủi ro khóa tài khoản)
function bangThem(lamMoi) {
  const f = { kenh: h("select", {}, KENH.map(([v, t]) => h("option", { value: v }, t))), nguon: h("input", { placeholder: "Tên nguồn (vd: Nhóm Facebook “Cư dân Tam Kỳ”)" }), link: h("input", { type: "url", inputmode: "url", placeholder: "https://… (link bài/bình luận gốc)" }),
    ngay: h("input", { type: "date", value: new Date().toLocaleDateString("sv-SE") }), tieu: h("input", { placeholder: "Tiêu đề ngắn (1 câu)" }), tt: h("textarea", { rows: 3, placeholder: "Nội dung phản ánh (tóm tắt bằng lời của bạn, không chép tên/số điện thoại người dân)" }),
    ah: h("input", { placeholder: "Vì sao ảnh hưởng điều hành (không bắt buộc)" }), gy: h("input", { placeholder: "Gợi ý hướng xử lý (không bắt buộc)" }), ng: h("input", { placeholder: "Tên/tài khoản người phản ánh ĐÚNG như họ đăng công khai (không bắt buộc)" }), lh: h("input", { placeholder: "Liên hệ CHỈ khi chính họ đăng công khai trong bài (không bắt buộc)" }) };
  const gui = async () => { try { await post("/api/phan-anh/them-tay", { kenh: f.kenh.value, nguon_ten: f.nguon.value, link: f.link.value, ngay: f.ngay.value, tieu_de: f.tieu.value, tom_tat: f.tt.value, anh_huong: f.ah.value, goi_y: f.gy.value, nguoi_phan_anh: f.ng.value, lien_he: f.lh.value });
    thongBao("Đã thêm phản ánh."); for (const k of ["nguon", "link", "tieu", "tt", "ah", "gy", "ng", "lh"]) f[k].value = ""; lamMoi?.(); } catch (e) { loiHien(e); } };
  return h("details", { class: "pa-them card" }, h("summary", {}, "＋ Thêm phản ánh từ Facebook / Zalo / TikTok / nhóm (dán link + nội dung)"),
    h("p", { class: "nho" }, "Dùng khi bạn thấy phản ánh trên mạng xã hội. Hệ thống KHÔNG đăng nhập hay tự cuộn mạng xã hội, nên không làm khóa tài khoản của ai. Chỉ ghi nội dung công khai; không dán thông tin riêng tư của dân."),
    h("div", { class: "form" }, h("label", {}, "Kênh", f.kenh), h("label", {}, "Ngày đăng", f.ngay), h("label", { class: "full" }, "Tên nguồn", f.nguon), h("label", { class: "full" }, "Link gốc", f.link), h("label", { class: "full" }, "Tiêu đề", f.tieu), h("label", { class: "full" }, "Nội dung", f.tt),
      h("label", { class: "full" }, "Ảnh hưởng điều hành", f.ah), h("label", { class: "full" }, "Gợi ý xử lý", f.gy), h("label", {}, "Người phản ánh", f.ng), h("label", {}, "Liên hệ công khai", f.lh)),
    h("p", { class: "cach" }, h("button", { class: "btn", type: "button", on: { click: gui } }, "Thêm vào mục tiêu cực")));
}

// Vẽ toàn bộ mục vào `noi`. maDonVi: chỉ quản trị cần (xem như Chủ tịch đơn vị).
export async function veTieuCuc(noi, { khoang = "tuan", maDonVi = null, doiKhoang, chiThem = false }) {
  if (chiThem) { noi.replaceChildren(h("p", { class: "pa-canh" }, "Bạn được thêm phản ánh; nội dung chỉ Chủ tịch xem."), bangThem()); return; }
  noi.replaceChildren(h("div", { class: "rong" }, "Đang tải…"));
  let d;
  try { d = await get(`/api/phan-anh/tin?khoang=${khoang}${maDonVi ? "&ma_don_vi=" + encodeURIComponent(maDonVi) : ""}`); } catch (e) { noi.replaceChildren(h("div", { class: "loi" }, e.message)); return; }
  const kem = h("input", { type: "checkbox" }), th = d.tong_hop;
  const chip = h("div", { class: "cs-chip3d", role: "tablist", "aria-label": "Khoảng thời gian" }, MOC.map(([k, t]) => h("button", { type: "button", role: "tab", class: k === khoang ? "on" : "", "aria-selected": String(k === khoang), on: { click: () => doiKhoang(k) } }, h("span", {}, t), h("small", {}, d.dem[k] ? String(d.dem[k]) : ""))));
  noi.replaceChildren(
    h("p", { class: "pa-canh" }, "⚠ Nội dung công khai chưa kiểm chứng — chỉ Chủ tịch xem. Không tự duyệt; mọi lần xem và xuất đều có nhật ký."),
    chip,
    h("p", { class: "cs-tieude" }, h("b", {}, d.tin.length ? `${d.tin.length} thông tin cần xem xét` : "Chưa có thông tin tiêu cực trong khoảng này"), d.ten_don_vi ? h("span", { class: "nho" }, " · " + d.ten_don_vi) : null),
    d.tin.length ? h("section", { class: "pa-tong card" }, h("h2", {}, "Tổng hợp"), h("div", { class: "pa-luoi" }, o("Theo mức độ", th.theoMucDo), o("Theo kênh", th.theoKenh), o("Theo chủ đề", th.theoChuDe), o("Theo nguồn", th.theoNguon), o("Theo ngày", th.theoNgay.map((x) => ({ ten: VN(x.ten), so: x.so })))),
      th.nguoiPhanAnh.length ? h("div", { class: "pa-ng" }, h("h4", {}, "Người phản ánh (thông tin họ đăng công khai) — để liên hệ xử lý trực tiếp"),
        th.nguoiPhanAnh.map((n) => h("p", {}, h("b", {}, n.ten), " · ", n.lien_he || "chưa có liên hệ công khai", " · ", n.kenh, " · ", n.so_bai + " bài", " ", lienKetAnToan(n.link) ? h("a", { href: n.link, target: "_blank", rel: "noopener noreferrer" }, "mở bài ↗") : null))) : null) : null,
    d.tin.length ? h("div", { class: "pa-ds" }, d.tin.map(the)) : h("div", { class: "card rong" }, "Quét mỗi sáng (tối đa 10 tin/ngày). Khi có phản ánh mới, chúng sẽ hiện ở đây.", d.cap_nhat_luc ? h("p", { class: "nho" }, "Lần nạp gần nhất: " + VN(d.cap_nhat_luc.slice(0, 10))) : null),
    maDonVi ? null : bangThem(() => doiKhoang(khoang)),
    d.tin.length ? bangTao(maDonVi, khoang, kem) : null,
    d.cap_nhat_luc ? h("p", { class: "nho cs-capnhat" }, "Cập nhật lần cuối: " + VN(d.cap_nhat_luc.slice(0, 10))) : null);
}
