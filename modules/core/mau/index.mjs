// Mở tệp mẫu Office của người dùng để điền tại chỗ. Trả mô hình chung { duoi, bang, doan, ket() → Buffer }.
import { taoZip } from "../zip.mjs";
import { docZip } from "./zip-doc.mjs";
import { mauDocx, mauPptx } from "./chu.mjs";
import { mauXlsx } from "./bang-tinh.mjs";

export const DUOI_MAU = ["docx", "xlsx", "pptx"];
const MO = { docx: mauDocx, xlsx: mauXlsx, pptx: mauPptx };

export function moMau(duoi, buf) {
  const tep = docZip(buf);
  const m = MO[duoi](tep);
  m.coBieuDo = [...tep.keys()].some((k) => /\/charts\/chart\d+\.xml$/.test(k));
  m.ket = () => taoZip([...m.xuat()].map(([ten, noi]) => ({ ten, noi })));
  return m;
}
