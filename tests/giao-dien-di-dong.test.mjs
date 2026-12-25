import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

// Canh chốt chặn "không tràn ngang trên điện thoại" (rule giao-dien.md điều 11).
const css = readFileSync(new URL("../app/web/app.css", import.meta.url), "utf8");
const cuoi = css.slice(css.lastIndexOf("CHỐNG TRÀN NGANG"));

test("app.css có khối chống tràn ngang ở cuối file", () => {
  assert.ok(css.includes("CHỐNG TRÀN NGANG"), "thiếu khối chống tràn ngang");
  assert.match(cuoi, /overflow-x:clip/);
  assert.match(cuoi, /min-width:0/);
  assert.match(cuoi, /overflow-wrap:anywhere/);
  assert.match(cuoi, /@media\(max-width:700px\)\{\.app,\.app\.admin\{grid-template-columns:minmax\(0,1fr\)\}/);
});

test("viewport có width=device-width và server gắn phiên bản vào đường dẫn giao diện", () => {
  assert.match(readFileSync(new URL("../app/web/index.html", import.meta.url), "utf8"), /width=device-width,initial-scale=1/);
  assert.match(readFileSync(new URL("../app/server.mjs", import.meta.url), "utf8"), /giaoDienCoPhienBan/);
});

test("tên + biểu tượng ứng dụng trên màn hình chính: Sếp, apple-touch-icon, manifest", () => {
  const html = readFileSync(new URL("../app/web/index.html", import.meta.url), "utf8");
  assert.match(html, /apple-mobile-web-app-title" content="Sếp"/);
  assert.match(html, /rel="apple-touch-icon"[^>]*sep-180\.png/);
  assert.match(html, /rel="manifest"/);
  const mf = JSON.parse(readFileSync(new URL("../app/web/manifest.webmanifest", import.meta.url), "utf8"));
  assert.equal(mf.name, "Sếp"); assert.equal(mf.short_name, "Sếp");
  for (const i of mf.icons) readFileSync(new URL("../app/web" + i.src, import.meta.url)); // tệp biểu tượng phải tồn tại
});

test("rule điều 13: chỉ báo 'đang xử lý' còn đủ (hàm, CSS) và các màn nhập/xử lý dùng chúng", async () => {
  const { readFileSync } = await import("node:fs");
  const doc = (f) => readFileSync(new URL(`../app/web/${f}`, import.meta.url), "utf8");
  const ui = doc("ui.mjs"), css = doc("cong-viec.css");
  for (const k of ["export async function dangXuLy", "export async function quayNut", "export const dangTai", "xl-toan-cuc"]) assert.ok(ui.includes(k), k);
  for (const k of [".quay-vong", ".xl-bar", "@keyframes quay"]) assert.ok(css.includes(k), k);
  assert.match(ui, /async function api\(method, duong, body\) \{\s*dangChay\+\+/); // mọi lệnh gọi máy chủ đi qua bộ đếm
  for (const f of ["trang-gf.mjs", "trang-ns.mjs", "trang-cv-bc.mjs"]) assert.match(doc(f), /quayNut|dangXuLy/, f);
});

// Lỗi 21/12/2026: thanh tab dưới (z-index 30) đè lên hộp thoại (z-index 20) → nút "Lưu tiến độ" bị che, không bấm được.
test("hộp thoại luôn nằm TRÊN thanh menu dưới điện thoại", () => {
  const z = (re) => Math.max(...[...css.matchAll(re)].map((m) => +m[1]));
  const menu = z(/\.menu\{[^}]*z-index:(\d+)/g);
  const hop = z(/\.hop-thoai\{[^}]*z-index:(\d+)/g);
  assert.ok(hop > menu, `hop-thoai z=${hop} phải lớn hơn menu z=${menu}`);
});

test("cửa sổ chat bộ não chỉ có MỘT nút đính kèm, hai việc (nạp / điền mẫu) chọn rõ trong bảng", () => {
  const js = readFileSync(new URL("../app/web/trang-bn-chat.mjs", import.meta.url), "utf8");
  assert.equal(js.match(/bnc-kep/g).length, 1);
  assert.match(js, /Nạp tài liệu vào bộ não/);
  assert.match(js, /Điền theo biểu mẫu/);
  assert.match(js, /if \(!duocNap\) return chonMauTep\(\)/);
});
