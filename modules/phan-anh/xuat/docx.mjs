import { esc, zip, XML, tenTep, GHI_CHU, dongTin } from "./chung.mjs";
import { ngayVN } from "./bao-cao.mjs";
const W = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"';
const chay = (t, o = {}) => `<w:r><w:rPr>${o.b ? "<w:b/>" : ""}${o.mau ? `<w:color w:val="${o.mau}"/>` : ""}${o.cd ? `<w:sz w:val="${o.cd}"/>` : ""}</w:rPr><w:t xml:space="preserve">${esc(t)}</w:t></w:r>`;
const doan = (nd, o = {}) => `<w:p><w:pPr>${o.kieu ? `<w:pStyle w:val="${o.kieu}"/>` : ""}<w:spacing w:after="${o.sau ?? 80}"/></w:pPr>${nd}</w:p>`;
const o = (t, b) => `<w:tc><w:tcPr><w:tcW w:w="0" w:type="auto"/>${b ? '<w:shd w:val="clear" w:color="auto" w:fill="E0E7FF"/>' : ""}</w:tcPr>${doan(chay(t, { b }), { sau: 20 })}</w:tc>`;
const bang = (hang) => `<w:tbl><w:tblPr><w:tblW w:w="5000" w:type="pct"/><w:tblBorders>${["top", "left", "bottom", "right", "insideH", "insideV"].map((k) => `<w:${k} w:val="single" w:sz="4" w:color="94A3B8"/>`).join("")}</w:tblBorders></w:tblPr>${hang.map((r, i) => `<w:tr>${r.map((c) => o(String(c), i === 0)).join("")}</w:tr>`).join("")}</w:tbl>${doan("")}`;
export function dungDocx(bc) {
  const th = bc.tongHop, MAU = { cao: "B91C1C", "trung-binh": "B45309", thap: "475569" };
  const goc = [
    doan(chay("BÁO CÁO THÔNG TIN TIÊU CỰC CẦN XEM XÉT", { b: 1, cd: 32, mau: "1E3A8A" }), { kieu: "Heading1" }),
    doan(chay(`${bc.donVi} · ${bc.nhanKhoang} · lập ngày ${ngayVN(bc.hom)} · ${th.tong} tin`)),
    doan(chay(GHI_CHU, { mau: "92400E" })),
    doan(chay("I. TỔNG HỢP", { b: 1, cd: 26, mau: "1E3A8A" }), { kieu: "Heading2" }),
    bang([["Mức độ", "Số tin"], ...th.theoMucDo.map((x) => [x.ten, x.so])]),
    th.theoKenh.length ? bang([["Kênh", "Số tin"], ...th.theoKenh.map((x) => [x.ten, x.so])]) : "",
    th.theoChuDe.length ? bang([["Chủ đề", "Số tin"], ...th.theoChuDe.map((x) => [x.ten, x.so])]) : "",
    th.theoNguon.length ? bang([["Nguồn", "Số tin"], ...th.theoNguon.map((x) => [x.ten, x.so])]) : "",
    th.theoNgay.length ? bang([["Ngày", "Số tin"], ...th.theoNgay.map((x) => [ngayVN(x.ten), x.so])]) : "",
    bc.danhTinh && th.nguoiPhanAnh.length ? doan(chay("Người phản ánh (thông tin công khai)", { b: 1 })) + bang([["Tên / tài khoản", "Liên hệ do chính họ đăng", "Kênh", "Số bài"], ...th.nguoiPhanAnh.map((n) => [n.ten, n.lien_he || "—", n.kenh, n.so_bai])]) : "",
    doan(chay("II. CHI TIẾT TỪNG TIN", { b: 1, cd: 26, mau: "1E3A8A" }), { kieu: "Heading2" }),
    ...(bc.tin.length ? bc.tin.flatMap((t, i) => [doan(chay(`${i + 1}. ${t.tieu_de}`, { b: 1, cd: 24, mau: MAU[t.muc_do] }), { kieu: "Heading3" }),
      ...dongTin(t, bc.danhTinh).map(([k, v]) => doan(chay(k + ": ", { b: 1 }) + chay(v)))]) : [doan(chay("Không có tin trong khoảng này."))]),
  ].join("");
  const tai = XML + `<w:document ${W}><w:body>${goc}<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1134" w:right="1134" w:bottom="1134" w:left="1134" w:header="567" w:footer="567" w:gutter="0"/></w:sectPr></w:body></w:document>`;
  const kieu = XML + `<w:styles ${W}><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Times New Roman" w:hAnsi="Times New Roman" w:cs="Times New Roman" w:eastAsia="Times New Roman"/><w:sz w:val="26"/><w:lang w:val="vi-VN"/></w:rPr></w:rPrDefault></w:docDefaults>
<w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/></w:style>
${[["Heading1", 1], ["Heading2", 2], ["Heading3", 3]].map(([id, n]) => `<w:style w:type="paragraph" w:styleId="${id}"><w:name w:val="heading ${n}"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:pPr><w:keepNext/><w:spacing w:before="200" w:after="100"/><w:outlineLvl w:val="${n - 1}"/></w:pPr></w:style>`).join("")}</w:styles>`;
  return zip([
    ["[Content_Types].xml", XML + '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/></Types>'],
    ["_rels/.rels", XML + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>'],
    ["word/_rels/document.xml.rels", XML + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>'],
    ["word/document.xml", tai], ["word/styles.xml", kieu]]);
}
export const tenDocx = (bc) => tenTep(bc, "docx");
