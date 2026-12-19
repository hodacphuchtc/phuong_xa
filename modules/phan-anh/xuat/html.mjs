import { esc, tenTep, GHI_CHU, dongTin } from "./chung.mjs";
import { ngayVN } from "./bao-cao.mjs";
const MAU = { cao: "#B91C1C", "trung-binh": "#B45309", thap: "#475569" };
const bang = (tieu, ds) => ds.length ? `<div class="o"><h3>${esc(tieu)}</h3><table>${ds.map((x) => `<tr><td>${esc(x.ten)}</td><td class="so">${x.so}</td></tr>`).join("")}</table></div>` : "";
// HTML tự chứa (không tải gì từ ngoài): dùng để xem toàn màn hình, in PDF, và tải về.
export function dungHtml(bc, { xemTruoc = false } = {}) {
  const th = bc.tongHop, td = bc.tin;
  const nguoi = bc.danhTinh && th.nguoiPhanAnh.length ? `<h2>Người phản ánh (thông tin công khai)</h2><table class="r"><tr><th>Tên / tài khoản</th><th>Liên hệ do chính họ đăng</th><th>Kênh</th><th class="so">Số bài</th></tr>${th.nguoiPhanAnh.map((n) => `<tr><td>${esc(n.ten)}</td><td>${esc(n.lien_he) || "—"}</td><td>${esc(n.kenh)}</td><td class="so">${n.so_bai}</td></tr>`).join("")}</table>` : "";
  return `<!DOCTYPE html><html lang="vi"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(tenTep(bc, "x").slice(0, -2))}</title>
<style>*{box-sizing:border-box}body{margin:0;font:17px/1.55 "Be Vietnam Pro",system-ui,sans-serif;color:#0F172A;background:#F8FAFC}.w{max-width:960px;margin:0 auto;padding:24px 16px 48px}
h1{font-size:26px;margin:0 0 4px;color:#1E3A8A}h2{font-size:21px;margin:28px 0 10px;color:#1E3A8A}h3{font-size:16px;margin:0 0 6px}.sub{color:#475569;margin:0 0 16px}
.luu{background:#FEF3C7;border-left:4px solid #F59E0B;padding:8px 12px;border-radius:8px;font-size:15px;margin:12px 0}.xt{background:#E0E7FF;padding:8px 12px;border-radius:8px;font-size:15px}
.luoi{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,220px),1fr));gap:12px}.o{background:#fff;border:1px solid #E2E8F0;border-radius:12px;padding:12px}
table{width:100%;border-collapse:collapse}td,th{padding:5px 8px;border-bottom:1px solid #E2E8F0;text-align:left;vertical-align:top;overflow-wrap:anywhere}.so{text-align:right;white-space:nowrap}.r{background:#fff}
.tin{background:#fff;border:1px solid #E2E8F0;border-left:6px solid #475569;border-radius:12px;padding:14px 16px;margin:12px 0;break-inside:avoid}.tin h3{font-size:18px}
.nhan{display:inline-block;padding:2px 10px;border-radius:99px;color:#fff;font-size:14px;font-weight:700}.d{margin:6px 0}.d b{color:#334155}a{color:#1E3A8A;overflow-wrap:anywhere}
h2{break-after:avoid}@media print{body{background:#fff}.xt{display:none}.w{padding:0}}</style></head><body><div class="w">
${xemTruoc ? '<p class="xt">Bản xem trước. Dùng nút Tải về để có tệp đúng định dạng (Word, Excel, PowerPoint, PDF).</p>' : ""}
<h1>Báo cáo thông tin tiêu cực cần xem xét</h1><p class="sub">${esc(bc.donVi)} · ${esc(bc.nhanKhoang)} · lập ngày ${ngayVN(bc.hom)} · ${th.tong} tin</p>
<p class="luu">${esc(GHI_CHU)}</p>
<h2>Tổng hợp</h2><div class="luoi">${bang("Theo mức độ", th.theoMucDo)}${bang("Theo kênh", th.theoKenh)}${bang("Theo chủ đề", th.theoChuDe)}${bang("Theo nguồn", th.theoNguon)}${bang("Theo ngày", th.theoNgay.map((x) => ({ ten: ngayVN(x.ten), so: x.so })))}</div>
${nguoi}
<h2>Chi tiết từng tin</h2>${td.length ? td.map((t, i) => `<div class="tin" style="border-left-color:${MAU[t.muc_do]}"><h3>${i + 1}. ${esc(t.tieu_de)}</h3><span class="nhan" style="background:${MAU[t.muc_do]}">Mức độ ${esc(t.muc_do_ten)}</span>
${dongTin(t, bc.danhTinh).filter(([k]) => k !== "Mức độ" && k !== "Liên kết nguồn").map(([k, v]) => `<p class="d"><b>${esc(k)}:</b> ${esc(v)}</p>`).join("")}
<p class="d"><b>Nguồn:</b> <a href="${esc(t.link_nguon)}" target="_blank" rel="noopener noreferrer">${esc(t.link_nguon)}</a></p></div>`).join("") : "<p>Không có tin trong khoảng này.</p>"}
</div></body></html>`;
}
