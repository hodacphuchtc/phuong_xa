import { h, get, post, thongBao, loiHien, dangKyTrang } from "/ui.mjs";

dangKyTrang("qt-don-vi", async () => {
  const vung = h("div", {});
  async function ve() {
    const dv = await get("/api/quan-tri/don-vi");
    const ma = h("input", { placeholder: "huong-tra" }), ten = h("input", { placeholder: "Phường Hương Trà" });
    const CHA_CAP = { "phuong-xa": "tinh-tp", "tinh-tp": "quoc-gia", "quoc-gia": null };
    const cap = h("select", {}, [["phuong-xa", "Phường / xã"], ["tinh-tp", "Tỉnh / thành phố"], ["quoc-gia", "Cả nước"]].map(([v, t]) => h("option", { value: v }, t)));
    const cha = h("select", {});
    const napCha = () => { const can = CHA_CAP[cap.value]; cha.replaceChildren(...dv.filter((d) => d.cap === can).map((d) => h("option", { value: d.ma }, d.ten))); cha.disabled = !can; };
    cap.addEventListener("change", napCha); napCha();
    vung.replaceChildren(h("h1", {}, "Khởi tạo phường/xã"), h("p", { class: "sub" }, "Quản trị chỉ CẤU HÌNH — không xem nội dung bộ não của đơn vị."),
      h("div", { class: "cols" }, h("div", { class: "card" }, h("h2", {}, "Thông tin căn bản"), h("div", { class: "form" }, h("label", {}, "Mã đơn vị", ma), h("label", {}, "Tên đơn vị", ten), h("label", {}, "Cấp", cap), h("label", {}, "Thuộc (đơn vị cha)", cha)),
        h("p", { class: "cach" }, h("button", { class: "btn", on: { click: async () => { try { const r = await post("/api/quan-tri/don-vi", { ma: ma.value, ten: ten.value, cap: cap.value, ma_cha: cha.disabled ? null : cha.value }); thongBao(`Đã tạo đơn vị ${r.ma}.`); ve(); } catch (e) { loiHien(e); } } } }, "Tạo đơn vị"))),
        h("div", { class: "card" }, h("h2", {}, "Hệ thống sẽ tự tạo"), h("ul", { class: "tu-tao" }, ["Bản ghi đơn vị trong CSDL", "Bộ não riêng (vault Obsidian) — khi chạy bản có bật tạo vault", "Quyền: mỗi lãnh đạo chỉ thấy đơn vị mình", "Liên kết chỉ-đọc tới Kho văn bản chung"].map((t) => h("li", {}, t))), h("span", { class: "chip a" }, "Quản trị không đọc nội dung bộ não"))),
      h("div", { class: "card cach" }, h("h2", {}, "Các đơn vị"), h("table", { class: "bang" }, h("tr", {}, ["Mã", "Tên", "Cấp", "Thuộc", "Phòng", "Người dùng", "Tạo ngày"].map((t) => h("th", {}, t))), dv.map((d) => h("tr", {}, h("td", {}, d.ma), h("td", {}, d.ten), h("td", {}, d.cap), h("td", {}, d.ma_cha ?? "—"), h("td", {}, d.so_phong), h("td", {}, d.so_nguoi), h("td", {}, d.tao_ngay))))));
  }
  await ve(); return vung;
});
dangKyTrang("qt-nhat-ky", async () => {
  const dv = await get("/api/quan-tri/don-vi"); const sel = h("select", {}, dv.map((d) => h("option", { value: d.ma }, d.ten))); const kq = h("div", {});
  const tai = async () => { const r = await get(`/api/quan-tri/nhat-ky?ma_don_vi=${sel.value}`); kq.replaceChildren(h("table", { class: "bang" }, h("tr", {}, ["Thời điểm", "Người", "Sự kiện", "Đối tượng"].map((t) => h("th", {}, t))), r.map((x) => h("tr", {}, h("td", {}, x.ts.replace("T", " ").slice(0, 19)), h("td", {}, x.nguoi_id ?? "—"), h("td", {}, x.loai), h("td", {}, x.doi_tuong ?? "—"))))); };
  sel.addEventListener("change", tai); await tai();
  return h("div", {}, h("h1", {}, "Nhật ký truy cập"), h("p", { class: "sub" }, "Chỉ ghi mã + loại sự kiện — không ghi nội dung câu hỏi/trả lời."), h("div", { class: "card" }, sel, kq));
});
dangKyTrang("qt-co-lap", async () => {
  const kq = h("pre", { style: "white-space:pre-wrap" });
  return h("div", {}, h("h1", {}, "Kiểm tra cô lập"), h("p", { class: "sub" }, "Chạy máy canh: link thoát vault, symlink, lẫn mã/tên đơn vị, kho CHUNG sạch."),
    h("div", { class: "card" }, h("button", { class: "btn", on: { click: async () => { kq.textContent = "Đang kiểm…"; try { const r = await post("/api/quan-tri/kiem-co-lap"); kq.textContent = r.ket_qua; kq.className = r.ok ? "tot" : "loi"; } catch (e) { loiHien(e); } } } }, "Chạy kiểm tra"), kq));
});
