import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { timTrongVault } from "../modules/core/vault.mjs";

// Dữ liệu GIẢ trong thư mục tạm.
test("ghi chú ngắn đúng chủ đề đứng trên văn bản dài chỉ trùng rải rác; khớp trọn âm tiết", () => {
  const d = mkdtempSync(join(tmpdir(), "xh-"));
  try {
    mkdirSync(join(d, "01"));
    const dai = "Công tác nhân dân và sự nghiệp được quan tâm. Danh mục chính sách an sinh, sinh kế, nhật ký công trình.\n".repeat(60);
    writeFileSync(join(d, "01", "bao-cao-dai.md"), `---\ntieu_de: Báo cáo kinh tế xã hội\n---\n${dai}`);
    writeFileSync(join(d, "01", "bao-cao-khac.md"), `---\ntieu_de: Báo cáo giải ngân\n---\n${dai}`);
    writeFileSync(join(d, "01", "nhan-su.md"), "---\ntieu_de: Danh sách nhân sự\n---\nDanh sách nhân sự của phường kèm ngày sinh nhật từng người (dữ liệu mẫu).\n");
    assert.equal(timTrongVault(d, "danh sách nhân sự sinh nhật")[0].tieu_de, "Danh sách nhân sự");
    assert.equal(timTrongVault(d, "nhâ sá").length, 0, "không khớp chuỗi con");
  } finally { rmSync(d, { recursive: true, force: true }); }
});
