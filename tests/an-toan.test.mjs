import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, writeFileSync, symlinkSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { kiemTraNap } from "../modules/core/cong-do-mat.mjs";
import { anDanh } from "../modules/core/an-danh.mjs";
import { timTrongVault } from "../modules/core/vault.mjs";
import { trichXuatNhiemVu } from "../modules/core/trich-xuat.mjs";
import { taoKhoa, taoCookie, docCookie } from "../modules/core/phien.mjs";

test("cổng độ mật: chặn mật nhà nước theo nhãn VÀ theo dấu hiệu trong nội dung", () => {
  assert.equal(kiemTraNap({ do_mat: "noi-bo", noi_dung: "Công văn thường" }).ok, true);
  for (const nhan of ["mat", "toi-mat", "tuyet-mat", "mat-nha-nuoc", "MẬT"]) assert.equal(kiemTraNap({ do_mat: nhan, noi_dung: "x" }).ok, false, nhan);
  assert.equal(kiemTraNap({ do_mat: "", noi_dung: "x" }).ok, false);          // thiếu nhãn
  assert.equal(kiemTraNap({ do_mat: "thuong", noi_dung: "TỐI MẬT\nNội dung" }).ok, false); // khai nhầm
  assert.equal(kiemTraNap({ do_mat: "thuong", noi_dung: "Độ mật: Mật\nabc" }).ok, false);
  assert.equal(kiemTraNap({ do_mat: "thuong", noi_dung: "bảo mật thông tin cá nhân" }).ok, true); // không báo nhầm
  assert.equal(kiemTraNap({ do_mat: "khac", noi_dung: "x" }).ok, false);
});
test("ẩn danh hóa", () => {
  const t = anDanh("Ông Nguyễn Văn An, CCCD 012345678901, ĐT 0912 345 678, mail an@ex.vn");
  assert.ok(!/Nguyễn|0123456|0912|an@/.test(t), t);
  assert.match(t, /\[CCCD\]/); assert.match(t, /\[SĐT\]/); assert.match(t, /\[EMAIL\]/);
});
test("vault: khóa vào gốc, bỏ symlink, lọc mức hạn chế", () => {
  const d = mkdtempSync(join(tmpdir(), "vault-"));
  const dv = join(d, "dv"), ngoai = join(d, "ngoai");
  mkdirSync(dv); mkdirSync(ngoai);
  writeFileSync(join(dv, "a.md"), "---\nloai: van-ban\ndo_mat: noi-bo\n---\nQuy định về rác thải sinh hoạt");
  writeFileSync(join(dv, "b.md"), "---\nloai: ho-so\ndo_mat: mat\n---\nrác thải mức hạn chế");
  writeFileSync(join(ngoai, "bi-mat.md"), "rác thải của đơn vị khác");
  symlinkSync(ngoai, join(dv, "loi-thoat"));
  const kq = timTrongVault(dv, "rác thải");
  assert.equal(kq.length, 1); assert.ok(!kq.some((k) => k.trich.includes("khác")));
  assert.equal(timTrongVault(dv, "rác thải", { xemHanChe: true }).length, 2);
});
test("phiên: cookie ký, sai chữ ký/hết hạn bị từ chối", () => {
  const k = taoKhoa(null); const c = taoCookie(k, 7, 1000);
  assert.equal(docCookie(k, c, 1000), 7);
  assert.equal(docCookie(k, c.replace(/^7/, "8"), 1000), null);
  assert.equal(docCookie(taoKhoa(null), c, 1000), null);
  assert.equal(docCookie(k, c, 1000 + 13 * 3600e3), null);
  assert.equal(docCookie(k, "rac", 1000), null);
});
test("trích xuất: bộ mẫu có đáp án — chủ trì/phối hợp/hạn (mục tiêu ≥ 90%)", () => {
  const phongs = [{ id: 1, ten: "Văn phòng HĐND-UBND", ten_ngan: ["Văn phòng"] }, { id: 2, ten: "Phòng Kinh tế, Hạ tầng và Đô thị", ten_ngan: ["Phòng Kinh tế"] },
    { id: 3, ten: "Phòng Văn hóa – Xã hội", ten_ngan: [] }, { id: 4, ten: "Công an phường", ten_ngan: [] }, { id: 5, ten: "Ban Chỉ huy Quân sự", ten_ngan: ["BCH Quân sự"] }];
  const ca = [
    ["Giao Văn phòng chủ trì, phối hợp Phòng Kinh tế tổng hợp báo cáo, hoàn thành trước ngày 25/12/2026.", 1, [2], "2026-12-25"],
    ["Công an phường chủ trì, BCH Quân sự phối hợp tuần tra trước ngày 31/12/2026", 4, [5], "2026-12-31"],
    ["Giao Phòng Văn hóa – Xã hội rà soát hộ nghèo chậm nhất ngày 20/12.", 3, [], "2026-12-20"],
    ["Phòng Kinh tế chủ trì kiểm tra công trình trong thời hạn 7 ngày.", 2, [], "2026-12-12"],
    ["- Ban Chỉ huy Quân sự chủ trì, Công an phường, Phòng Văn hóa – Xã hội phối hợp diễn tập, hoàn thành trước ngày 15 tháng 1 năm 2027.", 5, [4, 3], "2027-01-15"],
    ["a) Văn phòng thực hiện thường xuyên việc tiếp nhận văn bản đến.", 1, [], null],
  ];
  let dung = 0, tong = 0;
  for (const [txt, ct, ph, han] of ca) {
    const [r] = trichXuatNhiemVu(txt, { ngayVanBan: "2026-12-05", phongs });
    tong += 3;
    if (r?.chu_tri_phong_id === ct) dung++;
    if (r && JSON.stringify(r.phoi_hop_ids.sort()) === JSON.stringify(ph.sort())) dung++;
    if (r && r.han === han) dung++;
  }
  assert.ok(dung / tong >= 0.9, `độ chính xác ${dung}/${tong}`);
  // đoạn không phải việc → không sinh đề xuất
  assert.equal(trichXuatNhiemVu("Căn cứ Luật Tổ chức chính quyền địa phương.\nKính gửi: UBND các phường.\nNơi nhận: như trên.", { ngayVanBan: "2026-12-05", phongs }).length, 0);
});
