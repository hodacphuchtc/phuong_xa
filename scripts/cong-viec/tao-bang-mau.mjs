// Tạo bảng phân công mẫu .xlsx vào UI/mau-xuat/: node scripts/cong-viec/tao-bang-mau.mjs
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { taoBangMau } from "../../modules/van-ban/mau-bang.mjs";
import { congNgay, dinhDangVN, homNay } from "../../modules/core/gio.mjs";
const hom = homNay();
writeFileSync(join(process.cwd(), "UI", "mau-xuat", "mau-bang-phan-cong.xlsx"), taoBangMau(["Văn phòng HĐND-UBND", "Phòng Kinh tế, Hạ tầng và Đô thị", "Phòng Văn hóa – Xã hội", "Công an phường", "Ban Chỉ huy Quân sự", "Trung tâm Phục vụ hành chính công"], (k) => dinhDangVN(congNgay(hom, k))));
console.log("Đã tạo UI/mau-xuat/mau-bang-phan-cong.xlsx");
