import { crc32, deflateRawSync } from "node:zlib";
import { ngayVN } from "./bao-cao.mjs";
export const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "");
export const tenTep = (bc, duoi) => `phan-anh-${bc.donVi.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/gi, "d").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")}-${bc.hom}.${duoi}`;
// Các dòng "nhãn: nội dung" của một tin (dùng cho Word, PowerPoint, Excel)
export const dongTin = (t, danhTinh) => [
  ["Mức độ", t.muc_do_ten], ["Ngày đăng", ngayVN(t.ngay_dang)], ["Kênh · nguồn", `${t.kenh} · ${t.nguon_ten}`], ["Chủ đề", t.chu_de],
  ["Tóm tắt", t.tom_tat], ["Vì sao ảnh hưởng điều hành", t.anh_huong], ["Gợi ý hướng xử lý (tham khảo)", t.goi_y], ["Liên kết nguồn", t.link_nguon],
  ...(danhTinh ? [["Người phản ánh (công khai)", t.nguoi_phan_anh], ["Liên hệ (do chính họ đăng công khai)", t.lien_he]] : []),
].filter(([, v]) => v);
export const GHI_CHU = "Tài liệu nội bộ — chỉ Chủ tịch xem. Nguồn là nội dung công khai, chưa kiểm chứng; gợi ý xử lý chỉ để tham khảo.";

// ---- Ghi tệp ZIP (Office Open XML) bằng Node thuần ----
export function zip(tep) { // tep: [[tên, chuỗi|Buffer]]
  const phan = [], trungTam = []; let vt = 0;
  const NGAY_DOS = (2026 - 1980) << 9 | 1 << 5 | 1;
  for (const [ten, nd] of tep) {
    const t = Buffer.from(ten), d = Buffer.isBuffer(nd) ? nd : Buffer.from(nd, "utf8"), n = deflateRawSync(d), c = crc32(d) >>> 0;
    const dau = Buffer.alloc(30); dau.writeUInt32LE(0x04034b50, 0); dau.writeUInt16LE(20, 4); dau.writeUInt16LE(0x0800, 6); dau.writeUInt16LE(8, 8); dau.writeUInt16LE(0, 10); dau.writeUInt16LE(NGAY_DOS, 12);
    dau.writeUInt32LE(c, 14); dau.writeUInt32LE(n.length, 18); dau.writeUInt32LE(d.length, 22); dau.writeUInt16LE(t.length, 26);
    const tt = Buffer.alloc(46); tt.writeUInt32LE(0x02014b50, 0); tt.writeUInt16LE(20, 4); tt.writeUInt16LE(20, 6); tt.writeUInt16LE(0x0800, 8); tt.writeUInt16LE(8, 10); tt.writeUInt16LE(0, 12); tt.writeUInt16LE(NGAY_DOS, 14);
    tt.writeUInt32LE(c, 16); tt.writeUInt32LE(n.length, 20); tt.writeUInt32LE(d.length, 24); tt.writeUInt16LE(t.length, 28); tt.writeUInt32LE(vt, 42);
    phan.push(dau, t, n); trungTam.push(tt, t); vt += 30 + t.length + n.length;
  }
  const tt = Buffer.concat(trungTam), cuoi = Buffer.alloc(22);
  cuoi.writeUInt32LE(0x06054b50, 0); cuoi.writeUInt16LE(tep.length, 8); cuoi.writeUInt16LE(tep.length, 10); cuoi.writeUInt32LE(tt.length, 12); cuoi.writeUInt32LE(vt, 16);
  return Buffer.concat([...phan, tt, cuoi]);
}
export const XML = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';
