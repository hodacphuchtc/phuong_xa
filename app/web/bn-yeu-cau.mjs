// Nhận biết yêu cầu tạo tệp gõ trong cửa sổ chat (“xuất file Word”, “tạo PDF về …”). Hàm thuần, không phụ thuộc giao diện.
const DUOI = { word: "docx", docx: "docx", excel: "xlsx", xlsx: "xlsx", powerpoint: "pptx", pptx: "pptx", pdf: "pdf", html: "html" };
// Chỉ nhận lời SAI BẢO: động từ ở đầu câu (sau “hãy/giúp tôi/cho tôi”) hoặc sau dấu ngắt / “rồi”. Câu hỏi nhắc tới tệp thì không tính.
const YEU_CAU = /(?:^\s*(?:(?:hãy|vui lòng|làm ơn|giúp(?: tôi| mình)?|cho (?:tôi|mình))\s+)*|(?:[,;.]|\srồi)\s*(?:hãy\s+)?)(?!làm\s+(?:sao|thế))(?:tạo|xuất|làm|soạn|tải|lập|chuyển)\s[^.?!,;]{0,60}?(?<![\p{L}\p{N}])(word|docx|excel|xlsx|powerpoint|pptx|pdf|html)(?![\p{L}\p{N}])/iu;
const CHU_DEM = new Set(("hãy giúp giùm tôi mình cho tạo xuất làm soạn tải lập gửi chuyển ra một 1 file tệp bản dạng định sang thành " +
  "câu trả lời nội dung trên này đó vừa rồi nhé đi với được không vui lòng làm ơn slide").split(" "));
const tachChu = (s) => s.toLowerCase().split(/[\s.,!?:;]+/).filter(Boolean);
const laDem = (s) => tachChu(s).every((c) => CHU_DEM.has(c) || DUOI[c]);

/** Định dạng người dùng muốn tạo, hoặc null nếu câu không yêu cầu tạo tệp. */
export function dinhDangYeuCau(cau) {
  const m = YEU_CAU.exec(String(cau ?? "").normalize("NFC"));
  return m ? DUOI[m[1].toLowerCase()] : null;
}

/** Câu chỉ bảo tạo tệp (không hỏi gì thêm) → dùng lại câu trả lời ngay trước. */
export function chiXinTep(cau) {
  return laDem(String(cau ?? "").normalize("NFC"));
}

/** Phần chủ đề để đi tìm: bỏ cụm “tạo file Word về…” nếu cụm đó chỉ gồm chữ đệm; không thì giữ nguyên câu. */
export function chuDe(cau) {
  const s = String(cau ?? "").normalize("NFC"), m = YEU_CAU.exec(s);
  if (!m || !laDem(m[0])) return s;
  const con = (s.slice(0, m.index) + " " + s.slice(m.index + m[0].length)).trim().replace(/^(?:về|cho|của)\s+/i, "").replace(/[\s,;]+$/, "");
  return con && !laDem(con) ? con : s;
}
