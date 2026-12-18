import { existsSync, lstatSync } from "node:fs";
import { join } from "node:path";
import { chuoiPhamVi } from "./pham-vi.mjs";

// Đường dẫn bộ não (vault) của một người hỏi — ADR-004. Tính từ CÂY trong DB theo đơn vị của PHIÊN ĐÃ XÁC THỰC:
//   [vault đơn vị mình] + [vault chung của từng cấp trên trực tiếp (thành phố)] + [vault chung cả nước].
// Bố cục mới: BO_NAO/don-vi/<ma> · BO_NAO/chung/tinh-tp/<ma> · BO_NAO/chung/quoc-gia
// Tương thích bố cục cũ: BO_NAO/<ma> (đơn vị) · BO_NAO/CHUNG (cả nước). Vault cả nước LUÔN được xét (mọi phường đều thấy tin cả nước).
export function lopVault(cap, ma) {
  if (cap === "quoc-gia") return [["chung", "quoc-gia"], ["CHUNG"]];
  if (cap === "tinh-tp") return [["chung", "tinh-tp", ma]];
  return [["don-vi", ma], [ma]];
}
const NHAN = { "phuong-xa": "Bộ não đơn vị", "tinh-tp": "Văn bản chung của thành phố", "quoc-gia": "Văn bản chung (Nhà nước)" };
const thuong = (p) => { try { return !lstatSync(p).isSymbolicLink() && lstatSync(p).isDirectory(); } catch { return false; } };

export function duongNao(db, nguoi, goc) {
  const bn = join(goc, "BO_NAO");
  const chuoi = chuoiPhamVi(db, nguoi.ma_don_vi);
  const cap = db.prepare("SELECT cap FROM dv_don_vi WHERE ma = ?");
  const kq = [];
  const them = (capNut, ma, nhan) => {
    const p = lopVault(capNut, ma).map((seg) => join(bn, ...seg)).find((x) => existsSync(x) && thuong(x));
    if (p) kq.push({ duong: p, nhan, cap: capNut, ma });
  };
  chuoi.forEach((ma, i) => {
    const c = cap.get(ma)?.cap;
    if (c === "phuong-xa" && i === 0) them(c, ma, NHAN[c]);       // vault đơn vị: chỉ của CHÍNH mình
    else if (c === "tinh-tp") them(c, ma, `${NHAN[c]}`);
  });
  // Cả nước: luôn xét, kể cả khi đơn vị chưa được gán cha trong cây (CSDL cũ) — tin cả nước mọi phường đều thấy.
  them("quoc-gia", chuoi.find((m) => cap.get(m)?.cap === "quoc-gia") ?? "quoc-gia", NHAN["quoc-gia"]);
  return kq;
}

// Thư mục vault của MỘT nút trong cây (để GHI khi nạp bộ não). Chỉ trả đường dẫn ĐÃ TỒN TẠI, không symlink; không có → null (không tự tạo vault).
export function duongVaultCuaNut(db, goc, ma) {
  const cap = db.prepare("SELECT cap FROM dv_don_vi WHERE ma = ?").get(ma)?.cap;
  if (!cap || cap === "he-thong") return null;
  const bn = join(goc, "BO_NAO");
  return lopVault(cap, ma).map((seg) => join(bn, ...seg)).find((x) => existsSync(x) && thuong(x)) ?? null;
}
