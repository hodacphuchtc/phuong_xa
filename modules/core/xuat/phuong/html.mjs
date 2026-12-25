// Mẫu HTML trình chiếu (cũng là nguồn in PDF khổ 16:9): một tệp tự chứa, không tải gì từ ngoài.
// Phím: ← → / Space chuyển trang · F toàn màn hình · O tổng quan · D chế độ đọc · B màn đen.
import { esc } from "../chung.mjs";
import { chia, chiaBieuDo, soDong } from "./chung.mjs";
import { CSS, JS } from "./html-tai-nguyen.mjs";

export function htmlMau(tl) {
  const p = tl.phong, logo = p.logo ? `data:image/png;base64,${p.logo.toString("base64")}` : null;
  const anh = (cls) => (logo ? `<span class="logo ${cls}" role="img" aria-label="Logo ${esc(p.coQuan)}"></span>` : "");
  const nhan = tl.nhan.map((n) => `<span class="nhan${n.startsWith("CHỈ") ? " do" : ""}">${esc(n)}</span>`).join("");
  const dau = (td, phu = "") => `<header class="dau">${anh("nho")}<div class="td"><h2>${esc(td)}</h2>${phu ? `<p>${esc(phu)}</p>` : ""}</div><div class="nhans">${nhan}</div></header>`;
  const slide = [];
  const them = (cls, than) => slide.push(`<section class="tr ${cls}">${than}<footer><span>${esc(p.coQuan || tl.don_vi)}</span><span class="so-trang"></span></footer></section>`);

  them("bia", `<i class="khoi k1"></i><i class="khoi k2"></i><i class="khoi k3"></i><div class="bia-giua">${anh("to")}<div class="cq">${esc(p.capTren)}</div><div class="cq dam">${esc(p.coQuan || tl.don_vi)}</div><h1>${esc(tl.tieu_de)}</h1><p class="phu">${esc(tl.phu_de)}</p><div class="ngay">${esc(p.diaDanh ? p.diaDanh + ", " : "")}${esc(tl.ngay)}</div><div class="nhans">${nhan}</div></div>`);
  if (tl.so.length) them("", `${dau("Số liệu chính")}<div class="than"><div class="o-so n${Math.min(tl.so.length, 6)}">${tl.so.map((s, i) => `<div class="khoi3d c${i % 3}" style="--i:${i}"><b data-so="${esc(s.so)}">${esc(s.so)}</b><span>${esc(s.nhan)}</span></div>`).join("")}</div></div>`);
  chiaBieuDo(tl.bieu_do).forEach((c, k, tat) => {
    const cao = Math.max(1, ...tl.bieu_do.cot.flatMap((x) => [x.giao, x.xong]));
    const cot = (v, cls) => `<div class="cot ${cls}" style="--h:${Math.max(4, Math.round((v / cao) * 330))}px"><em>${v}</em><i class="t"></i><i class="p"></i><i class="m"></i></div>`;
    them("", `${dau(tl.bieu_do.tieu_de, tat.length > 1 ? `Phần ${k + 1}/${tat.length}` : "")}<div class="than"><div class="bieu-do${c.length > 7 ? " day" : ""}">${c.map((x, i) => `<div class="nhom" style="--i:${i}"><div class="cac-cot">${cot(x.giao, "giao")}${cot(x.xong, "xong")}</div><small>${esc(x.nhan)}</small></div>`).join("")}</div><p class="chu-giai"><i class="giao"></i>Giao<i class="xong"></i>Hoàn thành</p></div>`);
  });
  for (const ph of tl.phan) {
    if (ph.kieu === "the") {
      const trang = chia(ph.the, (t) => t.noi.length + 90, 620, 3);
      trang.forEach((ds, k) => them("", `${dau(ph.tieu_de, trang.length > 1 ? `Phần ${k + 1}/${trang.length}` : "")}<div class="than"><div class="the-ds">${ds.map((t, i) => `<article class="the" style="--i:${i}"><b class="stt">${t.so}</b><p>${esc(t.noi)}</p><div class="ng">${t.nguon.map((n) => `<span>Nguồn ${n}</span>`).join("")}</div></article>`).join("")}</div></div>`));
    } else {
      const day = ph.cot.length >= 6, co = day ? 15 : 20, fr = ph.rong ?? ph.cot.map(() => 1 / ph.cot.length);
      const caoDong = (r) => Math.max(...r.map((c, i) => soDong(c, fr[i] * 1184, co))) * co * 1.4 + 27;
      const trang = ph.hang.length ? chia(ph.hang, caoDong, 440, 9) : [[]];
      trang.forEach((ds, k) => them("", `${dau(ph.tieu_de, [ph.ghi_chu, trang.length > 1 ? `Phần ${k + 1}/${trang.length}` : ""].filter(Boolean).join(" · "))}<div class="than">${ds.length ? `<div class="bang${day ? " day" : ""}"><table><colgroup>${(ph.rong ?? []).map((w) => `<col style="width:${(w * 100).toFixed(1)}%">`).join("")}</colgroup><thead><tr>${ph.cot.map((c) => `<th>${esc(c)}</th>`).join("")}</tr></thead><tbody>${ds.map((r, i) => `<tr style="--i:${i}">${r.map((c) => `<td>${/^https?:\/\/\S+$/.test(c) ? `<a href="${esc(c)}" target="_blank" rel="noopener noreferrer">${esc(c)}</a>` : esc(c)}</td>`).join("")}</tr>`).join("")}</tbody></table></div>` : `<p class="trong">Không có dữ liệu trong mục này.</p>`}</div>`));
    }
  }
  if (tl.nguon.length) chia(tl.nguon, () => 1, 99, 6).forEach((ds) => them("", `${dau("Tài liệu nguồn")}<div class="than"><ol class="nguon">${ds.map((n, i) => `<li style="--i:${i}"><b>${n.so}</b><div><strong>${esc(n.ten)}</strong><small>${esc(n.kho)} · ${esc(n.ngay)}</small></div></li>`).join("")}</ol></div>`));
  them("bia ket", `<i class="khoi k1"></i><i class="khoi k2"></i><i class="khoi k3"></i><div class="bia-giua">${anh("to")}<h1>Trân trọng cảm ơn</h1><p class="phu">${esc(tl.chan)}</p><div class="ngay">Lập ngày ${esc(tl.ngay_vn)}</div></div>`);

  const m = p.mau;
  return `<!DOCTYPE html><html lang="vi"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(tl.tieu_de)}</title>
<style>:root{--chinh:#${m.chinh};--dam:#${m.dam};--sang:#${m.sang};--diem:#${m.diem};--nhat:#${m.nhat};--nen:#${m.nen};--chu:#${m.chu};--phu:#${m.phu};--vien:#${m.vien}}${CSS}${logo ? `.logo{background-image:url(${logo})}` : ""}</style></head><body class="doc">
<main id="san">${slide.join("\n")}</main>
<div id="tien"><i></i></div>
<nav id="dk" aria-label="Điều khiển trình chiếu"><button data-l="lui" title="Trang trước">‹</button><span id="vt"></span><button data-l="toi" title="Trang sau">›</button><button data-l="tq" title="Tổng quan (O)">▦</button><button data-l="doc" title="Chế độ đọc (D)">☰</button><button data-l="full" title="Toàn màn hình (F)">⛶</button></nav>
<script>${JS}</script></body></html>`;
}
