import test, { before, after } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { execFileSync } from "node:child_process";
process.env.THU_MUC_XUAT_BAO_CAO = mkdtempSync(join(tmpdir(), "bc-xuat-"));
const { khoiDongThu } = await import("./helpers.mjs");
const { mocTuan, mocThang, lapBaoCaoKy, giaoKhoang, tongQuan } = await import("../modules/cong-viec/bao-cao-ky.mjs");
const { coChrome } = await import("../modules/cong-viec/xuat/pdf.mjs");

let app, ct, tpKT, qt;
before(async () => { app = await khoiDongThu(); [ct, tpKT, qt] = await Promise.all(["Chủ tịch (mẫu)", "Trưởng phòng Kinh tế", "Quản trị"].map((k) => app.dangNhap(k))); });
after(() => app.dong());

test("mốc tuần: thứ 5 → thứ 4; chạy giữa tuần vẫn ra kỳ gần nhất", () => {
  assert.deepEqual(mocTuan("2026-12-17"), { tu: "2026-12-10", den: "2026-12-16", kh_tu: "2026-12-17", kh_den: "2026-12-23", neo: "2026-12-17" }); // 17/12/2026 là thứ 5
  assert.equal(mocTuan("2026-12-19").neo, "2026-12-17"); // thứ 7 → vẫn kỳ phát hành thứ 5 gần nhất
  assert.equal(mocTuan("2026-12-16").neo, "2026-12-10"); // thứ 4 → chưa tới kỳ mới
  assert.equal(mocTuan("2027-01-01").den, "2026-12-30"); // qua năm
});
test("mốc tháng: ngày 19; trước ngày 19 lùi về tháng trước; qua năm; tháng 2", () => {
  const a = mocThang("2026-12-19"); assert.equal(a.tu, "2026-12-01"); assert.equal(a.den, "2026-12-19"); assert.equal(a.cuoi, "2026-12-31"); assert.equal(a.kh_tu, "2027-01-01"); assert.equal(a.kh_den, "2027-01-31");
  const b = mocThang("2026-12-18"); assert.equal(b.thang, "2026-11"); assert.equal(b.kh_den, "2026-12-31");
  const c = mocThang("2027-01-05"); assert.equal(c.thang, "2026-12");
  const d = mocThang("2027-01-25"); assert.equal(d.kh_tu, "2027-02-01"); assert.equal(d.kh_den, "2027-02-28");
  assert.equal(mocThang("2028-01-25").kh_den, "2028-02-29"); // năm nhuận
});
test("báo cáo kỳ: phân mục đúng, việc hạn chế/đã xong không lọt vào 'gấp'", () => {
  const mk = (id, han, nhan, o = {}) => ({ id, tieu_de: `v${id}`, han, nhan, nhan_chu: nhan, dang_mo: !nhan.startsWith("hoan"), tien_do: 0, ngay_tao: "2026-11-01", ...o });
  const ds = [mk(1, "2026-11-02", "ton-dong"), mk(2, "2026-12-20", "sap-han"), mk(3, "2026-12-18", "hoan-thanh-dung-han", { ngay_hoan_thanh: "2026-12-12" }), mk(4, "2026-12-22", "dang-thuc-hien"), mk(5, null, "thuong-xuyen"), mk(6, "2027-03-01", "chua-thuc-hien")];
  const t = lapBaoCaoKy("tuan", ds, "2026-12-17", "X");
  const so = Object.fromEntries(t.muc.map((m, i) => [i, m.hang.map((r) => r[0])]));
  assert.deepEqual(so[0], ["1", "2"]); assert.deepEqual(so[1], ["3"]); assert.ok(!so[0].includes("3"));
  assert.deepEqual(so[3], ["2", "4", "6", "5"]); // kế hoạch tuần tới: việc đang chạy/có hạn trong 17–23/12 (#6 chạy từ 01/11 đến 01/03) + thường xuyên; #1 trễ hạn không phải kế hoạch
  const th = lapBaoCaoKy("thang", ds, "2026-12-19", "X");
  assert.equal(th.muc.length, 3); assert.ok(th.muc[1].hang.some((r) => r[0] === "4")); // hạn 22/12 nằm trong 19→cuối tháng
  assert.throws(() => lapBaoCaoKy("quy", ds, "2026-12-19"), /tuần hoặc tháng/);
  assert.ok(giaoKhoang({ han: null, ngay_tao: "2026-01-01" }, "2026-12-01", "2026-12-31"));
  assert.equal(tongQuan(ds, "2026-12-17").theo_tuan.length, 8);
});
test("API: lọc khoảng thời gian + sửa/giao lại + quyền", async () => {
  const all = (await ct.get("/api/nhiem-vu")).body, thang = (await ct.get("/api/nhiem-vu?tu=2026-12-01&den=2026-12-31")).body;
  assert.ok(thang.length > 0 && thang.length <= all.length);
  assert.ok(thang.every((r) => (r.ngay_bat_dau ?? r.ngay_tao) <= "2026-12-31" && (r.han ?? "9999") >= "2026-12-01" || r.ngay_hoan_thanh));
  const id = (await ct.post("/api/nhiem-vu", { tieu_de: "Thử sửa", han: "2026-12-30", ngay_bat_dau: "2026-12-20" })).body.id;
  const s = await ct.post(`/api/nhiem-vu/${id}/sua`, { han: "2026-12-28", ngay_bat_dau: "2026-12-21" });
  assert.equal(s.status, 200); assert.equal(s.body.han, "2026-12-28"); assert.equal(s.body.ngay_bat_dau, "2026-12-21");
  assert.equal((await ct.post(`/api/nhiem-vu/${id}/sua`, { ngay_bat_dau: "2027-01-05" })).status, 400);
  assert.equal((await ct.post(`/api/nhiem-vu/${id}/sua`, { chu_tri_phong_id: 99999 })).status, 400);
  assert.equal((await tpKT.post(`/api/nhiem-vu/${id}/sua`, { han: "2026-12-29" })).status, 403);
  assert.equal((await ct.post("/api/nhiem-vu", { tieu_de: "x", han: "28/12/2026" })).status, 400);
});
test("API: tổng quan; trưởng phòng/quản trị không xuất báo cáo", async () => {
  const q = await ct.get("/api/cong-viec/tong-quan"); assert.equal(q.status, 200); assert.equal(q.body.theo_tuan.length, 8);
  assert.equal((await tpKT.post("/api/cong-viec/bao-cao/tao", { loai: "tuan", dinh_dang: "docx" })).status, 403);
  assert.equal((await qt.post("/api/cong-viec/bao-cao/tao", { loai: "tuan", dinh_dang: "docx" })).status, 403);
  assert.equal((await ct.post("/api/cong-viec/bao-cao/tao", { loai: "tuan", dinh_dang: "exe" })).status, 400);
});
test("API: tạo 4 định dạng, tải đúng, ZIP hợp lệ; tệp của người khác/đường dẫn lạ bị chặn", async () => {
  for (const [dd, magic, loai] of [["html", "<!DOCTYPE", "tuan"], ["docx", "PK", "tuan"], ["xlsx", "PK", "thang"], ["pptx", "PK", "thang"]]) {
    const r = (await ct.post("/api/cong-viec/bao-cao/tao", { loai, dinh_dang: dd })).body;
    assert.match(r.ten, new RegExp(`\\.${dd}$`)); assert.ok(r.kich_thuoc > 500); assert.ok(r.xem_url.endsWith(".html"));
    const g = await ct.get(r.tai_url); assert.equal(g.status, 200);
    if (dd === "html") assert.ok(String(g.body).startsWith(magic));
  }
  assert.equal((await ct.get("/api/cong-viec/bao-cao/tep?ten=../../etc/passwd")).status, 404);
  assert.equal((await ct.get("/api/cong-viec/bao-cao/tep?ten=cong-viec-tuan-2026-12-16-u9999.docx")).status, 404);
  const dsx = (await ct.get("/api/cong-viec/bao-cao/danh-sach")).body; assert.ok(dsx.length >= 3);
  // Kiểm tệp OOXML trên đĩa: unzip -t
  const dir = join(process.env.THU_MUC_XUAT_BAO_CAO, "huong-tra", "bao-cao-cong-viec");
  for (const t of dsx) execFileSync("unzip", ["-tq", join(dir, t.ten)], { stdio: "pipe" });
  assert.equal((await tpKT.get(dsx[0].tai_url)).status, 403);
});
test("PDF: tạo được nếu máy có Chrome", { skip: !coChrome() }, async () => {
  const r = (await ct.post("/api/cong-viec/bao-cao/tao", { loai: "tuan", dinh_dang: "pdf" })).body;
  assert.match(r.ten, /\.pdf$/); assert.ok(r.xem_url.endsWith(".pdf"));
  const dau = readFileSync(join(process.env.THU_MUC_XUAT_BAO_CAO, "huong-tra", "bao-cao-cong-viec", r.ten)).subarray(0, 5).toString();
  assert.equal(dau, "%PDF-");
});
