import { dungHtml } from "./html.mjs";
import { dungDocx } from "./docx.mjs";
import { dungXlsx } from "./xlsx.mjs";
import { dungPptx } from "./pptx.mjs";
import { dungPdf } from "./pdf.mjs";
import { tenTep } from "./chung.mjs";
export const DINH_DANG = {
  html: { loai: "text/html; charset=utf-8" },
  docx: { loai: "application/vnd.openxmlformats-officedocument.wordprocessingml.document" },
  xlsx: { loai: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" },
  pptx: { loai: "application/vnd.openxmlformats-officedocument.presentationml.presentation" },
  pdf: { loai: "application/pdf" },
};
export async function render(dd, bc, opts = {}) {
  const noiDung = dd === "html" ? Buffer.from(dungHtml(bc, opts)) : dd === "docx" ? dungDocx(bc) : dd === "xlsx" ? dungXlsx(bc) : dd === "pptx" ? dungPptx(bc) : await dungPdf(dungHtml(bc));
  return { noiDung, ten: tenTep(bc, dd) };
}
