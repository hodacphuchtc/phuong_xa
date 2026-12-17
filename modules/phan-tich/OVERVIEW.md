# OVERVIEW — Module Phân tích & đề xuất

## 1. Mục đích

Đề xuất cần Chủ tịch quyết định (có căn cứ + lựa chọn) và hỏi–đáp có nguồn.

## 2. Phạm vi (In / Out)

- **In:** luật xác định trên dữ liệu có nguồn; không bảng riêng.
- **Out:** AI sinh văn (để sau).

## 3. Cấu trúc bên trong

`index.mjs`

## 4. Phụ thuộc

Chỉ được phụ thuộc module nền tảng (`core`) + giao tiếp qua event/service — xem
`.claude/rules/module-boundaries.md`. Hằng số nghiệp vụ đọc từ `config/`.

## 5. Trạng thái & bước tiếp theo

- **Trạng thái (17/12/2026):** đã có bản chạy thử trên local, có test (`npm test`). Xem PLAN/PLAN.md để biết phần còn dở.
- **Tiếp theo:** theo PLAN/PLAN.md (mục `(e) chặn`).

## 6. Quyết định quan trọng

| Ngày | Quyết định | Lý do |
| ---- | ---------- | ----- |
