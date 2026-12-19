// Ghi tệp ZIP tối giản (deflate) bằng node:zlib — dùng cho .docx/.xlsx/.pptx, không cần gói ngoài.
import { deflateRawSync, crc32 } from "node:zlib";
export function taoZip(tep) { // tep: [{ ten, noi }]  (noi: string | Buffer)
  const phan = [], trungTam = []; let vt = 0;
  for (const t of tep) {
    const ten = Buffer.from(t.ten, "utf8"), goc = Buffer.from(t.noi, "utf8"), nen = deflateRawSync(goc), crc = crc32(goc);
    const dau = Buffer.alloc(30); dau.writeUInt32LE(0x04034b50, 0); dau.writeUInt16LE(20, 4); dau.writeUInt16LE(0x0800, 6); dau.writeUInt16LE(8, 8);
    dau.writeUInt16LE(0x6000, 10); dau.writeUInt16LE(0x5a21, 12); // giờ/ngày cố định (tái lập)
    dau.writeUInt32LE(crc >>> 0, 14); dau.writeUInt32LE(nen.length, 18); dau.writeUInt32LE(goc.length, 22); dau.writeUInt16LE(ten.length, 26);
    const tt = Buffer.alloc(46); tt.writeUInt32LE(0x02014b50, 0); tt.writeUInt16LE(20, 4); tt.writeUInt16LE(20, 6); tt.writeUInt16LE(0x0800, 8); tt.writeUInt16LE(8, 10);
    tt.writeUInt16LE(0x6000, 12); tt.writeUInt16LE(0x5a21, 14); tt.writeUInt32LE(crc >>> 0, 16); tt.writeUInt32LE(nen.length, 20); tt.writeUInt32LE(goc.length, 24);
    tt.writeUInt16LE(ten.length, 28); tt.writeUInt32LE(vt, 42);
    phan.push(dau, ten, nen); trungTam.push(tt, ten); vt += 30 + ten.length + nen.length;
  }
  const ttBuf = Buffer.concat(trungTam), cuoi = Buffer.alloc(22);
  cuoi.writeUInt32LE(0x06054b50, 0); cuoi.writeUInt16LE(tep.length, 8); cuoi.writeUInt16LE(tep.length, 10); cuoi.writeUInt32LE(ttBuf.length, 12); cuoi.writeUInt32LE(vt, 16);
  return Buffer.concat([...phan, ttBuf, cuoi]);
}
