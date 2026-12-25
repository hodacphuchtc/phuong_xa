import { test } from "node:test";
import assert from "node:assert/strict";
import { dinhDangYeuCau, chiXinTep, chuDe } from "../app/web/bn-yeu-cau.mjs";

test("chat bộ não: nhận ra yêu cầu tạo tệp và đúng định dạng", () => {
  assert.equal(dinhDangYeuCau("xuất file Word"), "docx");
  assert.equal(dinhDangYeuCau("tạo cho tôi file excel"), "xlsx");
  assert.equal(dinhDangYeuCau("làm slide powerpoint về chuyển đổi số"), "pptx");
  assert.equal(dinhDangYeuCau("văn bản nào nói về PDF"), null);
  assert.equal(dinhDangYeuCau("tải tài liệu wordpress"), null);
});

test("chat bộ não: câu chỉ xin tệp thì dùng lại câu trả lời trước, câu có chủ đề thì hỏi mới", () => {
  assert.equal(chiXinTep("Xuất PDF giúp mình nhé"), true);
  assert.equal(chiXinTep("tạo file word về kế hoạch quý 4"), false);
});

test("chat bộ não: câu HỎI có nhắc tới tệp thì không tự tạo tệp", () => {
  assert.equal(dinhDangYeuCau("làm sao để nạp file PDF?"), null);
  assert.equal(dinhDangYeuCau("văn bản nào yêu cầu gửi báo cáo bằng Excel?"), null);
  assert.equal(dinhDangYeuCau("thống kê quý 4, xuất file excel"), "xlsx");
});

test("chat bộ não: chỉ đem phần chủ đề đi tìm", () => {
  assert.equal(chuDe("tạo file word về kế hoạch quý 4"), "kế hoạch quý 4");
  assert.equal(chuDe("thống kê quý 4, xuất file excel"), "thống kê quý 4");
  assert.equal(chuDe("lập danh sách nhiệm vụ bằng excel"), "lập danh sách nhiệm vụ bằng excel");
});
