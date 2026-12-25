// Một cửa cho 5 định dạng theo mẫu đơn vị. `m` là cùng mô hình báo cáo mà bộ ghi cũ đang nhận.
import { chuanHoa, mauDonVi } from "./chung.mjs";
import { htmlMau } from "./html.mjs";
import { docxMau } from "./docx.mjs";
import { pptxMau } from "./pptx.mjs";
import { xlsxMau } from "./xlsx.mjs";
import { pdfTuHtml } from "../pdf.mjs";
import { createHash } from "node:crypto";
import { JS } from "./html-tai-nguyen.mjs";

// Tệp HTML xuất ra chỉ được chạy đúng đoạn mã trình chiếu của mẫu (theo mã băm), không tải gì từ ngoài.
export const CSP_TRINH_CHIEU = `default-src 'none'; script-src 'sha256-${createHash("sha256").update(JS).digest("base64")}'; style-src 'unsafe-inline'; img-src data:`;

export async function xuatTheoMau(goc, maDonVi, m, dinhDang) {
  const tl = chuanHoa(m, mauDonVi(goc, maDonVi));
  if (dinhDang === "html") return htmlMau(tl);
  if (dinhDang === "pdf") return pdfTuHtml(htmlMau(tl));
  return { docx: docxMau, pptx: pptxMau, xlsx: xlsxMau }[dinhDang](tl);
}
