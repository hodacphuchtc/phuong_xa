# OVERVIEW — Module Chỉ tiêu KT–XH & số liệu lĩnh vực

## 1. Mục đích

Danh mục chỉ tiêu KT–XH + số liệu theo kỳ; tính tỉ lệ, xu hướng, dự báo bằng code (AI không tính).

## 2. Phạm vi (In / Out)

- **In:** bảng `ct_*`; `tinh.mjs` hàm thuần; ghi số liệu có nguồn.
- **Out:** Đối chiếu báo cáo (bao-cao).

## 3. Cấu trúc bên trong

`index.mjs` · `tinh.mjs`

## 4. Phụ thuộc

Chỉ được phụ thuộc module nền tảng (`core`) + giao tiếp qua event/service — xem
`.claude/rules/module-boundaries.md`. Hằng số nghiệp vụ đọc từ `config/`.

## 5. Trạng thái & bước tiếp theo

- **Trạng thái (17/12/2026):** đã có bản chạy thử trên local, có test (`npm test`). Xem PLAN/PLAN.md để biết phần còn dở.
- **Tiếp theo:** theo PLAN/PLAN.md (mục `(e) chặn`).

## 6. Quyết định quan trọng

| Ngày | Quyết định | Lý do |
| ---- | ---------- | ----- |
