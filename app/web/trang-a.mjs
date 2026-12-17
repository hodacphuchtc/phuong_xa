import { h, get, post, nhan, thongBao, loiHien, hopThoai, dangKyTrang, moc, dinhDang } from "/ui.mjs";

const thanh = (p) => h("div", { class: "thanh", title: `${p}%` }, h("i", { style: `width:${p}%` }));

// ---------------- Hôm nay ----------------
dangKyTrang("hom-nay", async (toi) => {
  const d = await get("/api/hom-nay");
  const the = (so, ten, lop = "") => h("div", { class: `card stat ${lop}` }, h("b", {}, so), h("span", {}, ten));
  const dong = (r) => h("div", { class: "row bam", style: "cursor:pointer", on: { click: () => (location.hash = `#/cong-viec?id=${r.id}`) } },
    h("span", { class: `dot ${r.nhan === "sap-han" || r.nhan === "cho-xac-nhan" ? "w" : r.canh_bao ? "r" : ""}` }),
    h("div", { class: "t" }, r.tieu_de, h("br"), h("small", {}, `${r.chu_tri_ten ?? "Chưa giao phòng"}${r.han ? ` · hạn ${r.han_vn}` : ""}`)), nhan(r.nhan, r.nhan_chu + (r.so_ngay_tre ? ` ${r.so_ngay_tre} ngày` : "")));
  return h("div", {}, h("h1", {}, "Chào buổi sáng"), h("p", { class: "sub" }, `${d.hom_nay_vn} · ${toi.don_vi}`),
    h("div", { class: "stats" }, the(d.so.can_xu_ly, "Nhiệm vụ đang thực hiện"), the(d.so.qua_han, "Quá hạn / tồn đọng", "w"), the(d.so.sap_han, "Sắp đến hạn", "w"),
      toi.quyen.xacNhanHoanThanh ? the(d.so.cho_xac_nhan, "Chờ anh/chị xác nhận hoàn thành", "g") : the(d.so.van_ban_cho_duyet, "Đề xuất chờ duyệt", "g")),
    h("div", { class: "cols" }, h("div", { class: "card" }, h("h2", {}, "Việc cần chú ý"), d.can_chu_y.length ? d.can_chu_y.map(dong) : h("div", { class: "rong" }, "Không có việc cần chú ý. 👍")),
      h("div", { class: "card" }, h("h2", {}, "Lịch hôm nay"), d.lich.length ? d.lich.map((l) => h("div", { class: "row" }, h("b", {}, l.gio ?? "—"), h("div", { class: "t" }, l.ten, h("br"), h("small", {}, l.dia_diem ?? "")))) : h("div", { class: "rong" }, "Hôm nay chưa có cuộc họp nào."))));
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
        ds.map((r) => h("tr", { class: "bam", on: { click: () => chiTiet(r.id, toi, ve) } }, h("td", {}, `#${r.id}`), h("td", {}, r.tieu_de, r.do_mat === "han-che" ? h("span", { class: "nhan cao", style: "margin-left:6px" }, "Hạn chế") : null),
          h("td", {}, r.chu_tri_ten ?? "—"), h("td", {}, r.han_vn || "Thường xuyên"), h("td", {}, thanh(r.tien_do)), h("td", {}, nhan(r.nhan, r.nhan_chu))))) : h("div", { class: "rong" }, "Không có nhiệm vụ nào trong nhóm này.")));
  }
  await ve();
  if (thamSo.get("id")) chiTiet(Number(thamSo.get("id")), toi, ve);
  return vung;
});

function bieuMauMoi(phongs, lamMoi) {
  const ten = h("input", { placeholder: "Nội dung nhiệm vụ", style: "grid-column:1/-1" });
  const ct = h("select", {}, h("option", { value: "" }, "— Phòng chủ trì —"), phongs.map((p) => h("option", { value: p.id }, p.ten)));
  const han = h("input", { type: "date" });
  const mat = h("select", {}, [["noi-bo", "Nội bộ"], ["thuong", "Thường"], ["han-che", "Hạn chế (chỉ Chủ tịch)"]].map(([v, t]) => h("option", { value: v }, t)));
  const hop = hopThoai("Giao nhiệm vụ mới", h("div", { class: "form" }, h("label", { class: "full" }, "Nội dung", ten), h("label", {}, "Chủ trì", ct), h("label", {}, "Hạn hoàn thành", han), h("label", {}, "Mức hạn chế", mat),
    h("div", { class: "full" }, h("button", { class: "btn", on: { click: async () => { try { await post("/api/nhiem-vu", { tieu_de: ten.value, chu_tri_phong_id: ct.value ? +ct.value : null, han: han.value || null, do_mat: mat.value }); hop.remove(); thongBao("Đã giao nhiệm vụ."); lamMoi(); } catch (e) { loiHien(e); } } } }, "Giao việc"))));
}

async function chiTiet(id, toi, lamMoi) {
  let r; try { r = await get(`/api/nhiem-vu/${id}`); } catch (e) { return loiHien(e); }
  const pct = h("input", { type: "number", min: 0, max: 100, value: r.tien_do, style: "width:90px" });
  const nd = h("input", { placeholder: "Ghi chú tiến độ", style: "flex:1" });
  const hanhDong = async (f, msg) => { try { await f(); lop.remove(); thongBao(msg); lamMoi(); } catch (e) { loiHien(e); } };
  const khoa = r.trang_thai === "hoan-thanh";
  const lop = hopThoai(`#${r.id} — ${r.tieu_de}`, h("div", {},
    h("div", { class: "ngan" }, nhan(r.nhan, r.nhan_chu), h("span", { class: "nho" }, `Chủ trì: ${r.chu_tri_ten ?? "—"}${r.phoi_hop_ten.length ? ` · Phối hợp: ${r.phoi_hop_ten.join(", ")}` : ""} · Hạn: ${r.han_vn || "thường xuyên"}`)),
    h("p", { class: "nho" }, `Nguồn giao: ${{ "van-ban": "văn bản chỉ đạo", "ket-luan-hop": "kết luận cuộc họp", "cap-tren": "cấp trên giao", "nhap-tay": "nhập tay" }[r.nguon_loai] ?? r.nguon_loai}${r.nguon_ref ? ` — ${r.nguon_ref}` : ""}`),
    r.doan_goc ? h("div", {}, h("b", {}, "Đoạn gốc (căn cứ):"), h("div", { class: "goc" }, r.doan_goc)) : null,
    r.bang_chung ? h("p", {}, h("b", {}, "Bằng chứng hoàn thành: "), r.bang_chung) : null,
    h("h3", { class: "cach" }, "Lịch sử cập nhật"), r.lich_su.length ? r.lich_su.map((l) => h("div", { class: "row" }, h("b", {}, `${l.pct ?? ""}%`), h("div", { class: "t" }, l.noi_dung ?? "—", h("br"), h("small", {}, l.ngay)))) : h("p", { class: "nho" }, "Chưa có cập nhật."),
    !khoa && toi.quyen.capNhatTienDo ? h("div", { class: "cach" }, h("div", { class: "ngan" }, pct, nd, h("button", { class: "btn nho", on: { click: () => hanhDong(() => post(`/api/nhiem-vu/${r.id}/tien-do`, { pct: pct.value, noi_dung: nd.value }), "Đã cập nhật tiến độ.") } }, "Cập nhật")),
      r.trang_thai !== "cho-xac-nhan" ? h("div", { class: "ngan cach" }, h("button", { class: "btn ngoc nho", on: { click: () => { const bc = window.prompt("Bằng chứng hoàn thành (biên bản, văn bản số…):", ""); if (bc !== null) hanhDong(() => post(`/api/nhiem-vu/${r.id}/bao-hoan-thanh`, { bang_chung: bc }), "Đã báo hoàn thành — chờ xác nhận."); } } }, "Báo hoàn thành")) : null) : null,
    r.trang_thai === "cho-xac-nhan" && toi.quyen.xacNhanHoanThanh ? h("div", { class: "ngan cach" }, h("button", { class: "btn ngoc", on: { click: () => hanhDong(() => post(`/api/nhiem-vu/${r.id}/xac-nhan`, { dong_y: true }), "Đã xác nhận hoàn thành.") } }, "Xác nhận hoàn thành"),
      h("button", { class: "btn do", on: { click: () => { const ly = window.prompt("Lý do trả lại:", ""); if (ly !== null) hanhDong(() => post(`/api/nhiem-vu/${r.id}/xac-nhan`, { dong_y: false, ly_do: ly }), "Đã trả lại để làm tiếp."); } } }, "Trả lại")) : null));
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
        vb.map((v) => h("tr", {}, h("td", {}, v.so_hieu ?? "—"), h("td", {}, v.trich_yeu), h("td", {}, v.ngay_vn), h("td", {}, v.do_mat === "han-che" ? "Hạn chế" : v.do_mat === "noi-bo" ? "Nội bộ" : "Thường"), h("td", {}, `${v.da_duyet} đã duyệt · ${v.cho_duyet} chờ`)))) : h("div", { class: "rong" }, "Chưa có văn bản nào.")));
  }
  await ve(); return vung;
});
function khungNap(ve) {
  const so = h("input", { placeholder: "Số hiệu (vd 45/UBND-VP)" }), ty = h("input", { placeholder: "Trích yếu" }), ngay = h("input", { type: "date" });
  const mat = h("select", {}, [["noi-bo", "Nội bộ"], ["thuong", "Thường (công khai)"], ["han-che", "Hạn chế (chỉ Chủ tịch)"], ["mat-nha-nuoc", "Mật nhà nước ⛔ (sẽ bị từ chối)"]].map(([v, t]) => h("option", { value: v }, t)));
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
