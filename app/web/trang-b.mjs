import { h, get, post, nhan, thongBao, loiHien, hopThoai, dangKyTrang, moc, dinhDang, traLoi, NHAN_MUC } from "/ui.mjs";

// ---------------- Trợ lý (toàn trang) ----------------
dangKyTrang("tro-ly", async () => {
  const log = h("div", { class: "chat", style: "min-height:240px;max-height:52vh" });
  const o = h("input", { placeholder: "Ví dụ: Nhiệm vụ nào đang tồn đọng? · Chỉ tiêu giải ngân dự báo thế nào? · Phòng nào cần chú ý?", style: "flex:1;border:1px solid var(--vien);border-radius:99px;padding:11px 16px", on: { keydown: (e) => e.key === "Enter" && gui() } });
  async function gui(c = o.value.trim()) {
    if (!c) return; o.value = ""; log.append(h("div", { class: "bong u" }, c));
    try { log.append(traLoi(await post("/api/hoi", { cau: c }))); } catch (e) { log.append(h("div", { class: "loi" }, e.message)); }
    log.scrollTop = log.scrollHeight;
  }
  const dx = await get("/api/phan-tich/de-xuat").catch(() => []);
  const goi = ["Nhiệm vụ nào đang tồn đọng?", "Nhiệm vụ sắp đến hạn", "Chỉ tiêu nào có nguy cơ không đạt?", "Phòng nào cần chú ý nhất?", "Có sai lệch số liệu báo cáo nào không?", "Những việc cần Chủ tịch quyết định"];
  const cauCho = sessionStorage.getItem("cau-hoi"); if (cauCho) { sessionStorage.removeItem("cau-hoi"); setTimeout(() => gui(cauCho), 50); }
  return h("div", {}, h("h1", {}, "Trợ lý"), h("p", { class: "sub" }, "Trả lời từ dữ liệu của đơn vị — luôn kèm nguồn; không có căn cứ thì nói rõ, không đoán."),
    h("div", { class: "card" }, log, h("div", { class: "ngan cach" }, goi.map((g) => h("button", { class: "btn ph nho", on: { click: () => gui(g) } }, g))), h("div", { class: "nhap" }, o, h("button", { class: "btn", on: { click: () => gui() } }, "Gửi"))),
    h("div", { class: "card cach" }, h("h2", {}, "Đề xuất cần Chủ tịch xem xét, quyết định"), h("p", { class: "nho" }, "Gợi ý của hệ thống — Chủ tịch quyết định."),
      dx.length ? dx.map((d) => h("div", { class: "row" }, h("div", { class: "t" }, h("b", {}, d.tieu_de), h("br"), h("small", {}, d.can_cu), h("br"), h("small", {}, `Lựa chọn: ${d.lua_chon.join(" · ")}`)))) : h("div", { class: "rong" }, "Hiện chưa có vấn đề nào cần quyết định.")));
});

// ---------------- Lịch công tác / Họp ----------------
dangKyTrang("lich", async (toi) => {
  const vung = h("div", {});
  async function ve() {
    const ds = await get("/api/cuoc-hop");
    const ten = h("input", { placeholder: "Tên cuộc họp" }), ngay = h("input", { type: "date" }), gio = h("input", { type: "time" });
    vung.replaceChildren(h("h1", {}, "Lịch công tác & họp giao ban"),
      toi.quyen.nhapLieu ? h("div", { class: "card" }, h("div", { class: "ngan" }, ten, ngay, gio, h("button", { class: "btn nho", on: { click: async () => { try { await post("/api/cuoc-hop", { ten: ten.value, ngay: ngay.value, gio: gio.value }); ve(); } catch (e) { loiHien(e); } } } }, "Thêm cuộc họp"))) : null,
      h("div", { class: "card cach" }, ds.length ? h("table", { class: "bang" }, h("tr", {}, ["Ngày", "Giờ", "Cuộc họp", ""].map((t) => h("th", {}, t))), ds.map((c) => h("tr", {}, h("td", {}, c.ngay_vn), h("td", {}, c.gio ?? "—"), h("td", {}, c.ten), h("td", {}, h("button", { class: "btn ph nho", on: { click: () => chiTietHop(c, toi, ve) } }, "Tờ trình & kết luận"))))) : h("div", { class: "rong" }, "Chưa có cuộc họp.")));
  }
  await ve(); return vung;
});
async function chiTietHop(c, toi, ve) {
  const [tt, kl] = await Promise.all([get(`/api/cuoc-hop/${c.id}/to-trinh`), get(`/api/cuoc-hop/${c.id}/ket-luan`)]);
  const bb = h("textarea", { rows: 5, placeholder: "Dán biên bản/ý kết luận. Ví dụ: Giao Công an phường chủ trì, phối hợp Văn phòng… hoàn thành trước ngày dd/mm/yyyy." });
  const kq = h("div", {});
  const ds = (t, rows, f) => h("div", {}, h("h3", {}, t), rows.length ? rows.map(f) : h("p", { class: "nho" }, "Không có."));
  const lop = hopThoai(`${c.ten} — ${c.ngay_vn}`, h("div", {},
    h("p", { class: "nho" }, tt.nguon),
    ds("Nhiệm vụ cần báo cáo tại cuộc họp", tt.nhiem_vu_can_bao_cao, (r) => h("div", { class: "row" }, h("div", { class: "t" }, `#${r.id} ${r.tieu_de}`, h("br"), h("small", {}, `${r.chu_tri ?? "—"} · hạn ${r.han}`)), nhan(r.nhan === "Quá hạn" ? "qua-han" : "sap-han", r.nhan))),
    ds("Theo dõi kết luận các cuộc họp trước", tt.theo_doi_ket_luan_truoc, (r) => h("div", { class: "row" }, h("div", { class: "t" }, `#${r.id} ${r.tieu_de}`), h("span", { class: "nho" }, `${r.nhan} · ${r.tien_do}%`))),
    ds("Chỉ tiêu cần lưu ý", tt.chi_tieu_can_luu_y, (r) => h("div", { class: "row" }, h("div", { class: "t" }, r.ten, h("br"), h("small", {}, `${Math.round(r.ty_le * 100)}% so với kỳ vọng · ${r.phong ?? ""} · ${r.nguon ?? ""}`)), nhan(r.loai, NHAN_MUC[r.loai]))),
    ds("Số liệu cần làm rõ", tt.so_lieu_can_lam_ro, (r) => h("div", { class: "row" }, h("div", { class: "t" }, r.nhan, h("br"), h("small", {}, r.mo_ta)))),
    toi.quyen.nhapLieu ? h("div", {}, h("h3", { class: "cach" }, "Ghi biên bản → dự thảo kết luận"), bb, h("p", {}, h("button", { class: "btn nho", on: { click: async () => { try { const r = await post(`/api/cuoc-hop/${c.id}/bien-ban`, { text: bb.value }); kq.replaceChildren(h("div", { class: "tot" }, `${r.nhan}. Có ${r.so_ket_luan} ý giao việc.`), h("pre", { style: "white-space:pre-wrap;font-family:inherit" }, r.du_thao_ket_luan || "(không nhận ra ý giao việc nào — cần câu dạng 'Giao … chủ trì … trước ngày …')")); lop.remove(); chiTietHop(c, toi, ve); } catch (e) { loiHien(e); } } } }, "Dựng dự thảo kết luận")), kq) : null,
    kl.length ? h("div", {}, h("h3", {}, "Kết luận chờ duyệt / đã duyệt"), kl.map((k) => h("div", { class: "row" }, h("div", { class: "t" }, k.tieu_de, h("br"), h("small", {}, `${k.chu_tri_ten ?? "chưa rõ chủ trì"}${k.han ? ` · hạn ${k.han_vn}` : ""}`)),
      k.trang_thai === "cho-duyet" && toi.quyen.duyetTrichXuat ? h("button", { class: "btn ngoc nho", on: { click: async () => { try { await post(`/api/ket-luan/${k.id}/duyet`, {}); thongBao("Đã duyệt → thành nhiệm vụ."); lop.remove(); chiTietHop(c, toi, ve); } catch (e) { loiHien(e); } } } }, "Duyệt thành nhiệm vụ") : nhan(k.trang_thai === "da-duyet" ? "dat" : "sap-han", k.trang_thai === "da-duyet" ? "Đã duyệt" : "Chờ duyệt")))) : null));
}

// ---------------- Chỉ tiêu ----------------
function spark(chuoi, ct) {
  if (chuoi.length < 2) return h("span", { class: "nho" }, "—");
  const w = 220, hh = 50, v = chuoi.map((c) => c.gia_tri), mx = Math.max(...v), mn = Math.min(...v), kc = mx - mn || 1;
  const pts = v.map((y, i) => `${(i / (v.length - 1)) * w},${hh - 4 - ((y - mn) / kc) * (hh - 8)}`).join(" ");
  const s = document.createElementNS("http://www.w3.org/2000/svg", "svg"); s.setAttribute("viewBox", `0 0 ${w} ${hh}`); s.setAttribute("class", "spark");
  const p = document.createElementNS("http://www.w3.org/2000/svg", "polyline"); p.setAttribute("points", pts); p.setAttribute("fill", "none"); p.setAttribute("stroke", "#1E3A8A"); p.setAttribute("stroke-width", "2.5"); s.append(p); return s;
}
const XH = { tang: "↗ tăng", giam: "↘ giảm", "on-dinh": "→ ổn định", "chua-du-du-lieu": "chưa đủ dữ liệu" };
dangKyTrang("chi-tieu", async (toi) => {
  const ds = await get("/api/chi-tieu"); const nhom = {}; for (const c of ds) (nhom[c.linh_vuc] ??= []).push(c);
  return h("div", {}, h("h1", {}, "Chỉ tiêu kinh tế – xã hội"), h("p", { class: "sub" }, "Số liệu do hệ thống TÍNH (không phải AI); mỗi chỉ tiêu có nguồn. Dự báo chỉ mang tính tham khảo."),
    Object.entries(nhom).map(([lv, cs]) => h("div", { class: "card", style: "margin-bottom:14px" }, h("h2", {}, lv), h("table", { class: "bang" }, h("tr", {}, ["Chỉ tiêu", "Thực hiện / Kỳ vọng", "Mức", "Xu hướng", "Dự báo cuối năm", "Nguồn"].map((t) => h("th", {}, t))),
      cs.map((c) => { const d = c.danh_gia; return h("tr", { class: "bam", on: { click: () => hopThoai(c.ten, h("div", {}, spark(c.chuoi, c), h("p", { class: "nho" }, `Kế hoạch năm: ${dinhDang(c.ke_hoach_nam)} ${c.don_vi_tinh ?? ""} · ${c.chieu === "giam-tot" ? "càng thấp càng tốt" : "càng cao càng tốt"} · ${c.du_bao.co_du_bao ? c.du_bao.giai_thich : ""}`), h("table", { class: "bang" }, h("tr", {}, h("th", {}, "Kỳ"), h("th", {}, "Giá trị"), h("th", {}, "Nguồn")), c.chuoi.map((x) => h("tr", {}, h("td", {}, x.ky), h("td", {}, dinhDang(x.gia_tri)), h("td", { class: "nho" }, x.nguon))))))} },
        h("td", {}, c.ten, h("br"), h("small", { class: "nho" }, c.don_vi_tinh ?? "")), h("td", {}, d.co_so_lieu ? `${dinhDang(d.thuc_hien)} / ${dinhDang(d.ky_vong)} (${Math.round(d.ty_le_so_voi_ky_vong * 100)}%)` : "Chưa có số liệu"),
        h("td", {}, d.co_so_lieu ? nhan(d.muc, NHAN_MUC[d.muc]) : "—"), h("td", {}, XH[c.xu_huong.nhan]),
        h("td", {}, c.du_bao.co_du_bao ? h("span", {}, dinhDang(c.du_bao.du_bao_cuoi_nam), " ", nhan(c.du_bao.kha_nang_dat === "co-the-dat" ? "dat" : "cham", c.du_bao.kha_nang_dat === "co-the-dat" ? "có thể đạt" : "khó đạt")) : "—"), h("td", { class: "nho" }, c.nguon_moi_nhat ?? "—")); })))));
});

// ---------------- Báo cáo ----------------
dangKyTrang("bao-cao", async (toi) => {
  const vung = h("div", {}); let tab = "doi-chieu";
  const TABS = [["doi-chieu", "Đối chiếu số liệu"], ["phong", "Đánh giá phòng"], ["nap", "Nạp báo cáo phòng"], ["xuat", "Báo cáo điều hành"]];
  async function ve() {
    let nd;
    if (tab === "doi-chieu") {
      const dc = await get("/api/bao-cao/doi-chieu");
      nd = h("div", { class: "card" }, h("h2", {}, `Đối chiếu kỳ báo cáo gần nhất — ${dc.length} điểm cần làm rõ`), dc.length ? dc.map((c) => h("div", { class: "row" }, nhan(c.muc, c.nhan), h("div", { class: "t" }, c.mo_ta, h("br"), h("small", {}, (c.nguon ?? []).map((x) => x.nguon ?? x.bao_cao ?? "").filter(Boolean).map((s, i, a) => `${s}${a[i + 1] ? " · " : ""}`).join("")))) ) : h("div", { class: "rong" }, "Không phát hiện sai lệch."));
    } else if (tab === "phong") {
      const p = await get("/api/bao-cao/danh-gia-phong");
      nd = h("div", { class: "card" }, h("h2", {}, "Đánh giá các phòng, đơn vị"), h("p", { class: "nho" }, p[0]?.cong_thuc ?? ""), h("table", { class: "bang" }, h("tr", {}, ["Phòng", "Nhiệm vụ", "Đúng hạn", "Quá hạn", "Tồn đọng", "BC trễ/chưa nộp", "Điểm cần chú ý"].map((t) => h("th", {}, t))),
        p.map((x) => h("tr", {}, h("td", {}, x.ten), h("td", {}, x.tong), h("td", {}, x.dung_han_pct == null ? "—" : `${x.dung_han_pct}%`), h("td", {}, x.qua_han), h("td", {}, x.ton_dong), h("td", {}, `${x.bao_cao_tre}/${x.bao_cao_chua_nop}`), h("td", {}, h("b", {}, x.diem_can_chu_y))))));
    } else if (tab === "nap") {
      const phongs = await get("/api/phong"), dsBc = await get("/api/bao-cao/danh-sach");
      const ph = h("select", {}, phongs.map((p) => h("option", { value: p.id }, p.ten))), ky = h("input", { type: "month", value: moc.nguoi().hom_nay.slice(0, 7) }), tep = h("input", { type: "file", accept: ".xlsx,.csv" }), kq = h("div", {});
      nd = h("div", {}, h("div", { class: "card" }, h("h2", {}, "Nạp báo cáo của một phòng"), h("p", { class: "nho" }, "Tệp .xlsx hoặc .csv: cột đầu là MÃ chỉ tiêu (vd KT01), cột cuối là GIÁ TRỊ. Mỗi số được lưu kèm tên tệp + ô để truy xuất."),
        h("div", { class: "form" }, h("label", {}, "Phòng", ph), h("label", {}, "Kỳ báo cáo", ky), h("label", { class: "full" }, "Tệp", tep)), h("p", { class: "cach" }, h("button", { class: "btn", on: { click: async () => {
          try { const f = tep.files[0]; if (!f) throw new Error("Chọn tệp báo cáo."); const buf = new Uint8Array(await f.arrayBuffer()); let b = ""; for (let i = 0; i < buf.length; i += 0x8000) b += String.fromCharCode(...buf.subarray(i, i + 0x8000));
            const r = await post("/api/bao-cao/nap", { phong_id: +ph.value, ky: ky.value, ten_tep: f.name, tep_base64: btoa(b) }); kq.replaceChildren(h("div", { class: "tot" }, `Đã đọc ${r.so_dong_doc} số liệu.`), r.canh_bao.map((w) => h("div", { class: "loi" }, w))); } catch (e) { kq.replaceChildren(h("div", { class: "loi" }, e.message)); } } } }, "Nạp báo cáo")), kq),
        h("div", { class: "card cach" }, h("h2", {}, "Báo cáo đã nạp"), dsBc.length ? h("table", { class: "bang" }, h("tr", {}, ["Phòng", "Kỳ", "Hạn nộp", "Ngày nộp", "Tệp"].map((t) => h("th", {}, t))), dsBc.map((b) => h("tr", {}, h("td", {}, b.phong), h("td", {}, b.ky), h("td", {}, b.han_nop), h("td", {}, b.ngay_nop > b.han_nop ? nhan("qua-han", `${b.ngay_nop} (trễ)`) : b.ngay_nop), h("td", { class: "nho" }, b.ten_tep)))) : h("div", { class: "rong" }, "Chưa có.")));
    } else {
      const loai = h("select", {}, [["ngay", "Ngày"], ["tuan", "Tuần"], ["thang", "Tháng"], ["quy", "Quý"], ["6-thang", "6 tháng"], ["9-thang", "9 tháng"], ["nam", "Năm"]].map(([v, t]) => h("option", { value: v, selected: v === "tuan" }, t)));
      nd = h("div", { class: "card" }, h("h2", {}, "Xuất báo cáo điều hành"), h("p", { class: "nho" }, "Hệ thống dựng từ dữ liệu có nguồn: nhiệm vụ, chỉ tiêu, đối chiếu, đánh giá phòng, đề xuất quyết định. Mở/in ra PDF hoặc tải .doc (mở bằng Word)."),
        h("div", { class: "ngan" }, h("label", {}, "Kỳ báo cáo ", loai), h("a", { class: "btn", target: "_blank", rel: "noopener", href: "#", on: { click: (e) => { e.currentTarget.href = `/api/bao-cao/xuat?loai=${loai.value}`; } } }, "Xem báo cáo"), h("a", { class: "btn ph", href: "#", on: { click: (e) => { e.currentTarget.href = `/api/bao-cao/xuat?loai=${loai.value}&tai=1`; } } }, "Tải .doc")));
    }
    vung.replaceChildren(h("h1", {}, "Báo cáo & đối chiếu"), h("div", { class: "tabs" }, TABS.filter(([k]) => k !== "nap" || toi.quyen.nhapLieu).map(([k, t]) => h("button", { class: tab === k ? "on" : "", on: { click: () => { tab = k; ve(); } } }, t))), nd);
  }
  await ve(); return vung;
});

// ---------------- Bộ não (tra cứu) ----------------
dangKyTrang("bo-nao", async (toi) => {
  const q = h("input", { placeholder: "Tra cứu văn bản, bộ não đơn vị và kho văn bản chung…", style: "flex:1;border:1px solid var(--vien);border-radius:99px;padding:11px 16px" }), kq = h("div", {});
  const tim = async () => { try { const r = await get(`/api/tra-cuu?q=${encodeURIComponent(q.value)}`); kq.replaceChildren(r.length ? r.map((k) => h("div", { class: "card", style: "margin-top:10px" }, h("span", { class: "nguon" }, `Nguồn: ${k.nguon}`), h("p", {}, `…${k.trich}…`))) : h("div", { class: "rong" }, "Không tìm thấy căn cứ. Hãy nạp thêm văn bản hoặc đổi từ khóa.")); } catch (e) { kq.replaceChildren(h("div", { class: "loi" }, e.message)); } };
  q.addEventListener("keydown", (e) => e.key === "Enter" && tim());
  return h("div", {}, h("h1", {}, `Bộ não — ${toi.don_vi}`), h("p", { class: "sub" }, "Chỉ tra cứu trong bộ não của đơn vị mình và kho văn bản chung (chỉ đọc). Không đọc được bộ não đơn vị khác."), h("div", { class: "nhap" }, q, h("button", { class: "btn", on: { click: tim } }, "Tìm")), kq);
});

// ---------------- Cài đặt (demo) ----------------
dangKyTrang("cai-dat", async (toi) => {
  const ngay = h("input", { type: "date", value: toi.hom_nay });
  const log = h("div", { class: "chat", style: "max-height:260px" }, h("div", { class: "bong b" }, "Mô phỏng bot Telegram của CHÍNH tài khoản này. Gõ /start để xem lệnh."));
  const o = h("input", { placeholder: "/viec · /capnhat 4 60 đã họp · /xong 4 · /hoi quá hạn", style: "flex:1;border:1px solid var(--vien);border-radius:99px;padding:11px 16px", on: { keydown: (e) => e.key === "Enter" && gui() } });
  async function gui() { const t = o.value.trim(); if (!t) return; o.value = ""; log.append(h("div", { class: "bong u" }, t)); try { const r = await post("/api/bot-mo-phong", { text: t }); log.append(h("div", { class: "bong b" }, r.tra_loi ?? "(bot im lặng — tài khoản chưa gắn Telegram)")); } catch (e) { log.append(h("div", { class: "loi" }, e.message)); } log.scrollTop = log.scrollHeight; }
  const nhac = h("div", {});
  return h("div", {}, h("h1", {}, "Cài đặt & thử nghiệm"),
    h("div", { class: "card" }, h("h2", {}, "Ngày hệ thống (chỉ để thử trên máy này)"), h("p", { class: "nho" }, "Đổi ngày để xem cảnh báo sắp hạn/quá hạn/tồn đọng thay đổi. Bỏ trống = dùng ngày thật."),
      toi.quyen.xemToanDonVi ? h("div", { class: "ngan" }, ngay, h("button", { class: "btn nho", on: { click: async () => { try { await post("/api/ngay-he-thong", { ngay: ngay.value }); await moc.lamMoi(); thongBao("Đã đổi ngày hệ thống."); } catch (e) { loiHien(e); } } } }, "Áp dụng"), h("button", { class: "btn ph nho", on: { click: async () => { await post("/api/ngay-he-thong", { ngay: "" }); await moc.lamMoi(); } } }, "Dùng ngày thật")) : h("p", { class: "nho" }, "Chỉ lãnh đạo/Văn phòng đổi được.")),
    h("div", { class: "card cach" }, h("h2", {}, "Bot Telegram (mô phỏng)"), log, h("div", { class: "nhap cach" }, o, h("button", { class: "btn", on: { click: gui } }, "Gửi"))),
    h("div", { class: "card cach" }, h("h2", {}, "Nhắc việc của tôi (tin bot sẽ gửi)"), h("button", { class: "btn ph nho", on: { click: async () => { const r = await post("/api/bot-nhac"); nhac.replaceChildren(r.length ? r.map((x) => h("div", { class: "goc" }, x.noi_dung)) : h("p", { class: "nho" }, "Không có gì cần nhắc.")); } } }, "Xem tin nhắc việc"), nhac),
    h("div", { class: "card cach" }, h("h2", {}, "Tài khoản"), h("p", {}, `${toi.ten} — ${toi.nhan_vai_tro}${toi.phong ? ` · ${toi.phong}` : ""} · ${toi.don_vi}`)));
});
