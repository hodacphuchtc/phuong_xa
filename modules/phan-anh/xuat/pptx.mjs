import { esc, zip, XML, GHI_CHU, dongTin } from "./chung.mjs";
import { ngayVN } from "./bao-cao.mjs";
const NS = 'xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main"';
const CH = 12192000, CC = 6858000, M = 457200;
const CAY = '<p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr><p:grpSpPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/><a:chOff x="0" y="0"/><a:chExt cx="0" cy="0"/></a:xfrm></p:grpSpPr>';
// đoạn: {t, cd(cỡ chữ pt), b, mau}
const dong = (d) => `<a:p><a:pPr><a:spcAft><a:spcPts val="${d.sau ?? 400}"/></a:spcAft></a:pPr><a:r><a:rPr lang="vi-VN" sz="${(d.cd ?? 16) * 100}" b="${d.b ? 1 : 0}" dirty="0"><a:solidFill><a:srgbClr val="${d.mau ?? "0F172A"}"/></a:solidFill><a:latin typeface="Calibri"/></a:rPr><a:t>${esc(d.t)}</a:t></a:r></a:p>`;
let nid = 1;
const hop = (x, y, w, h, ds, nen) => `<p:sp><p:nvSpPr><p:cNvPr id="${++nid}" name="Khung ${nid}"/><p:cNvSpPr txBox="1"/><p:nvPr/></p:nvSpPr><p:spPr><a:xfrm><a:off x="${x}" y="${y}"/><a:ext cx="${w}" cy="${h}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom>${nen ? `<a:solidFill><a:srgbClr val="${nen}"/></a:solidFill>` : "<a:noFill/>"}</p:spPr><p:txBody><a:bodyPr wrap="square" lIns="91440" tIns="45720" rIns="91440" bIns="45720" anchor="t"><a:noAutofit/></a:bodyPr><a:lstStyle/>${ds.map(dong).join("")}</p:txBody></p:sp>`;
const trangChieu = (...hops) => { nid = 1; return XML + `<p:sld ${NS}><p:cSld><p:spTree>${CAY}${hops.join("")}</p:spTree></p:cSld><p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr></p:sld>`; };
const cat = (s, n) => (String(s).length > n ? String(s).slice(0, n - 1) + "…" : String(s));
const MAU = { cao: "B91C1C", "trung-binh": "B45309", thap: "475569" };
const xep = (ds, n = 6) => ds.slice(0, n).map((x) => `${x.ten}: ${x.so}`).join("  ·  ") || "—";

export function dungPptx(bc) {
  const th = bc.tongHop;
  const slide = [
    trangChieu(hop(0, 0, CH, CC, [], "1E3A8A"), hop(M, 1900000, CH - 2 * M, 1500000, [{ t: "THÔNG TIN TIÊU CỰC CẦN XEM XÉT", cd: 38, b: 1, mau: "FFFFFF" }]),
      hop(M, 3500000, CH - 2 * M, 1500000, [{ t: `${bc.donVi} · ${bc.nhanKhoang}`, cd: 22, mau: "E0E7FF" }, { t: `Lập ngày ${ngayVN(bc.hom)} · ${th.tong} tin`, cd: 18, mau: "E0E7FF" }]),
      hop(M, 5600000, CH - 2 * M, 700000, [{ t: GHI_CHU, cd: 12, mau: "FDE68A" }])),
    trangChieu(hop(M, 300000, CH - 2 * M, 800000, [{ t: "Tổng hợp", cd: 30, b: 1, mau: "1E3A8A" }]),
      hop(M, 1200000, CH - 2 * M, 4800000, [{ t: `Tổng số tin: ${th.tong}`, cd: 22, b: 1 }, { t: "Theo mức độ — " + xep(th.theoMucDo), cd: 18 }, { t: "Theo kênh — " + xep(th.theoKenh), cd: 18 },
        { t: "Theo chủ đề — " + xep(th.theoChuDe), cd: 18 }, { t: "Theo nguồn — " + xep(th.theoNguon), cd: 18 }, { t: "Theo ngày — " + xep(th.theoNgay.map((x) => ({ ten: ngayVN(x.ten), so: x.so })), 8), cd: 18 }])),
    ...bc.tin.map((t, i) => trangChieu(hop(0, 0, 150000, CC, [], MAU[t.muc_do]),
      hop(M, 250000, CH - 2 * M, 1100000, [{ t: `${i + 1}. ${cat(t.tieu_de, 140)}`, cd: 24, b: 1, mau: "1E3A8A" }]),
      hop(M, 1350000, CH - 2 * M, 450000, [{ t: `Mức độ ${t.muc_do_ten} · ${ngayVN(t.ngay_dang)} · ${t.kenh} · ${cat(t.nguon_ten, 40)}`, cd: 14, b: 1, mau: MAU[t.muc_do] }]),
      hop(M, 1850000, CH - 2 * M, 4300000, dongTin(t, bc.danhTinh).filter(([k]) => ["Tóm tắt", "Vì sao ảnh hưởng điều hành", "Gợi ý hướng xử lý (tham khảo)", "Người phản ánh (công khai)", "Liên hệ (do chính họ đăng công khai)"].includes(k))
        .map(([k, v]) => ({ t: `${k}: ${cat(v, 360)}`, cd: 15 }))),
      hop(M, 6200000, CH - 2 * M, 500000, [{ t: "Nguồn: " + cat(t.link_nguon, 130), cd: 11, mau: "475569" }]))),
    ...(bc.danhTinh && th.nguoiPhanAnh.length ? [trangChieu(hop(M, 300000, CH - 2 * M, 800000, [{ t: "Người phản ánh (thông tin công khai)", cd: 28, b: 1, mau: "1E3A8A" }]),
      hop(M, 1200000, CH - 2 * M, 5000000, th.nguoiPhanAnh.slice(0, 12).map((n) => ({ t: `${cat(n.ten, 50)} · ${cat(n.lien_he || "chưa có liên hệ công khai", 60)} · ${n.kenh} · ${n.so_bai} bài`, cd: 16 }))))] : []),
  ];
  const nLop = "http://schemas.openxmlformats.org/officeDocument/2006/relationships";
  const rel = (...r) => XML + `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${r.map(([id, loai, dich]) => `<Relationship Id="${id}" Type="${nLop}/${loai}" Target="${dich}"/>`).join("")}</Relationships>`;
  const kieuMau = (...c) => c.map(([t, v]) => `<a:${t}><a:srgbClr val="${v}"/></a:${t}>`).join("");
  const theme = XML + `<a:theme xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" name="Tro ly"><a:themeElements><a:clrScheme name="Tro ly"><a:dk1><a:srgbClr val="0F172A"/></a:dk1><a:lt1><a:srgbClr val="FFFFFF"/></a:lt1><a:dk2><a:srgbClr val="1E3A8A"/></a:dk2><a:lt2><a:srgbClr val="F8FAFC"/></a:lt2>${kieuMau(["accent1", "1E3A8A"], ["accent2", "0E9F8E"], ["accent3", "F59E0B"], ["accent4", "B91C1C"], ["accent5", "475569"], ["accent6", "6366F1"], ["hlink", "1E3A8A"], ["folHlink", "475569"])}</a:clrScheme>
<a:fontScheme name="Tro ly"><a:majorFont><a:latin typeface="Calibri"/><a:ea typeface=""/><a:cs typeface=""/></a:majorFont><a:minorFont><a:latin typeface="Calibri"/><a:ea typeface=""/><a:cs typeface=""/></a:minorFont></a:fontScheme>
<a:fmtScheme name="Tro ly"><a:fillStyleLst>${'<a:solidFill><a:schemeClr val="phClr"/></a:solidFill>'.repeat(3)}</a:fillStyleLst><a:lnStyleLst>${'<a:ln w="9525"><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:ln>'.repeat(3)}</a:lnStyleLst><a:effectStyleLst>${"<a:effectStyle><a:effectLst/></a:effectStyle>".repeat(3)}</a:effectStyleLst><a:bgFillStyleLst>${'<a:solidFill><a:schemeClr val="phClr"/></a:solidFill>'.repeat(3)}</a:bgFillStyleLst></a:fmtScheme></a:themeElements></a:theme>`;
  const ct = (ten, loai) => `<Override PartName="${ten}" ContentType="application/vnd.openxmlformats-officedocument.${loai}+xml"/>`;
  return zip([
    ["[Content_Types].xml", XML + `<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>${ct("/ppt/presentation.xml", "presentationml.presentation.main")}${ct("/ppt/slideMasters/slideMaster1.xml", "presentationml.slideMaster")}${ct("/ppt/slideLayouts/slideLayout1.xml", "presentationml.slideLayout")}${ct("/ppt/theme/theme1.xml", "theme")}${slide.map((_, i) => ct(`/ppt/slides/slide${i + 1}.xml`, "presentationml.slide")).join("")}</Types>`],
    ["_rels/.rels", rel(["rId1", "officeDocument", "ppt/presentation.xml"])],
    ["ppt/presentation.xml", XML + `<p:presentation ${NS}><p:sldMasterIdLst><p:sldMasterId id="2147483648" r:id="rId1"/></p:sldMasterIdLst><p:sldIdLst>${slide.map((_, i) => `<p:sldId id="${256 + i}" r:id="rId${i + 2}"/>`).join("")}</p:sldIdLst><p:sldSz cx="${CH}" cy="${CC}"/><p:notesSz cx="6858000" cy="9144000"/></p:presentation>`],
    ["ppt/_rels/presentation.xml.rels", rel(["rId1", "slideMaster", "slideMasters/slideMaster1.xml"], ...slide.map((_, i) => [`rId${i + 2}`, "slide", `slides/slide${i + 1}.xml`]), [`rId${slide.length + 2}`, "theme", "theme/theme1.xml"])],
    ["ppt/slideMasters/slideMaster1.xml", XML + `<p:sldMaster ${NS}><p:cSld><p:spTree>${CAY}</p:spTree></p:cSld><p:clrMap bg1="lt1" tx1="dk1" bg2="lt2" tx2="dk2" accent1="accent1" accent2="accent2" accent3="accent3" accent4="accent4" accent5="accent5" accent6="accent6" hlink="hlink" folHlink="folHlink"/><p:sldLayoutIdLst><p:sldLayoutId id="2147483649" r:id="rId1"/></p:sldLayoutIdLst></p:sldMaster>`],
    ["ppt/slideMasters/_rels/slideMaster1.xml.rels", rel(["rId1", "slideLayout", "../slideLayouts/slideLayout1.xml"], ["rId2", "theme", "../theme/theme1.xml"])],
    ["ppt/slideLayouts/slideLayout1.xml", XML + `<p:sldLayout ${NS} type="blank" preserve="1"><p:cSld name="Trống"><p:spTree>${CAY}</p:spTree></p:cSld><p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr></p:sldLayout>`],
    ["ppt/slideLayouts/_rels/slideLayout1.xml.rels", rel(["rId1", "slideMaster", "../slideMasters/slideMaster1.xml"])],
    ["ppt/theme/theme1.xml", theme],
    ...slide.flatMap((x, i) => [[`ppt/slides/slide${i + 1}.xml`, x], [`ppt/slides/_rels/slide${i + 1}.xml.rels`, rel(["rId1", "slideLayout", "../slideLayouts/slideLayout1.xml"])]]),
  ]);
}
