// Sổ dịch vụ: kênh DUY NHẤT để module này gọi module khác (module-boundaries rule 2).
// Module đăng ký hàm có tên "<module>.<hành động>"; module khác gọi qua goi(), không import trực tiếp.
const kho = new Map();
export function dangKy(ten, fn) { kho.set(ten, fn); }
export function goi(ten, ...args) {
  const fn = kho.get(ten);
  if (!fn) throw new Error(`Dịch vụ chưa đăng ký: ${ten}`);
  return fn(...args);
}
export const coDichVu = (ten) => kho.has(ten);
export function xoaTatCa() { kho.clear(); }
