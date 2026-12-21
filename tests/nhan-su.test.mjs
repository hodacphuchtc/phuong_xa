import test, { before, after } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, cpSync, readFileSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";
import { khoiDongThu } from "./helpers.mjs";
import { docNgaySinh, docGioiTinh, phanTichImport, khoaTrung, maNv, soTuMa } from "../modules/nhan-su/chuan.mjs";
import { taoFileMau } from "../modules/nhan-su/mau.mjs";
import { moDb, khoiTaoCore } from "../modules/core/db.mjs";
import { SCHEMA, ghiDeGhiChuCoDinh } from "../modules/bo-nao/ghi-nho.mjs";

// Dữ liệu GIẢ hoàn toàn (không người thật).
test("chuẩn hóa: ngày sinh nhiều dạng + số Excel; giới tính; mã", () => {
  assert.equal(docNgaySinh("15/08/1990").iso, "1990-08-15"); assert.equal(docNgaySinh("5/3/1995").iso, "1995-03-05"); assert.equal(docNgaySinh("1990-08-15").iso, "1990-08-15");
  assert.equal(docNgaySinh("33100").iso, "1990-08-15"); // số ngày Excel
  assert.ok(docNgaySinh("31/02/1990").loi); assert.ok(docNgaySinh("15-08-90").loi); assert.ok(docNgaySinh("").loi); assert.ok(docNgaySinh("01/01/2999").loi); assert.ok(docNgaySinh("01/01/1800").loi);
  assert.equal(docGioiTinh("nữ").gt, "Nữ"); assert.equal(docGioiTinh(" NAM ").gt, "Nam"); assert.equal(docGioiTinh("khac").gt, "Khác"); assert.ok(docGioiTinh("x").loi);
  assert.equal(maNv(1), "HT.NV.001"); assert.equal(maNv(1234), "HT.NV.1234"); assert.equal(soTuMa("ht.nv.012"), 12); assert.equal(soTuMa("NV.1"), null);
  assert.equal(khoaTrung("  Nguyễn  Văn   A ", "1990-01-02"), khoaTrung("nguyen van a", "1990-01-02"));
});

const phongs = [{ id: 1, ten: "Văn phòng HĐND-UBND", ten_ngan: ["VP"] }, { id: 2, ten: "Công an phường", ten_ngan: [] }];
const H = ["Họ và tên *", "Giới tính *", "Ngày sinh *", "Phòng ban *", "Mã NV (để trống = tự cấp)"];
test("phân tích import: mới / trùng / lỗi từng loại, trùng trong tệp, mã", () => {
  const daCo = [{ id: 7, ma_nv: "HT.NV.001", ho_ten: "Nhân sự Thử 01", ngay_sinh: "1990-01-02", gioi_tinh: "Nam", phong_id: 1, hoat_dong: 1 }];
  const kq = phanTichImport([H,
    ["Nhân sự Thử 02", "Nữ", "03/04/1991", "Công an phường", ""],      // mới
    ["nhan su thu 01", "Nam", "02/01/1990", "VP", ""],                  // trùng (bỏ dấu/hoa thường), phòng theo tên ngắn
    ["Nhân sự Thử 03", "?", "03/04/1991", "Công an phường", ""],        // lỗi giới tính
    ["Nhân sự Thử 04", "Nam", "31/02/1991", "Công an phường", ""],      // lỗi ngày
    ["Nhân sự Thử 05", "Nam", "03/04/1991", "Phòng không có", ""],      // lỗi phòng
    ["", "Nam", "03/04/1991", "VP", ""],                                // thiếu tên
    ["Nhân sự Thử 02", "Nữ", "03/04/1991", "VP", ""],                   // lặp trong tệp
    ["Nhân sự Thử 06", "Nam", "03/04/1991", "VP", "HT.NV.001"],         // mã của người khác
    ["Nhân sự Thử 07", "Nam", "03/04/1991", "VP", "SAI"],               // mã sai dạng
    ["Nhân sự Thử 08 (dữ liệu mẫu — xóa dòng này)", "Nam", "03/04/1991", "VP", ""], // dòng mẫu bị bỏ qua
    ["", "", "", "", ""]], { phongs, daCo });
  assert.deepEqual(kq.map((r) => r.trang_thai), ["moi", "trung", "loi", "loi", "loi", "loi", "loi", "loi", "loi"]);
  assert.equal(kq[1].cu.ma_nv, "HT.NV.001"); assert.equal(kq[1].phong_id, 1);
  assert.match(kq[6].ly_do, /cùng tệp/); assert.match(kq[7].ly_do, /người khác/);
  assert.throws(() => phanTichImport([["a", "b"]], { phongs, daCo }), /Sai mẫu/);
  assert.throws(() => phanTichImport([H], { phongs, daCo }), /không có dòng/);
});

let app, ct, tp, qt;
before(async () => { app = await khoiDongThu(); [ct, tp, qt] = await Promise.all(["Chủ tịch (mẫu)", "Trưởng phòng Kinh tế", "Quản trị"].map((k) => app.dangNhap(k))); });
after(() => app.dong());
const csv = (...dong) => ({ ten_tep: "ns.csv", tep_base64: Buffer.from([H.join(";"), ...dong].join("\n")).toString("base64") });
const phongKT = () => app.db.prepare("SELECT ten FROM dv_phong WHERE ma_don_vi='huong-tra' ORDER BY id LIMIT 1 OFFSET 1").get().ten;

test("API: tạo tay → mã HT.NV.001, 002; trùng họ tên+ngày sinh bị chặn; quyền", async () => {
  const pid = (await ct.get("/api/phong")).body[1].id;
  const a = await ct.post("/api/nhan-su", { ho_ten: "Nhân sự Thử 01", gioi_tinh: "Nam", ngay_sinh: "1990-01-02", phong_id: pid }); assert.equal(a.status, 200); assert.equal(a.body.ma_nv, "HT.NV.001");
  assert.equal((await ct.post("/api/nhan-su", { ho_ten: "Nhân sự Thử 02", gioi_tinh: "Nữ", ngay_sinh: "1991-04-03", phong_id: pid })).body.ma_nv, "HT.NV.002");
  assert.equal((await ct.post("/api/nhan-su", { ho_ten: "nhan su thu 01", gioi_tinh: "Nam", ngay_sinh: "1990-01-02", phong_id: pid })).status, 409);
  assert.equal((await ct.post("/api/nhan-su", { ho_ten: "X", gioi_tinh: "Nam", ngay_sinh: "1990-01-02", phong_id: 99999 })).status, 400);
  for (const u of [tp, qt]) { assert.equal((await u.get("/api/nhan-su")).status, 403); assert.equal((await u.post("/api/nhan-su", {})).status, 403); }
  assert.equal((await ct.get("/api/nhan-su")).body.length, 2);
});
test("import: xem trước KHÔNG ghi; xác nhận: mới ghi, trùng theo quyết định, giữ mã cũ", async () => {
  const p = phongKT(), pid = (await ct.get("/api/phong")).body[2].id;
  const dong = [`Nhân sự Thử 03;Nam;05/05/1985;${p};`, `Nhân sự Thử 01;Nữ;02/01/1990;${app.db.prepare("SELECT ten FROM dv_phong WHERE id=?").get(pid).ten};`, "Lỗi Dòng;Nam;99/99/1985;" + p + ";"];
  const xt = (await ct.post("/api/nhan-su/import/xem-truoc", csv(...dong))).body;
  assert.deepEqual(xt.tom_tat, { moi: 1, trung: 1, loi: 1 }); assert.equal((await ct.get("/api/nhan-su")).body.length, 2); // chưa ghi gì
  // không quyết định → trùng bị BỎ QUA
  let kq = (await ct.post("/api/nhan-su/import/xac-nhan", csv(...dong))).body; assert.deepEqual([kq.moi, kq.ghi_de, kq.bo_qua, kq.loi], [1, 0, 1, 1]);
  assert.equal((await ct.get("/api/nhan-su")).body.find((r) => r.ho_ten === "Nhân sự Thử 01").gioi_tinh, "Nam");
  // quyết định ghi đè theo số dòng
  const dongTrung = xt.dong.find((r) => r.trang_thai === "trung").dong;
  kq = (await ct.post("/api/nhan-su/import/xac-nhan", { ...csv(...dong.slice(0, 2)), quyet: { [dongTrung]: "ghi-de" } })).body; assert.deepEqual([kq.moi, kq.ghi_de, kq.bo_qua], [0, 1, 1]);
  const t1 = (await ct.get("/api/nhan-su")).body.find((r) => r.ho_ten === "Nhân sự Thử 01"); assert.equal(t1.gioi_tinh, "Nữ"); assert.equal(t1.ma_nv, "HT.NV.001"); assert.equal(t1.phong_id, pid);
  assert.equal((await ct.get("/api/nhan-su")).body.find((r) => r.ho_ten === "Nhân sự Thử 03").ma_nv, "HT.NV.003");
  // nhật ký không chứa tên/ngày sinh
  const nk = app.db.prepare("SELECT doi_tuong FROM nk_nhat_ky WHERE loai LIKE 'nhan-su.%'").all().map((r) => r.doi_tuong).join(" "); assert.ok(!/Nhân sự|1990|1985/.test(nk));
});
test("import: tệp sai loại/quá lớn/rỗng/sai mẫu bị từ chối; file mẫu .xlsx đọc được (dòng ví dụ bị bỏ)", async () => {
  assert.equal((await ct.post("/api/nhan-su/import/xem-truoc", { ten_tep: "a.exe", tep_base64: "QQ==" })).status, 400);
  assert.equal((await ct.post("/api/nhan-su/import/xem-truoc", { ten_tep: "a.csv", tep_base64: "" })).status, 400);
  assert.equal((await ct.post("/api/nhan-su/import/xem-truoc", { ten_tep: "a.csv", tep_base64: Buffer.alloc(2200000, 65).toString("base64") })).status, 413);
  assert.equal((await ct.post("/api/nhan-su/import/xem-truoc", { ten_tep: "a.csv", tep_base64: Buffer.from("a;b\n1;2").toString("base64") })).status, 400);
  const mau = taoFileMau(["Văn phòng HĐND-UBND"]);
  const r = await ct.post("/api/nhan-su/import/xem-truoc", { ten_tep: "mau.xlsx", tep_base64: mau.toString("base64") });
  assert.equal(r.status, 200); assert.deepEqual(r.body.tom_tat, { moi: 10, trung: 0, loi: 0 }); // file mẫu có sẵn 10 người, đọc đủ
  const g = await fetch(`http://127.0.0.1:${app.cong}/api/nhan-su/mau`, { headers: { cookie: "" } }); assert.equal(g.status, 401); // cần đăng nhập
  assert.equal((await ct.get("/api/nhan-su/mau")).status, 200);
});
test("ngừng hoạt động: đang là đầu mối việc mở → hỏi xác nhận; ghi đè đầu mối; việc cũ giữ nguyên", async () => {
  const ds = (await ct.get("/api/nhan-su")).body, n1 = ds.find((r) => r.ho_ten === "Nhân sự Thử 01");
  assert.equal((await ct.post("/api/nhiem-vu", { tieu_de: "Việc không đầu mối", han: "2026-12-30" })).status, 400); // có nhân sự → bắt buộc chọn đầu mối
  const id = (await ct.post("/api/nhiem-vu", { tieu_de: "Việc có đầu mối", han: "2026-12-30", nhan_su_id: n1.id })).body.id;
  const v = (await ct.get(`/api/nhiem-vu/${id}`)).body; assert.match(v.nhan_su_ten, /HT\.NV\.001/); assert.equal(v.chu_tri_phong_id, n1.phong_id); // phòng tự điền
  assert.equal((await ct.post("/api/nhiem-vu", { tieu_de: "x", nhan_su_id: 9999 })).status, 400);
  const q1 = (await ct.post(`/api/nhan-su/${n1.id}/hoat-dong`, { bat: false })).body; assert.equal(q1.can_xac_nhan, true); assert.equal(q1.viec.length, 1);
  assert.equal((await ct.get("/api/nhan-su")).body.some((r) => r.id === n1.id), true); // chưa ngừng
  await ct.post(`/api/nhan-su/${n1.id}/hoat-dong`, { bat: false, xac_nhan: true });
  assert.equal((await ct.get(`/api/nhiem-vu/${id}`)).body.nhan_su_id, null); assert.equal((await ct.get("/api/nhan-su")).body.some((r) => r.id === n1.id), false);
  assert.equal((await ct.post("/api/nhiem-vu", { tieu_de: "x", nhan_su_id: n1.id })).status, 400); // người đã ngừng không chọn được
  assert.equal((await ct.get("/api/nhan-su/chon")).body.some((r) => r.id === n1.id), false);
  const dash = (await ct.get("/api/cong-viec/dashboard?kieu=nam")).body; assert.ok(Array.isArray(dash.theo_nhan_su));
});
test("bộ não: ghi đè ghi chú cố định trong vault ĐÚNG đơn vị; ngày sinh tách ghi chú hạn chế", () => {
  const GOC = fileURLToPath(new URL("..", import.meta.url)), d = mkdtempSync(join(tmpdir(), "ns-"));
  for (const k of ["_MAU", "_MAU_CHUNG", "_MAU_CHUNG_QG", "_MAU_CHUNG_TINH"]) cpSync(join(GOC, "BO_NAO", k), join(d, "BO_NAO", k), { recursive: true });
  for (const a of [["vn", "Cả nước", "--cap", "quoc-gia"], ["da-nang", "Thành phố Đà Nẵng", "--cap", "tinh-tp", "--cha", "vn"], ["huong-tra", "Phường Hương Trà", "--cha", "da-nang"]]) spawnSync("node", [join(GOC, "scripts/tao-don-vi.mjs"), ...a], { cwd: d, encoding: "utf8" });
  const db = moDb(":memory:"); khoiTaoCore(db); db.exec(SCHEMA);
  const dv = (ma, cap, cha = null) => db.prepare("INSERT INTO dv_don_vi (ma, ten, cap, ma_cha) VALUES (?,?,?,?)").run(ma, ma, cap, cha); dv("vn", "quoc-gia"); dv("da-nang", "tinh-tp", "vn"); dv("huong-tra", "phuong-xa", "da-nang");
  const o = { db, goc: d, maDonVi: "huong-tra", tenTep: "nhan-su", tieuDe: "Danh sách nhân sự", noiDung: "| HT.NV.001 | Nhân sự Thử 01 |" };
  const r1 = ghiDeGhiChuCoDinh(o); ghiDeGhiChuCoDinh({ ...o, noiDung: "| HT.NV.001 | Nhân sự Thử 01 | MỚI |" });
  const tim = (ten) => spawnSync("find", [join(d, "BO_NAO"), "-name", ten, "-path", "*huong-tra*"], { encoding: "utf8" }).stdout.trim().split("\n")[0];
  const tep = tim("nhan-su.md"); assert.ok(existsSync(tep)); assert.match(readFileSync(tep, "utf8"), /MỚI/); assert.ok(!/\| HT\.NV\.001 \| Nhân sự Thử 01 \|\n/.test(readFileSync(tep, "utf8")));
  assert.equal(db.prepare("SELECT COUNT(*) c FROM bn_ghi_chu WHERE ma_don_vi='huong-tra'").get().c, 1); // ghi đè, không đẻ thêm bản ghi
  ghiDeGhiChuCoDinh({ ...o, tenTep: "nhan-su-ngay-sinh", doMat: "han-che", noiDung: "| 02/01/1990 |" }); assert.match(readFileSync(tim("nhan-su-ngay-sinh.md"), "utf8"), /do_mat: mat/);
  assert.throws(() => ghiDeGhiChuCoDinh({ ...o, tenTep: "../x" }), /không hợp lệ/); assert.throws(() => ghiDeGhiChuCoDinh({ ...o, maDonVi: "khong-co" }), /Chưa có bộ não/);
});

test("SĐT/email: chuẩn hóa giữ số 0, +84, số Excel rụng 0; email sai bị bắt", async () => {
  const { docSdt, docEmail } = await import("../modules/nhan-su/chuan.mjs");
  for (const [v, k] of [["0905123456", "0905123456"], ["0905 123 456", "0905123456"], ["905123456", "0905123456"], ["+84905123456", "0905123456"], ["84905123456", "0905123456"], ["905123456.0", "0905123456"], ["0905.123.456", "0905123456"], ["", ""]]) assert.equal(docSdt(v).sdt, k, v);
  for (const v of ["12345", "abc", "0905123"]) assert.ok(docSdt(v).loi, v);
  assert.equal(docEmail(" A.B@Example.INVALID ").email, "a.b@example.invalid"); assert.ok(docEmail("khong-co-a-cong").loi); assert.equal(docEmail("").email, "");
  const kq = phanTichImport([[...H, "Số điện thoại", "Email"], ["Nhân sự Thử 90", "Nam", "03/04/1991", "VP", "", "905123456", "x@example.invalid"], ["Nhân sự Thử 91", "Nam", "03/04/1991", "VP", "", "12", ""]], { phongs, daCo: [] });
  assert.equal(kq[0].sdt, "0905123456"); assert.equal(kq[0].trang_thai, "moi"); assert.equal(kq[1].trang_thai, "loi"); assert.match(kq[1].ly_do, /điện thoại/);
});
test("API: SĐT+email lưu/sửa/tìm kiếm (không dấu, thiếu số 0); file mẫu 10 người nhập được", async () => {
  const pid = (await ct.get("/api/phong")).body[1].id;
  const a = await ct.post("/api/nhan-su", { ho_ten: "Liên Hệ Thử", gioi_tinh: "Nữ", ngay_sinh: "1992-02-02", phong_id: pid, so_dien_thoai: "0905 777 888", email: "Lien@Example.invalid" }); assert.equal(a.status, 200);
  assert.equal((await ct.post("/api/nhan-su", { ho_ten: "Sai SĐT", gioi_tinh: "Nữ", ngay_sinh: "1992-02-03", phong_id: pid, so_dien_thoai: "12" })).status, 400);
  const tim = async (q) => (await ct.get(`/api/nhan-su?q=${encodeURIComponent(q)}`)).body.map((r) => r.ho_ten);
  for (const q of ["905777888", "0905777888", "lien hệ", "lien he", "example.invalid"]) assert.ok((await tim(q)).includes("Liên Hệ Thử"), q);
  const r = (await ct.get("/api/nhan-su?q=0905777888")).body[0]; assert.equal(r.so_dien_thoai, "0905777888"); assert.equal(r.email, "lien@example.invalid");
  assert.equal((await ct.post(`/api/nhan-su/${r.id}/sua`, { ho_ten: "Liên Hệ Thử", so_dien_thoai: "0911222333" })).status, 200); // email giữ nguyên
  const r2 = (await ct.get("/api/nhan-su?q=0911222333")).body[0]; assert.equal(r2.email, "lien@example.invalid");
  const phs = (await ct.get("/api/phong")).body.map((p) => p.ten), mau = taoFileMau(phs);
  const xt = (await ct.post("/api/nhan-su/import/xem-truoc", { ten_tep: "m.xlsx", tep_base64: mau.toString("base64") })).body;
  assert.deepEqual(xt.tom_tat, { moi: 10, trung: 0, loi: 0 }); assert.equal(xt.dong[0].sdt, "0905123401"); // số 0 đầu còn nguyên
  const ok = (await ct.post("/api/nhan-su/import/xac-nhan", { ten_tep: "m.xlsx", tep_base64: mau.toString("base64") })).body; assert.equal(ok.moi, 10);
  assert.equal((await ct.get("/api/nhan-su?q=0905123401")).body[0].so_dien_thoai, "0905123401");
});
test("xóa: theo chọn / một người / toàn bộ; đầu mối việc mở cần xác nhận; chỉ Chủ tịch; nhật ký không lộ tên", async () => {
  const ds = (await ct.get("/api/nhan-su")).body, dm = ds[0];
  const id = (await ct.post("/api/nhiem-vu", { tieu_de: "Việc đầu mối xóa thử", han: "2026-12-30", nhan_su_id: dm.id })).body.id;
  assert.equal((await tp.post("/api/nhan-su/xoa", { ids: [dm.id] })).status, 403);
  assert.equal((await ct.post("/api/nhan-su/xoa", { ids: [] })).status, 400);
  const hoi = (await ct.post("/api/nhan-su/xoa", { ids: [dm.id] })).body; assert.equal(hoi.can_xac_nhan, true); assert.equal(hoi.so_viec, 1);
  assert.ok((await ct.get("/api/nhan-su?tat_ca=1")).body.some((r) => r.id === dm.id)); // chưa xóa
  assert.equal((await ct.post("/api/nhan-su/xoa", { ids: [dm.id, 987654], xac_nhan: true })).body.da_xoa, 1);
  assert.equal((await ct.get(`/api/nhiem-vu/${id}`)).body.nhan_su_id, null);
  const con = (await ct.get("/api/nhan-su?tat_ca=1")).body.length; assert.ok(con >= 10);
  assert.equal((await ct.post("/api/nhan-su/xoa", { ids: ds.slice(1, 3).map((r) => r.id) })).body.da_xoa, 2); // không phải đầu mối → xóa luôn
  assert.equal((await ct.post("/api/nhan-su/xoa", { tat_ca: true })).body.can_xac_nhan, true); // toàn bộ luôn hỏi
  assert.equal((await ct.get("/api/nhan-su?tat_ca=1")).body.length, con - 2);
  const kq = (await ct.post("/api/nhan-su/xoa", { tat_ca: true, xac_nhan: true })).body; assert.equal(kq.da_xoa, con - 2);
  assert.equal((await ct.get("/api/nhan-su?tat_ca=1")).body.length, 0);
  assert.equal((await ct.post("/api/nhan-su/xoa", { tat_ca: true, xac_nhan: true })).status, 400); // trống
  const nk = app.db.prepare("SELECT doi_tuong FROM nk_nhat_ky WHERE loai = 'nhan-su.xoa'").all().map((r) => r.doi_tuong).join(" "); assert.ok(nk && !/Thử|Liên/.test(nk));
});

test("sinh nhật hôm nay: quét ngày sinh, 3 tin/người cá nhân hóa, sửa/khôi phục, quyền", async () => {
  const { laSinhNhat, taoLoiChuc } = await import("../modules/nhan-su/loi-chuc.mjs");
  assert.ok(laSinhNhat("1990-12-17", "2026-12-17")); assert.ok(!laSinhNhat("1990-12-18", "2026-12-17"));
  assert.ok(laSinhNhat("1992-02-29", "2027-02-28")); assert.ok(!laSinhNhat("1992-02-29", "2028-02-28")); assert.ok(laSinhNhat("1992-02-29", "2028-02-29"));
  const pid = (await ct.get("/api/phong")).body[1].id;
  for (const [ten, gt, ns] of [["Sinh Nhật Một", "Nam", "1985-12-17"], ["Sinh Nhật Hai", "Nữ", "1991-12-17"], ["Không Sinh Nhật", "Nam", "1990-06-01"]]) assert.equal((await ct.post("/api/nhan-su", { ho_ten: ten, gioi_tinh: gt, ngay_sinh: ns, phong_id: pid })).status, 200);
  const sn = (await ct.get("/api/nhan-su/sinh-nhat")).body; assert.equal(sn.nguoi.length, 2); assert.deepEqual(sn.nguoi.map((n) => n.tin.length), [3, 3]); assert.ok(Array.isArray(sn.sap_toi)); assert.ok(sn.thong_ke.tong >= 2 && sn.thong_ke.sinh_nhat_thang >= 2);
  const [a, b] = sn.nguoi; assert.match(a.tin[0].noi_dung, /Anh Một|Chị Hai/); assert.ok(sn.nguoi.some((n) => /Chị Hai/.test(n.tin[1].noi_dung)));
  assert.equal(new Set([...a.tin, ...b.tin].map((t) => t.noi_dung)).size, 6); // 6 tin khác nhau
  for (const t of a.tin) { assert.ok(t.noi_dung.length <= 700); assert.ok(!/[{}]/.test(t.noi_dung)); assert.match(t.noi_dung, /Hương Trà/); }
  // sửa + lưu → lần sau thấy bản sửa; nội dung rỗng → khôi phục
  assert.equal((await ct.post(`/api/nhan-su/${a.id}/loi-chuc`, { so: 2, noi_dung: "Chúc mừng sinh nhật Một!" })).body.da_sua, true);
  const t2 = (await ct.get("/api/nhan-su/sinh-nhat")).body.nguoi.find((n) => n.id === a.id).tin[1]; assert.equal(t2.noi_dung, "Chúc mừng sinh nhật Một!"); assert.equal(t2.da_sua, true);
  await ct.post(`/api/nhan-su/${a.id}/loi-chuc`, { so: 2, noi_dung: "" }); assert.equal((await ct.get("/api/nhan-su/sinh-nhat")).body.nguoi.find((n) => n.id === a.id).tin[1].noi_dung, t2.mac_dinh);
  assert.equal((await ct.post(`/api/nhan-su/${a.id}/loi-chuc`, { so: 9, noi_dung: "x" })).status, 400);
  assert.equal((await ct.post(`/api/nhan-su/${a.id}/loi-chuc`, { so: 1, noi_dung: "x".repeat(701) })).status, 400);
  const khong = (await ct.get("/api/nhan-su")).body.find((n) => n.ho_ten === "Không Sinh Nhật"); assert.equal((await ct.post(`/api/nhan-su/${khong.id}/loi-chuc`, { so: 1, noi_dung: "x" })).status, 404);
  for (const u of [tp, qt]) assert.equal((await u.get("/api/nhan-su/sinh-nhat")).status, 403);
  assert.equal(taoLoiChuc({ id: 1, ho_ten: "A B", gioi_tinh: "Khác", phong: "" }, "Phường X", 2026)[0].noi_dung.includes("Bạn B"), true);
});
