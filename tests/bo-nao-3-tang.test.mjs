import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, cpSync, writeFileSync, mkdirSync, existsSync, readFileSync, symlinkSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { moDb, khoiTaoCore } from "../modules/core/db.mjs";
import { duongNao } from "../modules/core/duong-nao.mjs";

const GOC = fileURLToPath(new URL("..", import.meta.url));
const TAO = join(GOC, "scripts", "tao-don-vi.mjs");
const CANH = join(GOC, "scripts", "kiem-tra-co-lap-nao.mjs");

// Thư mục tạm có đủ khuôn — KHÔNG đụng vault/INPUT/OUTPUT thật.
function xuong() {
  const d = mkdtempSync(join(tmpdir(), "nao3-"));
  for (const k of ["_MAU", "_MAU_CHUNG", "_MAU_CHUNG_QG", "_MAU_CHUNG_TINH"]) cpSync(join(GOC, "BO_NAO", k), join(d, "BO_NAO", k), { recursive: true });
  return d;
}
const tao = (d, ...a) => spawnSync("node", [TAO, ...a], { cwd: d, encoding: "utf8" });
const canh = (d) => spawnSync("node", [CANH, join(d, "BO_NAO")], { encoding: "utf8" });
function dung(d) {
  assert.equal(tao(d, "viet-nam", "Việt Nam", "--cap", "quoc-gia").status, 0);
  assert.equal(tao(d, "da-nang", "Thành phố Đà Nẵng", "--cap", "tinh-tp", "--cha", "viet-nam").status, 0);
  assert.equal(tao(d, "huong-tra", "Phường Hương Trà", "--cap", "phuong-xa", "--cha", "da-nang").status, 0);
  assert.equal(tao(d, "thu-nghiem", "Phường Thử Nghiệm", "--cha", "da-nang").status, 0);
}

test("tạo đơn vị theo cây: đúng vị trí, danh tính + maCha, INPUT/OUTPUT riêng; không ghi đè", () => {
  const d = xuong(); dung(d);
  for (const p of ["BO_NAO/chung/quoc-gia", "BO_NAO/chung/tinh-tp/da-nang", "BO_NAO/don-vi/huong-tra", "BO_NAO/don-vi/thu-nghiem", "INPUT/huong-tra/van-ban-den", "OUTPUT/huong-tra/anh", "INPUT/CHUNG/tinh-tp/da-nang/cho-duyet", "INPUT/CHUNG/quoc-gia/cho-duyet"])
    assert.ok(existsSync(join(d, p)), p);
  const id = JSON.parse(readFileSync(join(d, "BO_NAO/don-vi/huong-tra/.nao.json"), "utf8"));
  assert.equal(id.loai, "don-vi"); assert.equal(id.maDonVi, "huong-tra");
  assert.equal(JSON.parse(readFileSync(join(d, "BO_NAO/chung/tinh-tp/da-nang/.nao.json"), "utf8")).maCha, "viet-nam");
  assert.notEqual(tao(d, "huong-tra", "Trùng", "--cha", "da-nang").status, 0);
  assert.notEqual(tao(d, "p-loi", "Thiếu cha").status, 0);                          // phường phải có --cha
  assert.notEqual(tao(d, "vn2", "QG có cha", "--cap", "quoc-gia", "--cha", "x").status, 0);
});
test("máy canh 3 tầng: bố cục sạch → xanh", () => {
  const d = xuong(); dung(d);
  const r = canh(d); assert.equal(r.status, 0, r.stderr);
});
test("máy canh: BẮT cấp dưới lọt lên kho chung (thành phố/cả nước chứa mã hoặc tên phường)", () => {
  const d = xuong(); dung(d);
  writeFileSync(join(d, "BO_NAO/chung/tinh-tp/da-nang/03_CHINH_SACH/x.md"), "Kết quả của Phường Hương Trà");
  let r = canh(d); assert.equal(r.status, 1); assert.match(r.stderr, /da-nang.*cấp dưới lọt lên/s);
  const e = xuong(); dung(e);
  writeFileSync(join(e, "BO_NAO/chung/quoc-gia/03_CHINH_SACH/x.md"), "ghi chú về thu-nghiem");
  r = canh(e); assert.equal(r.status, 1); assert.match(r.stderr, /quoc-gia.*cấp dưới lọt lên/s);
});
test("máy canh: BẮT phường đọc chéo phường khác, và phường nhắc thành phố KHÔNG phải cha", () => {
  const d = xuong(); dung(d);
  assert.equal(tao(d, "hue-mau", "Thành phố Huế Mẫu", "--cap", "tinh-tp", "--cha", "viet-nam").status, 0);
  writeFileSync(join(d, "BO_NAO/don-vi/huong-tra/05_VAN_BAN/a.md"), "Theo báo cáo của Phường Thử Nghiệm");
  let r = canh(d); assert.equal(r.status, 1); assert.match(r.stderr, /huong-tra.*chứa tên đơn vị khác/s);
  const e = xuong(); dung(e);
  assert.equal(tao(e, "hue-mau", "Thành phố Huế Mẫu", "--cap", "tinh-tp", "--cha", "viet-nam").status, 0);
  writeFileSync(join(e, "BO_NAO/don-vi/huong-tra/05_VAN_BAN/a.md"), "Chỉ đạo của Thành phố Huế Mẫu");
  r = canh(e); assert.equal(r.status, 1); assert.match(r.stderr, /không phải cha/);
  // …nhưng nhắc đúng thành phố CHA của mình thì được
  const f = xuong(); dung(f);
  writeFileSync(join(f, "BO_NAO/don-vi/huong-tra/05_VAN_BAN/a.md"), "can_cu: TP:da-nang:so-1 — Thành phố Đà Nẵng chỉ đạo");
  assert.equal(canh(f).status, 0, canh(f).stderr);
});
test("máy canh: BẮT symlink, link thoát vault, sai loại theo vị trí, thư mục lạ", () => {
  const d = xuong(); dung(d);
  symlinkSync(join(d, "BO_NAO/don-vi/thu-nghiem"), join(d, "BO_NAO/don-vi/huong-tra/loi-thoat"));
  writeFileSync(join(d, "BO_NAO/don-vi/huong-tra/05_VAN_BAN/b.md"), "xem [[../../thu-nghiem/00_HOME]]");
  const nj = join(d, "BO_NAO/chung/tinh-tp/da-nang/.nao.json");
  writeFileSync(nj, readFileSync(nj, "utf8").replace("chung-tinh-tp", "don-vi"));
  mkdirSync(join(d, "BO_NAO/chung/la"));
  const r = canh(d); assert.equal(r.status, 1);
  for (const m of [/symlink/, /wikilink thoát/, /phải có loai "chung-tinh-tp"/, /thư mục lạ/]) assert.match(r.stderr, m);
});

test("đường dẫn bộ não của người hỏi: đơn vị mình + thành phố cha + cả nước; KHÔNG phường khác, KHÔNG thành phố khác", () => {
  const d = xuong(); dung(d);
  assert.equal(tao(d, "hue-mau", "Thành phố Huế Mẫu", "--cap", "tinh-tp", "--cha", "viet-nam").status, 0);
  assert.equal(tao(d, "p-hue", "Phường Huế", "--cha", "hue-mau").status, 0);
  const db = moDb(":memory:"); khoiTaoCore(db);
  const dv = (ma, cap, cha = null) => db.prepare("INSERT INTO dv_don_vi (ma, ten, cap, ma_cha) VALUES (?,?,?,?)").run(ma, ma, cap, cha);
  dv("viet-nam", "quoc-gia"); dv("da-nang", "tinh-tp", "viet-nam"); dv("hue-mau", "tinh-tp", "viet-nam");
  dv("huong-tra", "phuong-xa", "da-nang"); dv("thu-nghiem", "phuong-xa", "da-nang"); dv("p-hue", "phuong-xa", "hue-mau");
  const rel = (n) => duongNao(db, n, d).map((x) => x.duong.slice(d.length + 1)).sort();
  assert.deepEqual(rel({ ma_don_vi: "huong-tra" }), ["BO_NAO/chung/quoc-gia", "BO_NAO/chung/tinh-tp/da-nang", "BO_NAO/don-vi/huong-tra"]);
  assert.deepEqual(rel({ ma_don_vi: "p-hue" }), ["BO_NAO/chung/quoc-gia", "BO_NAO/chung/tinh-tp/hue-mau", "BO_NAO/don-vi/p-hue"]);
  // Cấp thành phố: vault của chính nó + cả nước, không có vault đơn vị nào
  assert.deepEqual(rel({ ma_don_vi: "da-nang" }), ["BO_NAO/chung/quoc-gia", "BO_NAO/chung/tinh-tp/da-nang"]);
});
test("đường dẫn bộ não: CSDL cũ chưa gán cha + bố cục cũ (BO_NAO/<ma>, BO_NAO/CHUNG) vẫn tra được", () => {
  const d = xuong();
  mkdirSync(join(d, "BO_NAO/huong-tra")); mkdirSync(join(d, "BO_NAO/CHUNG"));
  const db = moDb(":memory:"); khoiTaoCore(db);
  db.prepare("INSERT INTO dv_don_vi (ma, ten) VALUES ('huong-tra','x')").run();
  const rel = duongNao(db, { ma_don_vi: "huong-tra" }, d).map((x) => x.duong.slice(d.length + 1)).sort();
  assert.deepEqual(rel, ["BO_NAO/CHUNG", "BO_NAO/huong-tra"]);
});
test("đường dẫn bộ não: bỏ qua symlink giả làm vault", () => {
  const d = xuong(); dung(d);
  const ngoai = mkdtempSync(join(tmpdir(), "ngoai-"));
  const p = join(d, "BO_NAO/don-vi/huong-tra");
  spawnSync("rm", ["-r", p]);
  symlinkSync(ngoai, p);
  const db = moDb(":memory:"); khoiTaoCore(db);
  db.prepare("INSERT INTO dv_don_vi (ma, ten, cap) VALUES ('huong-tra','x','phuong-xa')").run();
  assert.ok(!duongNao(db, { ma_don_vi: "huong-tra" }, d).some((x) => x.cap === "phuong-xa"));
});
