// Điền biểu mẫu trong cửa sổ chat: nhận biết yêu cầu “theo mẫu” và hiện kết quả kèm nút tải ngay.
import { h } from "/ui.mjs";

export const LA_MAU = /\.(docx|xlsx|pptx)$/i;
export const HOI_THEO_MAU = /(theo|vào|điền)\s+(đúng\s+)?(file\s+|tệp\s+)?(mẫu|biểu)|biểu mẫu đính kèm|mẫu đính kèm/i;
const TEN = { docx: "Word", xlsx: "Excel", pptx: "PowerPoint" };

const muc = (tieuDe, ds, mo = false) => (ds.length ? h("details", mo ? { open: true } : {}, h("summary", {}, tieuDe), h("ul", { class: "bnc-y" }, ds)) : null);

export function theMau(r) {
  const so = r.da_dien.filter((x) => x.can_soat);
  return h("div", { class: "bong b" },
    h("b", {}, `✔ Đã điền theo mẫu — kỳ ${r.ky}${r.phong ? ` · ${r.phong}` : ""}`),
    h("a", { class: "btn bnc-tai", href: r.tai_url, download: "" }, `⬇ Tải về (${TEN[r.dinh_dang]})`),
    h("small", { class: "nho" }, "Số đếm lấy từ sổ công việc theo quyền xem của anh/chị. Hãy mở tệp soát lại trước khi gửi đi."),
    so.length ? h("div", { class: "bnc-canh" }, `⚠ ${so.length} số liệu lấy từ văn bản — cần đối chiếu bản gốc.`) : null,
    r.canh_bao.map((c) => h("div", { class: "bnc-canh" }, "⚠ " + c)),
    muc(`Đã điền ${r.da_dien.length} mục`, r.da_dien.map((x) => h("li", {}, h("b", {}, x.o), ": " + x.gia_tri, h("br"), h("small", { class: "nho" }, x.nguon))), so.length > 0),
    muc(`Còn để trống ${r.de_trong.length} chỗ`, r.de_trong.map((x) => h("li", {}, x)), true),
    muc(`Số có sẵn trong mẫu, máy giữ nguyên (${r.giu_nguyen.length})`, r.giu_nguyen.map((x) => h("li", {}, x))));
}
