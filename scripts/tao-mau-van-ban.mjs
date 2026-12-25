// Tạo bộ tệp mẫu (DỮ LIỆU GIẢ) theo mẫu đơn vị để duyệt trình bày: node scripts/tao-mau-van-ban.mjs [mã-đơn-vị]
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { xuatTheoMau } from "../modules/core/xuat/phuong/index.mjs";

const goc = fileURLToPath(new URL("..", import.meta.url)), ma = process.argv[2] ?? "huong-tra";
const chung = { don_vi: "Phường Hương Trà", ngay_lap: "2026-12-25", mau: true };
const traCuu = { ...chung, tieu_de: "Tổng hợp nội dung chỉ đạo", phu_de: "Nội dung hỏi: “tóm tắt chỉ đạo về cải cách thủ tục hành chính” (ví dụ)", rieng: true,
  chan: "Trợ lý AI tổng hợp từ bộ não, có nguồn; hãy đối chiếu bản gốc trước khi dùng",
  muc: [
    { tieu_de: "I. Nội dung trả lời", cot: ["STT", "Nội dung", "Nguồn"], hang: [
      ["1", "Tồn tại chính được nêu là việc theo dõi, đôn đốc giải quyết hồ sơ chưa thường xuyên, một số chỉ tiêu chậm được khắc phục.", "[1]"],
      ["2", "Yêu cầu các phòng, ban tập trung xử lý dứt điểm hồ sơ tồn đọng, hồ sơ sắp đến hạn và quá hạn trước ngày 30/12/2026.", "[1]"],
      ["3", "Chủ tịch UBND phường trực tiếp lãnh đạo, chỉ đạo và phân công rõ trách nhiệm cho từng bộ phận.", "[1]"],
      ["4", "Văn phòng tổng hợp kết quả, tham mưu báo cáo định kỳ và đột xuất theo yêu cầu của cấp trên.", "[2]"],
      ["5", "Khi có khó khăn, vướng mắc, các đơn vị kịp thời báo cáo để tổng hợp, đề xuất hướng giải quyết.", "[2]"]] },
    { tieu_de: "II. Nguồn trích dẫn", cot: ["Số", "Tài liệu", "Thuộc kho", "Ngày"], hang: [["[1]", "Công văn mẫu về cải cách thủ tục hành chính", "Bộ não đơn vị", "23/12/2026"], ["[2]", "Thông báo mẫu kết luận giao ban", "Bộ não đơn vị", "22/12/2026"]] }] };
const baoCao = { ...chung, tieu_de: "Báo cáo tiến độ công việc tuần", phu_de: "Từ ngày 21/12/2026 đến ngày 25/12/2026", tom_tat: [["Tổng nhiệm vụ", 42], ["Đã hoàn thành", 29], ["Quá hạn", 4]],
  bieu_do: { tieu_de: "Giao và hoàn thành theo tuần", cot: [{ nhan: "Tuần 49", giao: 9, xong: 7 }, { nhan: "Tuần 50", giao: 12, xong: 10 }, { nhan: "Tuần 51", giao: 11, xong: 8 }, { nhan: "Tuần 52", giao: 10, xong: 4 }] },
  muc: [{ tieu_de: "I. Nhiệm vụ cần chú ý", ghi_chu: "Xếp theo mức gấp.", cot: ["STT", "Nhiệm vụ", "Phòng chủ trì", "Hạn", "Trạng thái"], rong: [0.06, 0.46, 0.22, 0.12, 0.14], hang: [
    ["1", "Rà soát hồ sơ thủ tục hành chính quá hạn", "Văn phòng", "26/12/2026", "Quá hạn"],
    ["2", "Hoàn thiện kế hoạch trang trí đón năm mới", "Phòng Văn hóa – Xã hội", "28/12/2026", "Sắp đến hạn"],
    ["3", "Tổng hợp số liệu thu ngân sách quý IV", "Phòng Kinh tế, Hạ tầng và Đô thị", "31/12/2026", "Đang làm"],
    ["4", "Kiểm tra phòng cháy chữa cháy tại chợ", "Công an phường", "30/12/2026", "Đang làm"]] }] };

const dir = join(goc, "OUTPUT", ma, "mau-van-ban");
mkdirSync(dir, { recursive: true });
for (const [ten, m] of [["mau-1-tra-cuu", traCuu], ["mau-2-bao-cao", baoCao]]) for (const dd of ["html", "docx", "pdf", "pptx", "xlsx"]) {
  writeFileSync(join(dir, `${ten}.${dd}`), await xuatTheoMau(goc, ma, m, dd));
  console.log(join(dir, `${ten}.${dd}`));
}
