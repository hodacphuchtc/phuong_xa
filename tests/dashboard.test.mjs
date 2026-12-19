import test, { before, after } from "node:test";
import assert from "node:assert/strict";
import { khoiDongThu } from "./helpers.mjs";
import { kyTheo, thongKeKy } from "../modules/cong-viec/dashboard.mjs";

test("kỳ: tuần T2→CN, tháng, quý, năm; biên qua năm", () => {
  assert.deepEqual([kyTheo("tuan", "2026-12-19").tu, kyTheo("tuan", "2026-12-19").den], ["2026-12-14", "2026-12-20"]);
  assert.equal(kyTheo("tuan", "2026-12-20").tu, "2026-12-14"); // CN vẫn thuộc tuần của T2 trước đó
  assert.equal(kyTheo("tuan", "2026-12-21").tu, "2026-12-21");
  assert.equal(kyTheo("tuan", "2026-12-31").den, "2027-01-03"); // tuần chéo năm
  const t = kyTheo("thang", "2026-02-10"); assert.equal(t.den, "2026-02-28"); assert.equal(t.truoc, "2026-01-01"); assert.equal(t.sau, "2026-03-01");
  assert.equal(kyTheo("thang", "2028-02-10").den, "2028-02-29");
  assert.equal(kyTheo("thang", "2026-12-05").sau, "2027-01-01");
  const q = kyTheo("quy", "2026-11-30"); assert.deepEqual([q.tu, q.den, q.nhan], ["2026-10-01", "2026-12-31", "Quý 4/2026"]);
  assert.equal(kyTheo("quy", "2026-04-01").tu, "2026-04-01"); assert.equal(kyTheo("quy", "2026-03-31").den, "2026-03-31");
  assert.deepEqual([kyTheo("nam", "2026-06-06").tu, kyTheo("nam", "2026-06-06").den], ["2026-01-01", "2026-12-31"]);
  assert.throws(() => kyTheo("gio", "2026-01-01"), /ngày, tuần/); const n = kyTheo("ngay", "2026-12-31"); assert.deepEqual([n.tu, n.den, n.sau, n.truoc], ["2026-12-31", "2026-12-31", "2027-01-01", "2026-12-30"]); assert.throws(() => kyTheo("thang", "x"), /YYYY/);
});

const mk = (id, o) => ({ id, tieu_de: `v${id}`, dang_mo: o.trang_thai !== "hoan-thanh", nhan: "x", tien_do: 0, ngay_tao: "2026-11-01", trang_thai: "dang-thuc-hien", chu_tri_phong_id: 1, chu_tri_ten: "P1", ...o });
test("thống kê tháng 12: giao, xong, tồn đọng (hạn ≤ cuối kỳ & tới nay chưa xong), tiến độ", () => {
  const ds = [
    mk(1, { han: "2026-11-20", tien_do: 30 }),                                   // tồn từ kỳ trước, vẫn chưa xong
    mk(2, { han: "2026-12-10", tien_do: 50, ngay_tao: "2026-12-02" }),            // quá hạn trong kỳ, giao trong kỳ
    mk(3, { han: "2026-12-12", trang_thai: "hoan-thanh", ngay_hoan_thanh: "2026-12-11", nhan: "hoan-thanh-dung-han", tien_do: 100 }),
    mk(4, { han: "2026-12-12", trang_thai: "hoan-thanh", ngay_hoan_thanh: "2026-12-15", nhan: "hoan-thanh-tre", tien_do: 100 }),
    mk(5, { han: "2026-12-28", tien_do: 20 }),                                    // chưa tới hạn → KHÔNG tồn đọng
    mk(6, { han: "2026-10-01", trang_thai: "hoan-thanh", ngay_hoan_thanh: "2026-10-02", tien_do: 100 }), // xong trước kỳ → ngoài kỳ
    mk(7, { han: null, tien_do: 0, ngay_tao: "2026-12-05" }),                     // thường xuyên, chưa bắt đầu
    mk(8, { han: "2027-02-01", tien_do: 0, ngay_tao: "2026-12-30" }),             // hạn sang năm sau, bắt đầu cuối kỳ? giao thoa vì ngay_tao ≤ den
  ];
  const t = thongKeKy(ds, "2026-12-19", "thang", "2026-12-19");
  assert.deepEqual(t.ton_dong.map((r) => [r.id, r.nhom, r.so_ngay_tre]), [[1, "ky-truoc", 29], [2, "trong-ky", 9]]);
  assert.equal(t.so.hoan_thanh, 2); assert.equal(t.so.dung_han, 1); assert.equal(t.so.tre_han, 1); assert.equal(t.so.ty_le_dung_han, 50);
  assert.equal(t.so.da_giao, 3); // 2 (02/12), 7 (05/12), 8 (30/12)
  assert.ok(!t.ton_dong.some((r) => r.id === 5 || r.id === 6));
  assert.equal(t.vong.hoan_thanh, 2); assert.equal(t.vong.ton_dong, 2);
  assert.equal(t.vong.hoan_thanh + t.vong.ton_dong + t.vong.dang_lam + t.vong.chua_bat_dau, t.so.thuoc_ky); // chia trọn, không sót/đôi
  assert.equal(t.xu_huong.reduce((s, c) => s + c.xong, 0), 2); assert.equal(t.xu_huong.reduce((s, c) => s + c.giao, 0), 3);
  assert.equal(t.theo_phong[0].ten, "P1");
  // kỳ tương lai: không có việc giao/hoàn thành; tồn đọng không tính việc chưa tới hạn
  const f = thongKeKy(ds, "2026-12-19", "thang", "2027-03-10"); assert.equal(f.so.da_giao, 0); assert.equal(f.so.hoan_thanh, 0); assert.equal(f.ton_dong.length, 0);
  // quý 4 gồm cả việc quá hạn tháng 11
  assert.ok(thongKeKy(ds, "2026-12-19", "quy", "2026-12-19").ton_dong.some((r) => r.id === 1 && r.nhom === "trong-ky"));
  assert.equal(thongKeKy([], "2026-12-19", "tuan").so.ty_le_hoan_thanh, null);
});

let app, ct, tp;
before(async () => { app = await khoiDongThu(); [ct, tp] = await Promise.all(["Chủ tịch (mẫu)", "Trưởng phòng Kinh tế"].map((k) => app.dangNhap(k))); });
after(() => app.dong());
test("API dashboard: mặc định tháng hiện tại; kỳ sai → 400; trưởng phòng chỉ thấy việc phòng mình", async () => {
  const r = await ct.get("/api/cong-viec/dashboard"); assert.equal(r.status, 200); assert.equal(r.body.ky.kieu, "thang"); assert.equal(r.body.ky.nhan, "Tháng 12/2026");
  assert.equal((await ct.get("/api/cong-viec/dashboard?kieu=quy&moc=2026-11-05")).body.ky.nhan, "Quý 4/2026");
  assert.equal((await ct.get("/api/cong-viec/dashboard?kieu=sai")).status, 400);
  const a = (await tp.get("/api/cong-viec/dashboard?kieu=nam")).body, b = (await ct.get("/api/cong-viec/dashboard?kieu=nam")).body;
  assert.ok(a.so.thuoc_ky <= b.so.thuoc_ky);
});
