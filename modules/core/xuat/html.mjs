import { esc } from "./chung.mjs";
// Mẫu trình bày CHUẨN (phong cách UI hiện tại: chàm #1E3A8A · ngọc #0E9F8E · hổ phách #F59E0B). Dùng cho báo cáo kỳ và kết quả tìm kiếm/thống kê.
// Mô hình m: { tieu_de, don_vi, phu_de, ngay_lap, mau?, ngang?, bo_loc?:[[nhãn,giá trị]], tom_tat:[[nhãn,số]], bieu_do?:{tieu_de,cot:[{nhan,giao,xong}]}, muc:[{tieu_de,ghi_chu,cot,hang,rong?,so}] }
const PILL = [[/trễ|quá hạn|tồn đọng/i, "r"], [/sắp|chờ/i, "w"], [/hoàn thành|xong|đúng hạn/i, "g"]];
const o = (c, khongNhan) => {
  const t = String(c ?? ""), m = /^(\d{1,3})%$/.exec(t);
  if (m) return `<td class="pct"><b>${m[1]}%</b><span class="th"><i style="width:${Math.min(100, +m[1])}%"></i></span></td>`;
  const p = !khongNhan && PILL.find(([re]) => re.test(t) && t.length < 40);
  return p ? `<td><span class="pill ${p[1]}">${esc(t)}</span></td>` : `<td>${esc(t)}</td>`;
};
function bieuDo(b) {
  if (!b?.cot?.length) return "";
  const cao = Math.max(1, ...b.cot.flatMap((c) => [c.giao, c.xong]));
  return `<section class="the"><h2>${esc(b.tieu_de)}</h2><div class="bd">${b.cot.map((c) => `<div class="bd-c"><div class="bd-so">${c.giao}/${c.xong}</div><div class="bd-t"><i class="g" style="height:${(c.giao / cao) * 100}%"></i><i class="x" style="height:${(c.xong / cao) * 100}%"></i></div><small>${esc(c.nhan)}</small></div>`).join("")}</div><p class="gc"><i class="kh g"></i>Giao <i class="kh x"></i>Hoàn thành (số trên cột: giao/hoàn thành)</p></section>`;
}
export function htmlBaoCao(m) {
  const bang = (s) => (s.hang.length ? `<div class="cuon"><table><colgroup>${(s.rong ?? []).map((f) => `<col style="width:${(f * 100).toFixed(1)}%">`).join("")}</colgroup><tr>${s.cot.map((c) => `<th>${esc(c)}</th>`).join("")}</tr>${s.hang.map((r) => `<tr>${r.map((c) => o(c, m.khong_nhan)).join("")}</tr>`).join("")}</table></div>` : "<p class='trong'>Không có dữ liệu trong mục này.</p>");
  return `<!DOCTYPE html><html lang="vi"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(m.tieu_de)}</title>
<style>*{box-sizing:border-box}:root{--c:#1E3A8A;--n:#0E9F8E;--h:#F59E0B;--v:#D9E0EC;--p:#475569}
body{margin:0;font-family:"Be Vietnam Pro","Helvetica Neue",Arial,sans-serif;font-size:15px;color:#1b2430;background:#F6F8FB;line-height:1.5}
.trang{max-width:${m.ngang ? 1180 : 980}px;margin:0 auto;padding:0 0 28px}
.dau{background:linear-gradient(135deg,#1E3A8A,#2d4fb8 60%,#0E9F8E);color:#fff;padding:22px 26px;border-radius:0 0 22px 22px}
.dau .thuong{font-size:12px;letter-spacing:.14em;font-weight:700;color:#bfe9e3;display:flex;gap:10px;align-items:center;justify-content:space-between;flex-wrap:wrap}
.dau h1{margin:10px 0 2px;font-size:25px;line-height:1.25}.dau .dv{font-weight:600;opacity:.95}.dau .pd{opacity:.85;font-size:14px;margin-top:4px}
.mau{background:var(--h);color:#3b2a00;border-radius:99px;padding:2px 12px;font-size:12px;font-weight:800;letter-spacing:.04em}
main{padding:0 18px}
.the{background:#fff;border:1px solid var(--v);border-radius:16px;padding:16px 18px;margin-top:16px}
h2{font-size:17px;margin:0 0 8px;color:var(--c)}.gc{color:var(--p);font-size:13.5px;margin:0 0 10px}
.loc{display:flex;flex-wrap:wrap;gap:8px}.loc div{background:#EEF2FF;border:1px solid #d5ddf5;border-radius:12px;padding:6px 12px;font-size:13.5px}.loc span{color:var(--p);margin-right:6px}.loc b{color:var(--c)}
.tt{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:12px;margin-top:16px}.tt div{background:#fff;border:1px solid var(--v);border-left:5px solid var(--n);border-radius:14px;padding:12px 14px}.tt div:nth-child(3n+2){border-left-color:var(--c)}.tt div:nth-child(3n){border-left-color:var(--h)}
.tt b{display:block;font-size:30px;line-height:1.1;color:var(--c)}.tt span{color:var(--p);font-size:13.5px}
.bd{display:flex;gap:10px;align-items:flex-end;height:170px;overflow-x:auto;padding-top:6px}.bd-c{flex:1 0 46px;height:100%;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;min-width:0}
.bd-t{display:flex;align-items:flex-end;gap:3px;width:100%;flex:1;justify-content:center}.bd-t i{display:block;width:34%;max-width:22px;min-height:3px;border-radius:6px 6px 2px 2px}
i.g{background:var(--c)}i.x{background:var(--n)}.bd-so{font-weight:700;color:var(--c);font-size:12.5px}.bd small{color:var(--p);margin-top:4px}.kh{display:inline-block;width:11px;height:11px;border-radius:3px;margin:0 5px 0 12px;vertical-align:-1px}.kh:first-child{margin-left:0}
.cuon{overflow-x:auto}table{border-collapse:separate;border-spacing:0;width:100%;font-size:14px}
th{background:#E8EEFC;color:var(--c);text-align:left;padding:9px 10px;border-bottom:2px solid #c9d5f3;position:sticky;top:0;white-space:nowrap}
td{padding:9px 10px;border-bottom:1px solid #e6ebf5;vertical-align:top;overflow-wrap:break-word;word-break:normal}tr:nth-child(even) td{background:#fafbff}
td:first-child{color:var(--p);font-weight:600;text-align:center;width:1%;white-space:nowrap}
.pill{display:inline-block;border-radius:99px;padding:2px 10px;font-size:12.5px;font-weight:700;background:#E8EEFC;color:var(--c);white-space:nowrap}.pill.r{background:#fde4e4;color:#B91C1C}.pill.w{background:#fdf0d5;color:#B45309}.pill.g{background:#E1F5F2;color:#0b6f63}
.pct{min-width:92px;white-space:nowrap}.pct b{color:var(--c);display:block}.th{display:block;height:6px;border-radius:9px;background:#e6ebf5;overflow:hidden}.th i{display:block;height:100%;background:var(--n)}
.trong{color:var(--p);font-style:italic}.ft{text-align:center;color:#778;font-size:12.5px;margin-top:22px}
@page{size:A4 ${m.ngang ? "landscape" : "portrait"};margin:10mm}@media print{body{background:#fff;font-size:11.5px}.the{break-inside:auto;border-radius:8px}.dau{border-radius:10px;-webkit-print-color-adjust:exact;print-color-adjust:exact}tr{break-inside:avoid}h2{break-after:avoid}th{position:static}*{-webkit-print-color-adjust:exact;print-color-adjust:exact}table{font-size:11px}.bd{overflow:visible}}</style></head><body><div class="trang">
<header class="dau"><div class="thuong"><span>TRỢ LÝ ĐIỀU HÀNH · LÃNH ĐẠO PHƯỜNG · XÃ</span>${m.mau ? '<span class="mau">DỮ LIỆU MẪU</span>' : ""}</div><h1>${esc(m.tieu_de)}</h1><div class="dv">${esc(m.don_vi)}</div><div class="pd">${esc(m.phu_de)}</div></header><main>
${m.bo_loc?.length ? `<section class="the"><h2>Bộ lọc đã áp dụng</h2><div class="loc">${m.bo_loc.map(([k, v]) => `<div><span>${esc(k)}:</span><b>${esc(v)}</b></div>`).join("")}</div></section>` : ""}
<div class="tt">${m.tom_tat.map(([t, s]) => `<div><b>${esc(s)}</b><span>${esc(t)}</span></div>`).join("")}</div>${bieuDo(m.bieu_do)}
${m.muc.map((s) => `<section class="the"><h2>${esc(s.tieu_de)} (${s.so})</h2><p class="gc">${esc(s.ghi_chu)}</p>${bang(s)}</section>`).join("")}
<p class="ft">Lập ngày ${esc(m.ngay_lap.split("-").reverse().join("/"))} · ${esc(m.chan ?? "Số liệu do hệ thống tính từ sổ nhiệm vụ")} · Trợ lý Điều hành</p></main></div></body></html>`;
}
