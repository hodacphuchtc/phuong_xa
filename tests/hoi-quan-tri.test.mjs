import { test } from "node:test";
import assert from "node:assert/strict";
import { khoiDongThu } from "./helpers.mjs";

test("quản trị hỏi: phải nêu tên phường; đọc đúng phường đó và ghi nhật ký; lãnh đạo không đọc chéo", async () => {
  const m = await khoiDongThu();
  try {
    const qt = await m.dangNhap(m.db.prepare("SELECT id FROM nd_nguoi_dung WHERE vai_tro='quan_tri'").get().id);
    const khong = await qt.post("/api/hoi", { cau: "việc nào quá hạn?" });
    assert.equal(khong.status, 200);
    assert.match(khong.body.tra_loi, /nêu rõ tên phường/);
    const co = await qt.post("/api/hoi", { cau: "Phường Hương Trà có việc nào quá hạn?" });
    assert.equal(co.status, 200);
    assert.match(co.body.tra_loi, /^\[.*Hương Trà.*\]/);
    const nk = m.db.prepare("SELECT COUNT(*) c FROM nk_nhat_ky WHERE loai='quan-tri.doc-rieng' AND ma_don_vi='huong-tra'").get().c;
    assert.ok(nk >= 1, "phải có nhật ký đọc riêng");
    // chủ tịch không thể 'nêu tên' phường khác để đọc chéo: đơn vị luôn lấy từ phiên
    const ct = await m.dangNhap("Chủ tịch");
    const r = await ct.post("/api/hoi", { cau: "Phường Khác có việc quá hạn?" });
    assert.equal(r.status, 200);
    assert.doesNotMatch(r.body.tra_loi, /^\[/);
  } finally { await m.dong(); }
});
