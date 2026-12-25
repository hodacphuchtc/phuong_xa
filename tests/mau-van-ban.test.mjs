import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, cpSync, writeFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { xuatTheoMau } from "../modules/core/xuat/phuong/index.mjs";
import { docChuTuTep } from "../modules/core/doc-tep.mjs";

// Gốc giả (không có logo thật): chỉ cần tệp cấu hình mẫu.
const d = mkdtempSync(join(tmpdir(), "mvb-"));
mkdirSync(join(d, "config"));
cpSync(fileURLToPath(new URL("../config/mau-van-ban.json", import.meta.url)), join(d, "config", "mau-van-ban.json"));
const dai = "Nội dung dài cần chia trang khi trình chiếu. ".repeat(19);
const m = { tieu_de: "Thử mẫu <script>", don_vi: "Phường Thử", phu_de: "Nội dung hỏi: “thử” · CÓ NỘI DUNG CHỈ CHỦ TỊCH XEM", ngay_lap: "2026-12-25", tom_tat: [["Ý chính", 8]],
  muc: [
    { tieu_de: "I. Nội dung trả lời", cot: ["STT", "Nội dung", "Nguồn"], hang: Array.from({ length: 8 }, (_, i) => [String(i + 1), `Ý số ${i + 1}. ${dai}`, "[1]"]) },
    { tieu_de: "II. Nguồn trích dẫn", cot: ["Số", "Tài liệu", "Thuộc kho", "Ngày"], hang: [["[1]", "Cong-van.signed.signed", "Bộ não đơn vị", "23/12/2026"], ["[2]", "Tai-lieu-khong-dan", "Bộ não đơn vị", "22/12/2026"]] }] };

test("mẫu đơn vị: đủ 4 định dạng tệp, giữ nhãn chỉ Chủ tịch, chỉ liệt kê nguồn được dẫn", async () => {
  for (const dd of ["html", "docx", "pptx", "xlsx"]) {
    const t = await xuatTheoMau(d, "huong-tra", m, dd);
    let chu = t;
    if (dd === "xlsx") { const f = join(d, "x.xlsx"); writeFileSync(f, t); chu = spawnSync("unzip", ["-p", f, "xl/worksheets/*.xml"], { encoding: "utf8" }).stdout; } // đọc mọi trang tính
    else if (dd !== "html") chu = docChuTuTep(`x.${dd}`, t, join(d, "tmp")).text;
    assert.match(chu, /Ý số 8/, dd);
    assert.match(chu, /Cong-van/, dd);
    assert.doesNotMatch(chu, /signed|Tai-lieu-khong-dan/, dd);
    assert.match(chu, /CHỈ CHỦ TỊCH XEM/, dd);
  }
});
test("HTML: chữ được thoát, 8 ý dài chia nhiều trang; đơn vị khác không dính logo/tên Hương Trà", async () => {
  const h = await xuatTheoMau(d, "don-vi-khac", m, "html");
  assert.doesNotMatch(h, /<script>\)|Thử mẫu <script>|HƯƠNG TRÀ|data:image/);
  assert.ok((h.match(/class="tr "/g) ?? []).length >= 8);
});
