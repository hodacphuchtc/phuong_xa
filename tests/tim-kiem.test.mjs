import test, { before, after } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { execFileSync } from "node:child_process";
import { goi } from "../modules/core/dich-vu.mjs";
process.env.THU_MUC_XUAT_BAO_CAO = mkdtempSync(join(tmpdir(), "tk-xuat-"));
const { khoiDongThu } = await import("./helpers.mjs");
const { locViec, kyTuyChon, thongKeKy } = await import("../modules/cong-viec/dashboard.mjs");

const mk = (id, o) => ({ id, tieu_de: `Việc ${id}`, dang_mo: o.trang_thai !== "hoan-thanh", nhan: "x", nhan_chu: "x", tien_do: 0, ngay_tao: "2026-12-01", trang_thai: "dang-thuc-hien", chu_tri_phong_id: 1, phoi_hop: [], ...o });
test("lọc: từ khóa không dấu/mọi từ, phòng (cả phối hợp), đầu mối, tình trạng, tiến độ", () => {
  const ds = [mk(1, { tieu_de: "Kiểm tra phòng cháy chữa cháy", chu_tri_ten: "Công an phường", han: "2026-12-05", tien_do: 20 }), mk(2, { tieu_de: "Rà soát hộ nghèo", chu_tri_phong_id: 2, phoi_hop: [1], nhan_su_id: 7, nhan_su_ten: "Nhân sự Thử 01 · HT.NV.001", han: "2027-01-05", tien_do: 80 }),
    mk(3, { tieu_de: "Báo cáo đã xong", trang_thai: "hoan-thanh", ngay_hoan_thanh: "2026-12-10", tien_do: 100, han: "2026-12-12" })], hom = "2026-12-19";
  const ids = (p) => locViec(ds, p, hom).map((r) => r.id);
  assert.deepEqual(ids({ q: "phong chay" }), [1]); assert.deepEqual(ids({ q: "kiem tra cong an" }), [1]); assert.deepEqual(ids({ q: "kiem tra ha noi" }), []);
  assert.deepEqual(ids({ phong_id: 1 }), [1, 2, 3]); assert.deepEqual(ids({ phong_id: 2 }), [2]); assert.deepEqual(ids({ nhan_su_id: 7 }), [2]); assert.deepEqual(ids({ q: "HT.NV.001" }), [2]);
  assert.deepEqual(ids({ tinh_trang: "ton-dong" }), [1]); assert.deepEqual(ids({ tinh_trang: "hoan-thanh" }), [3]); assert.deepEqual(ids({ tinh_trang: "dang-mo" }), [1, 2]);
  assert.deepEqual(ids({ tien_do_tu: 50, tien_do_den: 90 }), [2]); assert.deepEqual(ids({}), [1, 2, 3]);
  const k = kyTuyChon("2026-12-01", "2026-12-15"); assert.deepEqual([k.dai, k.truoc, k.sau], [15, "2026-11-16", "2026-12-16"]);
  assert.throws(() => kyTuyChon("2026-12-15", "2026-12-01"), /trước hoặc bằng/); assert.throws(() => kyTuyChon("", "2026-12-01"), /đủ/);
  const t = thongKeKy(ds, hom, "tuy", hom, { tu: "2026-12-01", den: "2026-12-15" }); assert.equal(t.ky.kieu, "tuy"); assert.ok(t.xu_huong.length >= 1 && t.xu_huong.length <= 13);
});

let app, ct, tp, ct2;
before(async () => { app = await khoiDongThu(); [ct, tp, ct2] = await Promise.all(["Chủ tịch (mẫu)", "Trưởng phòng Kinh tế", "Chủ tịch Phường Thử"].map((k) => app.dangNhap(k))); });
after(() => app.dong());
test("API tìm kiếm: lọc + thống kê khớp; khoảng tùy chọn; lỗi khoảng → 400; cô lập đơn vị/phạm vi phòng", async () => {
  const toanBo = (await ct.get("/api/cong-viec/tim-kiem?kieu=nam&moc=2026-12-17")).body;
  const loc = (await ct.get("/api/cong-viec/tim-kiem?kieu=nam&moc=2026-12-17&q=" + encodeURIComponent("phòng cháy"))).body;
  assert.ok(toanBo.tong > loc.tong && loc.tong >= 1); assert.ok(loc.ket_qua.every((r) => /phòng cháy/i.test(r.tieu_de))); assert.equal(loc.bo_loc[1][1], "phòng cháy");
  const db = (await ct.get("/api/cong-viec/dashboard?kieu=nam&moc=2026-12-17&q=" + encodeURIComponent("phòng cháy"))).body; assert.equal(db.so.thuoc_ky, loc.tong); // dashboard cùng bộ lọc
  const tuy = (await ct.get("/api/cong-viec/tim-kiem?kieu=tuy&tu=2026-12-01&den=2026-12-31")).body; assert.equal(tuy.ky.kieu, "tuy"); assert.match(tuy.ky.nhan, /01\/12\/2026 đến 31\/12\/2026/);
  assert.equal((await ct.get("/api/cong-viec/tim-kiem?kieu=tuy&tu=2026-12-31&den=2026-12-01")).status, 400); assert.equal((await ct.get("/api/cong-viec/tim-kiem?kieu=tuy")).status, 400);
  const rieng = (await tp.get("/api/cong-viec/tim-kiem?kieu=nam&moc=2026-12-17")).body; assert.ok(rieng.tong <= toanBo.tong);
  const kh = new Set(toanBo.ket_qua.map((r) => r.tieu_de)); assert.ok((await ct2.get("/api/cong-viec/tim-kiem?kieu=nam&moc=2026-12-17")).body.ket_qua.every((r) => !kh.has(r.tieu_de))); // không thấy việc của đơn vị khác
});
test("xuất kết quả tìm kiếm: 5 định dạng, đúng bố cục; Trưởng phòng bị chặn", async () => {
  const q = { kieu: "nam", moc: "2026-12-17", q: "" };
  for (const dd of ["html", "docx", "xlsx", "pptx", "pdf"]) {
    const r = await ct.post("/api/cong-viec/tim-kiem/xuat", { ...q, dinh_dang: dd }); assert.equal(r.status, 200, dd); assert.match(r.body.ten, new RegExp(`\\.${dd}$`)); assert.ok(r.body.kich_thuoc > 500);
    assert.equal((await ct.get(r.body.tai_url)).status, 200);
  }
  const h = (await ct.get((await ct.post("/api/cong-viec/tim-kiem/xuat", { ...q, dinh_dang: "html" })).body.xem_url)).body; assert.match(h, /KẾT QUẢ TÌM KIẾM VÀ THỐNG KÊ CÔNG VIỆC/); assert.match(h, /Bộ lọc đã áp dụng/); assert.match(h, /Kiểm tra an toàn phòng cháy chữa cháy các cơ sở kinh doanh/); // chữ đầy đủ
  assert.equal((await tp.post("/api/cong-viec/tim-kiem/xuat", { ...q, dinh_dang: "html" })).status, 403);
  assert.equal((await ct.post("/api/cong-viec/tim-kiem/xuat", { ...q, dinh_dang: "exe" })).status, 400);
  for (const t of (await ct.get("/api/cong-viec/bao-cao/danh-sach")).body.filter((x) => /\.(docx|xlsx|pptx)$/.test(x.ten))) execFileSync("unzip", ["-tq", join(process.env.THU_MUC_XUAT_BAO_CAO, "huong-tra", "bao-cao-cong-viec", t.ten)], { stdio: "pipe" });
});
test("đánh giá khi xác nhận hoàn thành: hợp lệ lưu cả nhận xét; sai giá trị → 400; hiện trong kết quả tìm kiếm", async () => {
  const id = (await ct.post("/api/nhiem-vu", { tieu_de: "Việc để thử đánh giá hoàn thành", han: "2026-12-30" })).body.id;
  await ct.post(`/api/nhiem-vu/${id}/bao-hoan-thanh`, { bang_chung: "biên bản" });
  assert.equal((await ct.post(`/api/nhiem-vu/${id}/xac-nhan`, { dong_y: true, danh_gia: "xuat-sac" })).status, 400);
  const r = (await ct.post(`/api/nhiem-vu/${id}/xac-nhan`, { dong_y: true, danh_gia: "tot", nhan_xet: "Làm nhanh, đủ hồ sơ" })).body; assert.equal(r.trang_thai, "hoan-thanh");
  const v = (await ct.get(`/api/nhiem-vu/${id}`)).body; assert.equal(v.danh_gia, "tot"); assert.equal(v.nhan_xet, "Làm nhanh, đủ hồ sơ");
  const tk = (await ct.get("/api/cong-viec/tim-kiem?kieu=thang&q=" + encodeURIComponent("đánh giá hoàn thành"))).body; assert.equal(tk.ket_qua[0]?.danh_gia, "tot");
});
test("xóa việc: chỉ Chủ tịch/Phó; xóa xong coi như không tồn tại (chi tiết 404, danh sách, tìm kiếm, dashboard, báo cáo, nhắc việc); không xóa lần 2; nhật ký chỉ ghi mã", async () => {
  const vp = await app.dangNhap("Chuyên viên Văn phòng");
  const id = (await ct.post("/api/nhiem-vu", { tieu_de: "Việc sắp bị xóa khỏi hệ thống để thử", han: "2026-12-05" })).body.id;
  const dem = async () => (await ct.get("/api/cong-viec/dashboard?kieu=thang&moc=2026-12-17")).body.so.thuoc_ky;
  const truoc = await dem(), tim = async () => (await ct.get("/api/cong-viec/tim-kiem?kieu=nam&moc=2026-12-17&q=" + encodeURIComponent("sắp bị xóa"))).body.tong;
  assert.equal(await tim(), 1);
  assert.equal((await vp.post(`/api/nhiem-vu/${id}/xoa`)).status, 403); assert.equal((await tp.post(`/api/nhiem-vu/${id}/xoa`)).status, 403);
  assert.equal((await ct.post(`/api/nhiem-vu/${id}/xoa`)).status, 200);
  assert.equal((await ct.get(`/api/nhiem-vu/${id}`)).status, 404); assert.ok(!(await ct.get("/api/nhiem-vu")).body.some((r) => r.id === id));
  assert.equal(await tim(), 0); assert.equal(await dem(), truoc - 1);
  assert.ok(!JSON.stringify((await ct.get("/api/cong-viec/bao-cao/xem-truoc?loai=thang")).body).includes("sắp bị xóa"));
  assert.ok(!JSON.stringify(goi("cong-viec.nhacViec", "huong-tra")).includes("sắp bị xóa"));
  assert.equal((await ct.post(`/api/nhiem-vu/${id}/xoa`)).status, 404);
  const nk = app.db.prepare("SELECT doi_tuong FROM nk_nhat_ky WHERE loai = 'nhiem-vu.xoa'").all().map((r) => r.doi_tuong).join(); assert.equal(nk, String(id));
  assert.equal(app.db.prepare("SELECT da_xoa FROM cv_nhiem_vu WHERE id = ?").get(id).da_xoa, 1); // giữ vết để truy nguyên
});
