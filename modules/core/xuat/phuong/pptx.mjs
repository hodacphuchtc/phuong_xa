// Mẫu PowerPoint 16:9 của đơn vị: logo + chân trang ở slide master, ô tiêu đề thật (sửa được), khối nổi 3D gốc của PowerPoint, chuyển trang mờ dần.
import { taoZip } from "../../zip.mjs";
import { xml } from "../chung.mjs";
import { chia, chiaBieuDo, soDong } from "./chung.mjs";

const W = 12192000, H = 6858000, P = 9525; // 1 px của lưới 1280×720
const A = 'xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main"';
const T = "http://schemas.openxmlformats.org/officeDocument/2006/relationships/";
const mau = (v, a) => `<a:srgbClr val="${v}">${a != null ? `<a:alpha val="${a}"/>` : ""}</a:srgbClr>`;
const dac = (v, a) => `<a:solidFill>${mau(v, a)}</a:solidFill>`;
const chuyen = (a, b, goc = 5400000) => `<a:gradFill rotWithShape="1"><a:gsLst><a:gs pos="0">${mau(a)}</a:gs><a:gs pos="100000">${mau(b)}</a:gs></a:gsLst><a:lin ang="${goc}" scaled="1"/></a:gradFill>`;
const BONG = `<a:effectLst><a:outerShdw blurRad="190500" dist="95250" dir="5400000" algn="t" rotWithShape="0">${mau("000000", 22000)}</a:outerShdw></a:effectLst>`;
const NOI = '<a:scene3d><a:camera prst="orthographicFront"/><a:lightRig rig="threePt" dir="t"/></a:scene3d><a:sp3d><a:bevelT w="82550" h="50800"/></a:sp3d>';

const run = (t, o = {}) => `<a:r><a:rPr lang="vi-VN" sz="${o.sz ?? 1800}" b="${o.b ? 1 : 0}" i="${o.i ? 1 : 0}" dirty="0">${dac(o.mau ?? "1B2430")}</a:rPr><a:t>${xml(t)}</a:t></a:r>`;
const dn = (t, o = {}) => `<a:p><a:pPr algn="${o.can ?? "l"}"><a:lnSpc><a:spcPct val="${o.dong ?? 100000}"/></a:lnSpc><a:buNone/></a:pPr>${run(t, o)}</a:p>`;

export function pptxMau(tl) {
  const m = tl.phong.mau, coLogo = !!tl.phong.logo;
  let id = 1;
  const xf = (x, y, w, h) => `<a:xfrm><a:off x="${x * P}" y="${y * P}"/><a:ext cx="${Math.max(1, Math.round(w * P))}" cy="${Math.max(1, Math.round(h * P))}"/></a:xfrm>`;
  // khối bất kỳ: hình + nền + chữ
  const k = (x, y, w, h, o = {}) => `<p:sp><p:nvSpPr><p:cNvPr id="${++id}" name="${o.ten ?? "Khoi"} ${id}"/><p:cNvSpPr/><p:nvPr/></p:nvSpPr><p:spPr>${xf(x, y, w, h)}<a:prstGeom prst="${o.hinh ?? "rect"}"><a:avLst>${o.goc != null ? `<a:gd name="adj" fmla="val ${o.goc}"/>` : ""}</a:avLst></a:prstGeom>${o.nen ?? "<a:noFill/>"}<a:ln>${o.vien ? dac(o.vien) : "<a:noFill/>"}</a:ln>${o.bong ? BONG : ""}${o.noi ? NOI : ""}</p:spPr><p:txBody><a:bodyPr wrap="square" lIns="${o.le ?? 91440}" rIns="${o.le ?? 91440}" tIns="45720" bIns="45720" anchor="${o.dung ?? "ctr"}"><a:normAutofit/></a:bodyPr><a:lstStyle/>${o.chu || '<a:p><a:endParaRPr lang="vi-VN" sz="800"/></a:p>'}</p:txBody></p:sp>`;
  const tieuDe = (t, x, y, w, h, o) => `<p:sp><p:nvSpPr><p:cNvPr id="${++id}" name="Tieu de"/><p:cNvSpPr><a:spLocks noGrp="1"/></p:cNvSpPr><p:nvPr><p:ph type="title"/></p:nvPr></p:nvSpPr><p:spPr>${xf(x, y, w, h)}</p:spPr><p:txBody><a:bodyPr lIns="0" rIns="0" anchor="ctr"><a:normAutofit/></a:bodyPr><a:lstStyle/>${dn(t, o)}</p:txBody></p:sp>`;
  const logo = (x, y, d) => (coLogo ? k(x, y, d, d, { hinh: "ellipse", nen: dac("FFFFFF"), bong: 1 }) + `<p:pic><p:nvPicPr><p:cNvPr id="${++id}" name="Logo" descr="Logo ${xml(tl.phong.coQuan)}"/><p:cNvPicPr/><p:nvPr/></p:nvPicPr><p:blipFill><a:blip r:embed="rId2"/><a:stretch><a:fillRect/></a:stretch></p:blipFill><p:spPr>${xf(x + d * 0.04, y + d * 0.04, d * 0.92, d * 0.92)}<a:prstGeom prst="ellipse"><a:avLst/></a:prstGeom></p:spPr></p:pic>` : "");

  const nhanO = (x, y) => tl.nhan.map((n, i) => k(x + i * 232, y, 220, 30, { hinh: "roundRect", goc: 50000, nen: dac(n.startsWith("CHỈ") ? "B91C1C" : m.diem), chu: dn(n, { sz: 1100, b: 1, mau: n.startsWith("CHỈ") ? "FFFFFF" : "3A2A00", can: "ctr" }) })).join("");
  const slides = [];
  const them = (than, bia) => { id = 1; const sau = than(); const i = slides.length + 1;
    const chan = bia ? "" : k(0, 672, 1280, 4, { nen: dac(m.diem) }) + k(0, 676, 1280, 44, { nen: chuyen(m.dam, m.chinh, 0) })
      + k(40, 682, 640, 32, { chu: dn(tl.phong.coQuan || tl.don_vi, { sz: 1100, b: 1, mau: "FFFFFF" }) }) + k(1100, 682, 140, 32, { chu: dn(String(i), { sz: 1200, b: 1, mau: "FFFFFF", can: "r" }) });
    slides.push(`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><p:sld ${A}><p:cSld>${bia ? `<p:bg><p:bgPr>${chuyen(m.chinh, m.dam, 3600000)}<a:effectLst/></p:bgPr></p:bg>` : `<p:bg><p:bgPr>${dac(m.nen)}<a:effectLst/></p:bgPr></p:bg>`}<p:spTree><p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr><p:grpSpPr/>${sau}${chan}</p:spTree></p:cSld><p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr><p:transition spd="med"><p:fade/></p:transition></p:sld>`); };
  const trang = () => k(0, 0, 1280, 8, { nen: dac(m.chinh) });
  const dau = (td, phu) => trang() + logo(44, 34, 72) + tieuDe(td, coLogo ? 136 : 48, 34, 800, 52, { sz: 2800, b: 1, mau: m.chinh }) + k(coLogo ? 136 : 48, 90, 90, 6, { hinh: "roundRect", goc: 50000, nen: chuyen(m.diem, m.sang, 0) })
    + (phu ? k(coLogo ? 236 : 148, 80, 760, 30, { chu: dn(phu, { sz: 1200, mau: m.phu }) }) : "") + nhanO(1232 - tl.nhan.length * 232, 36);
  const trangTri = () => [[-60, -50, 250, 28], [1010, 70, 180, -24], [1090, 520, 270, 18]].map(([x, y, d, g]) => k(x, y, d, d, { hinh: "roundRect", goc: 18000, nen: dac("FFFFFF", 9000), bong: 1, noi: 1 }).replace("<a:xfrm>", `<a:xfrm rot="${((g + 360) % 360) * 60000}">`)).join("");

  them(() => trangTri() + logo(570, 66, 140) + k(140, 224, 1000, 30, { chu: dn(tl.phong.capTren || " ", { sz: 1400, mau: "DDEFE4", can: "ctr" }) }) + k(140, 254, 1000, 34, { chu: dn(tl.phong.coQuan || tl.don_vi, { sz: 1800, b: 1, mau: "FFFFFF", can: "ctr" }) })
    + tieuDe(tl.tieu_de, 100, 304, 1080, 120, { sz: 4000, b: 1, mau: "FFFFFF", can: "ctr" }) + k(160, 434, 960, 80, { chu: dn(tl.phu_de, { sz: 1800, mau: "E6F4EC", can: "ctr" }) })
    + k(240, 534, 800, 34, { chu: dn(`${tl.phong.diaDanh ? tl.phong.diaDanh + ", " : ""}${tl.ngay}`, { sz: 1400, i: 1, mau: m.diem, can: "ctr" }) }) + nhanO(640 - (tl.nhan.length * 232 - 12) / 2, 592), true);

  if (tl.so.length) them(() => {
    const n = tl.so.length, cot = n <= 3 ? n : n === 4 ? 4 : 3, hang = Math.ceil(n / cot), w = (1184 - (cot - 1) * 36) / cot, h = hang > 1 ? 210 : 300, y0 = 392 - (hang * h + (hang - 1) * 36) / 2;
    return dau("Số liệu chính") + tl.so.map((s, i) => { const [a, b, c] = [[m.chinh, m.dam, "FFFFFF"], [m.sang, m.chinh, "FFFFFF"], [m.diem, "B97D06", "2B1D00"]][i % 3];
      return k(48 + (i % cot) * (w + 36), y0 + Math.floor(i / cot) * (h + 36), w, h, { hinh: "roundRect", goc: 10000, nen: chuyen(a, b), bong: 1, noi: 1, chu: dn(s.so, { sz: hang > 1 ? 5400 : 7200, b: 1, mau: c, can: "ctr" }) + dn(s.nhan, { sz: 1800, b: 1, mau: c, can: "ctr" }) }); }).join("");
  });

  chiaBieuDo(tl.bieu_do).forEach((c, j, tat) => them(() => {
    const cao = Math.max(1, ...tl.bieu_do.cot.flatMap((x) => [x.giao, x.xong])), o = 1100 / c.length, bw = Math.min(56, o * 0.3), day = 570;
    const cot = (x, v, f) => { const h = Math.max(14, (v / cao) * 360); return k(x, day - h, bw, h, { hinh: "cube", goc: 22000, nen: dac(f), bong: 1 }) + k(x - 20, day - h - 36, bw + 40, 30, { chu: dn(String(v), { sz: 1600, b: 1, mau: m.chu, can: "ctr" }) }); };
    return dau(tl.bieu_do.tieu_de, tat.length > 1 ? `Phần ${j + 1}/${tat.length}` : "") + k(80, day, 1120, 4, { nen: dac(m.vien) })
      + c.map((x, i) => { const cx = 90 + i * o + o / 2; return cot(cx - bw - 8, x.giao, m.chinh) + cot(cx + 8, x.xong, m.diem) + k(cx - o / 2, day + 10, o, 30, { chu: dn(x.nhan, { sz: 1400, b: 1, mau: m.phu, can: "ctr" }) }); }).join("")
      + k(470, 624, 20, 20, { nen: dac(m.chinh) }) + k(496, 618, 100, 32, { chu: dn("Giao", { sz: 1300, mau: m.phu }) }) + k(640, 624, 20, 20, { nen: dac(m.diem) }) + k(666, 618, 160, 32, { chu: dn("Hoàn thành", { sz: 1300, mau: m.phu }) });
  }));

  const dong = (t, ky) => Math.max(1, Math.ceil(t.length / ky));
  for (const ph of tl.phan) {
    if (ph.kieu === "the") {
      const ds = chia(ph.the, (t) => t.noi.length + 90, 620, 3);
      ds.forEach((tr, j) => them(() => {
        const hs = tr.map((t) => Math.max(96, dong(t.noi, 78) * 32 + 40)), tong = hs.reduce((a, b) => a + b, 0) + (tr.length - 1) * 22;
        let y = Math.max(132, 395 - tong / 2), than = dau(ph.tieu_de, ds.length > 1 ? `Phần ${j + 1}/${ds.length}` : "");
        tr.forEach((t, i) => { const h = hs[i];
          than += k(48, y, 1184, h, { ten: "The", hinh: "roundRect", goc: 14000, nen: dac("FFFFFF"), vien: m.vien, bong: 1 })
            + k(72, y + h / 2 - 28, 56, 56, { hinh: "roundRect", goc: 28000, nen: chuyen(m.sang, m.dam), noi: 1, chu: dn(String(t.so), { sz: 2200, b: 1, mau: "FFFFFF", can: "ctr" }) })
            + k(148, y + 6, 940, h - 12, { chu: dn(t.noi, { sz: 2000, mau: m.chu, dong: 108000 }) })
            + k(1100, y + h / 2 - 16, 112, 32, { hinh: "roundRect", goc: 50000, nen: dac(m.nhat), chu: dn("Nguồn " + t.nguon.join(", "), { sz: 1100, b: 1, mau: m.chinh, can: "ctr" }) });
          y += h + 22; });
        return than;
      }));
    } else {
      const fr = ph.rong ?? ph.cot.map(() => 1 / ph.cot.length), rong = fr.map((f) => Math.round((f / fr.reduce((a, b) => a + b)) * 1184));
      const day = ph.cot.length >= 6, co = day ? 1200 : 1800;
      // cột ngắn (STT, ngày) đủ rộng để không gãy chữ; phần bù trừ vào cột rộng nhất
      rong.forEach((w, i) => { const ngay = ph.hang.length && ph.hang.every((r) => /^\d{2}\/\d{2}\/\d{4}$/.test(r[i])), thieu = (ngay ? (day ? 116 : 160) : (day ? 60 : 84)) - w; if (thieu > 0) { rong[i] += thieu; rong[rong.indexOf(Math.max(...rong))] -= thieu; } });
      const caoDong = (r) => Math.max(...r.map((c, i) => soDong(c, rong[i], day ? 16 : 24))) * (day ? 20 : 30) + 18;
      const ds = ph.hang.length ? chia(ph.hang, caoDong, 430, 9) : [[]];
      ds.forEach((tr, j) => them(() => {
        const vien = (t) => `<a:${t} w="9525">${dac(m.vien)}</a:${t}>`;
        const hangXml = (r, hd, i) => `<a:tr h="${(hd ? 44 : caoDong(r)) * P}">${r.map((c) => `<a:tc><a:txBody><a:bodyPr/><a:lstStyle/>${dn(c, { sz: co, b: hd, mau: hd ? "FFFFFF" : m.chu })}</a:txBody><a:tcPr marL="91440" marR="91440" marT="54864" marB="54864" anchor="ctr">${vien("lnL")}${vien("lnR")}${vien("lnT")}${vien("lnB")}${dac(hd ? m.chinh : i % 2 ? m.nhat : "FFFFFF")}</a:tcPr></a:tc>`).join("")}</a:tr>`;
        return dau(ph.tieu_de, [ph.ghi_chu, ds.length > 1 ? `Phần ${j + 1}/${ds.length}` : ""].filter(Boolean).join(" · "))
          + (tr.length ? `<p:graphicFrame><p:nvGraphicFramePr><p:cNvPr id="${++id}" name="Bang"/><p:cNvGraphicFramePr><a:graphicFrameLocks noGrp="1"/></p:cNvGraphicFramePr><p:nvPr/></p:nvGraphicFramePr><p:xfrm><a:off x="${48 * P}" y="${146 * P}"/><a:ext cx="${1184 * P}" cy="${(44 + tr.reduce((t, r) => t + caoDong(r), 0)) * P}"/></p:xfrm><a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/table"><a:tbl><a:tblPr firstRow="1"/><a:tblGrid>${rong.map((w) => `<a:gridCol w="${w * P}"/>`).join("")}</a:tblGrid>${hangXml(ph.cot, true, 0)}${tr.map((r, i) => hangXml(r, false, i)).join("")}</a:tbl></a:graphicData></a:graphic></p:graphicFrame>`
            : k(140, 330, 1000, 60, { chu: dn("Không có dữ liệu trong mục này.", { sz: 2400, mau: m.phu, can: "ctr" }) }));
      }));
    }
  }
  if (tl.nguon.length) chia(tl.nguon, () => 1, 99, 6).forEach((tr) => them(() => dau("Tài liệu nguồn") + tr.map((n, i) => { const y = 142 + i * 86;
    return k(48, y, 1184, 72, { hinh: "roundRect", goc: 16000, nen: dac("FFFFFF"), vien: m.vien, bong: 1 }) + k(68, y + 14, 44, 44, { hinh: "ellipse", nen: chuyen(m.sang, m.dam), noi: 1, chu: dn(String(n.so), { sz: 1600, b: 1, mau: "FFFFFF", can: "ctr" }), le: 0 })
      + k(132, y + 4, 1080, 64, { chu: dn(n.ten, { sz: 2000, b: 1, mau: m.chu }) + dn(`${n.kho} · ${n.ngay}`, { sz: 1400, mau: m.phu }) }); }).join("")));
  them(() => trangTri() + logo(570, 110, 140) + tieuDe("Trân trọng cảm ơn", 100, 290, 1080, 110, { sz: 4800, b: 1, mau: "FFFFFF", can: "ctr" }) + k(160, 410, 960, 60, { chu: dn(tl.chan, { sz: 1600, mau: "E6F4EC", can: "ctr" }) })
    + k(240, 484, 800, 34, { chu: dn(`Lập ngày ${tl.ngay_vn}`, { sz: 1400, i: 1, mau: m.diem, can: "ctr" }) }) + nhanO(640 - (tl.nhan.length * 232 - 12) / 2, 550), true);

  const dsx = slides.map((_, i) => i + 1);
  const rels = (r) => `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${r}</Relationships>`;
  const rel = (i, loai, dich) => `<Relationship Id="rId${i}" Type="${T}${loai}" Target="${dich}"/>`;
  const sc = (ten, v) => `<a:${ten}><a:srgbClr val="${v}"/></a:${ten}>`;
  const nen3 = (x) => x.repeat(3);
  const theme = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><a:theme xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" name="${xml(tl.phong.coQuan || "Mau")}"><a:themeElements><a:clrScheme name="phuong">${sc("dk1", "000000")}${sc("lt1", "FFFFFF")}${sc("dk2", m.dam)}${sc("lt2", m.nhat)}${sc("accent1", m.chinh)}${sc("accent2", m.diem)}${sc("accent3", m.sang)}${sc("accent4", m.dam)}${sc("accent5", m.phu)}${sc("accent6", "B91C1C")}${sc("hlink", m.chinh)}${sc("folHlink", m.dam)}</a:clrScheme><a:fontScheme name="f"><a:majorFont><a:latin typeface="Calibri"/><a:ea typeface=""/><a:cs typeface=""/></a:majorFont><a:minorFont><a:latin typeface="Calibri"/><a:ea typeface=""/><a:cs typeface=""/></a:minorFont></a:fontScheme><a:fmtScheme name="m"><a:fillStyleLst>${nen3('<a:solidFill><a:schemeClr val="phClr"/></a:solidFill>')}</a:fillStyleLst><a:lnStyleLst>${nen3('<a:ln w="9525"><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:ln>')}</a:lnStyleLst><a:effectStyleLst>${nen3("<a:effectStyle><a:effectLst/></a:effectStyle>")}</a:effectStyleLst><a:bgFillStyleLst>${nen3('<a:solidFill><a:schemeClr val="phClr"/></a:solidFill>')}</a:bgFillStyleLst></a:fmtScheme></a:themeElements></a:theme>`;
  const phTitle = `<p:sp><p:nvSpPr><p:cNvPr id="2" name="Tieu de"/><p:cNvSpPr><a:spLocks noGrp="1"/></p:cNvSpPr><p:nvPr><p:ph type="title"/></p:nvPr></p:nvSpPr><p:spPr><a:xfrm><a:off x="457200" y="274638"/><a:ext cx="${W - 914400}" cy="685800"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></p:spPr><p:txBody><a:bodyPr/><a:lstStyle/><a:p><a:endParaRPr lang="vi-VN"/></a:p></p:txBody></p:sp>`;
  const cay = `<p:cSld><p:spTree><p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr><p:grpSpPr/>${phTitle}</p:spTree></p:cSld>`;
  const ct = (n, loai) => `<Override PartName="/ppt/${n}" ContentType="application/vnd.openxmlformats-officedocument.${loai}+xml"/>`;
  return taoZip([
    { ten: "[Content_Types].xml", noi: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="png" ContentType="image/png"/>${ct("presentation.xml", "presentationml.presentation.main")}${ct("slideMasters/slideMaster1.xml", "presentationml.slideMaster")}${ct("slideLayouts/slideLayout1.xml", "presentationml.slideLayout")}${ct("theme/theme1.xml", "theme")}${dsx.map((i) => ct(`slides/slide${i}.xml`, "presentationml.slide")).join("")}</Types>` },
    { ten: "_rels/.rels", noi: rels(rel(1, "officeDocument", "ppt/presentation.xml")) },
    { ten: "ppt/presentation.xml", noi: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><p:presentation ${A}><p:sldMasterIdLst><p:sldMasterId id="2147483648" r:id="rId1"/></p:sldMasterIdLst><p:sldIdLst>${dsx.map((i) => `<p:sldId id="${255 + i}" r:id="rId${i + 1}"/>`).join("")}</p:sldIdLst><p:sldSz cx="${W}" cy="${H}"/><p:notesSz cx="6858000" cy="9144000"/></p:presentation>` },
    { ten: "ppt/_rels/presentation.xml.rels", noi: rels(rel(1, "slideMaster", "slideMasters/slideMaster1.xml") + dsx.map((i) => rel(i + 1, "slide", `slides/slide${i}.xml`)).join("")) },
    { ten: "ppt/slideMasters/slideMaster1.xml", noi: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><p:sldMaster ${A}>${cay}<p:clrMap bg1="lt1" tx1="dk1" bg2="lt2" tx2="dk2" accent1="accent1" accent2="accent2" accent3="accent3" accent4="accent4" accent5="accent5" accent6="accent6" hlink="hlink" folHlink="folHlink"/><p:sldLayoutIdLst><p:sldLayoutId id="2147483649" r:id="rId1"/></p:sldLayoutIdLst></p:sldMaster>` },
    { ten: "ppt/slideMasters/_rels/slideMaster1.xml.rels", noi: rels(rel(1, "slideLayout", "../slideLayouts/slideLayout1.xml") + rel(2, "theme", "../theme/theme1.xml")) },
    { ten: "ppt/slideLayouts/slideLayout1.xml", noi: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><p:sldLayout ${A} type="titleOnly">${cay}<p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr></p:sldLayout>` },
    { ten: "ppt/slideLayouts/_rels/slideLayout1.xml.rels", noi: rels(rel(1, "slideMaster", "../slideMasters/slideMaster1.xml")) },
    { ten: "ppt/theme/theme1.xml", noi: theme },
    ...(coLogo ? [{ ten: "ppt/media/logo.png", noi: tl.phong.logo }] : []),
    ...slides.flatMap((x, i) => [{ ten: `ppt/slides/slide${i + 1}.xml`, noi: x }, { ten: `ppt/slides/_rels/slide${i + 1}.xml.rels`, noi: rels(rel(1, "slideLayout", "../slideLayouts/slideLayout1.xml") + (coLogo ? rel(2, "image", "../media/logo.png") : "")) }]),
  ]);
}
