// Ẩn danh hóa dữ liệu cá nhân TRƯỚC khi gửi bất kỳ dịch vụ AI ngoài (BRD mục 5.3).
// Số đứng liền sau chữ số (kể cả qua dấu chấm/phẩy) là một phần của số tiền/số liệu, KHÔNG phải SĐT.
const TIENG = String.raw`\p{Lu}(?:\p{Ll}+|\p{Lu}+)?(?![\p{L}])`;
const MAU = [
  [/(?<!\d[.,]?)\b\d{12}\b(?![.,]\d)/g, "CCCD"],
  [/(?<!\d[.,]?)\b\d{9}\b(?![.,]\d)/g, "CMND"],
  [/(?<!\d[.,]?)(?:\+84|0)(?:[\s.-]?\d){9,10}\b/g, "SĐT"],
  [/[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g, "EMAIL"],
  // Xưng hô (cả “đồng chí”, “đ/c”) + tên 2–5 tiếng, viết thường đầu hoa hoặc IN HOA
  [new RegExp(`(?<![\\p{L}])(?:[Ôô]ng|ÔNG|[Bb]à|BÀ|[Aa]nh|[Cc]hị|[Đđ]ồng chí|ĐỒNG CHÍ|[Đđ]/[Cc]|Đ/C)[ \\t.:]+${TIENG}(?:[ \\t]+${TIENG}){1,4}`, "gu"), "HỌ TÊN"],
];
/** `bang` (Map, tùy chọn): đánh số nhãn che và nhớ giá trị thật để `moAnDanh` thay lại trên máy này. */
export function anDanh(text, bang) {
  return MAU.reduce((t, [re, ten]) => t.replace(re, (goc) => {
    if (!bang) return `[${ten}]`;
    for (const [nhan, v] of bang) if (v === goc) return nhan;
    const nhan = `[${ten} ${bang.size + 1}]`; bang.set(nhan, goc); return nhan;
  }), String(text ?? "").normalize("NFC"));
}
export const moAnDanh = (text, bang) => String(text ?? "").replace(/\[(?:CCCD|CMND|SĐT|EMAIL|HỌ TÊN) \d+\]/g, (n) => bang.get(n) ?? n);
