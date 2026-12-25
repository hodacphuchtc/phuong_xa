// Đọc ZIP (docx/xlsx/pptx) bằng node:zlib; chặn tệp nén bung quá lớn.
import { inflateRawSync } from "node:zlib";

export function docZip(buf, toiDa = 80 * 1048576) {
  let c = -1;
  for (let i = buf.length - 22; i >= 0 && i >= buf.length - 65557; i--) if (buf.readUInt32LE(i) === 0x06054b50) { c = i; break; }
  if (c < 0) throw new Error("khong-phai-zip");
  const n = buf.readUInt16LE(c + 10);
  let p = buf.readUInt32LE(c + 16), tong = 0;
  const tep = new Map();
  for (let i = 0; i < n; i++) {
    if (buf.readUInt32LE(p) !== 0x02014b50) throw new Error("zip-hong");
    const cach = buf.readUInt16LE(p + 10), nen = buf.readUInt32LE(p + 20), lTen = buf.readUInt16LE(p + 28), lThem = buf.readUInt16LE(p + 30), lGhi = buf.readUInt16LE(p + 32), vt = buf.readUInt32LE(p + 42);
    const ten = buf.toString("utf8", p + 46, p + 46 + lTen);
    const dau = vt + 30 + buf.readUInt16LE(vt + 26) + buf.readUInt16LE(vt + 28), du = buf.subarray(dau, dau + nen);
    if (!ten.endsWith("/")) {
      if (cach !== 0 && cach !== 8) throw new Error("zip-kieu-nen");
      const noi = cach === 0 ? Buffer.from(du) : inflateRawSync(du, { maxOutputLength: Math.max(1, toiDa - tong) });
      if ((tong += noi.length) > toiDa) throw new Error("zip-qua-lon");
      tep.set(ten, noi);
    }
    p += 46 + lTen + lThem + lGhi;
  }
  return tep;
}
