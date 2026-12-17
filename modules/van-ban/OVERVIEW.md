# OVERVIEW — Module Văn bản

## 1. Mục đích

Nạp văn bản chỉ đạo qua cổng độ mật, trích xuất đề xuất nhiệm vụ (kèm đoạn gốc) chờ Văn phòng duyệt; tra cứu văn bản/vault đơn vị/vault CHUNG.

## 2. Phạm vi (In / Out)

- **In:** bảng `vb_*`; .docx/.txt; duyệt đề xuất → gọi cong-viec.tao qua sổ dịch vụ; tra cứu có nguồn.
- **Out:** PDF (chưa hỗ trợ); công cụ nạp/quét CHUNG (0.1e); kiểm thẩm quyền/thể thức.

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
