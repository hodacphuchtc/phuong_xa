// Ngày hệ thống (cho phép giả lập ngày khi demo/test). Mọi nơi cần "hôm nay" PHẢI gọi homNay().
let gia = null;
export const iso = (d) => d.toISOString().slice(0, 10);
export function homNay() {
  if (gia) return gia;
  const d = new Date();
  const p = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`; // theo giờ máy, không UTC
}
export function datNgayGiaLap(s) {
  if (s && !/^\d{4}-\d{2}-\d{2}$/.test(s)) throw new Error("Ngày phải dạng YYYY-MM-DD");
  gia = s || null;
}
export const soNgay = (a, b) => Math.round((Date.UTC(...a.split("-").map((x, i) => (i === 1 ? +x - 1 : +x))) - Date.UTC(...b.split("-").map((x, i) => (i === 1 ? +x - 1 : +x)))) / 864e5); // a - b
export function congNgay(s, n) {
  const [y, m, d] = s.split("-").map(Number);
  return iso(new Date(Date.UTC(y, m - 1, d + n)));
}
export const dinhDangVN = (s) => (s ? s.split("-").reverse().join("/") : "");
export function kyHienTai(s = homNay()) { return s.slice(0, 7); }

// Kỳ báo cáo mặc định = THÁNG TRƯỚC (số liệu tháng hiện tại chưa chốt; hạn nộp báo cáo là ngày N tháng sau).
export function kyBaoCao(s = homNay()) {
  const [y, m] = s.split("-").map(Number);
  return m === 1 ? `${y - 1}-12` : `${y}-${String(m - 1).padStart(2, "0")}`;
}
