import { test } from "node:test";
import assert from "node:assert/strict";
import { EventEmitter } from "node:events";
import { existsSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { join } from "node:path";
import { GOC, taoCanh } from "../scripts/may-chu-du-phong/chay.mjs";

test("máy chủ dự phòng: bật khi chưa đăng nhập, nhường khi đã đăng nhập, dựng lại khi chết", () => {
  let manHinh = "root";
  const daMo = [];
  const nhip = taoCanh({
    nguoiDung: "chu-may",
    nguoiOManHinh: () => manHinh,
    moMayChu: () => { const p = new EventEmitter(); p.daTat = false; p.kill = () => { p.daTat = true; }; daMo.push(p); return p; },
  });
  nhip(); nhip();
  assert.equal(daMo.length, 1, "chỉ mở một bản");
  daMo[0].emit("exit");
  nhip();
  assert.equal(daMo.length, 2, "chết thì mở lại");
  manHinh = "chu-may";
  nhip(); nhip();
  assert.equal(daMo[1].daTat, true);
  assert.equal(daMo.length, 2, "đã đăng nhập thì không mở thêm");
  manHinh = "root";
  nhip();
  assert.equal(daMo.length, 3, "đăng xuất thì bật lại");
});

test("máy chủ dự phòng: thư mục dự án đúng dù đường dẫn có dấu cách", () => {
  assert.ok(existsSync(join(GOC, "app/server.mjs")));
  execFileSync(process.execPath, ["--check", "app/server.mjs"], { cwd: GOC });
});
