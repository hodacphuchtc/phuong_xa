// Dashboard công việc theo kỳ (tuần/tháng/quý/năm) — tab "Tổng quan". Dựng DOM bằng h(); biểu đồ SVG/CSS thuần.
import { h, get, post, nhan, thongBao, loiHien } from "/ui.mjs";
import { thanhXuat } from "/trang-cv-bc.mjs";
import { khoiSinhNhat } from "/trang-sn.mjs";

const KY = [["ngay", "Hôm nay"], ["tuan", "Tuần"], ["thang", "Tháng"], ["quy", "Quý"], ["nam", "Năm"], ["tuy", "Từ ngày – đến ngày"]];
const TT = [["", "Tất cả tình trạng"], ["dang-mo", "Đang mở"], ["ton-dong", "Tồn đọng / quá hạn"], ["sap-han", "Sắp đến hạn"], ["cho-xac-nhan", "Chờ xác nhận"], ["hoan-thanh", "Đã hoàn thành"]];
const SVG = "http://www.w3.org/2000/svg";
const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const thanh = (p) => h("div", { class: "thanh", title: `${p}%` }, h("i", { style: `width:${p}%` }));

function vongTron(v) {
  const phan = [["hoan_thanh", "Hoàn thành", "#0E9F8E"], ["dang_lam", "Đang làm", "#1E3A8A"], ["ton_dong", "Tồn đọng", "#B91C1C"], ["chua_bat_dau", "Chưa bắt đầu", "#B8C3DD"]];
  const tong = phan.reduce((s, [k]) => s + v[k], 0), R = 52, C = 2 * Math.PI * R;
  const svg = document.createElementNS(SVG, "svg"); svg.setAttribute("viewBox", "0 0 140 140"); svg.setAttribute("class", "cv-vong"); svg.setAttribute("role", "img");
  svg.setAttribute("aria-label", phan.map(([k, t]) => `${t} ${v[k]}`).join(", "));
  const mk = (tag, at) => { const e = document.createElementNS(SVG, tag); for (const [k, x] of Object.entries(at)) e.setAttribute(k, x); return e; };
  svg.append(mk("circle", { cx: 70, cy: 70, r: R, fill: "none", stroke: "#E6EBF5", "stroke-width": 18 }));
  let off = 0;
  if (tong) for (const [k, , mau] of phan) { const d = (v[k] / tong) * C; if (d > 0) svg.append(mk("circle", { cx: 70, cy: 70, r: R, fill: "none", stroke: mau, "stroke-width": 18, "stroke-dasharray": `${d} ${C - d}`, "stroke-dashoffset": -off, transform: "rotate(-90 70 70)" })); off += d; }
  const t1 = mk("text", { x: 70, y: 74, "text-anchor": "middle", "font-size": 26, "font-weight": 700, fill: "#1E3A8A" }); t1.textContent = tong ? `${Math.round((v.hoan_thanh / tong) * 100)}%` : "—";
  const t2 = mk("text", { x: 70, y: 92, "text-anchor": "middle", "font-size": 10.5, fill: "#475569" }); t2.textContent = "hoàn thành";
  svg.append(t1, t2);
  return h("div", { class: "cv-vong-khung" }, svg, h("ul", { class: "cv-chuthich" }, phan.map(([k, t, mau]) => h("li", {}, h("i", { style: `background:${mau}` }), `${t}: `, h("b", {}, v[k])))));
}

export async function tabDashboard({ toi, st, chiTiet, nutGiao, moBang, lamMoi, phongs = [], nhanSu = [] }) {
  const L = (st.loc ??= { q: "", phong_id: "", nhan_su_id: "", tinh_trang: "", tu: "", den: "", dat: false, hien: true, soHien: 50 });
  const thamSo = () => new URLSearchParams(Object.entries({ kieu: st.kieuKy, moc: st.mocKy, tu: L.tu, den: L.den, q: L.q, phong_id: L.phong_id, nhan_su_id: L.nhan_su_id, tinh_trang: L.tinh_trang }).filter(([, v]) => v));
  const khungTuy = st.kieuKy === "tuy", thieuNgay = khungTuy && (!L.tu || !L.den);
  const d = thieuNgay ? null : await get(`/api/cong-viec/dashboard?${thamSo()}`);
  const doiKy = (moc) => { st.mocKy = moc; lamMoi(); };
  const lamLai = () => { st.loc.soHien = 50; lamMoi(); };
  const dieuKhienKy = khungTuy
    ? h("div", { class: "cv-ky-dieu cv-ky-tuy" }, h("label", {}, "Từ ngày", h("input", { type: "date", value: L.tu, on: { change: (e) => (L.tu = e.target.value) } })), h("label", {}, "Đến ngày", h("input", { type: "date", value: L.den, on: { change: (e) => (L.den = e.target.value) } })), h("button", { class: "btn nho", type: "button", on: { click: () => { if (!L.tu || !L.den) return thongBao("Hãy chọn đủ từ ngày và đến ngày.", "loi"); if (L.tu > L.den) return thongBao("“Từ ngày” phải trước hoặc bằng “đến ngày”.", "loi"); L.dat = true; lamLai(); } } }, "Áp dụng"), d ? h("b", { class: "cv-ky-nhan" }, d.ky.nhan) : null)
    : h("div", { class: "cv-ky-dieu" }, h("button", { class: "btn nho ph", type: "button", "aria-label": "Kỳ trước", on: { click: () => doiKy(d.ky.truoc) } }, "‹"), h("b", { class: "cv-ky-nhan" }, d.ky.nhan), h("button", { class: "btn nho ph", type: "button", "aria-label": "Kỳ sau", on: { click: () => doiKy(d.ky.sau) } }, "›"));
  const nutKy = h("div", { class: "cv-ky" }, h("div", { class: "cv-khoi" }, KY.map(([k, t]) => h("button", { class: st.kieuKy === k ? "on" : "", type: "button", on: { click: () => { st.kieuKy = k; st.mocKy = iso(new Date()); lamMoi(); } } }, t)), nutGiao), dieuKhienKy);
  // Ô tìm kiếm nằm DƯỚI phần chọn thời gian; chỉ tìm trong công việc, nhân sự/phòng ban, tiến độ, tồn đọng — theo đúng khung thời gian đang chọn
  const q = h("input", { type: "search", class: "cv-tim-o", placeholder: "Tìm công việc, phòng ban, cá nhân đầu mối, tiến độ (ví dụ: phòng cháy, 70%)…", value: L.q, "aria-label": "Tìm trong công việc" });
  const ph = h("select", {}, h("option", { value: "" }, "Tất cả phòng, ban"), phongs.map((p) => h("option", { value: p.id, ...(String(p.id) === L.phong_id ? { selected: "" } : {}) }, p.ten)));
  const ns = h("select", {}, h("option", { value: "" }, "Tất cả cá nhân đầu mối"), nhanSu.map((n) => h("option", { value: n.id, ...(String(n.id) === L.nhan_su_id ? { selected: "" } : {}) }, `${n.ho_ten} · ${n.ma_nv}`)));
  const tt = h("select", {}, TT.map(([v, t]) => h("option", { value: v, ...(v === L.tinh_trang ? { selected: "" } : {}) }, t)));
  const tim = () => { L.q = q.value.trim(); L.phong_id = ph.value; L.nhan_su_id = ns.value; L.tinh_trang = tt.value; L.dat = true; L.hien = true; lamLai(); };
  q.addEventListener("keydown", (e) => e.key === "Enter" && tim());
  const dangLoc = !!(L.q || L.phong_id || L.nhan_su_id || L.tinh_trang);
  const khungTim = h("div", { class: "card cach cv-tim" }, h("div", { class: "cv-tim-hang" }, h("span", { class: "i3d", "aria-hidden": "true" }, "🔎"), q, h("button", { class: "btn", type: "button", on: { click: tim } }, "Tìm"), dangLoc || L.dat ? h("button", { class: "btn ph", type: "button", on: { click: () => { Object.assign(L, { q: "", phong_id: "", nhan_su_id: "", tinh_trang: "", dat: false }); lamLai(); } } }, "Xóa lọc") : null),
    h("details", { class: "cv-tim-nc", ...(L.phong_id || L.nhan_su_id || L.tinh_trang ? { open: "" } : {}) }, h("summary", {}, "Bộ lọc nâng cao: phòng ban · cá nhân đầu mối · tình trạng"), h("div", { class: "cv-tim-luoi" }, ph, ns, tt)));
  if (!d) return h("div", {}, nutKy, khungTim, h("div", { class: "card cach rong" }, "Hãy chọn “từ ngày” và “đến ngày” rồi bấm Áp dụng để xem thống kê và tìm công việc trong khoảng đó."));
  const hoatDong = L.dat || dangLoc;
  const tk = hoatDong ? await get(`/api/cong-viec/tim-kiem?${thamSo()}`) : null;
  const dongKq = (r, i) => h("tr", { class: "bam", on: { click: () => chiTiet(r.id, toi, lamMoi) } }, h("td", { class: "cv-ma" }, String(i + 1)), h("td", { class: "cv-nd" }, r.tieu_de, r.danh_gia ? h("small", { class: "nho" }, ` · Đánh giá: ${{ tot: "Tốt", dat: "Đạt", "can-co-gang": "Cần cố gắng" }[r.danh_gia] ?? r.danh_gia}`) : null),
    h("td", {}, r.nhan_su_ten ?? "—"), h("td", {}, [r.chu_tri_ten ?? "—", ...(r.phoi_hop_ten?.length ? [h("br"), h("small", { class: "nho" }, `Phối hợp: ${r.phoi_hop_ten.join(", ")}`)] : [])]),
    h("td", { class: "cv-han" }, r.ngay_bat_dau ? r.ngay_bat_dau.split("-").reverse().join("/") : "—"), h("td", { class: "cv-han" }, r.han_vn || "Thường xuyên"), h("td", { class: "cv-td-pct" }, h("b", {}, `${r.tien_do}%`), thanh(r.tien_do)), h("td", {}, nhan(r.nhan, r.nhan_chu + (r.so_ngay_tre ? ` ${r.so_ngay_tre} ngày` : ""))));
  const ketQua = tk ? h("div", { class: "card cach cv-kq-tim" }, h("div", { class: "cv-kq-dau" }, h("h2", {}, `🔎 Kết quả tìm kiếm (${tk.tong})`), h("button", { class: "btn nho ph", type: "button", "aria-expanded": String(L.hien), on: { click: () => { L.hien = !L.hien; lamMoi(); } } }, L.hien ? "▲ Ẩn kết quả" : "▼ Hiện kết quả")),
    h("div", { class: "loc" }, tk.bo_loc.map(([k, v]) => h("span", { class: "cv-chip-loc" }, h("small", {}, `${k}: `), h("b", {}, v)))),
    L.hien ? [toi.quyen.xemToanDonVi ? thanhXuat((dd) => post("/api/cong-viec/tim-kiem/xuat", { kieu: st.kieuKy, moc: st.mocKy, tu: L.tu, den: L.den, q: L.q, phong_id: L.phong_id, nhan_su_id: L.nhan_su_id, tinh_trang: L.tinh_trang, dinh_dang: dd })) : null,
      tk.ket_qua.length ? h("div", { class: "cuon-ngang cach" }, h("table", { class: "bang cv-bang" }, h("tr", {}, ["STT", "Nhiệm vụ", "Đầu mối", "Phòng chủ trì", "Bắt đầu", "Hạn", "Tiến độ", "Tình trạng"].map((t) => h("th", {}, t))), tk.ket_qua.slice(0, L.soHien).map(dongKq)))
        : h("div", { class: "rong cach" }, "Không có công việc nào khớp. Thử bớt từ khóa, đổi khung thời gian hoặc bấm “Xóa lọc”."),
      tk.ket_qua.length > L.soHien ? h("button", { class: "btn ph cach", type: "button", on: { click: () => { L.soHien += 50; lamMoi(); } } }, `Hiện thêm (còn ${tk.ket_qua.length - L.soHien})`) : null].filter(Boolean).flat() : null) : null;
  const o = (ic, so, ten, lop, goi, chuThich) => h("button", { class: `card stat cv-o ${lop}`, type: "button", title: chuThich, on: { click: goi } }, h("span", { class: "i3d lon", "aria-hidden": "true" }, ic), h("b", {}, so ?? "—"), h("span", {}, ten));
  const s = d.so, bang = (nhanLoc) => () => moBang(d.ky.tu, d.ky.den, nhanLoc);
  const cao = Math.max(1, ...d.xu_huong.flatMap((c) => [c.giao, c.xong]));
  const cot = d.xu_huong.map((c) => h("div", { class: "cv-cot", title: `${c.nhan}: giao ${c.giao} · hoàn thành ${c.xong}` }, h("div", { class: "cv-cot-so" }, c.giao || c.xong ? `${c.giao}/${c.xong}` : ""),
    h("div", { class: "cv-cot-doi" }, h("i", { class: "g", style: `height:${(c.giao / cao) * 100}%` }), h("i", { class: "x", style: `height:${(c.xong / cao) * 100}%` })), h("small", {}, c.nhan)));
  const nhomTon = (ten, nhom) => { const ds = d.ton_dong.filter((r) => r.nhom === nhom); return ds.length ? [h("h3", { class: "cv-nhom" }, `${ten} (${ds.length})`), ...ds.map((r) => h("div", { class: "row bam", on: { click: () => chiTiet(r.id, toi, lamMoi) } }, h("span", { class: "dot r" }),
    h("div", { class: "t" }, r.tieu_de, h("br"), h("small", {}, `${[r.chu_tri_ten, r.nhan_su_ten].filter(Boolean).join(" · ") || "Chưa giao"} · hạn ${r.han_vn} · ${r.tien_do}%`)), nhan("qua-han", `Trễ ${r.so_ngay_tre} ngày`)))] : []; };
  const bangNhom = (ten, ds) => h("div", { class: "card cach" }, h("h2", {}, ten), ds.length ? h("div", { class: "cuon-ngang" }, h("table", { class: "bang cv-bang-nho" }, h("tr", {}, ["", "Thuộc kỳ", "Xong", "Tồn đọng", "Tiến độ"].map((t) => h("th", {}, t))),
    ds.map((g) => h("tr", {}, h("td", {}, g.ten), h("td", {}, g.tong), h("td", {}, g.xong), h("td", { class: g.ton_dong ? "do-chu" : "" }, g.ton_dong), h("td", { style: "min-width:90px" }, thanh(g.tien_do_tb)))))) : h("div", { class: "rong" }, "Chưa có dữ liệu."));
  const trong = !s.thuoc_ky;
  const sn = toi.quyen.giaoViec ? await khoiSinhNhat() : null;
  return h("div", {}, nutKy, sn, khungTim, ketQua,
    h("div", { class: "stats cv-stats6" }, o("📨", s.da_giao, "Đã giao trong kỳ", "", bang(""), "Việc có ngày giao nằm trong kỳ"), o("🏁", s.hoan_thanh, "Hoàn thành trong kỳ", "g", bang("hoan-thanh-dung-han"), "Việc có ngày hoàn thành nằm trong kỳ"),
      o("🚀", s.dang_lam, "Đang thực hiện", "", bang(""), "Việc thuộc kỳ, chưa xong, chưa tồn đọng"), o("🔥", s.ton_dong, "Tồn đọng đến nay", "w", bang("ton-dong"), "Hạn ≤ cuối kỳ nhưng tới hôm nay vẫn chưa hoàn thành"),
      o("🎯", s.ty_le_dung_han == null ? "—" : `${s.ty_le_dung_han}%`, "Hoàn thành đúng hạn", "g", bang("hoan-thanh-dung-han"), "Trong số việc hoàn thành trong kỳ"), o("📈", `${s.tien_do_tb}%`, "Tiến độ trung bình", "", bang(""), "Trung bình % tiến độ các việc thuộc kỳ (việc xong = 100%)")),
    trong ? h("div", { class: "card cach rong" }, `Chưa có công việc nào thuộc ${d.ky.nhan.toLowerCase()}. Bấm “Giao nhiệm vụ mới” hoặc chọn kỳ khác.`) : null,
    h("div", { class: "cols cach" }, h("div", { class: "card" }, h("h2", {}, "Cơ cấu tiến độ"), vongTron(d.vong)),
      h("div", { class: "card" }, h("h2", {}, "Giao và hoàn thành theo thời gian"), h("div", { class: "cv-cot-luoi", style: `grid-template-columns:repeat(${d.xu_huong.length},minmax(0,1fr))` }, cot),
        h("p", { class: "nho" }, h("i", { class: "cv-kh g" }), "Giao ", h("i", { class: "cv-kh x" }), "Hoàn thành (số trên cột: giao/hoàn thành)"))),
    h("div", { class: "card cach" }, h("h2", {}, `🔥 Tồn đọng chưa xử lý (${d.ton_dong.length})`), h("p", { class: "nho" }, "Việc có hạn đến hết kỳ đang xem, mà tới hôm nay vẫn chưa hoàn thành — trễ nhiều nhất xếp trước."),
      d.ton_dong.length ? [...nhomTon("Quá hạn trong kỳ", "trong-ky"), ...nhomTon("Tồn từ kỳ trước", "ky-truoc")] : h("div", { class: "rong" }, "Không có việc tồn đọng trong kỳ này. 👍")),
    toi.quyen.xemToanDonVi ? bangNhom("Theo phòng, đơn vị", d.theo_phong) : null,
    toi.quyen.xemToanDonVi && d.theo_nhan_su.some((g) => g.id) ? bangNhom("Theo cá nhân đầu mối", d.theo_nhan_su) : null);
}
