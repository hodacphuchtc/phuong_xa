import { test } from "node:test";
import assert from "node:assert/strict";
import { khoiDongThu } from "./helpers.mjs";
import { bam, kiem } from "../modules/core/mat-khau.mjs";

test("đăng nhập thật: đúng mật khẩu vào được, sai bị từ chối và bị khoá sau 5 lần", async () => {
  const app = await khoiDongThu();
  try {
    app.db.prepare("INSERT INTO nd_nguoi_dung (ma_don_vi, ten, vai_tro, ten_dang_nhap, mat_khau_bam) VALUES ('huong-tra','Thử','chu_tich','thu-chu-tich',?)").run(bam("MatKhauDung123"));
    const dn = (b) => fetch(`http://127.0.0.1:${app.cong}/api/dang-nhap`, { method: "POST", headers: { "Content-Type": "application/json", "X-Yeu-Cau": "fetch" }, body: JSON.stringify(b) });
    const ok = await dn({ ten_dang_nhap: "Thu-Chu-Tich", mat_khau: "MatKhauDung123" });
    assert.equal(ok.status, 200);
    assert.ok(ok.headers.get("set-cookie"));
    for (let i = 0; i < 5; i++) assert.equal((await dn({ ten_dang_nhap: "thu-chu-tich", mat_khau: "sai" })).status, 401);
    assert.equal((await dn({ ten_dang_nhap: "thu-chu-tich", mat_khau: "MatKhauDung123" })).status, 429); // đang bị khoá
    assert.equal((await dn({ ten_dang_nhap: "khong-co", mat_khau: "x" })).status, 401);
  } finally { await app.dong(); }
});

test("băm mật khẩu: không lưu bản rõ, kiểm đúng/sai", () => {
  const h = bam("abc");
  assert.ok(!h.includes("abc")); assert.equal(kiem("abc", h), true); assert.equal(kiem("abd", h), false); assert.equal(kiem("abc", null), false);
});
