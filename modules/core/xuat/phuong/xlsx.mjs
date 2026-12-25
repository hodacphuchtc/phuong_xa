// Mẫu Excel của đơn vị: bìa tổng quan có logo, mỗi mục một trang tính, tiêu đề cột cố định + lọc, thiết lập in A4 có đầu/chân trang.
import { taoZip } from "../../zip.mjs";
import { xml } from "../chung.mjs";

const T = "http://schemas.openxmlformats.org/officeDocument/2006/relationships";
const cotChu = (i) => String.fromCharCode(65 + i);
// kiểu: 0 thường · 1 tiêu đề cột · 2 tiêu đề lớn · 3 số lớn · 4 nhãn · 5 ghi chú · 6 cơ quan · 7 hàng xen kẽ · 8 cảnh báo · 9 giữa
function styles(m) {
  const font = (o) => `<font>${o.b ? "<b/>" : ""}${o.i ? "<i/>" : ""}<sz val="${o.sz ?? 12}"/><color rgb="FF${o.mau ?? m.chu}"/><name val="Times New Roman"/></font>`;
  const fill = (v) => `<fill><patternFill patternType="solid"><fgColor rgb="FF${v}"/></patternFill></fill>`;
  const canh = (h, v = "center") => `<alignment horizontal="${h}" vertical="${v}" wrapText="1"/>`;
  const xf = (f, fi, b, a) => `<xf numFmtId="0" fontId="${f}" fillId="${fi}" borderId="${b}" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1">${a}</xf>`;
  const k = (ten) => `<${ten} style="thin"><color rgb="FF${m.vien}"/></${ten}>`;
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><fonts count="8">${font({})}${font({ b: 1, mau: "FFFFFF" })}${font({ b: 1, sz: 18, mau: m.chinh })}${font({ b: 1, sz: 20, mau: m.chinh })}${font({ b: 1, mau: m.phu })}${font({ i: 1, sz: 11, mau: m.phu })}${font({ b: 1, sz: 13, mau: m.chinh })}${font({ b: 1, mau: "B91C1C" })}</fonts><fills count="5"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill>${fill(m.chinh)}${fill(m.nhat)}${fill(m.nen)}</fills><borders count="2"><border><left/><right/><top/><bottom/><diagonal/></border><border>${k("left")}${k("right")}${k("top")}${k("bottom")}<diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="10">${xf(0, 0, 1, canh("general", "top"))}${xf(1, 2, 1, canh("center"))}${xf(2, 0, 0, '<alignment vertical="center"/>')}${xf(3, 3, 1, canh("center"))}${xf(4, 3, 1, canh("left"))}${xf(5, 0, 0, '<alignment vertical="center"/>')}${xf(6, 0, 0, '<alignment vertical="center"/>')}${xf(0, 4, 1, canh("general", "top"))}${xf(7, 0, 0, '<alignment vertical="center"/>')}${xf(0, 0, 1, canh("center", "top"))}</cellXfs></styleSheet>`;
}
const o = (c, r, v, s) => (v === "" || v == null ? `<c r="${cotChu(c)}${r}" s="${s}"/>` : typeof v === "number" ? `<c r="${cotChu(c)}${r}" s="${s}"><v>${v}</v></c>` : `<c r="${cotChu(c)}${r}" s="${s}" t="inlineStr"><is><t xml:space="preserve">${xml(v)}</t></is></c>`);
const so = (v) => (/^\d+$/.test(v) ? +v : v);

export function xlsxMau(tl) {
  const logo = tl.phong.logo, nhan = tl.nhan.join(" · "), tq = tl.phong.coQuan || tl.don_vi;
  const dau = (t) => `&amp;L&amp;"Times New Roman,Bold"${xml(t.replace(/&/g, "và"))}`;
  // hàng: { o: [[giá trị, kiểu]], cao? }
  const sheet = (hang, rong, { dong = 0, loc = false, gop = [], ve = false } = {}) => {
    const R = hang.map((h, i) => `<row r="${i + 1}"${h.cao ? ` ht="${h.cao}" customHeight="1"` : ""}>${(h.o ?? []).map(([v, s], c) => o(c, i + 1, v, s ?? 0)).join("")}</row>`).join("");
    return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="${T}"><sheetPr><tabColor rgb="FF${tl.phong.mau.chinh}"/><pageSetUpPr fitToPage="1"/></sheetPr><sheetViews><sheetView workbookViewId="0" showGridLines="0">${dong ? `<pane ySplit="${dong}" topLeftCell="A${dong + 1}" activePane="bottomLeft" state="frozen"/>` : ""}</sheetView></sheetViews><sheetFormatPr defaultRowHeight="18"/><cols>${rong.map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"/>`).join("")}</cols><sheetData>${R}</sheetData>${loc ? `<autoFilter ref="A${dong}:${cotChu(rong.length - 1)}${hang.length}"/>` : ""}${gop.length ? `<mergeCells count="${gop.length}">${gop.map((g) => `<mergeCell ref="${g}"/>`).join("")}</mergeCells>` : ""}<printOptions horizontalCentered="1"/><pageMargins left="0.5" right="0.5" top="0.8" bottom="0.7" header="0.3" footer="0.3"/><pageSetup paperSize="9" orientation="landscape" fitToWidth="1" fitToHeight="0"/><headerFooter><oddHeader>${dau(tq)}${nhan ? `&amp;R${xml(nhan)}` : ""}</oddHeader><oddFooter>&amp;CTrang &amp;P / &amp;N</oddFooter></headerFooter>${ve ? '<drawing r:id="rId1"/>' : ""}</worksheet>`;
  };
  const trang = [], ten = new Set();
  const them = (t, x) => { let s = t.replace(/[\\/?*[\]:]/g, " ").slice(0, 28).trim() || "Trang", g = s, k = 2; while (ten.has(g)) g = `${s} ${k++}`; ten.add(g); trang.push({ ten: g, x }); };

  // Trang bìa / tổng quan: cột A dành cho logo
  const bia = [{ o: [["", 5], [tl.phong.capTren, 5]], cao: 22 }, { o: [["", 5], [tq, 6]], cao: 22 }, { o: [["", 5], [tl.tieu_de, 2]], cao: 30 }, { o: [["", 5], [tl.phu_de, 5]] },
    { o: [["", 5], [`${tl.phong.diaDanh ? tl.phong.diaDanh + ", " : ""}${tl.ngay}`, 5]] }, { o: [["", 5], [nhan, 8]] }];
  const cuoiBia = [];
  if (tl.so.length) cuoiBia.push({}, { o: [["", 5], ["Chỉ số", 1], ["Giá trị", 1]] }, ...tl.so.map((s) => ({ o: [["", 5], [s.nhan, 4], [so(s.so), 3]], cao: 30 })));
  if (tl.bieu_do) cuoiBia.push({}, { o: [["", 5], [tl.bieu_do.tieu_de, 6]] }, { o: [["", 5], ["Mốc", 1], ["Giao", 1], ["Hoàn thành", 1]] }, ...tl.bieu_do.cot.map((c) => ({ o: [["", 5], [c.nhan, 4], [c.giao, 9], [c.xong, 9]] })));
  cuoiBia.push({}, { o: [["", 5], ["Nội dung trong tệp", 1], ["Số mục", 1]] }, ...tl.phan.map((ph) => ({ o: [["", 5], [ph.tieu_de, 0], [(ph.the ?? ph.hang).length, 9]] })), ...(tl.nguon.length ? [{ o: [["", 5], ["Tài liệu nguồn", 0], [tl.nguon.length, 9]] }] : []));
  them("Tổng quan", sheet([...bia, ...cuoiBia], [16, 52, 16, 16], { ve: !!logo }));

  for (const ph of tl.phan) {
    const cot = ph.kieu === "the" ? ["STT", "Nội dung", "Nguồn"] : ph.cot;
    const hang = ph.kieu === "the" ? ph.the.map((t) => [String(t.so), t.noi, t.nguon.map((n) => `[${n}]`).join(" ")]) : ph.hang;
    const rong = ph.kieu === "the" ? [8, 110, 12] : (ph.rong ?? cot.map(() => 1 / cot.length)).map((f) => Math.max(8, Math.round(f * 140)));
    them(ph.tieu_de, sheet([{ o: [[ph.tieu_de, 2]], cao: 28 }, { o: [[ph.ghi_chu || tl.phu_de, 5]] }, { o: cot.map((c) => [c, 1]), cao: 24 },
      ...hang.map((r, k) => ({ o: r.map((c, i) => [i === 0 ? so(c) : c, i === 0 ? 9 : k % 2 ? 7 : 0]), cao: Math.max(20, Math.max(...r.map((c, i) => Math.ceil(String(c).length / Math.max(1, rong[i] * 1.05)))) * 17) }))], rong, { dong: 3, loc: hang.length > 0 }));
  }
  if (tl.nguon.length) them("Tài liệu nguồn", sheet([{ o: [["Tài liệu nguồn", 2]], cao: 28 }, {}, { o: ["Số", "Tài liệu", "Thuộc kho", "Ngày"].map((c) => [c, 1]), cao: 24 }, ...tl.nguon.map((n) => ({ o: [[n.so, 9], [n.ten, 0], [n.kho, 0], [n.ngay, 9]] }))], [8, 80, 28, 16], { dong: 3 }));

  const rels = (r) => `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${r}</Relationships>`;
  const rel = (i, loai, dich) => `<Relationship Id="rId${i}" Type="${T}/${loai}" Target="${dich}"/>`;
  const ov = (n, l) => `<Override PartName="/xl/${n}" ContentType="application/vnd.openxmlformats-officedocument.${l}+xml"/>`;
  const veLogo = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><xdr:wsDr xmlns:xdr="http://schemas.openxmlformats.org/drawingml/2006/spreadsheetDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="${T}"><xdr:oneCellAnchor><xdr:from><xdr:col>0</xdr:col><xdr:colOff>76200</xdr:colOff><xdr:row>0</xdr:row><xdr:rowOff>38100</xdr:rowOff></xdr:from><xdr:ext cx="950000" cy="950000"/><xdr:pic><xdr:nvPicPr><xdr:cNvPr id="1" name="Logo"/><xdr:cNvPicPr/></xdr:nvPicPr><xdr:blipFill><a:blip r:embed="rId1"/><a:stretch><a:fillRect/></a:stretch></xdr:blipFill><xdr:spPr><a:prstGeom prst="ellipse"><a:avLst/></a:prstGeom></xdr:spPr></xdr:pic><xdr:clientData/></xdr:oneCellAnchor></xdr:wsDr>`;
  return taoZip([
    { ten: "[Content_Types].xml", noi: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="png" ContentType="image/png"/>${ov("workbook.xml", "spreadsheetml.sheet.main")}${ov("styles.xml", "spreadsheetml.styles")}${trang.map((_, i) => ov(`worksheets/sheet${i + 1}.xml`, "spreadsheetml.worksheet")).join("")}${logo ? ov("drawings/drawing1.xml", "drawing") : ""}</Types>` },
    { ten: "_rels/.rels", noi: rels(rel(1, "officeDocument", "xl/workbook.xml")) },
    { ten: "xl/workbook.xml", noi: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="${T}"><sheets>${trang.map((s, i) => `<sheet name="${xml(s.ten)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join("")}</sheets></workbook>` },
    { ten: "xl/_rels/workbook.xml.rels", noi: rels(trang.map((_, i) => rel(i + 1, "worksheet", `worksheets/sheet${i + 1}.xml`)).join("") + rel(trang.length + 1, "styles", "styles.xml")) },
    { ten: "xl/styles.xml", noi: styles(tl.phong.mau) },
    ...trang.map((s, i) => ({ ten: `xl/worksheets/sheet${i + 1}.xml`, noi: s.x })),
    ...(logo ? [{ ten: "xl/worksheets/_rels/sheet1.xml.rels", noi: rels(rel(1, "drawing", "../drawings/drawing1.xml")) }, { ten: "xl/drawings/drawing1.xml", noi: veLogo },
      { ten: "xl/drawings/_rels/drawing1.xml.rels", noi: rels(rel(1, "image", "../media/logo.png")) }, { ten: "xl/media/logo.png", noi: logo }] : []),
  ]);
}
