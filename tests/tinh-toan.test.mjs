import test from "node:test";
import assert from "node:assert/strict";
import { nhanNhiemVu } from "../modules/cong-viec/trang-thai.mjs";
import { danhGia, xuHuong, duBao, hoiQuyTuyenTinh, mucDo } from "../modules/chi-tieu/tinh.mjs";
import { doiChieu } from "../modules/bao-cao/doi-chieu.mjs";
import { soVN, docCsv } from "../modules/bao-cao/doc-bang.mjs";
import { congNgay, soNgay } from "../modules/core/gio.mjs";

const HOM = "2026-12-17";
test("trạng thái nhiệm vụ — các biên", () => {
  const nv = (han, tt = "dang-thuc-hien", xong = null) => ({ han, trang_thai: tt, ngay_hoan_thanh: xong });
  assert.equal(nhanNhiemVu(nv("2026-12-17"), HOM), "sap-han");            // hạn = hôm nay
  assert.equal(nhanNhiemVu(nv("2026-12-20"), HOM), "sap-han");            // còn 3 ngày (ngưỡng)
  assert.equal(nhanNhiemVu(nv("2026-12-21"), HOM), "dang-thuc-hien");     // còn 4 ngày
  assert.equal(nhanNhiemVu(nv("2026-12-16"), HOM), "qua-han");            // trễ 1 ngày
  assert.equal(nhanNhiemVu(nv("2026-11-18"), HOM), "qua-han");            // trễ 29 ngày
  assert.equal(nhanNhiemVu(nv("2026-11-17"), HOM), "ton-dong");           // trễ 30 ngày = tồn đọng
  assert.equal(nhanNhiemVu(nv("2026-11-19"), HOM), "qua-han");            // trễ 28 ngày
  assert.equal(nhanNhiemVu(nv(null), HOM), "thuong-xuyen");
  assert.equal(nhanNhiemVu(nv("2026-12-10", "hoan-thanh", "2026-12-10"), HOM), "hoan-thanh-dung-han");
  assert.equal(nhanNhiemVu(nv("2026-12-10", "hoan-thanh", "2026-12-11"), HOM), "hoan-thanh-tre");
  assert.equal(nhanNhiemVu(nv("2026-12-30", "cho-xac-nhan"), HOM), "cho-xac-nhan");
  assert.equal(nhanNhiemVu(nv("2026-12-16", "cho-xac-nhan"), HOM), "qua-han"); // chờ xác nhận mà đã quá hạn vẫn báo quá hạn
});
test("ngày: cộng/trừ qua ranh tháng-năm", () => {
  assert.equal(congNgay("2026-12-30", 3), "2027-01-02");
  assert.equal(soNgay("2027-01-02", "2026-12-30"), 3);
});
test("chỉ tiêu — tính tay đối chiếu", () => {
  const ct = { loai: "luy-ke", chieu: "tang-tot", ke_hoach_nam: 120 };
  const c = [10, 10, 10].map((v, i) => ({ ky: `2026-0${i + 1}`, gia_tri: v }));
  const dg = danhGia(ct, c, "2026-03");
  assert.equal(dg.thuc_hien, 30); assert.equal(dg.ky_vong, 30); assert.equal(dg.ty_le_so_voi_ky_vong, 1); assert.equal(dg.muc, "dat");
  const db = duBao(ct, c, "2026-03");
  assert.equal(db.du_bao_cuoi_nam, 120); assert.equal(db.kha_nang_dat, "co-the-dat"); assert.equal(db.tin_cay, "vua");
  // chậm: 20/30 = 0,667 < 0,75
  const cham = danhGia(ct, [10, 5, 5].map((v, i) => ({ ky: `2026-0${i + 1}`, gia_tri: v })), "2026-03");
  assert.equal(cham.muc, "cham");
  // dùng kỳ có số liệu mới nhất, không phải kỳ yêu cầu
  assert.equal(danhGia(ct, c, "2026-12").thuc_hien, 30);
  // chiều giảm tốt: vi phạm 30 vụ trần 60 tại tháng 6 (kỳ vọng 30) → đạt; 40 → quá trần 1,33 → chậm
  const g = { loai: "luy-ke", chieu: "giam-tot", ke_hoach_nam: 60 };
  assert.equal(danhGia(g, [{ ky: "2026-06", gia_tri: 30 }], "2026-06").muc, "dat");
  assert.equal(danhGia(g, [{ ky: "2026-06", gia_tri: 40 }], "2026-06").muc, "cham");
  assert.equal(danhGia(ct, [], "2026-03").co_so_lieu, false);
});
test("xu hướng & hồi quy", () => {
  const h = hoiQuyTuyenTinh([[1, 2], [2, 4], [3, 6]]); assert.ok(Math.abs(h.b - 2) < 1e-9 && h.r2 > 0.999);
  assert.equal(xuHuong([10, 20, 30, 40]).nhan, "tang");
  assert.equal(xuHuong([40, 30, 20, 10]).nhan, "giam");
  assert.equal(xuHuong([10, 10, 10, 10]).nhan, "on-dinh");
  assert.equal(xuHuong([10, 20]).nhan, "chua-du-du-lieu");
  assert.equal(mucDo("tang-tot", 0.9), "theo-ke-hoach");
});
test("đọc số kiểu Việt Nam & CSV", () => {
  assert.equal(soVN("1.234,5"), 1234.5); assert.equal(soVN("12,5"), 12.5); assert.equal(soVN("1.234"), 1234); assert.equal(soVN("12.5"), 12.5);
  assert.ok(Number.isNaN(soVN("abc"))); assert.equal(soVN("85%"), 85);
  const r = docCsv("ma;ten;gia_tri\nKT01;Thu;9.500"); assert.equal(r[1][2].ref, "C2"); assert.equal(soVN(r[1][2].v), 9500);
});
test("đối chiếu — bắt đủ 5 loại lỗi cài sẵn, hàm thuần", () => {
  const cts = [{ id: 1, ma: "A", ten: "Thu", loai: "luy-ke", phong_phu_trach_id: 10, cha_id: null }, { id: 2, ma: "B", ten: "Tiếp dân", loai: "luy-ke", phong_phu_trach_id: 20, cha_id: null },
    { id: 3, ma: "T", ten: "Tổng", loai: "luy-ke", phong_phu_trach_id: 20, cha_id: null }, { id: 4, ma: "T1", ten: "Con 1", loai: "luy-ke", phong_phu_trach_id: 20, cha_id: 3 }, { id: 5, ma: "T2", ten: "Con 2", loai: "luy-ke", phong_phu_trach_id: 20, cha_id: 3 },
    { id: 6, ma: "C", ten: "Việc làm", loai: "luy-ke", phong_phu_trach_id: 30, cha_id: null }, { id: 7, ma: "D", ten: "Vi phạm", loai: "luy-ke", phong_phu_trach_id: 40, cha_id: null }];
  const r = (id, phong, v, nguon) => ({ chi_tieu_id: id, ky: "2026-11", phong_id: phong, gia_tri: v, nguon });
  const kq = doiChieu({ ky: "2026-11", hom: "2026-12-17", chiTieus: cts, phongTen: { 10: "KT", 20: "VP", 30: "VX", 40: "CA" },
    soLieu: [r(1, 10, 9500, "a"), r(1, 20, 9100, "b"), r(2, 20, 5, "c"), r(3, 20, 14000, "d"), r(4, 20, 6000, "e"), r(5, 20, 7000, "f")],
    soLieuTruoc: [r(2, 20, 20, "g")].map((x) => ({ ...x, ky: "2026-10" })),
    baoCaos: [{ id: 1, phong_id: 10, ky: "2026-11", ngay_nop: "2026-12-09", ten_tep: "kt.xlsx" }, { id: 2, phong_id: 20, ky: "2026-11", ngay_nop: "2026-12-03", ten_tep: "vp.xlsx" }, { id: 3, phong_id: 30, ky: "2026-11", ngay_nop: "2026-12-04", ten_tep: "vx.xlsx" }] });
  const loai = kq.map((x) => x.loai);
  for (const l of ["khong-thong-nhat", "bat-thuong", "tong-khong-khop", "thieu", "chua-nop", "nop-tre"]) assert.ok(loai.includes(l), `thiếu loại ${l}: ${loai}`);
  assert.ok(kq.every((x) => x.nhan && x.mo_ta)); // mọi cờ có nhãn + mô tả
  assert.ok(kq.find((x) => x.loai === "khong-thong-nhat").nguon.length === 2); // có nguồn để kiểm tra
  assert.equal(kq.filter((x) => x.loai === "chua-nop").length, 1);
});
