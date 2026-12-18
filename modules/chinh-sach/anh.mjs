import { cfg } from "./cau-hinh.mjs";

// Lời nhắc vẽ ảnh minh họa cho ChatGPT (qua GPM) — MỘT DÒNG, KHÔNG đưa tiêu đề/tên đơn vị/dữ liệu thật vào lời nhắc
// (gpm-dieu-khien.md điều 4): chỉ dùng CHỦ ĐỀ chung khớp từ khóa trong config; ảnh không chứa chữ để khỏi sai dấu tiếng Việt.
export function chuDeCuaTin(tin) {
  const van = `${tin.tieu_de} ${tin.tom_tat ?? ""}`.normalize("NFC").toLowerCase();
  return cfg.chuDeUuTien.filter((k) => van.includes(k.normalize("NFC").toLowerCase())).slice(0, 2);
}
export function loiNhacAnh(tin, kieu = "chan-that") {
  const cd = chuDeCuaTin(tin);
  const chu = cd.length ? cd.join(" và ") : "hoạt động của chính quyền địa phương";
  const khong = "KHÔNG có chữ, KHÔNG có logo, KHÔNG có người thật nhận ra được, tỉ lệ 16:9";
  const dong = kieu === "minh-hoa"
    ? `Tranh minh họa phẳng, hiện đại, tông màu chàm và xanh ngọc, chủ đề "${chu}" trong đời sống phường xã Việt Nam, bố cục gọn, ${khong}.`
    : `Ảnh chụp báo chí chân thực, ánh sáng tự nhiên, máy ảnh full-frame, độ chi tiết cao, bối cảnh phường xã Việt Nam liên quan chủ đề "${chu}", ${khong}.`;
  return dong.replace(/[\r\n]+/g, " ");
}
export const DUOI_ANH = /\.(png|jpe?g|webp)$/i;
