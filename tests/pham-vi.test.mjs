import test from "node:test";
import assert from "node:assert/strict";
import { moDb, khoiTaoCore } from "../modules/core/db.mjs";
import { chuoiPhamVi, dkPhamVi, nhinThay, kiemCap } from "../modules/core/pham-vi.mjs";
import { datNgayGiaLap } from "../modules/core/gio.mjs";
import * as nhatKy from "../modules/core/nhat-ky.mjs";
import { khoiDongThu } from "./helpers.mjs";

function cay() {
  const db = moDb(":memory:"); khoiTaoCore(db);
  const dv = (ma, cap, cha = null) => db.prepare("INSERT INTO dv_don_vi (ma, ten, cap, ma_cha) VALUES (?,?,?,?)").run(ma, ma, cap, cha);
  dv("vn", "quoc-gia"); dv("da-nang", "tinh-tp", "vn"); dv("hue", "tinh-tp", "vn");
  dv("huong-tra", "phuong-xa", "da-nang"); dv("thu-nghiem", "phuong-xa", "da-nang"); dv("p-hue", "phuong-xa", "hue");
  db.exec("CREATE TABLE t (id INTEGER PRIMARY KEY, ma_so_huu TEXT, pham_vi TEXT)");
  for (const ma of ["vn", "da-nang", "hue", "huong-tra", "thu-nghiem", "p-hue"])
    for (const pv of ["lan-xuong", "rieng-don-vi", "han-che"]) db.prepare("INSERT INTO t (ma_so_huu, pham_vi) VALUES (?,?)").run(ma, pv);
  return db;
}
const nd = (ma, vai, extra = {}) => ({ id: 1, ma_don_vi: ma, vai_tro: vai, ...extra });
const thay = (db, n) => { const { sql, params } = dkPhamVi(db, n); return db.prepare(`SELECT ma_so_huu || ':' || pham_vi AS k FROM t WHERE ${sql}`).all(...params).map((r) => r.k).sort(); };

test("chuỗi phạm vi: phường → thành phố → cả nước; chống vòng lặp", () => {
  const db = cay();
  assert.deepEqual(chuoiPhamVi(db, "huong-tra"), ["huong-tra", "da-nang", "vn"]);
  assert.deepEqual(chuoiPhamVi(db, "vn"), ["vn"]);
  assert.deepEqual(chuoiPhamVi(db, "khong-co"), []);
  db.exec("PRAGMA foreign_keys = OFF; UPDATE dv_don_vi SET ma_cha = 'huong-tra' WHERE ma = 'vn'");
  assert.ok(chuoiPhamVi(db, "huong-tra").length <= 6);
});
test("kiểm cấp/cha: phường phải thuộc tỉnh/thành phố, thành phố phải thuộc quốc gia", () => {
  const db = cay();
  assert.equal(kiemCap(db, "phuong-xa", "da-nang"), null);
  assert.equal(kiemCap(db, "tinh-tp", "vn"), null);
  assert.equal(kiemCap(db, "quoc-gia", null), null);
  for (const [c, p] of [["phuong-xa", "vn"], ["phuong-xa", null], ["tinh-tp", "da-nang"], ["quoc-gia", "vn"], ["lung-tung", "vn"], ["phuong-xa", "khong-co"]])
    assert.ok(kiemCap(db, c, p), `${c}/${p} phải bị từ chối`);
});
test("hiển thị: Chủ tịch Hương Trà thấy chung cả nước + Đà Nẵng, riêng + hạn chế của CHÍNH mình, không thấy phường/thành phố khác", () => {
  const db = cay();
  assert.deepEqual(thay(db, nd("huong-tra", "chu_tich")), ["da-nang:lan-xuong", "huong-tra:han-che", "huong-tra:lan-xuong", "huong-tra:rieng-don-vi", "vn:lan-xuong"]);
});
test("hiển thị: nhân viên thường không thấy hạn chế; Phó chỉ thấy khi còn ủy quyền", () => {
  const db = cay();
  datNgayGiaLap("2026-12-17");
  assert.ok(!thay(db, nd("huong-tra", "van_phong")).includes("huong-tra:han-che"));
  assert.ok(thay(db, nd("huong-tra", "pho_chu_tich", { uy_quyen_den: "2026-12-31" })).includes("huong-tra:han-che"));
  assert.ok(!thay(db, nd("huong-tra", "pho_chu_tich", { uy_quyen_den: "2026-12-01" })).includes("huong-tra:han-che"));
  assert.ok(!thay(db, nd("huong-tra", "pho_chu_tich")).includes("huong-tra:han-che"));
});
test("cô lập: phường khác thành phố KHÔNG thấy tin Đà Nẵng và ngược lại; phường cùng thành phố không thấy riêng của nhau", () => {
  const db = cay();
  const ph = thay(db, nd("p-hue", "chu_tich"));
  assert.ok(!ph.some((k) => k.startsWith("da-nang:") || k.startsWith("huong-tra:")), ph.join());
  assert.ok(ph.includes("hue:lan-xuong") && ph.includes("vn:lan-xuong"));
  const tn = thay(db, nd("thu-nghiem", "chu_tich"));
  assert.ok(!tn.some((k) => k.startsWith("huong-tra:")), tn.join());
  assert.ok(tn.includes("da-nang:lan-xuong"));
});
test("cấp trên KHÔNG thấy tin chung của cấp dưới (lan-xuong chỉ chảy xuống)", () => {
  const db = cay();
  const n = thay(db, nd("da-nang", "chu_tich"));
  assert.ok(!n.includes("huong-tra:lan-xuong") && n.includes("vn:lan-xuong"));
});
test("quản trị đọc thẳng toàn bộ (ADR-004)", () => {
  const db = cay();
  assert.equal(thay(db, nd("he-thong", "quan_tri")).length, 18);
});
test("nhinThay (một bản ghi) khớp tuyệt đối với dkPhamVi (SQL) cho mọi vai trò × mọi bản ghi", () => {
  const db = cay();
  datNgayGiaLap("2026-12-17");
  const nguoi = [];
  for (const ma of ["huong-tra", "thu-nghiem", "p-hue", "da-nang", "vn"])
    for (const vai of ["chu_tich", "pho_chu_tich", "van_phong", "truong_phong"]) nguoi.push(nd(ma, vai, vai === "pho_chu_tich" ? { uy_quyen_den: "2026-12-31" } : {}));
  nguoi.push(nd("he-thong", "quan_tri"));
  for (const n of nguoi) {
    const sql = new Set(thay(db, n));
    for (const r of db.prepare("SELECT ma_so_huu, pham_vi FROM t").all())
      assert.equal(nhinThay(db, n, r), sql.has(`${r.ma_so_huu}:${r.pham_vi}`), `${n.ma_don_vi}/${n.vai_tro} ← ${r.ma_so_huu}:${r.pham_vi}`);
  }
  assert.equal(nhinThay(db, nd("huong-tra", "chu_tich"), { ma_so_huu: "vn", pham_vi: "bay-ba" }), false);
});

test("API: tạo đơn vị theo cây; cap/cha sai bị từ chối; Chủ tịch xem được ai đã mở nội dung riêng", async () => {
  const t = await khoiDongThu();
  try {
    const qt = await t.dangNhap("Quản trị"), ct = await t.dangNhap("Chủ tịch (mẫu)");
    const dv = (await qt.get("/api/quan-tri/don-vi")).body;
    assert.deepEqual(dv.find((d) => d.ma === "huong-tra").ma_cha, "da-nang");
    assert.equal((await qt.post("/api/quan-tri/don-vi", { ma: "p-moi", ten: "Phường Mới", cap: "phuong-xa", ma_cha: "vn" })).status, 400);
    assert.equal((await qt.post("/api/quan-tri/don-vi", { ma: "p-moi", ten: "Phường Mới", cap: "phuong-xa" })).status, 400);
    assert.equal((await qt.post("/api/quan-tri/don-vi", { ma: "p-moi", ten: "Phường Mới", cap: "phuong-xa", ma_cha: "da-nang" })).status, 200);
    assert.deepEqual((await ct.get("/api/toi")).body.chuoi_pham_vi, ["huong-tra", "da-nang", "vn"]);
    const admin = t.db.prepare("SELECT * FROM nd_nguoi_dung WHERE vai_tro = 'quan_tri'").get();
    nhatKy.ghiDocRieng(t.db, admin, "huong-tra", "cs:1");
    nhatKy.ghiDocRieng(t.db, admin, "thu-nghiem", "cs:2");
    const r = await ct.get("/api/nhat-ky-truy-cap");
    assert.equal(r.status, 200); assert.equal(r.body.length, 1); assert.equal(r.body[0].doi_tuong, "cs:1");
    assert.equal((await qt.get("/api/nhat-ky-truy-cap")).status, 403);
  } finally { await t.dong(); }
});
