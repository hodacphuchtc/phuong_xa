import test from "node:test";
import assert from "node:assert/strict";
import { deflateSync } from "node:zlib";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { hinhCat, phuongAn, timAnhDaiDien, duoiTheoLoai, laAnhMacDinh, cat169, doKichThuoc } from "../modules/chinh-sach/anh-that.mjs";

function png(W, H) {
  const crc = (b) => { let r = ~0; for (const x of b) { r ^= x; for (let k = 0; k < 8; k++) r = r & 1 ? (r >>> 1) ^ 0xedb88320 : r >>> 1; } return ~r >>> 0; };
  const chunk = (t, d) => { const l = Buffer.alloc(4); l.writeUInt32BE(d.length); const td = Buffer.concat([Buffer.from(t), d]); const c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([l, td, c]); };
  const raw = Buffer.alloc((W * 3 + 1) * H, 90);
  for (let y = 0; y < H; y++) raw[y * (W * 3 + 1)] = 0;
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(W, 0); ihdr.writeUInt32BE(H, 4); ihdr[8] = 8; ihdr[9] = 2;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk("IHDR", ihdr), chunk("IDAT", deflateSync(raw)), chunk("IEND", Buffer.alloc(0))]);
}
test("hình cắt 16:9: giữa ảnh, không đổi tỉ lệ pixel (ảnh rộng, cao, vuông, đã đúng)", () => {
  assert.deepEqual(hinhCat(1200, 400), { w: 711, h: 400, x: 244, y: 0 });
  assert.deepEqual(hinhCat(800, 1200), { w: 800, h: 450, x: 0, y: 375 });
  assert.deepEqual(hinhCat(1000, 1000), { w: 1000, h: 563, x: 0, y: 218 });
  assert.deepEqual(hinhCat(1280, 720), { w: 1280, h: 720, x: 0, y: 0 });
  assert.throws(() => hinhCat(0, 10));
});
test("ảnh đại diện của bài: og:image/twitter:image, URL tương đối thành tuyệt đối, chỉ https; nhận ra ảnh mặc định", () => {
  const html = `<head><meta property="og:image" content="/anh/a.jpg?x=1&amp;y=2"><meta name="twitter:image" content="http://x/y.jpg"></head>`;
  assert.equal(timAnhDaiDien(html, "https://danang.gov.vn/bai"), "https://danang.gov.vn/anh/a.jpg?x=1&y=2");
  assert.equal(timAnhDaiDien(`<meta property="og:image" content="http://x/y.jpg">`, "https://a.vn"), null);
  assert.equal(timAnhDaiDien("<p>không có</p>", "https://a.vn"), null);
  assert.equal(duoiTheoLoai("image/webp; charset=x"), ".webp"); assert.equal(duoiTheoLoai("text/html"), null);
  assert.ok(laAnhMacDinh("https://danang.gov.vn/documents/1/%E1%BA%A3nh-%C4%91%E1%BA%A1i-di%E1%BB%87n.jpg")); assert.ok(laAnhMacDinh("https://x/logo.png"));
  assert.ok(!laAnhMacDinh("https://danang.gov.vn/image/journal/article?img_id=4674578"));
});
test("khung 16:9 theo bài học AGENT_CEO: lệch ít → cắt; lệch nhiều → đặt TRỌN ảnh trên nền mờ (không cắt đầu, không méo)", () => {
  assert.equal(phuongAn(1280, 720, 0.06), "giu"); assert.equal(phuongAn(1280, 700, 0.06), "cat"); // rộng hơn 1,8%
  assert.equal(phuongAn(1200, 400, 0.06), "tron-khung"); assert.equal(phuongAn(500, 1600, 0.06), "tron-khung"); assert.equal(phuongAn(1000, 1000, 0.06), "tron-khung");
  assert.equal(phuongAn(1536, 1024, 0.2), "cat"); // ảnh AI 3:2: cắt 15,6% cho phép
  const d = mkdtempSync(join(tmpdir(), "anh-"));
  for (const [W, H, pa] of [[1600, 500, "tron-khung"], [500, 1600, "tron-khung"], [3000, 1700, "cat"], [1920, 1080, "giu"]]) {
    const vao = join(d, `v${W}.png`), ra = join(d, `r${W}.jpg`);
    writeFileSync(vao, png(W, H));
    const kt = cat169(vao, ra);
    assert.equal(kt.phuong_an, pa, `${W}x${H}`); assert.deepEqual([kt.rong, kt.cao], [1280, 720], `${W}x${H} → ${kt.rong}x${kt.cao}`);
    assert.deepEqual(doKichThuoc(ra), { rong: 1280, cao: 720 });
  }
});
