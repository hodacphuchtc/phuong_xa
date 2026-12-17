// Ẩn danh hóa dữ liệu cá nhân TRƯỚC khi gửi bất kỳ dịch vụ AI ngoài (BRD mục 5.3).
const MAU = [
  [/\b\d{12}\b/g, "[CCCD]"],
  [/\b\d{9}\b/g, "[CMND]"],
  [/(?:\+84|0)(?:[\s.-]?\d){9,10}\b/g, "[SĐT]"],
  [/[\w.+-]+@[\w-]+\.[\w.-]+/g, "[EMAIL]"],
    [/(?<![\p{L}])(?:Ông|Bà|ông|bà|Anh|Chị|anh|chị)\s+(?:\p{Lu}\p{Ll}+\s?){2,4}/gu, "[HỌ TÊN]"],
];
export function anDanh(text) {
  return MAU.reduce((t, [re, thay]) => t.replace(re, thay), String(text ?? ""));
}
