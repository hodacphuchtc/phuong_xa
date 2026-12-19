export const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
// Ký tự điều khiển không hợp lệ trong XML 1.0 → bỏ, rồi escape.
export const xml = (s) => esc(String(s ?? "").replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "")).replace(/'/g, "&apos;");
export const DINH_DANG = {
  html: { duoi: "html", loai: "text/html; charset=utf-8" },
  docx: { duoi: "docx", loai: "application/vnd.openxmlformats-officedocument.wordprocessingml.document" },
  xlsx: { duoi: "xlsx", loai: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" },
  pptx: { duoi: "pptx", loai: "application/vnd.openxmlformats-officedocument.presentationml.presentation" },
  pdf: { duoi: "pdf", loai: "application/pdf" },
};
