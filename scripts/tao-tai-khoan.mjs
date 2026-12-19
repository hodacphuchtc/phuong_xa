// Quy ước tên đăng nhập: admin (quản trị hệ thống) · <chức danh viết tắt>.<mã đơn vị bỏ gạch> (ct.huongtra, pct.huongtra, vp.huongtra, tpkt.huongtra…).
// Tạo/đặt lại tài khoản đăng nhập THẬT (tên đăng nhập + mật khẩu băm) cho đơn vị, và xuất file mật khẩu ra OUTPUT/.
// Chạy: node scripts/tao-tai-khoan.mjs [ma-don-vi]   (mặc định huong-tra)
// - Mật khẩu ngẫu nhiên, CSDL chỉ lưu bản băm; bản rõ chỉ nằm trong file OUTPUT/<ma>/tai-khoan-dang-nhap.txt (gitignore, quyền 600).
// - Chạy lại = đặt lại mật khẩu của các tài khoản này. Không in mật khẩu ra màn hình.
import { mkdirSync, writeFileSync, chmodSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { moDb, khoiTaoCore } from "../modules/core/db.mjs";
import { bam, taoMatKhau } from "../modules/core/mat-khau.mjs";
import { NHAN_VAI_TRO } from "../modules/core/quyen.mjs";

const GOC = join(dirname(fileURLToPath(import.meta.url)), "..");
// Cách dùng: node scripts/tao-tai-khoan.mjs [ma-don-vi] [--email ten-dang-nhap=dia-chi@email ...]
// MỌI tài khoản MỚI bắt buộc có email (kích hoạt + lấy lại mật khẩu). Tài khoản đã có email thì giữ nguyên.
const args = process.argv.slice(2);
const emails = Object.fromEntries(args.flatMap((a, i) => (args[i - 1] === "--email" ? [a.split(/=(.+)/).slice(0, 2)] : [])));
const ma = args.find((a, i) => !a.startsWith("--") && args[i - 1] !== "--email") ?? "huong-tra";
const db = moDb(join(GOC, "data", "app.db"));
khoiTaoCore(db);

const dv = db.prepare("SELECT ten FROM dv_don_vi WHERE ma = ?").get(ma);
if (!dv) { console.error(`❌ Chưa có đơn vị "${ma}" trong CSDL (chạy npm run seed:lam-lai trước).`); process.exit(1); }
const phong = (tu) => db.prepare("SELECT id FROM dv_phong WHERE ma_don_vi = ? AND ten LIKE ?").get(ma, `%${tu}%`)?.id ?? null;

const DANH_SACH = [
  { tdn: "admin", ten: "Quản trị hệ thống", vai: "quan_tri", donVi: "he-thong", phong: null },
  { tdn: "ct.huongtra", ten: "Chủ tịch UBND phường", vai: "chu_tich", donVi: ma, phong: null },
  { tdn: "pct.huongtra", ten: "Phó Chủ tịch UBND phường", vai: "pho_chu_tich", donVi: ma, phong: null },
  { tdn: "vp.huongtra", ten: "Chuyên viên Văn phòng", vai: "van_phong", donVi: ma, phong: phong("Văn phòng") },
  { tdn: "tpkt.huongtra", ten: "Trưởng phòng Kinh tế, Hạ tầng và Đô thị", vai: "truong_phong", donVi: ma, phong: phong("Kinh tế") },
  { tdn: "tpvh.huongtra", ten: "Trưởng phòng Văn hóa – Xã hội", vai: "truong_phong", donVi: ma, phong: phong("Văn hóa") },
  { tdn: "tpca.huongtra", ten: "Trưởng Công an phường", vai: "truong_phong", donVi: ma, phong: phong("Công an") },
];

const dong = [];
for (const t of DANH_SACH) {
  if (t.vai === "truong_phong" && !t.phong) { console.error(`⚠️ Bỏ qua ${t.tdn}: không tìm thấy phòng.`); continue; }
  const mk = taoMatKhau();
  const co = db.prepare("SELECT id, email FROM nd_nguoi_dung WHERE ten_dang_nhap = ?").get(t.tdn);
  const email = (emails[t.tdn] ?? co?.email ?? "").trim();
  if (!co && !/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(email)) { console.error(`⚠️ Bỏ qua ${t.tdn}: tài khoản mới phải có email (--email ${t.tdn}=dia-chi@email).`); continue; }
  if (co) db.prepare("UPDATE nd_nguoi_dung SET mat_khau_bam = ?, hoat_dong = 1, email = COALESCE(?, email) WHERE id = ?").run(bam(mk), emails[t.tdn] ?? null, co.id);
  else db.prepare("INSERT INTO nd_nguoi_dung (ma_don_vi, ten, vai_tro, phong_id, ten_dang_nhap, mat_khau_bam, email) VALUES (?,?,?,?,?,?,?)")
    .run(t.donVi, t.ten, t.vai, t.phong, t.tdn, bam(mk), email);
  dong.push({ ...t, mk });
}

const ra = join(GOC, "OUTPUT", ma);
mkdirSync(ra, { recursive: true });
const tep = join(ra, "tai-khoan-dang-nhap.txt");
const noi = [
  `TÀI KHOẢN ĐĂNG NHẬP — ${dv.ten}`,
  `Địa chỉ: https://chutich.agentceo.vn  (máy này: http://127.0.0.1:3940)`,
  `Tạo lúc: ${new Date().toLocaleString("vi-VN")}`,
  `Giữ file này riêng tư; đăng nhập xong nên lưu mật khẩu vào trình quản lý mật khẩu rồi xóa file.`,
  `Tên hiển thị là TÊN CHỨC DANH tạm — đổi thành tên người thật khi có danh sách lãnh đạo.`,
  "",
  ...dong.map((d) => `${NHAN_VAI_TRO[d.vai]} — ${d.ten}\n   Tên đăng nhập: ${d.tdn}\n   Mật khẩu:      ${d.mk}\n`),
].join("\n");
writeFileSync(tep, noi, { mode: 0o600 });
chmodSync(tep, 0o600);
console.log(`✅ Đã tạo/đặt lại ${dong.length} tài khoản. File mật khẩu: OUTPUT/${ma}/tai-khoan-dang-nhap.txt`);
