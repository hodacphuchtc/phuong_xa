import { test } from "node:test";
import assert from "node:assert/strict";
import { khoiDongThu } from "./helpers.mjs";
import { bam } from "../modules/core/mat-khau.mjs";
import { datGuiMail, kiemMatKhauMoi } from "../modules/core/xac-thuc.mjs";

// Toàn bộ dữ liệu GIẢ (email .invalid) — không đụng người dùng/email thật.
async function goi(cong, method, duong, body, cookie) {
  const r = await fetch(`http://127.0.0.1:${cong}${duong}`, { method, headers: { "Content-Type": "application/json", "X-Yeu-Cau": "fetch", ...(cookie ? { cookie } : {}) }, body: body ? JSON.stringify(body) : undefined });
  const t = await r.text(); let j; try { j = JSON.parse(t); } catch { j = t; }
  return { status: r.status, body: j, cookie: r.headers.get("set-cookie")?.split(";")[0] };
}

test("quên mật khẩu → mật khẩu tạm qua email → bắt buộc đổi → dùng mật khẩu mới", async () => {
  const m = await khoiDongThu(); const thu = [];
  datGuiMail(async (t) => { thu.push(t); });
  try {
    m.db.prepare("UPDATE nd_nguoi_dung SET ten_dang_nhap='thu.ct', mat_khau_bam=?, email='ct.thu@thu-nghiem.invalid' WHERE id = (SELECT id FROM nd_nguoi_dung WHERE vai_tro='chu_tich' AND ma_don_vi='huong-tra' LIMIT 1)").run(bam("MatKhauCu123"));
    const dn = (tdn, mk) => goi(m.cong, "POST", "/api/dang-nhap", { ten_dang_nhap: tdn, mat_khau: mk });

    // người lạ: cùng câu trả lời, không gửi thư
    const la = await goi(m.cong, "POST", "/api/quen-mat-khau", { dinh_danh: "khong.co@thu-nghiem.invalid" });
    const co = await goi(m.cong, "POST", "/api/quen-mat-khau", { dinh_danh: "CT.thu@thu-nghiem.invalid" }); // không phân biệt hoa thường, gõ bằng email
    assert.equal(la.status, 200); assert.equal(co.status, 200);
    assert.equal(co.body.email_che, "ct***hu@thu-nghiem.invalid", "email thật được che: đầu/cuối + dấu *, giữ tên miền");
    assert.equal(la.body.email_che, "kh****co@thu-nghiem.invalid", "người lạ gõ email: che chính email đó, không lộ thêm gì");
    assert.match(co.body.thong_diep, /đã được gửi tới ct\*\*\*hu@thu-nghiem\.invalid/);
    // gõ TÊN không tồn tại: vẫn trả địa chỉ che (giả, ổn định, không phải email thật nào) → không lộ tên có thật hay không
    const g1 = await goi(m.cong, "POST", "/api/quen-mat-khau", { dinh_danh: "ten.khong.co" }), g2 = await goi(m.cong, "POST", "/api/quen-mat-khau", { dinh_danh: "ten.khong.co" });
    assert.match(g1.body.email_che, /^[a-p]{4}\*{6}[a-p]{4}@gmail\.com$/); assert.equal(g1.body.email_che, g2.body.email_che);
    assert.match(g1.body.thong_diep, /đã được gửi tới/);
    assert.equal(thu.length, 1); assert.equal(thu[0].den, "ct.thu@thu-nghiem.invalid");
    const mkTam = /Mật khẩu tạm: (\S+)/.exec(thu[0].noiDung)[1];

    assert.equal((await dn("thu.ct", "MatKhauCu123")).status, 200, "mật khẩu cũ vẫn dùng được (không bị khóa chủ)");
    const t = await dn("thu.ct", mkTam);
    assert.equal(t.status, 200); assert.equal(t.body.phai_doi_mk, true);
    assert.equal((await goi(m.cong, "GET", "/api/cong-viec", null, t.cookie)).status, 403, "chưa đổi mật khẩu thì chặn mọi API");
    assert.equal((await goi(m.cong, "POST", "/api/doi-mat-khau", { mat_khau_cu: mkTam, mat_khau_moi: "abc" }, t.cookie)).status, 422);
    assert.equal((await goi(m.cong, "POST", "/api/doi-mat-khau", { mat_khau_cu: "sai-sai-123", mat_khau_moi: "MatKhauMoi456" }, t.cookie)).status, 401);
    assert.equal((await goi(m.cong, "POST", "/api/doi-mat-khau", { mat_khau_cu: mkTam, mat_khau_moi: "MatKhauMoi456" }, t.cookie)).status, 200);
    assert.equal((await dn("thu.ct", mkTam)).status, 401, "mật khẩu tạm hết tác dụng sau khi đổi");
    const moi = await dn("thu.ct", "MatKhauMoi456");
    assert.equal(moi.status, 200); assert.equal(moi.body.phai_doi_mk, false);
    assert.equal((await goi(m.cong, "GET", "/api/toi", null, moi.cookie)).status, 200);
  } finally { datGuiMail(null); await m.dong(); }
});

test("mật khẩu tạm hết hạn không dùng được; giới hạn số lần yêu cầu quên", async () => {
  const m = await khoiDongThu(); const thu = [];
  datGuiMail(async (t) => { thu.push(t); });
  try {
    m.db.prepare("UPDATE nd_nguoi_dung SET ten_dang_nhap='thu.ct2', mat_khau_bam=?, email='ct2.thu@thu-nghiem.invalid' WHERE id = (SELECT id FROM nd_nguoi_dung WHERE vai_tro='chu_tich' AND ma_don_vi='huong-tra' LIMIT 1)").run(bam("MatKhauCu123"));
    await goi(m.cong, "POST", "/api/quen-mat-khau", { dinh_danh: "thu.ct2" });
    const mkTam = /Mật khẩu tạm: (\S+)/.exec(thu[0].noiDung)[1];
    m.db.prepare("UPDATE nd_nguoi_dung SET mk_tam_het_han = ? WHERE ten_dang_nhap='thu.ct2'").run(new Date(Date.now() - 1000).toISOString());
    assert.equal((await goi(m.cong, "POST", "/api/dang-nhap", { ten_dang_nhap: "thu.ct2", mat_khau: mkTam })).status, 401);
    for (let i = 0; i < 3; i++) await goi(m.cong, "POST", "/api/quen-mat-khau", { dinh_danh: "thu.ct2" });
    assert.equal((await goi(m.cong, "POST", "/api/quen-mat-khau", { dinh_danh: "thu.ct2" })).status, 429);
  } finally { datGuiMail(null); await m.dong(); }
});

test("gửi thư lỗi → không đổi gì, vẫn trả lời chung; tạo người dùng bắt buộc email; quy tắc mật khẩu", async () => {
  const m = await khoiDongThu();
  datGuiMail(async () => { throw new Error("smtp hỏng"); });
  try {
    m.db.prepare("UPDATE nd_nguoi_dung SET ten_dang_nhap='thu.ct3', mat_khau_bam=?, email='ct3.thu@thu-nghiem.invalid' WHERE id = (SELECT id FROM nd_nguoi_dung WHERE vai_tro='chu_tich' AND ma_don_vi='huong-tra' LIMIT 1)").run(bam("MatKhauCu123"));
    const r = await goi(m.cong, "POST", "/api/quen-mat-khau", { dinh_danh: "thu.ct3" });
    assert.equal(r.status, 200);
    assert.equal(m.db.prepare("SELECT mk_tam_bam FROM nd_nguoi_dung WHERE ten_dang_nhap='thu.ct3'").get().mk_tam_bam, null);
    const qt = await m.dangNhap(m.db.prepare("SELECT id FROM nd_nguoi_dung WHERE vai_tro='quan_tri'").get().id);
    const body = { ma_don_vi: "huong-tra", ten: "Người thử", vai_tro: "van_phong" };
    assert.equal((await qt.post("/api/quan-tri/nguoi-dung", body)).status, 422, "thiếu email phải bị từ chối");
    assert.equal((await qt.post("/api/quan-tri/nguoi-dung", { ...body, email: "khong-hop-le" })).status, 422);
    assert.equal((await qt.post("/api/quan-tri/nguoi-dung", { ...body, email: "moi.thu@thu-nghiem.invalid" })).status, 200);
    assert.equal((await qt.post("/api/quan-tri/nguoi-dung", { ...body, email: "MOI.thu@thu-nghiem.invalid" })).status, 409, "email trùng");
    assert.ok(kiemMatKhauMoi("abc12"), "ngắn"); assert.ok(kiemMatKhauMoi("chiToanChu"), "thiếu số"); assert.ok(kiemMatKhauMoi("Thuct2xx12", "thuct2xx12"), "chứa tên đăng nhập");
    assert.equal(kiemMatKhauMoi("MatKhauOk123"), null);
  } finally { datGuiMail(null); await m.dong(); }
});

test("quản trị: xem/sửa cấu hình email, gửi thư thử; người khác bị chặn; không lộ mật khẩu hộp thư", async () => {
  const m = await khoiDongThu(); const thu = [];
  datGuiMail(async (t, o) => { thu.push({ t, o }); });
  try {
    const qtId = m.db.prepare("SELECT id FROM nd_nguoi_dung WHERE vai_tro='quan_tri'").get().id;
    m.db.prepare("UPDATE nd_nguoi_dung SET email='qt.thu@thu-nghiem.invalid' WHERE id=?").run(qtId);
    const qt = await m.dangNhap(qtId), ct = await m.dangNhap("Chủ tịch");
    assert.equal((await ct.get("/api/quan-tri/email")).status, 403);
    const g = await qt.get("/api/quan-tri/email");
    assert.equal(g.status, 200); assert.equal(g.body.cau_hinh.mayChu, "mail.satarobo.vn");
    assert.equal(typeof g.body.mat_khau.co, "boolean"); assert.ok(!JSON.stringify(g.body).match(/mat_khau"?:\s*"[^"]{4,}/), "không trả mật khẩu");
    assert.equal((await qt.post("/api/quan-tri/email", { cong: 99999 })).status, 422);
    assert.equal((await qt.post("/api/quan-tri/email", { taiKhoan: "khong-hop-le" })).status, 422);
    assert.equal((await qt.post("/api/quan-tri/email", { tenHienThi: "Tên\r\nBcc: x@y.z" })).status, 422, "chặn chèn tiêu đề thư");
    assert.equal((await qt.post("/api/quan-tri/email", { tenHienThi: "Sếp thử", taiKhoan: "gui.thu@thu-nghiem.invalid" })).status, 200);
    assert.equal((await qt.get("/api/quan-tri/email")).body.cau_hinh.tenHienThi, "Sếp thử");
    const t = await qt.post("/api/quan-tri/email/thu");
    assert.equal(t.status, 200); assert.equal(thu.at(-1).t.den, "qt.thu@thu-nghiem.invalid"); assert.equal(thu.at(-1).o.cfg.tenHienThi, "Sếp thử");
    assert.match(t.body.thong_diep, /q\*\*\*@/, "email được che trong thông báo");
  } finally { datGuiMail(null); await m.dong(); }
});

test("người dùng tự đổi email: cần mật khẩu hiện tại, không trùng, báo cả email cũ và mới; /api/toi trả email đầy đủ", async () => {
  const m = await khoiDongThu(); const thu = [];
  datGuiMail(async (t) => { thu.push(t); });
  try {
    m.db.prepare("UPDATE nd_nguoi_dung SET ten_dang_nhap='thu.ct4', mat_khau_bam=?, email='cu.thu@thu-nghiem.invalid' WHERE id = (SELECT id FROM nd_nguoi_dung WHERE vai_tro='chu_tich' AND ma_don_vi='huong-tra' LIMIT 1)").run(bam("MatKhauCu123"));
    m.db.prepare("UPDATE nd_nguoi_dung SET email='da.co@thu-nghiem.invalid' WHERE vai_tro='quan_tri'").run();
    const dn = await goi(m.cong, "POST", "/api/dang-nhap", { ten_dang_nhap: "thu.ct4", mat_khau: "MatKhauCu123" });
    const ck = dn.cookie, doi = (b) => goi(m.cong, "POST", "/api/doi-email", b, ck);
    assert.equal((await goi(m.cong, "GET", "/api/toi", null, ck)).body.email, "cu.thu@thu-nghiem.invalid");
    assert.equal((await doi({ email: "moi.thu@thu-nghiem.invalid", mat_khau: "sai-sai-123" })).status, 401, "sai mật khẩu → từ chối");
    assert.equal((await doi({ email: "khong-hop-le", mat_khau: "MatKhauCu123" })).status, 422);
    assert.equal((await doi({ email: "DA.co@thu-nghiem.invalid", mat_khau: "MatKhauCu123" })).status, 409, "trùng email người khác");
    assert.equal((await doi({ email: "cu.thu@thu-nghiem.invalid", mat_khau: "MatKhauCu123" })).status, 422, "không đổi thành chính nó");
    m.db.prepare("UPDATE nd_nguoi_dung SET mk_tam_bam='x', mk_tam_het_han='2999-01-01' WHERE ten_dang_nhap='thu.ct4'").run();
    const r = await doi({ email: "Moi.Thu@thu-nghiem.invalid", mat_khau: "MatKhauCu123" });
    assert.equal(r.status, 200);
    assert.equal((await goi(m.cong, "GET", "/api/toi", null, ck)).body.email, "Moi.Thu@thu-nghiem.invalid");
    assert.deepEqual(thu.map((t) => t.den).sort(), ["Moi.Thu@thu-nghiem.invalid", "cu.thu@thu-nghiem.invalid"], "báo cho cả hai địa chỉ");
    assert.equal(m.db.prepare("SELECT mk_tam_bam FROM nd_nguoi_dung WHERE ten_dang_nhap='thu.ct4'").get().mk_tam_bam, null, "mật khẩu tạm gắn email cũ bị hủy");
    // quên mật khẩu giờ gửi về email MỚI
    datGuiMail(async (t) => { thu.push(t); });
    await goi(m.cong, "POST", "/api/quen-mat-khau", { dinh_danh: "thu.ct4" });
    assert.equal(thu.at(-1).den, "Moi.Thu@thu-nghiem.invalid");
  } finally { datGuiMail(null); await m.dong(); }
});
