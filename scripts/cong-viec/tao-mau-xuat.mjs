// Tạo các biểu mẫu xuất MẪU (số liệu giả) vào UI/mau-xuat/ để duyệt trình bày: node scripts/cong-viec/tao-mau-xuat.mjs
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { moHinhMau } from "../../modules/cong-viec/xuat/mau-tim-kiem.mjs";
import { htmlBaoCao } from "../../modules/cong-viec/xuat/html.mjs";
import { docxBaoCao } from "../../modules/cong-viec/xuat/docx.mjs";
import { xlsxBaoCao } from "../../modules/cong-viec/xuat/xlsx.mjs";
import { pptxBaoCao } from "../../modules/cong-viec/xuat/pptx.mjs";
import { pdfTuHtml } from "../../modules/cong-viec/xuat/pdf.mjs";

const ra = join(process.cwd(), "UI", "mau-xuat");
mkdirSync(ra, { recursive: true });
const m = moHinhMau(), html = htmlBaoCao(m);
writeFileSync(join(ra, "mau-tim-kiem.html"), html);
writeFileSync(join(ra, "mau-tim-kiem.docx"), docxBaoCao(m));
writeFileSync(join(ra, "mau-tim-kiem.xlsx"), xlsxBaoCao(m));
writeFileSync(join(ra, "mau-tim-kiem.pptx"), pptxBaoCao(m));
writeFileSync(join(ra, "mau-tim-kiem.pdf"), await pdfTuHtml(html));
console.log("Đã tạo 5 biểu mẫu mẫu tại", ra);
