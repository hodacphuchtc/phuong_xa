// Nạp dữ liệu MẪU (HOÀN TOÀN GIẢ) để bấm thử trên local — có LỖI CÀI SẴN để kiểm hệ thống bắt được.
// Không dùng dữ liệu thật của Phường (dữ liệu thật nằm trong INPUT/, không vào đây). Chạy: node app/seed-demo.mjs [--lam-lai]
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import { existsSync, unlinkSync } from "node:fs";
import { dungUngDung } from "./khoi-dong.mjs";
import { homNay, congNgay } from "../modules/core/gio.mjs";

const GOC = join(fileURLToPath(new URL(".", import.meta.url)), "..");

export function nap(db, { hom = homNay() } = {}) {
  const dv = (ma, ten, cap = "phuong-xa", cha = null) => db.prepare("INSERT INTO dv_don_vi (ma, ten, tao_ngay, cap, ma_cha) VALUES (?,?,?,?,?)").run(ma, ten, hom, cap, cha);
  const ph = (ma, ten, vt = []) => Number(db.prepare("INSERT INTO dv_phong (ma_don_vi, ten, ten_ngan) VALUES (?,?,?)").run(ma, ten, JSON.stringify(vt)).lastInsertRowid);
  const nd = (ma, ten, vai, phong = null, tg = null) => Number(db.prepare("INSERT INTO nd_nguoi_dung (ma_don_vi, ten, vai_tro, phong_id, telegram_id) VALUES (?,?,?,?,?)").run(ma, ten, vai, phong, tg).lastInsertRowid);
  // Cây phạm vi (ADR-004): vn → da-nang → {huong-tra, thu-nghiem}; vn → hue-mau → phuong-hue-mau (để kiểm cô lập giữa 2 thành phố).
  dv("he-thong", "Quản trị hệ thống", "he-thong"); dv("vn", "Cả nước (Việt Nam)", "quoc-gia");
  dv("da-nang", "Thành phố Đà Nẵng", "tinh-tp", "vn"); dv("hue-mau", "Thành phố Huế (mẫu)", "tinh-tp", "vn");
  dv("huong-tra", "Phường Hương Trà", "phuong-xa", "da-nang"); dv("thu-nghiem", "Phường Thử Nghiệm", "phuong-xa", "da-nang");
  dv("phuong-hue-mau", "Phường Huế Mẫu", "phuong-xa", "hue-mau");
  const VP = ph("huong-tra", "Văn phòng HĐND-UBND", ["Văn phòng"]);
  const KT = ph("huong-tra", "Phòng Kinh tế, Hạ tầng và Đô thị", ["Phòng Kinh tế"]);
  const VX = ph("huong-tra", "Phòng Văn hóa – Xã hội", ["Phòng Văn hóa"]);
  const CA = ph("huong-tra", "Công an phường", []);
  const QS = ph("huong-tra", "Ban Chỉ huy Quân sự", ["BCH Quân sự"]);
  const MC = ph("huong-tra", "Trung tâm Phục vụ hành chính công", ["Bộ phận Một cửa"]);
  nd("he-thong", "Quản trị (mẫu)", "quan_tri");
  const ct = nd("huong-tra", "Chủ tịch (mẫu)", "chu_tich", null, "1001");
  nd("huong-tra", "Phó Chủ tịch (mẫu)", "pho_chu_tich", null, "1002");
  nd("huong-tra", "Chuyên viên Văn phòng (mẫu)", "van_phong", VP, "1003");
  nd("huong-tra", "Trưởng phòng Kinh tế (mẫu)", "truong_phong", KT, "1004");
  nd("huong-tra", "Trưởng Công an phường (mẫu)", "truong_phong", CA, "1005");
  nd("huong-tra", "Trưởng phòng Văn hóa – Xã hội (mẫu)", "truong_phong", VX, "1006");
  const ct2 = nd("thu-nghiem", "Chủ tịch Phường Thử Nghiệm (mẫu)", "chu_tich", null, "2001");
  const p2 = ph("thu-nghiem", "Văn phòng Thử Nghiệm", []);
  nd("phuong-hue-mau", "Chủ tịch Phường Huế Mẫu (mẫu)", "chu_tich", null, "3001");

  const nv = (ma, tieu, phong, phoi, hanOff, tt, tienDo, extra = {}) => db.prepare(`INSERT INTO cv_nhiem_vu (ma_don_vi, tieu_de, nguon_loai, nguon_ref, chu_tri_phong_id, phoi_hop, han, trang_thai, tien_do, do_mat, ngay_tao, ngay_hoan_thanh)
    VALUES (?,?,?,?,?,?,?,?,?,?,?,?)`).run(ma, tieu, extra.nguon ?? "nhap-tay", extra.ref ?? null, phong, JSON.stringify(phoi), hanOff == null ? null : congNgay(hom, hanOff), tt, tienDo,
    extra.mat ?? "noi-bo", congNgay(hom, -60), extra.xong == null ? null : congNgay(hom, extra.xong));
  nv("huong-tra", "Hoàn thành báo cáo kết quả công tác quý IV gửi UBND thành phố", VP, [KT, VX], 1, "dang-thuc-hien", 60, { nguon: "cap-tren", ref: "Công văn (mẫu) 120/UBND" });
  nv("huong-tra", "Phê duyệt kế hoạch vệ sinh môi trường dịp Tết", KT, [VX], 3, "chua-thuc-hien", 0);
  nv("huong-tra", "Trả lời kiến nghị cử tri tổ dân phố 3", VP, [], 8, "dang-thuc-hien", 30);
  nv("huong-tra", "Rà soát hộ nghèo, cận nghèo cuối năm", VX, [MC], -5, "dang-thuc-hien", 40);
  nv("huong-tra", "Hoàn thiện hồ sơ nghiệm thu đường nội bộ khu phố 2", KT, [], -45, "dang-thuc-hien", 70);
  nv("huong-tra", "Kiểm tra an toàn phòng cháy chữa cháy các cơ sở kinh doanh", CA, [KT], -12, "dang-thuc-hien", 50);
  nv("huong-tra", "Tổ chức diễn tập phòng chống thiên tai", QS, [CA, VX], 20, "chua-thuc-hien", 0);
  nv("huong-tra", "Xây dựng kế hoạch tiếp công dân định kỳ quý I", VP, [], 25, "chua-thuc-hien", 0);
  nv("huong-tra", "Báo cáo công tác tháng 11", VP, [], -10, "hoan-thanh", 100, { xong: -12 });
  nv("huong-tra", "Chi trả hỗ trợ đối tượng chính sách", VX, [], -20, "hoan-thanh", 100, { xong: -15 });
  nv("huong-tra", "Cập nhật cơ sở dữ liệu dân cư", CA, [MC], 5, "cho-xac-nhan", 100);
  nv("huong-tra", "Nội dung chuẩn bị nhân sự (mẫu — mức hạn chế, chỉ Chủ tịch)", VP, [], 10, "dang-thuc-hien", 20, { mat: "han-che" });
  nv("huong-tra", "Trực tiếp công dân thường xuyên", MC, [], null, "dang-thuc-hien", 0);
  nv("huong-tra", "Giải quyết đơn tố cáo tổ dân phố 5", VP, [CA], -34, "dang-thuc-hien", 25);
  nv("thu-nghiem", "NHIỆM VỤ RIÊNG PHƯỜNG THỬ NGHIỆM — không được lộ sang Hương Trà", p2, [], 7, "dang-thuc-hien", 10);

  // Chỉ tiêu năm + số liệu 01..11 (nguồn là tên tệp báo cáo giả)
  const nam = hom.slice(0, 4);
  const ctieu = (ma, ten, lv, dvt, loai, chieu, kh, phong, cha = null) => Number(db.prepare(`INSERT INTO ct_chi_tieu (ma_don_vi, ma, ten, linh_vuc, don_vi_tinh, loai, chieu, ke_hoach_nam, nam, cha_id, phong_phu_trach_id) VALUES ('huong-tra',?,?,?,?,?,?,?,?,?,?)`).run(ma, ten, lv, dvt, loai, chieu, kh, +nam, cha, phong).lastInsertRowid);
  const sl = (id, ky, phong, v, nguon) => db.prepare("INSERT INTO ct_so_lieu (chi_tieu_id, ky, phong_id, gia_tri, nguon, ngay_nhap) VALUES (?,?,?,?,?,?)").run(id, ky, phong, v, nguon, hom);
  const ky = (m) => `${nam}-${String(m).padStart(2, "0")}`;
  const chuoi = (id, phong, vals, tenTep) => vals.forEach((v, i) => v != null && sl(id, ky(i + 1), phong, v, `(mẫu) ${tenTep}-${ky(i + 1)}.xlsx ô C${i + 3}`));

  const thu = ctieu("KT01", "Thu ngân sách trên địa bàn", "Kinh tế", "triệu đồng", "luy-ke", "tang-tot", 120000, KT);
  chuoi(thu, KT, [8200, 8800, 9100, 9000, 9300, 9500, 9400, 9600, 9700, 9800, 9500], "BC-KT");
  sl(thu, ky(11), VP, 9100, `(mẫu) BC-VP-${ky(11)}.xlsx ô C5`); // LỖI CÀI SẴN: Văn phòng báo khác Phòng Kinh tế
  const gn = ctieu("KT02", "Giải ngân vốn đầu tư công", "Kinh tế", "triệu đồng", "luy-ke", "tang-tot", 80000, KT);
  chuoi(gn, KT, [1500, 2000, 2500, 3000, 3000, 3500, 3200, 3000, 3300, 3400, 3200], "BC-KT"); // chậm: ~32.6k/80k
  const lv = ctieu("XH01", "Số lao động được giải quyết việc làm", "Xã hội", "người", "luy-ke", "tang-tot", 600, VX);
  chuoi(lv, VX, [40, 45, 50, 55, 50, 48, 52, 50, 49, 51, null], "BC-VX"); // LỖI CÀI SẴN: tháng 11 thiếu (VX đã nộp BC nhưng không có số này)
  const hn = ctieu("XH02", "Tỷ lệ hộ nghèo", "Xã hội", "%", "ty-le", "giam-tot", 1.5, VX);
  chuoi(hn, VX, [1.9, 1.8, 1.8, 1.7, 1.7, 1.6, 1.6, 1.5, 1.5, 1.4, 1.4], "BC-VX");
  const vp = ctieu("QP01", "Số vụ vi phạm trật tự an toàn xã hội", "An ninh – Quốc phòng", "vụ", "luy-ke", "giam-tot", 60, CA);
  chuoi(vp, CA, [6, 5, 6, 5, 4, 5, 5, 6, 5, 5, null], "BC-CA"); // CA không nộp BC kỳ 11
  const tq = ctieu("QP02", "Tỷ lệ hoàn thành chỉ tiêu tuyển quân", "An ninh – Quốc phòng", "%", "ty-le", "tang-tot", 100, QS);
  chuoi(tq, QS, [0, 0, 20, 40, 60, 80, 90, 100, 100, 100, 100], "BC-QS");
  const tcd = ctieu("HC01", "Số lượt tiếp công dân", "Hành chính", "lượt", "luy-ke", "tang-tot", 240, VP);
  chuoi(tcd, VP, [20, 18, 22, 20, 19, 21, 20, 22, 20, 20, 5], "BC-VP"); // LỖI CÀI SẴN: tháng 11 tụt 20 → 5 (bất thường)
  const tc = ctieu("NS01", "Tổng chi ngân sách", "Ngân sách", "triệu đồng", "luy-ke", "tang-tot", 170000, VP);
  const tx = ctieu("NS02", "Chi thường xuyên", "Ngân sách", "triệu đồng", "luy-ke", "tang-tot", 90000, VP, tc);
  const dt = ctieu("NS03", "Chi đầu tư", "Ngân sách", "triệu đồng", "luy-ke", "tang-tot", 80000, VP, tc);
  chuoi(tx, VP, [6000, 6200, 6100, 6000, 6300, 6100, 6200, 6000, 6100, 6200, 6000], "BC-VP");
  chuoi(dt, VP, [6800, 7000, 6900, 7100, 7000, 7000, 7100, 7000, 7000, 7100, 7000], "BC-VP");
  chuoi(tc, VP, [12800, 13200, 13000, 13100, 13300, 13100, 13300, 13000, 13100, 13300, 14000], "BC-VP"); // LỖI CÀI SẴN: T11 tổng 14000 ≠ 6000+7000

  // Báo cáo các phòng kỳ 11: han nộp = ngày 5 tháng sau
  const hanKy11 = `${nam}-12-05`;
  const bc = (phong, ngay, tep) => db.prepare("INSERT INTO bc_bao_cao (ma_don_vi, phong_id, ky, han_nop, ngay_nop, ten_tep, so_dong_doc, canh_bao) VALUES ('huong-tra',?,?,?,?,?,?,?)").run(phong, ky(11), hanKy11, ngay, tep, 0, "[]");
  bc(KT, `${nam}-12-04`, `(mẫu) BC-KT-${ky(11)}.xlsx`); bc(VX, `${nam}-12-05`, `(mẫu) BC-VX-${ky(11)}.xlsx`);
  bc(VP, `${nam}-12-03`, `(mẫu) BC-VP-${ky(11)}.xlsx`); bc(QS, `${nam}-12-09`, `(mẫu) BC-QS-${ky(11)}.xlsx`); // BCH QS nộp TRỄ; Công an KHÔNG nộp

  db.prepare("INSERT INTO ch_cuoc_hop (ma_don_vi, ten, ngay, gio, dia_diem) VALUES ('huong-tra',?,?,?,?)").run("Họp giao ban tuần", hom, "08:00", "Phòng họp 1");
  db.prepare("INSERT INTO ch_cuoc_hop (ma_don_vi, ten, ngay, gio, dia_diem) VALUES ('huong-tra',?,?,?,?)").run("Họp UBND phường kỳ cuối năm", congNgay(hom, 5), "14:00", "Hội trường");
  db.prepare("INSERT INTO vb_van_ban (ma_don_vi, so_hieu, trich_yeu, ngay, co_quan, do_mat, noi_dung, ten_tep, ngay_nap, nguoi_nap) VALUES ('huong-tra',?,?,?,?,?,?,?,?,?)")
    .run("(mẫu) 45/UBND-VP", "Chỉ đạo triển khai công tác cuối năm (văn bản mẫu)", congNgay(hom, -2), "UBND thành phố (mẫu)", "noi-bo",
      `Kính gửi: UBND các phường.\nCăn cứ tình hình thực tế, UBND thành phố chỉ đạo như sau:\n1. Giao Văn phòng HĐND-UBND chủ trì, phối hợp Phòng Kinh tế, Hạ tầng và Đô thị tổng hợp báo cáo công tác năm, hoàn thành trước ngày 25/12/${nam}.\n2. Công an phường chủ trì, phối hợp Ban Chỉ huy Quân sự tăng cường tuần tra bảo đảm an ninh trật tự dịp Tết, thực hiện thường xuyên.\n3. Phòng Văn hóa – Xã hội rà soát, chi trả hỗ trợ cho hộ nghèo trong thời hạn 10 ngày kể từ ngày ban hành.\nNơi nhận: như trên.`, "mau-45.txt", hom, ct);
  void ct2;
}

// Tin chính sách MẪU (hoàn toàn giả, không nêu số hiệu/nội dung của văn bản thật) — chỉ nạp khi chạy CLI, không vào test.
// Tin thật đến từ quét nguồn chính thống + quản trị duyệt (modules/chinh-sach).
export function napTinMau(db, { hom = homNay() } = {}) {
  const ins = (so_huu, pv, tieu, tt, ngay, hl = null) => db.prepare(`INSERT INTO cs_tin (ma_so_huu, pham_vi, tieu_de, tom_tat, ngay_ban_hanh, ngay_hieu_luc, nguon_ma, trang_thai, nguoi_duyet, ngay_duyet, ngay_nap)
    VALUES (?,?,?,?,?,?,'mau','da-duyet',NULL,?,?)`).run(so_huu, pv, tieu, tt, ngay, hl, hom, hom);
  const cn = [["Nghị quyết (mẫu) về đẩy mạnh chuyển đổi số ở cấp cơ sở", "Yêu cầu số hóa thủ tục hành chính và dịch vụ công tại phường, xã; có lộ trình và đầu mối chịu trách nhiệm.", -2],
    ["Nghị định (mẫu) về cải cách thủ tục hành chính đất đai", "Rút ngắn thời hạn giải quyết hồ sơ, công khai quy trình tại bộ phận một cửa cấp phường.", -4],
    ["Chỉ thị (mẫu) tăng cường phòng cháy chữa cháy dịp cuối năm", "Kiểm tra cơ sở kinh doanh, chung cư mini, khu dân cư; xử lý nghiêm vi phạm.", -6],
    ["Thông tư (mẫu) hướng dẫn chính sách an sinh xã hội năm mới", "Điều chỉnh mức hỗ trợ hộ nghèo, cận nghèo; phường rà soát danh sách trước kỳ chi trả.", -9],
    ["Quyết định (mẫu) về chính sách bảo hiểm y tế cho đối tượng yếu thế", "Mở rộng đối tượng được hỗ trợ mức đóng; cần tuyên truyền đến tổ dân phố.", -12],
    ["Công văn (mẫu) nhắc việc báo cáo cuối năm", "Nhắc hạn nộp báo cáo năm của các địa phương.", -1]];
  for (const [t, tt, d] of cn) ins("vn", "lan-xuong", t, tt, congNgay(hom, d), congNgay(hom, 20));
  ins("da-nang", "lan-xuong", "Nghị quyết (mẫu) của thành phố về chính quyền số cấp phường", "Thành phố thống nhất nền tảng dùng chung; phường chuẩn hóa dữ liệu dân cư trước quý I.", congNgay(hom, -3));
  ins("da-nang", "lan-xuong", "Kế hoạch (mẫu) chỉnh trang đô thị và vệ sinh môi trường dịp Tết", "Giao UBND các phường rà soát điểm tập kết rác, vỉa hè, cây xanh.", congNgay(hom, -5));
  ins("da-nang", "lan-xuong", "Quyết định (mẫu) về tuyến đường cấm tải trong giờ cao điểm", "Áp dụng từ đầu năm; phường phối hợp công an giao thông tuyên truyền.", congNgay(hom, -8), congNgay(hom, 10));
  ins("huong-tra", "rieng-don-vi", "(mẫu) Phường được giao thí điểm mô hình một cửa liên thông", "Nội dung riêng của đơn vị — chỉ Chủ tịch và quản trị xem.", congNgay(hom, -2));
  ins("huong-tra", "han-che", "(mẫu) Đề án sắp xếp tổ dân phố — mức hạn chế", "Chỉ Chủ tịch xem.", congNgay(hom, -4));
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const duongDan = join(GOC, "data", "app.db");
  if (process.argv.includes("--lam-lai")) for (const s of ["", "-wal", "-shm"]) if (existsSync(duongDan + s)) unlinkSync(duongDan + s);
  const { db } = dungUngDung({ duongDanDb: duongDan, goc: GOC, demo: true });
  if (db.prepare("SELECT 1 FROM dv_don_vi LIMIT 1").get()) { console.log("CSDL đã có dữ liệu. Dùng --lam-lai để nạp lại dữ liệu MẪU (xóa data/app.db)."); process.exit(0); }
  nap(db); napTinMau(db);
  // đề xuất trích xuất cho văn bản mẫu
  const { trichXuatNhiemVu } = await import("../modules/core/trich-xuat.mjs");
  const vb = db.prepare("SELECT * FROM vb_van_ban LIMIT 1").get();
  const phongs = db.prepare("SELECT id, ten, ten_ngan FROM dv_phong WHERE ma_don_vi='huong-tra'").all().map((p) => ({ ...p, ten_ngan: JSON.parse(p.ten_ngan) }));
  for (const i of trichXuatNhiemVu(vb.noi_dung, { ngayVanBan: vb.ngay, phongs }))
    db.prepare("INSERT INTO vb_de_xuat (ma_don_vi, van_ban_id, tieu_de, chu_tri_phong_id, phoi_hop, han, do_tin_cay, doan_goc) VALUES ('huong-tra',?,?,?,?,?,?,?)").run(vb.id, i.tieu_de, i.chu_tri_phong_id, JSON.stringify(i.phoi_hop_ids), i.han, i.do_tin_cay, i.doan_goc);
  console.log("✅ Đã nạp dữ liệu MẪU vào data/app.db (đơn vị: Phường Hương Trà + Phường Thử Nghiệm).");
}
