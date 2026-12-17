import cfg from "./cau-hinh.mjs";

// Cổng độ mật tại cửa nạp. Mật nhà nước KHÔNG được vào hệ thống nối Internet/AI đám mây (Luật Bảo vệ bí mật nhà nước 2018).
// Chặn 2 lớp: (1) nhãn người nạp khai; (2) dấu hiệu ngay trong nội dung (phòng khi khai nhầm "thường").
const DAU_HIEU = [
  /^\s*(TUYỆT\s+MẬT|TỐI\s+MẬT|MẬT)\s*$/m,
  /Độ\s+mật\s*[:：]\s*(Tuyệt\s+mật|Tối\s+mật|Mật)\b/i,
  /^\s*(TUYỆT\s+MẬT|TỐI\s+MẬT)\b.*$/m,
];
const chuan = (s) => String(s ?? "").normalize("NFC").trim().toLowerCase();

export function kiemTraNap({ do_mat, noi_dung = "", ten_tep = "" }) {
  const nhan = chuan(do_mat);
  if (!nhan) return { ok: false, ly_do: "Thiếu nhãn độ mật — bắt buộc khai trước khi nạp." };
  if (cfg.doMat.matNhaNuoc.includes(nhan)) return { ok: false, ly_do: "Tài liệu mật nhà nước KHÔNG được nạp vào hệ thống này." };
  if (!cfg.doMat.hopLe.includes(nhan)) return { ok: false, ly_do: `Nhãn độ mật không hợp lệ (hợp lệ: ${cfg.doMat.hopLe.join(", ")}).` };
  const gop = `${ten_tep}\n${noi_dung}`;
  if (DAU_HIEU.some((re) => re.test(gop))) return { ok: false, ly_do: "Nội dung có dấu hiệu mật nhà nước dù nhãn khai khác — từ chối, hãy kiểm tra lại." };
  return { ok: true };
}
