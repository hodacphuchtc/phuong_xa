import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { timTrongVault } from "../modules/core/vault.mjs";

// Dữ liệu GIẢ trong thư mục tạm — không đụng vault thật.
test("ghi chú chi_cho chỉ trả cho vai trò được liệt kê; hien_toan_van trả cả nội dung", () => {
  const d = mkdtempSync(join(tmpdir(), "nao-"));
  try {
    mkdirSync(join(d, "01"));
    writeFileSync(join(d, "01", "tk.md"), "---\ndo_mat: rieng\nchi_cho: chu_tich, quan_tri\nhien_toan_van: co\n---\ntài khoản đăng nhập thử\ndòng hai khác\n");
    const hoi = (vaiTro, xemHanChe) => timTrongVault(d, "tài khoản đăng nhập", { vaiTro, xemHanChe });
    assert.equal(hoi("chu_tich", true).length, 1);
    assert.match(hoi("chu_tich", true)[0].trich, /dòng hai khác/);
    assert.equal(hoi("quan_tri", false).length, 1, "quản trị (vai thật) được liệt kê nên thấy dù không có quyền hạn chế");
    assert.equal(hoi("pho_chu_tich", true).length, 0);
    assert.equal(hoi("truong_phong", false).length, 0);
  } finally { rmSync(d, { recursive: true, force: true }); }
});
