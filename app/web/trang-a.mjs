import { h, get, post, nhan, thongBao, loiHien, hopThoai, dangKyTrang, moc, dinhDang, quayNut } from "/ui.mjs";
import { oChinhSach } from "/trang-cs.mjs";

const thanh = (p) => h("div", { class: "thanh", title: `${p}%` }, h("i", { style: `width:${p}%` }));

// ---------------- Hôm nay ----------------
dangKyTrang("hom-nay", async (toi) => {
  const d = await get("/api/hom-nay");
  const the = (so, ten, lop = "") => h("div", { class: `card stat ${lop}` }, h("b", {}, so), h("span", {}, ten));
  const dong = (r) => h("div", { class: "row bam", style: "cursor:pointer", on: { click: () => (location.hash = `#/cong-viec?id=${r.id}`) } },
    h("span", { class: `dot ${r.nhan === "sap-han" || r.nhan === "cho-xac-nhan" ? "w" : r.canh_bao ? "r" : ""}` }),
    h("div", { class: "t" }, r.tieu_de, h("br"), h("small", {}, `${r.chu_tri_ten ?? "Chưa giao phòng"}${r.han ? ` · hạn ${r.han_vn}` : ""}`)), nhan(r.nhan, r.nhan_chu + (r.so_ngay_tre ? ` ${r.so_ngay_tre} ngày` : "")));
  const chinhSach = await oChinhSach();
  return h("div", {}, h("h1", {}, "Chào buổi sáng"), h("p", { class: "sub" }, `${d.hom_nay_vn} · ${toi.don_vi}`),
    h("div", { class: "stats" }, the(d.so.can_xu_ly, "Nhiệm vụ đang thực hiện"), the(d.so.qua_han, "Quá hạn / tồn đọng", "w"), the(d.so.sap_han, "Sắp đến hạn", "w"),
      toi.quyen.xacNhanHoanThanh ? the(d.so.cho_xac_nhan, "Chờ anh/chị xác nhận hoàn thành", "g") : the(d.so.van_ban_cho_duyet, "Đề xuất chờ duyệt", "g")),
    h("div", { class: "cols" }, h("div", { class: "card" }, h("h2", {}, "Việc cần chú ý"), d.can_chu_y.length ? d.can_chu_y.map(dong) : h("div", { class: "rong" }, "Không có việc cần chú ý. 👍")),
      h("div", { class: "card" }, h("h2", {}, "Lịch hôm nay"), d.lich.length ? d.lich.map((l) => h("div", { class: "row" }, h("b", {}, l.gio ?? "—"), h("div", { class: "t" }, l.ten, h("br"), h("small", {}, l.dia_diem ?? "")))) : h("div", { class: "rong" }, "Hôm nay chưa có cuộc họp nào."))), chinhSach);
});

// ---------------- Công việc ----------------
const LOC = [["", "Tất cả đang mở"], ["ton-dong", "Tồn đọng"], ["qua-han", "Quá hạn"], ["sap-han", "Sắp hạn"], ["cho-xac-nhan", "Chờ xác nhận"], ["hoan-thanh-dung-han", "Hoàn thành đúng hạn"], ["hoan-thanh-tre", "Hoàn thành trễ"]];
dangKyTrang("cong-viec", async (toi) => {
  const phongs = await get("/api/phong");
  const vung = h("div", {}); let loc = "";
  const thamSo = new URLSearchParams(location.hash.split("?")[1] ?? "");
  async function ve() {
    const q = loc ? `?nhan=${loc}` : "?dang_mo=1";
    const ds = await get(`/api/nhiem-vu${q}`);
    vung.replaceChildren(
      h("div", { class: "tabs" }, LOC.map(([k, t]) => h("button", { class: loc === k ? "on" : "", on: { click: () => { loc = k; ve(); } } }, t))),
      toi.quyen.giaoViec ? h("button", { class: "btn nho cach", on: { click: () => bieuMauMoi(phongs, ve) } }, "+ Giao nhiệm vụ mới") : null,
      h("div", { class: "card cach" }, ds.length ? h("table", { class: "bang" }, h("tr", {}, ["Mã", "Nhiệm vụ", "Chủ trì", "Hạn", "Tiến độ", "Tình trạng"].map((t) => h("th", {}, t))),
        ds.map((r) => h("tr", { class: "bam", on: { click: () => chiTiet(r.id, toi, ve) } }, h("td", {}, `#${r.id}`), h("td", {}, r.tieu_de, r.do_mat === "han-che" ? h("span", { class: "nhan cao", style: "margin-left:6px" }, "Chỉ Chủ tịch") : null),
          h("td", {}, r.chu_tri_ten ?? "—"), h("td", {}, r.han_vn || "Thường xuyên"), h("td", {}, thanh(r.tien_do)), h("td", {}, nhan(r.nhan, r.nhan_chu))))) : h("div", { class: "rong" }, "Không có nhiệm vụ nào trong nhóm này.")));
  }
  await ve();
  if (thamSo.get("id")) chiTiet(Number(thamSo.get("id")), toi, ve);
  return vung;
});

// Khung ở đáy hộp chi tiết: MỘT khung gọn, 2 nút CÙNG MỘT HÀNG — "Lưu tiến độ" | "Báo hoàn thành" (chỉ hiện nút 2 khi chưa chờ xác nhận)
function khungTienDo(r, { pct, so, nd, hanhDong }) {
  const coHT = r.trang_thai !== "cho-xac-nhan";
  const luu = h("button", { class: "btn", type: "button", on: { click: (e) => quayNut(e.currentTarget, "Đang lưu…", () => hanhDong(() => post(`/api/nhiem-vu/${r.id}/tien-do`, { pct: pct.value, noi_dung: nd.value }), "Đã cập nhật tiến độ.")) } }, "💾 Lưu tiến độ");
  const xong = coHT ? h("button", { class: "btn ngoc", type: "button", on: { click: (e) => quayNut(e.currentTarget, "Đang gửi…", () => hanhDong(() => post(`/api/nhiem-vu/${r.id}/bao-hoan-thanh`, { bang_chung: nd.value }), "Đã báo hoàn thành — chờ xác nhận.")) } }, "✅ Báo hoàn thành") : null;
  return h("div", { class: "cv-ct-nhap" },
    h("div", { class: "cv-pct-dau" }, h("span", { class: "i3d lon", "aria-hidden": "true" }, "📊"), h("div", {}, h("b", {}, "Cập nhật tiến độ"), h("div", { class: "nho" }, "Kéo thanh trượt (bước 5%) rồi ghi chú")), so),
    pct, nd,
    h("div", { class: "cv-2nut" }, luu, xong));
}

// Khung xác nhận của Chủ tịch/Phó: cùng kiểu — 2 nút một hàng "Xác nhận" | "Trả lại"; ô "Nhận xét / lý do trả lại" dùng chung (trả lại thì bắt buộc nhập)
function khungXacNhan(r, { dg, nx, hanhDong }) {
  nx.placeholder = "Nhận xét (tùy chọn) — nếu TRẢ LẠI thì ghi lý do";
  const dongY = h("button", { class: "btn ngoc", type: "button", on: { click: (e) => quayNut(e.currentTarget, "Đang xác nhận…", () => hanhDong(() => post(`/api/nhiem-vu/${r.id}/xac-nhan`, { dong_y: true, danh_gia: dg.value || undefined, nhan_xet: nx.value || undefined }), "Đã xác nhận hoàn thành.")) } }, "✅ Xác nhận");
  const traLai = h("button", { class: "btn do", type: "button", on: { click: (e) => { if (!nx.value.trim()) { nx.focus(); return thongBao("Hãy ghi lý do trả lại vào ô nhận xét."); } quayNut(e.currentTarget, "Đang trả lại…", () => hanhDong(() => post(`/api/nhiem-vu/${r.id}/xac-nhan`, { dong_y: false, ly_do: nx.value.trim() }), "Đã trả lại để làm tiếp.")); } } }, "↩️ Trả lại");
  return h("div", { class: "cv-ct-nhap" }, h("b", {}, "Xác nhận hoàn thành"), dg, nx, h("div", { class: "cv-2nut" }, dongY, traLai));
}

function bieuMauMoi(phongs, lamMoi) {
  const ten = h("input", { placeholder: "Nội dung nhiệm vụ", style: "grid-column:1/-1" });
  const ct = h("select", {}, h("option", { value: "" }, "— Phòng chủ trì —"), phongs.map((p) => h("option", { value: p.id }, p.ten)));
  const han = h("input", { type: "date" });
  const mat = h("select", {}, [["noi-bo", "Chung (cả đơn vị)"], ["han-che", "Chỉ Chủ tịch"]].map(([v, t]) => h("option", { value: v }, t)));
  const hop = hopThoai("Giao nhiệm vụ mới", h("div", { class: "form" }, h("label", { class: "full" }, "Nội dung", ten), h("label", {}, "Chủ trì", ct), h("label", {}, "Hạn hoàn thành", han), h("label", {}, "Mức hạn chế", mat),
    h("div", { class: "full" }, h("button", { class: "btn", on: { click: async () => { try { await post("/api/nhiem-vu", { tieu_de: ten.value, chu_tri_phong_id: ct.value ? +ct.value : null, han: han.value || null, do_mat: mat.value }); hop.remove(); thongBao("Đã giao nhiệm vụ."); lamMoi(); } catch (e) { loiHien(e); } } } }, "Giao việc"))));
}

export async function chiTiet(id, toi, lamMoi) {
  let r; try { r = await get(`/api/nhiem-vu/${id}`); } catch (e) { return loiHien(e); }
  const khoa = r.trang_thai === "hoan-thanh", DG = { tot: "Tốt", dat: "Đạt", "can-co-gang": "Cần cố gắng" };
  const hanhDong = async (f, msg) => { try { await f(); lop.remove(); thongBao(msg); lamMoi(); } catch (e) { loiHien(e); } };
  // Ô báo tiến độ: thanh trượt + số % lớn + ghi chú tự giãn dòng (không bị cắt, không phải cuộn ngang)
  const pct = h("input", { type: "range", min: 0, max: 100, step: 5, value: r.tien_do, class: "cv-truot", "aria-label": "Tiến độ phần trăm" });
  const so = h("output", { class: "cv-pct-so" }, `${r.tien_do}%`);
  const nd = h("textarea", { class: "cv-ghichu", rows: 2, placeholder: "Ghi chú tiến độ: đã làm gì, vướng gì… (tự xuống dòng)", maxlength: 500 });
  const giaDong = () => { nd.style.height = "auto"; nd.style.height = `${Math.min(nd.scrollHeight, 180)}px`; };
  nd.addEventListener("input", giaDong);
  pct.addEventListener("input", () => { so.textContent = `${pct.value}%`; so.dataset.doi = pct.value != r.tien_do ? "1" : ""; });
  const dg = h("select", {}, h("option", { value: "" }, "— Đánh giá (tùy chọn) —"), Object.entries(DG).map(([k, t]) => h("option", { value: k }, t)));
  const nx = h("textarea", { class: "cv-ghichu", rows: 2, placeholder: "Nhận xét (tùy chọn)", maxlength: 500 });
  const dong = (k, v) => v ? h("div", { class: "cv-ct-dong" }, h("span", {}, k), h("b", {}, v)) : null;
  const lop = hopThoai(`#${r.id} — ${r.tieu_de}`, h("div", { class: "cv-ct" },
    h("div", { class: "cv-ct-tren" },
      h("div", { class: "ngan" }, nhan(r.nhan, r.nhan_chu), r.danh_gia ? h("span", { class: "nhan cao" }, `Đánh giá: ${DG[r.danh_gia] ?? r.danh_gia}`) : null),
      h("div", { class: "cv-ct-luoi" }, dong("Đầu mối", r.nhan_su_ten ?? "Chưa chỉ định"), dong("Chủ trì", r.chu_tri_ten ?? "—"), dong("Phối hợp", r.phoi_hop_ten.join(", ")), dong("Bắt đầu", r.ngay_bat_dau ? r.ngay_bat_dau.split("-").reverse().join("/") : ""), dong("Hạn", r.han_vn || "Thường xuyên"),
        dong("Nguồn giao", `${{ "van-ban": "văn bản chỉ đạo", "ket-luan-hop": "kết luận cuộc họp", "cap-tren": "cấp trên giao", "nhap-tay": "nhập tay" }[r.nguon_loai] ?? r.nguon_loai}${r.nguon_ref ? ` — ${r.nguon_ref}` : ""}`)),
      (toi.quyen.duyetGiao || (!khoa && toi.quyen.giaoViec && moc.suaNhiemVu)) ? h("div", { class: "cv-ct-hanh" },
        !khoa && toi.quyen.giaoViec && moc.suaNhiemVu ? h("button", { class: "btn nho ph", type: "button", on: { click: () => { lop.remove(); moc.suaNhiemVu(r, lamMoi); } } }, "✏️ Sửa / giao lại") : null,
        toi.quyen.duyetGiao ? h("button", { class: "btn nho do-vien", type: "button", on: { click: () => xacNhanXoa(r, lop, lamMoi) } }, "🗑 Xóa việc này") : null) : null,
      r.doan_goc ? h("details", {}, h("summary", {}, "Đoạn gốc (căn cứ)"), h("div", { class: "goc" }, r.doan_goc)) : null,
      r.bang_chung ? h("p", {}, h("b", {}, "Bằng chứng hoàn thành: "), r.bang_chung) : null, r.nhan_xet ? h("p", {}, h("b", {}, "Nhận xét: "), r.nhan_xet) : null),
    h("h3", { class: "cv-ct-tieude" }, "Lịch sử cập nhật"),
    h("div", { class: "cv-ct-su" }, r.lich_su.length ? [...r.lich_su].reverse().map((l) => h("div", { class: "cv-ls" }, h("span", { class: "cv-ls-pct" }, `${l.pct ?? "—"}%`), h("div", { class: "t" }, h("div", { class: "cv-ls-nd" }, l.noi_dung ?? "—"), h("small", {}, l.ngay.split("-").reverse().join("/"))))) : h("p", { class: "nho" }, "Chưa có cập nhật.")),
    !khoa && toi.quyen.capNhatTienDo ? khungTienDo(r, { pct, so, nd, hanhDong }) : null,
    r.trang_thai === "cho-xac-nhan" && toi.quyen.xacNhanHoanThanh ? khungXacNhan(r, { dg, nx, hanhDong }) : null));
  setTimeout(giaDong, 0);
}

// Xóa việc: hỏi xác nhận bằng hộp riêng (không dùng confirm của trình duyệt). Xác nhận → việc biến mất khỏi mọi danh sách/lịch/Gantt/thống kê/báo cáo.
function xacNhanXoa(r, hopChiTiet, lamMoi) {
  const hop = hopThoai("Xóa việc này?", h("div", { class: "cv-xoa" },
    h("p", {}, h("b", {}, `#${r.id} — ${r.tieu_de}`)),
    h("p", {}, "Việc sẽ bị bỏ hẳn: không còn trong bảng, lịch, Gantt, tìm kiếm, nhắc việc, báo cáo và KHÔNG tính vào thống kê. Thao tác này không hoàn tác được trên giao diện."),
    h("div", { class: "ngan" }, h("button", { class: "btn do", type: "button", on: { click: (e) => quayNut(e.currentTarget, "Đang xóa…", async () => { try { await post(`/api/nhiem-vu/${r.id}/xoa`); hop.remove(); hopChiTiet.remove(); thongBao("Đã xóa việc."); lamMoi(); } catch (er) { loiHien(er); } }) } }, "🗑 Xác nhận xóa"),
      h("button", { class: "btn ph", type: "button", on: { click: () => hop.remove() } }, "Hủy"))));
}

// ---------------- Văn bản ----------------
dangKyTrang("van-ban", async (toi) => {
  const vung = h("div", {});
  async function ve() {
    const [vb, dx, phongs] = await Promise.all([get("/api/van-ban"), toi.quyen.duyetTrichXuat ? get("/api/de-xuat-nv") : [], get("/api/phong")]);
    vung.replaceChildren(
      h("h1", {}, "Văn bản chỉ đạo"), h("p", { class: "sub" }, "Nạp văn bản → hệ thống đề xuất nhiệm vụ kèm đoạn gốc → Văn phòng duyệt. Tài liệu mật nhà nước bị từ chối."),
      toi.quyen.nhapLieu ? khungNap(ve) : null,
      dx.length ? h("div", { class: "card cach" }, h("h2", {}, `Đề xuất nhiệm vụ chờ duyệt (${dx.length})`), dx.map((d) => deXuat(d, phongs, ve))) : null,
      h("div", { class: "card cach" }, h("h2", {}, "Văn bản đã nạp"), vb.length ? h("table", { class: "bang" }, h("tr", {}, ["Số hiệu", "Trích yếu", "Ngày", "Độ mật", "Đề xuất"].map((t) => h("th", {}, t))),
        vb.map((v) => h("tr", {}, h("td", {}, v.so_hieu ?? "—"), h("td", {}, v.trich_yeu), h("td", {}, v.ngay_vn), h("td", {}, v.do_mat === "han-che" ? "Chỉ Chủ tịch" : v.do_mat === "noi-bo" ? "Nội bộ" : "Thường"), h("td", {}, `${v.da_duyet} đã duyệt · ${v.cho_duyet} chờ`)))) : h("div", { class: "rong" }, "Chưa có văn bản nào.")));
  }
  await ve(); return vung;
});
function khungNap(ve) {
  const so = h("input", { placeholder: "Số hiệu (vd 45/UBND-VP)" }), ty = h("input", { placeholder: "Trích yếu" }), ngay = h("input", { type: "date" });
  const mat = h("select", {}, [["noi-bo", "Chung (cả đơn vị)"], ["han-che", "Chỉ Chủ tịch"]].map(([v, t]) => h("option", { value: v }, t)));
  const nd = h("textarea", { rows: 6, placeholder: "Dán nội dung văn bản, hoặc chọn tệp .docx/.txt bên dưới" });
  const tep = h("input", { type: "file", accept: ".docx,.txt,.md" });
  const kq = h("div", {});
  const gui = async () => {
    kq.replaceChildren();
    try {
      let body = { so_hieu: so.value, trich_yeu: ty.value, ngay: ngay.value || undefined, do_mat: mat.value, noi_dung: nd.value };
      if (tep.files[0]) { const buf = new Uint8Array(await tep.files[0].arrayBuffer()); let b = ""; for (let i = 0; i < buf.length; i += 0x8000) b += String.fromCharCode(...buf.subarray(i, i + 0x8000)); body = { ...body, noi_dung: undefined, ten_tep: tep.files[0].name, tep_base64: btoa(b) }; }
      const r = await post("/api/van-ban", body); thongBao(`Đã nạp. Hệ thống đề xuất ${r.so_de_xuat} nhiệm vụ — xem mục "chờ duyệt" bên dưới.`); ve();
    } catch (e) { kq.replaceChildren(h("div", { class: "loi" }, e.message)); }
  };
  return h("div", { class: "card" }, h("h2", {}, "Nạp văn bản mới"), h("div", { class: "form" }, h("label", {}, "Số hiệu", so), h("label", {}, "Ngày ban hành", ngay), h("label", { class: "full" }, "Trích yếu", ty), h("label", {}, "Độ mật (bắt buộc khai)", mat), h("label", {}, "Tệp (tuỳ chọn)", tep), h("label", { class: "full" }, "Nội dung", nd)),
    h("p", { class: "cach" }, h("button", { class: "btn", on: { click: gui } }, "Nạp và trích xuất nhiệm vụ")), kq);
}
function deXuat(d, phongs, ve) {
  const ct = h("select", {}, h("option", { value: "" }, "— chưa xác định —"), phongs.map((p) => h("option", { value: p.id, selected: p.id === d.chu_tri_phong_id }, p.ten)));
  const han = h("input", { type: "date", value: d.han ?? "" });
  const lam = async (f, m) => { try { await f(); thongBao(m); ve(); } catch (e) { loiHien(e); } };
  return h("div", { class: "card", style: "margin-bottom:12px" }, h("div", { class: "ngan" }, nhan(d.do_tin_cay === "cao" ? "dat" : "sap-han", `Tin cậy ${d.do_tin_cay === "cao" ? "cao" : "trung bình"}`), h("span", { class: "nho" }, `${d.so_hieu ?? ""} ${d.trich_yeu}`)),
    h("p", {}, h("b", {}, d.tieu_de)), h("div", { class: "goc" }, d.doan_goc),
    h("div", { class: "ngan" }, h("label", { class: "nho" }, "Chủ trì ", ct), h("label", { class: "nho" }, "Hạn ", han), d.phoi_hop_ten.length ? h("span", { class: "nho" }, `Phối hợp: ${d.phoi_hop_ten.join(", ")}`) : null,
      h("button", { class: "btn ngoc nho", on: { click: () => lam(() => post(`/api/de-xuat-nv/${d.id}/duyet`, { chu_tri_phong_id: ct.value ? +ct.value : null, han: han.value || null }), "Đã duyệt → vào sổ nhiệm vụ.") } }, "Duyệt"),
      h("button", { class: "btn ph nho", on: { click: () => lam(() => post(`/api/de-xuat-nv/${d.id}/bo`), "Đã bỏ qua đề xuất.") } }, "Bỏ qua")));
}
