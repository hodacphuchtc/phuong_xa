import test, { before, after } from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { khoiDongThu, HOM } from "./helpers.mjs";
import { goi, dangKy } from "../modules/core/dich-vu.mjs";
import { cfg } from "../modules/phan-anh/cau-hinh.mjs";
import { mucDo, lamSach } from "../modules/phan-anh/chuan-hoa.mjs";

let app, ct, pct, tpKT, ct2, qt, chup;
const tin = (i, o = {}) => ({ ma_don_vi: "huong-tra", kenh: "mang-xa-hoi", nguon_ten: "Nhóm cư dân (mẫu)", ngay: HOM, tieu_de: `Phản ánh ngập úng số ${i} tại khu dân cư`, tom_tat: `Người dân phản ánh ngập kéo dài sau mưa ở tuyến ${i}.`,
  anh_huong: "Dễ thành điểm nóng dư luận.", goi_y: "Kiểm tra hiện trạng, trả lời công khai.", chu_de: "Hạ tầng", link: `https://example.com/bai-${i}`, nguoi_phan_anh: `tài khoản mẫu ${i}`, lien_he: "09xx mẫu", ...o });
before(async () => {
  app = await khoiDongThu();
  [ct, pct, tpKT, ct2, qt] = await Promise.all(["Chủ tịch (mẫu)", "Phó Chủ tịch", "Trưởng phòng Kinh tế", "Chủ tịch Phường Thử Nghiệm", "Quản trị"].map((k) => app.dangNhap(k)));
  dangKy("bo-nao.nap", async (nguoi, b) => { chup = { nguoi, b }; return { ten: "ghi-chu-mau" }; }); // KHÔNG ghi vào bộ não thật
});
after(() => app.dong());

test("mức độ do CODE tính theo từ khóa; làm sạch bỏ thẻ", () => {
  assert.equal(mucDo("vụ cháy nhà dân", cfg.mucDo), "cao");
  assert.equal(mucDo("dân bức xúc vì ngập", cfg.mucDo), "trung-binh");
  assert.equal(mucDo("đề nghị làm rõ", cfg.mucDo), "thap");
  assert.equal(lamSach("<b>Xin</b> chào<script>x()</script>"), "Xin chào");
});
test("nạp: bắt buộc link https; loại cổng riêng của phường; khử trùng; hạn mức 10/ngày; kênh lạ bị loại", () => {
  const kq = goi("phan-anh.napTin", [tin(1), tin(1, { tieu_de: "khác hẳn", link: "https://example.com/bai-1" }), tin(2, { link: "http://example.com/a" }), tin(3, { link: "https://huongtra.danang.gov.vn/x" }), tin(4, { kenh: "la" }), tin(5, { ma_don_vi: "khong-co" })]);
  assert.deepEqual([kq.them, kq.trung, kq.thieu_link, kq.loai_nguon, kq.loi], [1, 1, 1, 1, 2]);
  const nhieu = goi("phan-anh.napTin", Array.from({ length: 15 }, (_, i) => tin(100 + i, { ngay: HOM })));
  assert.equal(nhieu.them, cfg.hanMucMoiNgay - 1); assert.equal(nhieu.vuot_han_muc, 15 - (cfg.hanMucMoiNgay - 1));
});
test("nạp: tin đăng quá cửa sổ quét (90 ngày) bị loại, trong cửa sổ thì nhận", () => {
  const kq = goi("phan-anh.napTin", [tin(900, { ngay: "2026-08-01" }), tin(901, { ngay: "2026-10-05" })], { hanMuc: false });
  assert.deepEqual([kq.qua_cu, kq.them], [1, 1]);
  goi("phan-anh.donTinCu"); app.db.prepare("DELETE FROM pa_tin WHERE link_nguon LIKE '%bai-90_'").run();
});
test("quyền: chỉ Chủ tịch xem; Phó/Trưởng phòng bị chặn; phường khác không thấy; quản trị phải chỉ rõ đơn vị", async () => {
  const r = await ct.get("/api/phan-anh/tin?khoang=tuan");
  assert.equal(r.status, 200); assert.equal(r.body.tin.length, cfg.hanMucMoiNgay); assert.ok(r.body.tong_hop.tong === cfg.hanMucMoiNgay);
  assert.equal((await pct.get("/api/phan-anh/tin")).status, 403);
  assert.equal((await tpKT.get("/api/phan-anh/dem")).status, 403);
  const kh = await ct2.get("/api/phan-anh/tin?khoang=thang"); assert.equal(kh.status, 200); assert.equal(kh.body.tin.length, 0);
  assert.equal((await qt.get("/api/phan-anh/tin")).status, 400);
  const q = await qt.get("/api/phan-anh/tin?ma_don_vi=huong-tra&khoang=tuan"); assert.equal(q.status, 200);
  assert.ok(app.db.prepare("SELECT 1 FROM nk_nhat_ky WHERE loai = 'quan-tri.doc-rieng'").get(), "quản trị đọc phải có nhật ký");
});
test("xuất: Word/Excel/PowerPoint là zip OOXML đủ phần; HTML thoát ký tự; mặc định KHÔNG kèm tên người phản ánh", async () => {
  const lay = async (dd, extra = "") => { const r = await ct.getRaw(`/api/phan-anh/xuat?dinh_dang=${dd}&khoang=tuan${extra}`); return r; };
  for (const [dd, phan] of [["docx", "word/document.xml"], ["xlsx", "xl/workbook.xml"], ["pptx", "ppt/presentation.xml"]]) {
    const r = await lay(dd, "&tai=1"); assert.equal(r.status, 200); const b = Buffer.from(await r.arrayBuffer());
    assert.equal(b.subarray(0, 2).toString(), "PK"); assert.ok(b.includes(Buffer.from(phan)), dd + " thiếu " + phan);
    assert.match(r.headers.get("content-disposition") ?? "", /^attachment;/);
  }
  assert.equal((await ct.getRaw("/api/phan-anh/xuat?dinh_dang=exe&khoang=tuan")).status, 400);
  assert.equal((await pct.getRaw("/api/phan-anh/xuat?dinh_dang=docx&khoang=tuan")).status, 403);
  app.db.prepare("UPDATE pa_tin SET tieu_de = ? WHERE id = (SELECT MIN(id) FROM pa_tin)").run("<script>alert(1)</script> & thử");
  const mac = await (await ct.getRaw("/api/phan-anh/xem?khoang=tuan")).text();
  assert.ok(!mac.includes("<script>alert") && mac.includes("&lt;script&gt;")); assert.ok(!mac.includes("tài khoản mẫu"), "mặc định không kèm danh tính");
  const kem = await (await ct.getRaw("/api/phan-anh/xem?khoang=tuan&danh_tinh=1")).text();
  assert.ok(kem.includes("tài khoản mẫu") && kem.includes("09xx mẫu"));
});
test("xuất PDF (khi máy có Chrome)", { skip: !existsSync("/Applications/Google Chrome.app") }, async () => {
  const r = await ct.getRaw("/api/phan-anh/xuat?dinh_dang=pdf&khoang=tuan"); assert.equal(r.status, 200);
  assert.equal(Buffer.from(await r.arrayBuffer()).subarray(0, 4).toString(), "%PDF");
});
test("lưu vào bộ não: độ mật hạn chế, loại báo cáo, không kèm danh tính mặc định; quản trị không được lưu", async () => {
  const r = await ct.post("/api/phan-anh/luu-bo-nao", { khoang: "tuan" });
  assert.equal(r.status, 200); assert.equal(chup.b.do_mat, "han-che"); assert.equal(chup.b.loai, "bao-cao");
  assert.ok(chup.b.noi_dung.includes("Phản ánh ngập úng") && !chup.b.noi_dung.includes("tài khoản mẫu"));
  await ct.post("/api/phan-anh/luu-bo-nao", { khoang: "tuan", danh_tinh: true }); assert.ok(chup.b.noi_dung.includes("tài khoản mẫu"));
  assert.equal((await qt.post("/api/phan-anh/luu-bo-nao", { ma_don_vi: "huong-tra" })).status, 403);
  assert.equal((await pct.post("/api/phan-anh/luu-bo-nao", {})).status, 403);
  const tuDong = await goi("phan-anh.luuBoNaoTuDong", "huong-tra"); assert.ok(!tuDong.bo_qua); assert.equal(chup.nguoi.vai_tro, "chu_tich");
});
test("thêm tay: Chủ tịch/Phó/Văn phòng được thêm (Văn phòng không xem được mục); trưởng phòng, quản trị bị chặn; thiếu link/trùng bị từ chối", async () => {
  const vp = await app.dangNhap("Chuyên viên Văn phòng");
  const ban = { kenh: "mang-xa-hoi", nguon_ten: "Nhóm Facebook mẫu", link: "https://facebook.com/groups/mau/posts/1", ngay: HOM, tieu_de: "Dân phản ánh rác tồn đọng nhiều ngày", tom_tat: "Rác không được thu gom, bốc mùi, bức xúc kéo dài." };
  assert.deepEqual((await vp.get("/api/phan-anh/dem")).body, { xem: false, them: true });
  assert.equal((await vp.get("/api/phan-anh/tin")).status, 403);
  const r = await vp.post("/api/phan-anh/them-tay", ban); assert.equal(r.status, 200); assert.equal(r.body.them, 1);
  assert.equal((await vp.post("/api/phan-anh/them-tay", ban)).status, 422); // trùng
  assert.equal((await vp.post("/api/phan-anh/them-tay", { ...ban, link: "" })).status, 422);
  assert.equal((await tpKT.post("/api/phan-anh/them-tay", ban)).status, 403);
  assert.equal((await qt.post("/api/phan-anh/them-tay", ban)).status, 403);
  const xem = await ct.get("/api/phan-anh/tin?khoang=tuan"); assert.ok(xem.body.tin.some((t) => t.nguon_ten === "Nhóm Facebook mẫu" && t.muc_do === "trung-binh"));
  app.db.prepare("DELETE FROM pa_tin WHERE link_nguon LIKE '%groups/mau%'").run();
});
test("dọn tin cũ hơn số ngày giữ", () => {
  app.db.prepare("UPDATE pa_tin SET ngay_dang = '2026-08-01', ngay_nap = '2026-08-01' WHERE id = (SELECT MIN(id) FROM pa_tin)").run();
  assert.equal(goi("phan-anh.donTinCu").tin, 1);
});
test("tìm kiếm chính sách: chỉ tin chính sách đã duyệt, xếp theo độ khớp, không đụng bộ não", async () => {
  const kq = goi("chinh-sach.napHangCho", [{ ma_so_huu: "vn", pham_vi: "lan-xuong", tieu_de: "Thuế giá trị gia tăng mới cho hộ kinh doanh", tom_tat: "Quy định thuế mới áp dụng từ năm sau.", ngay_ban_hanh: HOM, link_nguon: "https://chinhphu.vn/thue", nguon_ma: "t", ma_bam_nguon: "tim-thue-1" },
    { ma_so_huu: "vn", pham_vi: "lan-xuong", tieu_de: "Chuyển đổi số cấp xã", tom_tat: "Hướng dẫn làm thủ tục trực tuyến.", ngay_ban_hanh: HOM, link_nguon: "https://chinhphu.vn/cds", nguon_ma: "t", ma_bam_nguon: "tim-cds-1" }], { tuDuyet: true });
  assert.equal(kq.tu_duyet, 2);
  const r = await ct.get("/api/chinh-sach/tim?q=" + encodeURIComponent("thuế"));
  assert.equal(r.status, 200); assert.ok(r.body.tin.length >= 1 && r.body.tin[0].tieu_de.includes("Thuế")); assert.ok(r.body.tin.every((t) => t.khoi));
  assert.equal((await ct.get("/api/chinh-sach/tim?q=" + encodeURIComponent("zzzkhongco"))).body.tong, 0);
  assert.equal((await ct.get("/api/chinh-sach/tim?q=a")).status, 400);
});
