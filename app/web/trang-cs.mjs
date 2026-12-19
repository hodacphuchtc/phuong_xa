import { h, get, post, thongBao, loiHien, dangKyTrang } from "/ui.mjs";
import { demTieuCuc, veTieuCuc } from "/trang-pa.mjs";

// ---------- Trang tin chủ trương – chính sách (lãnh đạo): bố cục như trang tin, 3 tab ----------
const VN = (s) => (s ? s.split("-").reverse().join("/") : "");
const lienKetAnToan = (u) => typeof u === "string" && /^https:\/\//i.test(u);
const NHAN_PV = { "lan-xuong": null, "rieng-don-vi": "Riêng đơn vị", "han-che": "Chỉ Chủ tịch" };
const TAB = [["ca-nuoc", "🌏", "Toàn quốc"], ["thanh-pho", "🏙️", "Tỉnh / TP"], ["phuong", "🏘️", "Phường"]];
const MOC = [["ngay", "🔥", "Hôm nay"], ["tuan", "📅", "1 tuần"], ["thang", "🗓️", "1 tháng"]];
const BIEU_TUONG = [["thuế", "💰"], ["giá", "🏷️"], ["an ninh", "🛡️"], ["đất", "🏞️"], ["du lịch", "🌿"], ["tổ chức", "🏛️"], ["bộ máy", "🏛️"], ["hành chính", "🗂️"], ["chỉ đạo", "📌"], ["chính sách", "📰"], ["triển lãm", "🖼️"], ["văn hóa", "🎭"]];
const bieuTuong = (cd) => (BIEU_TUONG.find(([k]) => (cd ?? "").toLowerCase().includes(k)) ?? [, "📰"])[1];
const sac = (cd) => { let x = 0; for (const c of cd ?? "tin") x = (x * 31 + c.charCodeAt(0)) % 360; return x; };
const rc = (el, ...con) => el.replaceChildren(...con.filter((x) => x != null && x !== false)); // bỏ null/false (replaceChildren(null) in chữ "null")
const hash = () => { const [duong, q = ""] = location.hash.slice(2).split("?"); return { duong, q: new URLSearchParams(q) }; };
const diTin = (id) => { location.hash = "#/chinh-sach/" + id; };

function anh(t, lop = "cs-anh") {
  const hinh = t.anh
    ? h("img", { class: lop, src: "/api/chinh-sach/anh/" + t.anh, alt: t.anh_loai === "that" ? "Ảnh của bài viết gốc" : "Ảnh minh họa do AI tạo", loading: "lazy" })
    : h("div", { class: lop + " trong", style: "--sac:" + sac(t.chu_de), role: "img", "aria-label": "Chưa có ảnh minh họa" }, bieuTuong(t.chu_de));
  // Nhãn trên ảnh: ảnh THẬT ghi nguồn; ảnh AI luôn ghi rõ là minh họa do AI tạo (CEO chốt 18/12/2026)
  const nhan = !t.anh ? null : t.anh_loai === "that" ? (t.anh_ghi ?? "Ảnh: nguồn bài gốc") : "Ảnh minh họa do AI tạo";
  return h("div", { class: "cs-anhbox" }, hinh, nhan ? h("span", { class: "cs-nhan-anh" + (t.anh_loai === "that" ? "" : " ai") }, nhan) : null);
}
const meta = (t) => h("div", { class: "cs-meta" }, [t.ngay_ban_hanh ? VN(t.ngay_ban_hanh) : "Chưa rõ ngày", "Đọc nhanh " + t.doc_phut + " phút", t.nguon?.ten].filter(Boolean).join(" · "));
function the(t) {
  return h("article", { class: "cs-the", tabindex: "0", on: { click: () => diTin(t.id), keydown: (e) => e.key === "Enter" && diTin(t.id) } }, anh(t),
    h("div", { class: "cs-nd" }, h("div", { class: "cs-cd" }, t.chu_de ?? "Tin", NHAN_PV[t.pham_vi] ? h("span", { class: "nhan cao" }, NHAN_PV[t.pham_vi]) : null),
      h("h3", {}, t.ttieu_de ?? t.tieu_de), h("p", { class: "cs-tt" }, t.tom_tat), meta(t)));
}
// Tìm kiếm CHỈ trong tin chính sách (không đụng bộ não). Kết quả hiện ngay bên dưới ô tìm, mở từng tin xem tóm tắt/điểm chính/nguồn tại chỗ.
function veKetQuaTim(vung, kq) {
  vung.replaceChildren(h("p", { class: "cs-tieude" }, h("b", {}, kq.tong ? `Tìm thấy ${kq.tong} tin${kq.tong > kq.tin.length ? " (hiện " + kq.tin.length + " tin khớp nhất)" : ""} cho “${kq.q}”` : `Không có tin chính sách nào khớp “${kq.q}”`), h("span", { class: "nho" }, " · chỉ tìm trong các tin chính sách")),
    kq.tin.length ? h("div", { class: "cs-kq" }, kq.tin.map((t) => h("details", { class: "cs-kq-tin" },
      h("summary", {}, h("span", { class: "cs-kq-the" }, TAB.find(([k]) => k === t.khoi)?.[2] ?? "Tin"), h("b", {}, t.tieu_de), h("small", {}, [t.ngay_ban_hanh ? VN(t.ngay_ban_hanh) : null, t.nguon?.ten].filter(Boolean).join(" · "))),
      h("div", { class: "cs-kq-nd" }, h("p", {}, t.tom_tat), t.diem_chinh.length ? h("ul", { class: "cs-diem" }, t.diem_chinh.map((x) => h("li", {}, x))) : null,
        h("p", { class: "ngan" }, t.nguon && lienKetAnToan(t.nguon.link) ? h("a", { class: "btn nho ph", href: t.nguon.link, target: "_blank", rel: "noopener noreferrer" }, "Bài gốc ↗") : null, h("a", { class: "btn nho", href: "#/chinh-sach/" + t.id }, "Mở đầy đủ →")))))) : h("div", { class: "card rong" }, "Thử từ khóa ngắn hơn (ví dụ: “thuế”, “đất đai”, “sáp nhập”)."));
}
const dinhDangLuc = (iso) => { const d = new Date(iso); return Number.isNaN(d.getTime()) || iso.length <= 10 ? VN(iso.slice(0, 10)) : d.toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" }) + " " + VN(iso.slice(0, 10)); };
const capNhatHomNay = (d) => !!d.cap_nhat_luc && new Date(d.cap_nhat_luc).toLocaleDateString("sv-SE") === d.hom_nay;
function dongNong(t, i) {
  return h("a", { class: "cs-nong", href: "#/chinh-sach/" + t.id }, h("b", {}, i + 1), h("span", {}, h("strong", {}, t.tieu_de), h("small", {}, [t.ngay_ban_hanh ? VN(t.ngay_ban_hanh) : null, t.nguon?.ten].filter(Boolean).join(" · "))));
}

dangKyTrang("chinh-sach", async (toi, phan) => {
  if (phan) return chiTiet(Number(phan));
  const q = hash().q;
  let che = q.get("muc") === "tieu-cuc" ? "tieu-cuc" : "chung", pa; // pa: null = không có quyền xem mục tiêu cực (chỉ Chủ tịch)
  let khoi = TAB.some(([k]) => k === q.get("khoi")) ? q.get("khoi") : "ca-nuoc", khoang = MOC.some(([k]) => k === q.get("khoang")) ? q.get("khoang") : "ngay"; // mặc định: tin mới nhất HÔM NAY (CEO 19/12/2026)
  const vung = h("div", { class: "cs-trang-moi" }), noi = h("div", { class: "cs-ds" }), kqTim = h("div", { class: "cs-tim-kq" });
  const oTim = h("input", { type: "search", name: "tim-chinh-sach", autocomplete: "off", "data-1p-ignore": "", "data-lpignore": "true", placeholder: "Tìm trong tin chính sách (ví dụ: thuế, đất đai, sáp nhập)…", value: q.get("tim") ?? "" });
  async function tim() {
    const t = oTim.value.trim();
    if (t.length < 2) { kqTim.replaceChildren(); noi.hidden = false; return; }
    kqTim.replaceChildren(h("div", { class: "rong" }, "Đang tìm…"));
    try { veKetQuaTim(kqTim, await get("/api/chinh-sach/tim?q=" + encodeURIComponent(t))); } catch (e) { kqTim.replaceChildren(h("div", { class: "loi" }, e.message)); }
  }
  const hopTim = h("div", { class: "cs-tim" }, oTim, h("button", { class: "btn", type: "button", on: { click: tim } }, "🔎 Tìm"), h("button", { class: "btn ph", type: "button", on: { click: () => { oTim.value = ""; kqTim.replaceChildren(); } } }, "Xóa"));
  oTim.addEventListener("keydown", (e) => { if (e.key === "Enter") tim(); });
  const nutTab = {}, nutMoc = {};
  const dongBoNut = () => { for (const [k, n] of Object.entries(nutTab)) { n.classList.toggle("on", k === khoi); n.setAttribute("aria-selected", String(k === khoi)); } for (const [k, n] of Object.entries(nutMoc)) { n.classList.toggle("on", k === khoang); n.setAttribute("aria-selected", String(k === khoang)); } };
  const hangCheDo = h("div", { class: "pa-chedo", role: "tablist", "aria-label": "Loại tin của phường", hidden: "" }), hangMoc = h("div", { class: "cs-chip3d", role: "tablist", "aria-label": "Khoảng thời gian" });
  async function capNhatCheDo() {
    if (khoi !== "phuong") { che = "chung"; hangCheDo.hidden = true; return; }
    if (pa === undefined) pa = await demTieuCuc();
    if (!pa) { che = "chung"; hangCheDo.hidden = true; return; }
    hangCheDo.hidden = false;
    hangCheDo.replaceChildren(h("button", { type: "button", role: "tab", "aria-selected": String(che === "chung"), class: che === "chung" ? "on" : "", on: { click: () => { che = "chung"; khoang = "ngay"; ve(); } } }, "📰 Tin chung"),
      h("button", { type: "button", role: "tab", "aria-selected": String(che === "tieu-cuc"), class: "pa-nut-tc" + (che === "tieu-cuc" ? " on" : ""), on: { click: () => { che = "tieu-cuc"; khoang = "ngay"; ve(); } } }, pa.xem === false ? "⚠ Thêm phản ánh tiêu cực" : "⚠ Thông tin tiêu cực cần xem xét", pa.tuan ? h("small", {}, String(pa.tuan)) : null));
  }
  async function ve(tuChon = false) {
    await capNhatCheDo();
    if (che === "tieu-cuc") { hangMoc.hidden = true; const kh = khoang ?? "ngay"; await veTieuCuc(noi, { khoang: kh, chiThem: pa.xem === false, doiKhoang: (k) => { khoang = k; ve(); } }); dongBoNut(); history.replaceState(null, "", "#/chinh-sach?khoi=phuong&muc=tieu-cuc&khoang=" + kh); return; }
    hangMoc.hidden = false;
    if (!MOC.some(([k]) => k === khoang)) khoang = "ngay"; // mốc "3 tháng" chỉ của mục tiêu cực — tin chung không có
    noi.replaceChildren(h("div", { class: "rong" }, "Đang tải…"));
    let d, gan = null;
    try { d = await get("/api/chinh-sach/tin?khoi=" + khoi + "&khoang=" + (khoang ?? "ngay")); } catch (e) { noi.replaceChildren(h("div", { class: "loi" }, e.message)); return; }
    if (khoang === "ngay" && !d.tin.length) { // hôm nay chưa có tin: lấy tin mới nhất gần đây để lãnh đạo vẫn có gì để đọc
      for (const k of ["tuan", "thang"]) { try { const r = await get("/api/chinh-sach/tin?khoi=" + khoi + "&khoang=" + k); if (r.tin.length) { gan = r; break; } } catch { /* bỏ qua */ } }
    }
    dongBoNut();
    for (const [k, n] of Object.entries(nutMoc)) n.querySelector("small").textContent = d.dem[k] ? String(d.dem[k]) : "";
    const ten = { ngay: "hôm nay", tuan: "1 tuần gần nhất", thang: "1 tháng gần nhất" }[khoang];
    rc(noi,
      h("p", { class: "cs-tieude" }, h("b", {}, d.tin.length ? "🔥 " + d.tin.length + " tin nóng nhất " + ten : "Chưa có tin " + ten), d.ten_khoi ? h("span", { class: "nho" }, " · " + d.ten_khoi) : null),
      d.tin.length ? h("div", { class: "cs-luoi" }, d.tin.map(the))
        : gan ? h("div", {}, h("p", { class: "nho cs-ganday" }, "Hôm nay chưa có tin mới — dưới đây là tin mới nhất gần đây:"), h("div", { class: "cs-luoi" }, gan.tin.map(the)))
        : h("div", { class: "card rong" }, khoang === "ngay" ? "Hôm nay chưa có tin mới." : "Chưa có tin trong khoảng này.", h("br"), khoang !== "thang" ? h("button", { class: "btn ph nho cach", on: { click: () => { khoang = khoang === "ngay" ? "tuan" : "thang"; ve(); } } }, "Xem " + (khoang === "ngay" ? "1 tuần" : "1 tháng") + " gần nhất →") : null),
      d.cap_nhat_luc ? h("p", { class: "nho cs-capnhat" + (capNhatHomNay(d) ? "" : " cu") }, (capNhatHomNay(d) ? "Cập nhật lúc " : "Lần cập nhật gần nhất: ") + dinhDangLuc(d.cap_nhat_luc)) : null);
    history.replaceState(null, "", "#/chinh-sach?khoi=" + khoi + "&khoang=" + khoang);
  }
  vung.append(hopTim, kqTim,
    h("div", { class: "cs-3d", role: "tablist", "aria-label": "Phạm vi tin" }, TAB.map(([k, ic, t]) => (nutTab[k] = h("button", { type: "button", role: "tab", on: { click: () => { khoi = k; khoang = "ngay"; ve(); } } }, h("i", { class: "cs-ic" }, ic), h("span", {}, t))))),
    hangCheDo, (MOC.forEach(([k, ic, t]) => hangMoc.append(nutMoc[k] = h("button", { type: "button", role: "tab", on: { click: () => { khoang = k; ve(); } } }, h("span", {}, ic + " " + t), h("small", {})))), hangMoc),
    noi);
  await ve();
  if (oTim.value.trim()) tim();
  return vung;
});

async function chiTiet(id) {
  let t;
  try { t = await get("/api/chinh-sach/tin/" + id); } catch (e) { return h("div", {}, h("p", {}, h("a", { href: "#/chinh-sach" }, "← Quay lại danh sách")), h("div", { class: "loi" }, e.message)); }
  const tenTab = TAB.find(([k]) => k === t.khoi)?.[2] ?? "Tin";
  return h("div", { class: "cs-bai" },
    h("nav", { class: "cs-crumb", "aria-label": "Đường dẫn" }, h("a", { href: "#/chinh-sach" }, "Trang chủ"), " › ", h("a", { href: "#/chinh-sach?khoi=" + t.khoi }, tenTab), t.chu_de ? " › " : null, t.chu_de ? h("span", {}, t.chu_de) : null),
    h("h1", {}, t.tieu_de),
    h("div", { class: "cs-byline" }, [t.ngay_ban_hanh ? "Ngày " + VN(t.ngay_ban_hanh) : null, t.ngay_hieu_luc ? "Hiệu lực từ " + VN(t.ngay_hieu_luc) : null, t.so_hieu_vb, "Đọc nhanh " + t.doc_phut + " phút"].filter(Boolean).join(" · "), NHAN_PV[t.pham_vi] ? h("span", { class: "nhan cao" }, NHAN_PV[t.pham_vi]) : null),
    anh(t, "cs-anh cs-anh-lon"),
    h("div", { class: "cs-nhanh" }, h("b", {}, "Tóm tắt nhanh"), h("p", {}, t.tom_tat)),
    t.diem_chinh.length ? h("section", {}, h("h2", {}, "Điểm chính"), h("ul", { class: "cs-diem" }, t.diem_chinh.map((x) => h("li", {}, x)))) : null,
    h("section", { class: "cs-trich" }, h("h2", {}, "Trích dẫn nguồn"),
      t.nguon && lienKetAnToan(t.nguon.link)
        ? h("p", {}, h("b", {}, t.nguon.ten), " — ", h("a", { class: "btn nho", href: t.nguon.link, target: "_blank", rel: "noopener noreferrer" }, "Xem bài gốc ↗"), h("br"), h("small", { class: "nho cs-url" }, t.nguon.link), h("br"), h("small", { class: "nho" }, "Liên kết đã được kiểm tra ngày " + VN(t.ngay_kiem_chung) + ". Tóm tắt do hệ thống diễn đạt lại; hãy đọc bài gốc trước khi áp dụng chính thức."))
        : h("p", { class: "nho" }, "Nguồn: Dữ liệu mẫu — chưa có liên kết bài gốc.")),
    t.lien_quan.length ? h("section", {}, h("h2", {}, "Tin liên quan"), h("div", { class: "cs-luoi" }, t.lien_quan.map(the))) : null,
    h("p", { class: "cach" }, h("a", { href: "#/chinh-sach?khoi=" + t.khoi }, "← Quay lại " + tenTab.toLowerCase())));
}

// Ô gọn cho trang Hôm nay (gọi từ trang-a.mjs)
export async function oChinhSach() {
  try {
    const d = await get("/api/chinh-sach/bang-tin");
    const dong = (nhanKhoi, t) => t ? h("div", { class: "row" }, h("span", { class: "nhan thuong-xuyen" }, nhanKhoi), h("div", { class: "t" }, t.tieu_de)) : null;
    const ds = [dong("Cả nước", d.ca_nuoc[0]), dong("Thành phố", d.thanh_pho[0]), dong("Đơn vị", d.phuong[0])].filter(Boolean);
    return h("div", { class: "card cach" }, h("div", { class: "ngan", style: "justify-content:space-between" }, h("h2", {}, "Chính sách mới"), h("a", { href: "#/chinh-sach" }, "Xem tất cả")),
      ds.length ? ds : h("div", { class: "rong" }, "Chưa có tin chính sách được duyệt."));
  } catch { return null; }
}

// ---------- Quản trị: hàng chờ duyệt + nhập tay + ảnh ----------
dangKyTrang("qt-chinh-sach", async () => {
  const vung = h("div", {});
  async function ve() {
    const [cho, da, dv] = await Promise.all([get("/api/chinh-sach/cho-duyet"), get("/api/chinh-sach/da-duyet"), get("/api/quan-tri/don-vi")]);
    const f = { so_huu: h("select", {}, dv.map((d) => h("option", { value: d.ma }, `${d.ten} (${d.cap})`))),
      pv: h("select", {}, [["lan-xuong", "Chung — các đơn vị cấp dưới đều thấy"], ["rieng-don-vi", "Riêng đơn vị"], ["han-che", "Chỉ Chủ tịch"]].map(([v, t]) => h("option", { value: v }, t))),
      tieu: h("input", { placeholder: "Tiêu đề" }), tt: h("textarea", { rows: 3, placeholder: "Tóm tắt ngắn (≤ 280 ký tự)" }), ngay: h("input", { type: "date" }), link: h("input", { placeholder: "https://… (nguồn chính thống)" }) };
    const them = async () => { try { await post("/api/chinh-sach/tin", { ma_so_huu: f.so_huu.value, pham_vi: f.pv.value, tieu_de: f.tieu.value, tom_tat: f.tt.value, ngay_ban_hanh: f.ngay.value || null, link_nguon: f.link.value || null }); thongBao("Đã đưa vào hàng chờ duyệt."); ve(); } catch (e) { loiHien(e); } };
    const hanhDong = (id, duong, nd) => h("button", { class: "btn nho", on: { click: async () => { try { await post(`/api/chinh-sach/tin/${id}/${duong}`); thongBao(nd); ve(); } catch (e) { loiHien(e); } } } }, nd);
    vung.replaceChildren(h("h1", {}, "Tin chủ trương – chính sách"), h("p", { class: "sub" }, "Tin quét hoặc nhập tay đều vào HÀNG CHỜ; chỉ tin bạn duyệt mới lên giao diện lãnh đạo. Mở tin riêng của đơn vị được ghi nhật ký."),
      h("div", { class: "card" }, h("div", { class: "ngan", style: "justify-content:space-between" }, h("h2", {}, `Hàng chờ duyệt (${cho.length})`), cho.length ? h("button", { class: "btn ngoc nho", on: { click: async () => { if (!window.confirm("Duyệt tất cả tin có liên kết nguồn và không bị gắn cờ? Tin gắn cờ phải duyệt từng cái.")) return; try { const r = await post("/api/chinh-sach/duyet-tat-ca"); thongBao(`Đã duyệt ${r.da_duyet} tin${r.bo_qua ? `, bỏ qua ${r.bo_qua} tin cần xem kỹ` : ""}.`); ve(); } catch (e) { loiHien(e); } } } }, "Duyệt tất cả (an toàn)") : null), cho.length ? cho.map((t) => h("div", { class: "row" }, h("div", { class: "t" },
        h("b", {}, t.tieu_de), t.canh_bao ? h("span", { class: "nhan cao", style: "margin-left:6px" }, "Nghi chỉ dẫn lạ — đọc kỹ") : null, h("br"), h("small", {}, [t.don_vi, t.pham_vi, t.chu_de, t.nguon_ten ?? t.nguon_ma, t.ngay_ban_hanh].filter(Boolean).join(" · ")), h("p", {}, t.tom_tat),
        lienKetAnToan(t.link_nguon) ? h("a", { href: t.link_nguon, target: "_blank", rel: "noopener noreferrer" }, "Mở bài gốc ↗") : h("span", { class: "nhan cao" }, "Chưa có link nguồn")),
        hanhDong(t.id, "duyet", "Duyệt"), hanhDong(t.id, "thu-hoi", "Bỏ"))) : h("div", { class: "rong" }, "Không có tin nào chờ duyệt.")),
      h("div", { class: "card cach" }, h("h2", {}, "Nhập tay một tin"), h("div", { class: "form" }, h("label", {}, "Đơn vị sở hữu", f.so_huu), h("label", {}, "Phạm vi", f.pv), h("label", { class: "full" }, "Tiêu đề", f.tieu), h("label", { class: "full" }, "Tóm tắt", f.tt), h("label", {}, "Ngày ban hành", f.ngay), h("label", {}, "Liên kết nguồn", f.link)),
        h("p", { class: "cach" }, h("button", { class: "btn", on: { click: them } }, "Đưa vào hàng chờ"))),
      h("div", { class: "card cach" }, h("h2", {}, "Tin đã duyệt — ảnh minh họa"), h("p", { class: "nho" }, "Vẽ ảnh bằng: node scripts/chinh-sach/ve-anh-tin.mjs --ve (Mac mini, hồ sơ GPM). Ảnh phải được soát chữ/dấu rồi mới hiện cho lãnh đạo."),
        da.length ? da.map((t) => { const o = h("input", { placeholder: "OUTPUT/CHUNG/anh-chinh-sach/tin-1.png", style: "flex:1;min-width:240px" });
          return h("div", { class: "row" }, h("div", { class: "t" }, h("b", {}, t.tieu_de), h("br"), h("small", {}, `${t.ma_so_huu} · ${t.pham_vi}`),
            t.anh.map((a) => h("div", { class: "ngan cach" }, h("img", { src: `/api/chinh-sach/anh/${a.id}`, alt: "Ảnh minh họa", style: "height:72px;border-radius:8px" }), a.da_soat ? h("span", { class: "nhan dat" }, "Đã soát") : h("button", { class: "btn nho ngoc", on: { click: async () => { try { await post(`/api/chinh-sach/anh/${a.id}/soat`); ve(); } catch (e) { loiHien(e); } } } }, "Đã soát chữ — cho hiện"))),
            h("div", { class: "ngan cach" }, o, h("button", { class: "btn nho ph", on: { click: async () => { try { await post(`/api/chinh-sach/tin/${t.id}/anh`, { duong_dan: o.value }); thongBao("Đã gắn ảnh (chờ soát)."); ve(); } catch (e) { loiHien(e); } } } }, "Gắn ảnh"))),
            hanhDong(t.id, "thu-hoi", "Thu hồi"));
        }) : h("div", { class: "rong" }, "Chưa có tin nào được duyệt.")));
  }
  await ve(); return vung;
});
