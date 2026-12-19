// Cài đặt → Nhân sự: danh sách, thêm/sửa/ngừng, tải file mẫu, import có xem trước + hỏi ghi đè khi trùng.
import { h, get, post, thongBao, loiHien, hopThoai, quayNut, dangXuLy, dangTai } from "/ui.mjs";

const MA_DIEN_THOAI = (s) => (s ? s.replace(/^(\d{4})(\d{3})(\d+)$/, "$1 $2 $3") : "—");
const TT = { moi: ["Mới", "g"], trung: ["Trùng", "w"], loi: ["Lỗi", "r"] };
const docTepTho = (f) => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(String(r.result).split(",")[1] ?? ""); r.onerror = () => no(new Error("Không đọc được tệp.")); r.readAsDataURL(f); });

const docTep = (f) => dangXuLy(() => docTepTho(f));
export async function theNhanSu() {
  const phongs = await get("/api/phong");
  const goc = h("div", {}), st = { q: "", phong: "", tat_ca: false }, chon = new Set();

  async function ve() {
    const ds = await get(`/api/nhan-su?${new URLSearchParams({ q: st.q, phong_id: st.phong, ...(st.tat_ca ? { tat_ca: "1" } : {}) })}`);
    const q = h("input", { type: "search", placeholder: "Tìm theo tên, mã, số điện thoại, email…", value: st.q });
    const ph = h("select", {}, h("option", { value: "" }, "Tất cả phòng"), phongs.map((p) => h("option", { value: p.id, ...(String(p.id) === st.phong ? { selected: "" } : {}) }, p.ten)));
    const loc = () => { st.q = q.value.trim(); st.phong = ph.value; ve(); };
    q.addEventListener("keydown", (e) => e.key === "Enter" && loc()); ph.addEventListener("change", loc);
    goc.replaceChildren(h("div", { class: "card" }, h("h2", {}, "👥 Nhân sự"), h("p", { class: "nho" }, "Hồ sơ để giao việc và chọn cá nhân đầu mối. Nhân sự không cần tài khoản đăng nhập. Mã tự cấp theo dạng HT.NV.001."),
      h("div", { class: "ngan" }, h("button", { class: "btn", type: "button", on: { click: () => bieuMau(null, ve) } }, "+ Thêm nhân sự"), h("a", { class: "btn ph", href: "/api/nhan-su/mau?tai=1", download: "" }, "⬇ Tải file mẫu nhập nhân sự"),
        h("button", { class: "btn ngoc", type: "button", on: { click: () => importNhanSu(ve) } }, "⬆ Nhập từ file Excel/CSV")),
      h("div", { class: "cv-khoang cach" }, q, ph, h("button", { class: "btn nho", type: "button", on: { click: loc } }, "Lọc"),
        h("label", { class: "cv-chon" }, h("input", { type: "checkbox", ...(st.tat_ca ? { checked: "" } : {}), on: { change: (e) => { st.tat_ca = e.target.checked; ve(); } } }), "Hiện cả người đã ngừng")),
      ds.length ? h("div", { class: "ngan cach" }, h("span", { class: "nho" }, `${ds.length} người${chon.size ? ` · đã chọn ${chon.size}` : ""}`),
        h("button", { class: "btn nho do", type: "button", disabled: !chon.size, on: { click: () => xoaNhieu({ ids: [...chon] }, chon.size, ve) } }, `🗑 Xóa đã chọn (${chon.size})`),
        h("button", { class: "btn nho do", type: "button", on: { click: () => xoaNhieu({ tat_ca: true }, null, ve) } }, "🗑 Xóa toàn bộ danh sách")) : null,
      ds.length ? h("div", { class: "cuon-ngang cach" }, h("table", { class: "bang" }, h("tr", {}, h("th", {}, h("input", { type: "checkbox", title: "Chọn tất cả đang hiện", ...(ds.every((r) => chon.has(r.id)) ? { checked: "" } : {}), on: { change: (e) => { ds.forEach((r) => (e.target.checked ? chon.add(r.id) : chon.delete(r.id))); ve(); } } })),
          ["Mã", "Họ và tên", "Giới tính", "Ngày sinh", "Số điện thoại", "Email", "Phòng ban", ""].map((t) => h("th", {}, t))),
        ds.map((r) => h("tr", { class: r.hoat_dong ? "" : "ns-ngung" }, h("td", {}, h("input", { type: "checkbox", ...(chon.has(r.id) ? { checked: "" } : {}), on: { change: (e) => { e.target.checked ? chon.add(r.id) : chon.delete(r.id); ve(); } } })), h("td", {}, r.ma_nv), h("td", {}, r.ho_ten, r.hoat_dong ? null : h("span", { class: "nhan cao", style: "margin-left:6px" }, "Đã ngừng")), h("td", {}, r.gioi_tinh), h("td", {}, r.ngay_sinh_vn), h("td", {}, MA_DIEN_THOAI(r.so_dien_thoai)), h("td", {}, r.email || "—"), h("td", {}, r.phong),
          h("td", { class: "ns-hd" }, h("button", { class: "btn nho ph", type: "button", on: { click: () => bieuMau(r, ve) } }, "Sửa"),
            h("button", { class: "btn nho " + (r.hoat_dong ? "do" : "ngoc"), type: "button", on: { click: () => doiHoatDong(r, ve) } }, r.hoat_dong ? "Ngừng" : "Bật lại"),
            h("button", { class: "btn nho do", type: "button", on: { click: () => xoaNhieu({ ids: [r.id] }, 1, ve, r.ho_ten) } }, "Xóa")))))) : h("div", { class: "rong cach" }, "Chưa có nhân sự nào. Bấm “Thêm nhân sự” hoặc tải file mẫu rồi nhập từ file.")));
  }
  async function xoaNhieu(dieuKien, soLuong, lamMoi, ten) {
    try {
      const tong = soLuong ?? "TOÀN BỘ";
      if (!window.confirm(ten ? `Xóa hẳn nhân sự “${ten}”? Không khôi phục được (muốn giữ lịch sử, hãy dùng “Ngừng”).` : `Xóa hẳn ${tong} nhân sự${soLuong ? " đã chọn" : " trong danh sách (kể cả người đã ngừng)"}? Không khôi phục được.`)) return;
      let kq = await post("/api/nhan-su/xoa", dieuKien);
      if (kq.can_xac_nhan) {
        const d = kq.viec?.length ? `\n\nCó ${kq.so_viec} việc chưa xong đang giao cho người sắp xóa; đầu mối các việc đó sẽ để trống:\n${kq.viec.slice(0, 6).map((v) => `• #${v.id} ${v.tieu_de}`).join("\n")}` : "";
        if (!window.confirm(`Xác nhận lần cuối: xóa ${kq.so_nguoi} nhân sự.${d}`)) return;
        kq = await post("/api/nhan-su/xoa", { ...dieuKien, xac_nhan: true });
      }
      chon.clear(); thongBao(`Đã xóa ${kq.da_xoa} nhân sự.`); lamMoi();
    } catch (e) { loiHien(e); }
  }
  function bieuMau(r, lamMoi) {
    const ten = h("input", { value: r?.ho_ten ?? "", placeholder: "Họ và tên" }), gt = h("select", {}, ["Nam", "Nữ", "Khác"].map((t) => h("option", { value: t, ...(r?.gioi_tinh === t ? { selected: "" } : {}) }, t)));
    const sdt = h("input", { type: "tel", inputmode: "tel", autocomplete: "off", placeholder: "0905 123 456", value: r?.so_dien_thoai ?? "" }), em = h("input", { type: "email", autocomplete: "off", placeholder: "ten@mien.vn", value: r?.email ?? "" });
    const ns = h("input", { type: "date", value: r?.ngay_sinh ?? "" }), ph = h("select", {}, h("option", { value: "" }, "— Phòng ban —"), phongs.map((p) => h("option", { value: p.id, ...(r?.phong_id === p.id ? { selected: "" } : {}) }, p.ten)));
    const hop = hopThoai(r ? `Sửa nhân sự ${r.ma_nv}` : "Thêm nhân sự", h("div", { class: "form" }, h("label", { class: "full" }, "Họ và tên", ten), h("label", {}, "Giới tính", gt), h("label", {}, "Ngày sinh", ns), h("label", {}, "Số điện thoại", sdt), h("label", {}, "Email", em), h("label", { class: "full" }, "Phòng ban", ph),
      h("div", { class: "full" }, h("button", { class: "btn", type: "button", on: { click: async () => { try {
        const d = { ho_ten: ten.value, gioi_tinh: gt.value, ngay_sinh: ns.value, phong_id: ph.value ? +ph.value : null, so_dien_thoai: sdt.value, email: em.value };
        const kq = r ? await post(`/api/nhan-su/${r.id}/sua`, d) : await post("/api/nhan-su", d);
        hop.remove(); thongBao(r ? "Đã lưu." : `Đã thêm — mã ${kq.ma_nv}.`); lamMoi(); } catch (e) { loiHien(e); } } } }, r ? "Lưu" : "Thêm"))));
  }
  async function doiHoatDong(r, lamMoi) {
    try {
      if (!r.hoat_dong) { await post(`/api/nhan-su/${r.id}/hoat-dong`, { bat: true }); thongBao("Đã bật lại."); return lamMoi(); }
      let kq = await post(`/api/nhan-su/${r.id}/hoat-dong`, { bat: false });
      if (kq.can_xac_nhan) { const ten = kq.viec.slice(0, 6).map((v) => `• #${v.id} ${v.tieu_de}`).join("\n"); if (!window.confirm(`${r.ho_ten} đang là đầu mối của ${kq.viec.length} việc chưa xong:\n${ten}\n\nNgừng thì các việc này sẽ để trống đầu mối. Tiếp tục?`)) return; kq = await post(`/api/nhan-su/${r.id}/hoat-dong`, { bat: false, xac_nhan: true }); }
      thongBao("Đã ngừng hoạt động."); lamMoi();
    } catch (e) { loiHien(e); }
  }
  function importNhanSu(lamMoi) {
    const f = h("input", { type: "file", accept: ".xlsx,.csv", class: "ns-file" }), vung = h("div", {});
    const hop = hopThoai("Nhập nhân sự từ file", h("div", {}, h("p", { class: "nho" }, "Chọn file .xlsx hoặc .csv theo file mẫu. Hệ thống xem trước, báo dòng trùng/lỗi và hỏi trước khi ghi."), f, vung));
    hop.firstElementChild.style.maxWidth = "min(1100px, 100%)"; // bảng xem trước nhiều cột → mở rộng hộp thoại
    f.addEventListener("change", async () => {
      if (!f.files[0]) return; vung.replaceChildren(dangTai("Đang đọc tệp và kiểm tra từng dòng…"));
      try {
        const body = { ten_tep: f.files[0].name, tep_base64: await docTep(f.files[0]) };
        const kq = await post("/api/nhan-su/import/xem-truoc", body), quyet = {};
        const chonTat = (v) => kq.dong.filter((x) => x.trang_thai === "trung").forEach((x) => { quyet[x.dong] = v; vung.querySelectorAll(`select[data-dong="${x.dong}"]`).forEach((s) => (s.value = v)); });
        const ghi = kq.tom_tat.moi + kq.tom_tat.trung;
        vung.replaceChildren(h("div", { class: "cv-bc-tt" }, h("div", {}, h("b", {}, kq.tom_tat.moi), h("span", {}, "Mới")), h("div", {}, h("b", {}, kq.tom_tat.trung), h("span", {}, "Trùng — cần chọn")), h("div", {}, h("b", {}, kq.tom_tat.loi), h("span", {}, "Lỗi — sẽ bỏ qua"))),
          kq.tom_tat.trung ? h("div", { class: "ngan" }, h("span", { class: "nho" }, "Tất cả dòng trùng:"), h("button", { class: "btn nho do", type: "button", on: { click: () => chonTat("ghi-de") } }, "Ghi đè hết"), h("button", { class: "btn nho ph", type: "button", on: { click: () => chonTat("bo-qua") } }, "Bỏ qua hết")) : null,
          h("div", { class: "cuon-ngang ns-xem" }, h("table", { class: "bang cv-bang-nho" }, h("tr", {}, ["Dòng", "Mã NV", "Họ và tên", "Giới tính", "Ngày sinh", "Số điện thoại", "Email", "Phòng ban", "Trạng thái", "Chi tiết"].map((t) => h("th", {}, t))),
            kq.dong.map((x) => h("tr", { class: `ns-${x.trang_thai}` }, h("td", {}, x.dong), h("td", {}, x.ma_nv ?? "Tự cấp"), h("td", {}, x.ho_ten), h("td", {}, x.gioi_tinh ?? "—"), h("td", {}, x.ngay_sinh ? x.ngay_sinh.split("-").reverse().join("/") : "—"), h("td", {}, MA_DIEN_THOAI(x.sdt)), h("td", {}, x.email || "—"), h("td", {}, x.phong_ten),
              h("td", {}, h("span", { class: `nhan ${TT[x.trang_thai][1] === "r" ? "qua-han" : TT[x.trang_thai][1] === "w" ? "sap-han" : "hoan-thanh-dung-han"}` }, TT[x.trang_thai][0])),
              h("td", {}, x.trang_thai === "loi" ? x.ly_do : x.trang_thai === "trung" ? h("div", {}, h("div", { class: "nho" }, `Đã có ${x.cu.ma_nv}: ${x.cu.gioi_tinh} · ${x.cu.phong_ten} → mới: ${x.gioi_tinh} · ${x.phong_ten}`),
                h("select", { "data-dong": x.dong, on: { change: (e) => (quyet[x.dong] = e.target.value) } }, h("option", { value: "bo-qua" }, "Bỏ qua (giữ thông tin cũ)"), h("option", { value: "ghi-de" }, "Ghi đè bằng thông tin mới"))) : "Sẽ thêm mới")))),
          ), h("div", { class: "ngan cach" }, h("button", { class: "btn", type: "button", disabled: !ghi && !kq.tom_tat.trung, on: { click: async (e) => { await quayNut(e.currentTarget, "Đang nhập…", async () => { try {
            const r = await post("/api/nhan-su/import/xac-nhan", { ...body, quyet }); hop.remove(); thongBao(`Đã nhập: ${r.moi} mới, ${r.ghi_de} ghi đè, ${r.bo_qua} bỏ qua, ${r.loi} lỗi.${r.bo_nao && !r.bo_nao.ghi ? " (Chưa ghi được vào bộ não: " + r.bo_nao.ly_do + ")" : r.bo_nao ? " Đã cập nhật bộ não." : ""}`); lamMoi(); } catch (er) { loiHien(er); } }); } } }, "✔ Xác nhận nhập")));
      } catch (e) { vung.replaceChildren(h("div", { class: "loi" }, e.message)); }
    });
  }
  await ve();
  return goc;
}
