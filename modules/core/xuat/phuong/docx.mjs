// Mẫu Word A4 dọc của đơn vị: đầu trang có logo, tiêu đề theo kiểu Heading (dùng được mục lục), ý chính dạng khối, bảng tiêu đề lặp lại, số trang.
import { taoZip } from "../../zip.mjs";
import { xml } from "../chung.mjs";

const NS = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"';
const T = "http://schemas.openxmlformats.org/officeDocument/2006/relationships/";

const run = (t, o = {}) => `<w:r><w:rPr>${o.b ? "<w:b/>" : ""}${o.i ? "<w:i/>" : ""}${o.mau ? `<w:color w:val="${o.mau}"/>` : ""}${o.sz ? `<w:sz w:val="${o.sz}"/>` : ""}</w:rPr><w:t xml:space="preserve">${xml(t)}</w:t></w:r>`;
const p = (noi, o = {}) => `<w:p><w:pPr>${o.kieu ? `<w:pStyle w:val="${o.kieu}"/>` : ""}${o.giu ? "<w:keepNext/>" : ""}<w:spacing w:before="${o.truoc ?? 40}" w:after="${o.sau ?? 80}"/>${o.can ? `<w:jc w:val="${o.can}"/>` : ""}</w:pPr>${noi}</w:p>`;
const chu = (t, o = {}) => p(run(t, o), o);
const vienBang = (mau, trong = true) => ["top", "left", "bottom", "right", "insideH", "insideV"].map((x) => `<w:${x} w:val="${trong ? "single" : "nil"}" w:sz="4" w:space="0" w:color="${mau}"/>`).join("");
const tc = (w, noi, o = {}) => `<w:tc><w:tcPr><w:tcW w:w="${w}" w:type="dxa"/>${o.vien ?? ""}${o.nen ? `<w:shd w:val="clear" w:color="auto" w:fill="${o.nen}"/>` : ""}<w:vAlign w:val="center"/></w:tcPr>${noi}</w:tc>`;
const bang = (R, hang, vien) => `<w:tbl><w:tblPr><w:tblW w:w="${R.reduce((a, b) => a + b)}" w:type="dxa"/><w:tblBorders>${vien}</w:tblBorders><w:tblLayout w:type="fixed"/><w:tblCellMar><w:top w:w="90" w:type="dxa"/><w:left w:w="140" w:type="dxa"/><w:bottom w:w="90" w:type="dxa"/><w:right w:w="140" w:type="dxa"/></w:tblCellMar></w:tblPr><w:tblGrid>${R.map((w) => `<w:gridCol w:w="${w}"/>`).join("")}</w:tblGrid>${hang}</w:tbl>`;
const tr = (o, hd) => `<w:tr><w:trPr><w:cantSplit/>${hd ? "<w:tblHeader/>" : ""}</w:trPr>${o}</w:tr>`;
const hinh = (cx, id) => `<w:r><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0"><wp:extent cx="${cx}" cy="${cx}"/><wp:docPr id="${id}" name="Logo ${id}" descr="Logo đơn vị"/><a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic><pic:nvPicPr><pic:cNvPr id="${id}" name="logo.png"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="rIdLogo"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${cx}" cy="${cx}"/></a:xfrm><a:prstGeom prst="ellipse"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r>`;

export function docxMau(tl) {
  const m = tl.phong.mau, logo = tl.phong.logo, than = [];
  const RONG = tl.ngang ? 14570 : 9638; // A4 trừ lề 2 cm mỗi bên (twip); bảng nhiều cột → khổ ngang
  const nhan = tl.nhan.join("  •  ");
  than.push(chu(tl.tieu_de, { kieu: "Title", can: "center", truoc: 120, sau: 60 }), chu(tl.phu_de, { can: "center", i: 1, mau: m.phu, sau: 40 }),
    chu(`${tl.phong.diaDanh ? tl.phong.diaDanh + ", " : ""}${tl.ngay}`, { can: "center", i: 1, mau: m.phu, sz: 22 }));
  if (nhan) than.push(chu(nhan, { can: "center", b: 1, mau: tl.rieng ? "B91C1C" : "B97D06", sz: 22 }));
  if (tl.so.length) {
    const cot = Math.min(tl.so.length, 3), R = Array(cot).fill(Math.floor(RONG / cot));
    than.push(chu("Số liệu chính", { kieu: "Heading1", giu: 1 }));
    let hang = "";
    for (let i = 0; i < tl.so.length; i += cot) hang += tr(R.map((w, j) => { const s = tl.so[i + j]; return tc(w, s ? chu(s.so, { can: "center", sz: 56, b: 1, mau: m.chinh, sau: 0 }) + chu(s.nhan, { can: "center", sz: 21, mau: m.phu, sau: 0 }) : p(""), { nen: m.nhat }); }).join(""));
    than.push(bang(R, hang, vienBang("FFFFFF").replace(/w:sz="4"/g, 'w:sz="36"')));
  }
  if (tl.bieu_do) {
    const cao = Math.max(1, ...tl.bieu_do.cot.flatMap((c) => [c.giao, c.xong])), R = [1700, RONG - 1700];
    const thanh = (v, f, ten) => p((v ? run("█".repeat(Math.max(1, Math.round((v / cao) * 34))), { mau: f, sz: 20 }) : "") + run(`  ${v} ${ten}`, { sz: 20 }), { sau: 0, truoc: 0 });
    than.push(chu(tl.bieu_do.tieu_de, { kieu: "Heading1", giu: 1 }), bang(R, tl.bieu_do.cot.map((c) => tr(tc(R[0], chu(c.nhan, { b: 1, sau: 0 }), { nen: m.nhat }) + tc(R[1], thanh(c.giao, m.chinh, "giao") + thanh(c.xong, m.diem, "hoàn thành")))).join(""), vienBang(m.vien)));
  }
  for (const ph of tl.phan) {
    than.push(chu(ph.tieu_de, { kieu: "Heading1", giu: 1 }));
    if (ph.kieu === "the") {
      const R = [720, RONG - 720];
      for (const t of ph.the) than.push(bang(R, tr(tc(R[0], chu(String(t.so), { can: "center", b: 1, sz: 32, mau: "FFFFFF", sau: 0 }), { nen: m.chinh })
        + tc(R[1], chu(t.noi, { can: "both", sau: 40 }) + chu("Nguồn " + t.nguon.map((n) => `[${n}]`).join(" "), { sz: 18, b: 1, mau: m.chinh, sau: 0, can: "right" }), { nen: m.nen })), vienBang(m.vien)), p("", { sau: 0, truoc: 0 }));
      continue;
    }
    if (ph.ghi_chu) than.push(chu(ph.ghi_chu, { i: 1, mau: m.phu, sz: 21, giu: 1 }));
    if (!ph.hang.length) { than.push(chu("Không có dữ liệu trong mục này.")); continue; }
    const fr = ph.rong ?? ph.cot.map(() => 1 / ph.cot.length), R = fr.map((f) => Math.floor((f / fr.reduce((a, b) => a + b)) * RONG));
    // cột ngắn (STT, ngày) đủ rộng để không gãy chữ; phần bù trừ vào cột rộng nhất
    R.forEach((w, i) => { const toiThieu = ph.hang.every((r) => /^\d{2}\/\d{2}\/\d{4}$/.test(r[i])) ? 1500 : 760, thieu = toiThieu - w; if (thieu > 0) { R[i] = toiThieu; R[R.indexOf(Math.max(...R))] -= thieu; } });
    than.push(bang(R, tr(ph.cot.map((c, i) => tc(R[i], chu(c, { b: 1, mau: "FFFFFF", sz: 21, sau: 0 }), { nen: m.chinh })).join(""), true)
      + ph.hang.map((r, k) => tr(r.map((c, i) => tc(R[i], chu(c, { sz: 21, sau: 0, can: i === 0 ? "center" : "" }), { nen: k % 2 ? m.nhat : null })).join(""))).join(""), vienBang(m.vien)));
  }
  if (tl.nguon.length) {
    const R = [720, RONG - 720 - 2100 - 1500, 2100, 1500];
    than.push(chu("Tài liệu nguồn", { kieu: "Heading1", giu: 1 }), bang(R, tr(["Số", "Tài liệu", "Thuộc kho", "Ngày"].map((c, i) => tc(R[i], chu(c, { b: 1, mau: "FFFFFF", sz: 21, sau: 0 }), { nen: m.chinh })).join(""), true)
      + tl.nguon.map((n) => tr([`[${n.so}]`, n.ten, n.kho, n.ngay].map((c, i) => tc(R[i], chu(c, { sz: 20, sau: 0 }))).join(""))).join(""), vienBang(m.vien)));
  }
  than.push(chu(`${tl.chan}. Lập ngày ${tl.ngay_vn}.`, { can: "center", i: 1, sz: 19, mau: m.phu, truoc: 240 }));

  const dau = logo ? bang([1300, RONG - 1300], tr(tc(1300, p(hinh(720000, 1), { sau: 0 })) + tc(RONG - 1300, chu(tl.phong.capTren, { sz: 20, mau: m.phu, sau: 0 }) + chu(tl.phong.coQuan, { b: 1, sz: 26, mau: m.chinh, sau: 0 }) + (nhan ? chu(nhan, { b: 1, sz: 16, mau: tl.rieng ? "B91C1C" : "B97D06", sau: 0 }) : ""))), vienBang(m.vien, false))
    : chu(tl.phong.coQuan || tl.don_vi, { b: 1, mau: m.chinh }) + (nhan ? chu(nhan, { b: 1, sz: 16, mau: "B91C1C" }) : "");
  const ke = `<w:p><w:pPr><w:pBdr><w:top w:val="single" w:sz="18" w:space="1" w:color="${m.chinh}"/><w:bottom w:val="single" w:sz="8" w:space="1" w:color="${m.diem}"/></w:pBdr><w:spacing w:before="0" w:after="0" w:line="60" w:lineRule="exact"/></w:pPr></w:p>`;
  const truong = `<w:r><w:fldChar w:fldCharType="begin"/></w:r><w:r><w:instrText xml:space="preserve"> PAGE </w:instrText></w:r><w:r><w:fldChar w:fldCharType="separate"/></w:r><w:r><w:t>1</w:t></w:r><w:r><w:fldChar w:fldCharType="end"/></w:r>`;
  const goc = (ten, noi) => `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:${ten} ${NS}>${noi}</w:${ten}>`;
  const kieu = (id, ten, sz, mau, them = "", pPr = "") => `<w:style w:type="paragraph" w:styleId="${id}"><w:name w:val="${ten}"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:qFormat/><w:pPr>${pPr}</w:pPr><w:rPr><w:b/>${them}<w:color w:val="${mau}"/><w:sz w:val="${sz}"/></w:rPr></w:style>`;
  const styles = goc("styles", `<w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Times New Roman" w:hAnsi="Times New Roman" w:cs="Times New Roman" w:eastAsia="Times New Roman"/><w:sz w:val="26"/><w:lang w:val="vi-VN"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:line="276" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults><w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/></w:style>${kieu("Title", "Title", 36, m.chinh, "<w:caps/>")}${kieu("Heading1", "heading 1", 28, m.chinh, "", `<w:keepNext/><w:pBdr><w:left w:val="single" w:sz="36" w:space="8" w:color="${m.diem}"/></w:pBdr><w:spacing w:before="280" w:after="140"/><w:ind w:left="180"/><w:outlineLvl w:val="0"/>`)}`);
  const anhRel = logo ? `<Relationship Id="rIdLogo" Type="${T}image" Target="media/logo.png"/>` : "";
  const rels = (r) => `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${r}</Relationships>`;
  const ov = (n, l) => `<Override PartName="/word/${n}" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.${l}+xml"/>`;
  return taoZip([
    { ten: "[Content_Types].xml", noi: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="png" ContentType="image/png"/>${ov("document.xml", "document.main")}${ov("styles.xml", "styles")}${ov("header1.xml", "header")}${ov("footer1.xml", "footer")}</Types>` },
    { ten: "_rels/.rels", noi: rels(`<Relationship Id="rId1" Type="${T}officeDocument" Target="word/document.xml"/>`) },
    { ten: "word/_rels/document.xml.rels", noi: rels(`<Relationship Id="rId1" Type="${T}styles" Target="styles.xml"/><Relationship Id="rId2" Type="${T}header" Target="header1.xml"/><Relationship Id="rId3" Type="${T}footer" Target="footer1.xml"/>`) },
    { ten: "word/document.xml", noi: goc("document", `<w:body>${than.join("")}<w:sectPr><w:headerReference w:type="default" r:id="rId2"/><w:footerReference w:type="default" r:id="rId3"/>${tl.ngang ? '<w:pgSz w:w="16838" w:h="11906" w:orient="landscape"/>' : '<w:pgSz w:w="11906" w:h="16838"/>'}<w:pgMar w:top="1900" w:right="1134" w:bottom="1134" w:left="1134" w:header="500" w:footer="500" w:gutter="0"/></w:sectPr></w:body>`) },
    { ten: "word/styles.xml", noi: styles },
    { ten: "word/header1.xml", noi: goc("hdr", dau + ke) },
    { ten: "word/_rels/header1.xml.rels", noi: rels(anhRel) },
    { ten: "word/footer1.xml", noi: goc("ftr", `<w:p><w:pPr><w:pBdr><w:top w:val="single" w:sz="8" w:space="4" w:color="${m.chinh}"/></w:pBdr><w:jc w:val="center"/></w:pPr>${run((tl.phong.coQuan || tl.don_vi) + " · Trang ", { sz: 18, mau: m.phu })}${truong}</w:p>`) },
    ...(logo ? [{ ten: "word/media/logo.png", noi: logo }] : []),
  ]);
}
