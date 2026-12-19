# OVERVIEW — Module Báo cáo

## 1. Mục đích

Nạp báo cáo phòng (CSV/XLSX), đối chiếu 6 loại sai lệch có nguồn, bảng đánh giá phòng, báo cáo điều hành xuất HTML/.doc.

## 2. Phạm vi (In / Out)

- **In:** bảng `bc_*`; `doi-chieu.mjs`; đọc bảng dùng `core/doc-bang.mjs`; gọi chi-tieu/cong-viec qua sổ dịch vụ.
- **Out:** Lưu số liệu (chi-tieu.ghiSoLieu).

## 3. Cấu trúc bên trong

`index.mjs` · `doi-chieu.mjs`

## 4. Phụ thuộc

Chỉ được phụ thuộc module nền tảng (`core`) + giao tiếp qua event/service — xem
`.claude/rules/module-boundaries.md`. Hằng số nghiệp vụ đọc từ `config/`.

## 5. Trạng thái & bước tiếp theo

- **Trạng thái (17/12/2026):** đã có bản chạy thử trên local, có test (`npm test`). Xem PLAN/PLAN.md để biết phần còn dở.
- **Tiếp theo:** theo PLAN/PLAN.md (mục `(e) chặn`).

## 6. Quyết định quan trọng

| Ngày | Quyết định | Lý do |
| ---- | ---------- | ----- |
