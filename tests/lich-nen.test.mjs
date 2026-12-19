import test, { before, after } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, existsSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
process.env.THU_MUC_XUAT_BAO_CAO = mkdtempSync(join(tmpdir(), "ln-xuat-"));
const { khoiDongThu } = await import("./helpers.mjs");
const { viecDenGio, chayLichNen, tokenCuaNguoi } = await import("../app/lich-nen.mjs");

const luc = (s) => new Date(s); // giờ máy
test("tới giờ: nhắc hằng ngày 07:00; thứ 5 báo cáo tuần; ngày 19 báo cáo tháng; mỗi mốc một lần; bù trong ngày", () => {
  assert.deepEqual(viecDenGio(luc("2026-12-16T06:59:00")), []); // thứ 4 sớm
  assert.deepEqual(viecDenGio(luc("2026-12-16T07:00:00")).map((v) => v.loai), ["nhac"]); // thứ 4
  assert.deepEqual(viecDenGio(luc("2026-12-17T07:00:00")).map((v) => v.loai), ["nhac", "tuan"]); // thứ 5 (17/12/2026)
  assert.deepEqual(viecDenGio(luc("2026-12-19T09:30:00")).map((v) => v.loai), ["nhac", "thang"]); // ngày 19 (thứ 7) — bật muộn vẫn bù
  assert.deepEqual(viecDenGio(luc("2026-12-17T08:00:00"), { nhac: "2026-12-17", tuan: "2026-12-14" }), []); // đã chạy
  assert.deepEqual(viecDenGio(luc("2026-12-24T07:05:00"), { nhac: "2026-12-23", tuan: "2026-12-14" }).map((v) => v.loai), ["nhac", "tuan"]); // tuần sau → chạy lại
  assert.deepEqual(viecDenGio(luc("2027-01-19T07:00:00"), { nhac: "2027-01-19", thang: "2026-12" }).map((v) => v.loai), ["thang"]);
});
let app;
before(async () => { app = await khoiDongThu(); });
after(() => app.dong());
test("chạy lịch: tạo tệp báo cáo tuần cho Chủ tịch + gửi Telegram CHỈ khi có token; ghi trạng thái; không lặp", async () => {
  const ct = app.db.prepare("SELECT * FROM nd_nguoi_dung WHERE vai_tro='chu_tich' AND ma_don_vi='huong-tra'").get();
  app.db.prepare("UPDATE nd_nguoi_dung SET telegram_id = '4242' WHERE id = ?").run(ct.id);
  const duong = join(mkdtempSync(join(tmpdir(), "ln-tt-")), "lich-nen.json"), da = [];
  const gui = async (tk, chat, text) => { da.push({ tk, chat, text }); };
  let kq = await chayLichNen({ db: app.db, bayGio: luc("2026-12-17T07:01:00"), env: {}, duongTrangThai: duong, gui, log: () => {} }); // không token
  assert.equal(da.length, 0); assert.ok(kq.some((k) => k.loai === "tuan" && k.tep >= 4));
  const dir = join(process.env.THU_MUC_XUAT_BAO_CAO, "huong-tra", "bao-cao-cong-viec"); assert.ok(existsSync(join(dir, `cong-viec-tuan-2026-12-16-u${ct.id}.docx`)));
  assert.equal(JSON.parse(readFileSync(duong, "utf8")).tuan, "2026-12-14");
  kq = await chayLichNen({ db: app.db, bayGio: luc("2026-12-17T07:05:00"), env: {}, duongTrangThai: duong, gui, log: () => {} }); assert.deepEqual(kq, []); // không lặp
  const duong2 = join(mkdtempSync(join(tmpdir(), "ln-tt-")), "lich-nen.json"), env = { [`TELEGRAM_BOT_TOKEN__HUONG_TRA__${ct.id}`]: "TOKEN-GIA" };
  assert.equal(tokenCuaNguoi(env, ct), "TOKEN-GIA");
  await chayLichNen({ db: app.db, bayGio: luc("2026-12-17T07:01:00"), env, duongTrangThai: duong2, gui, log: () => {} });
  assert.ok(da.some((x) => x.chat === "4242" && /Nhắc việc/.test(x.text))); assert.ok(da.some((x) => /Báo cáo công việc tuần/.test(x.text)));
  assert.ok(da.every((x) => x.tk === "TOKEN-GIA")); // không gửi cho người khác (chỉ người có token + telegram_id)
});
