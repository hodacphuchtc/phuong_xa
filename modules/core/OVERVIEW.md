# OVERVIEW — Module Core (nền tảng)

## 1. Mục đích

Nền tảng: đơn vị, người dùng, vai trò, phiên, phân quyền, nhật ký, cổng độ mật, ẩn danh hóa, bộ trích xuất nhiệm vụ, đọc vault bị khóa gốc, sổ dịch vụ liên module.

## 2. Phạm vi (In / Out)

- **In:** dv_/nd_/nk_/cfg_ (bảng); quyền; phiên ký HMAC; sổ dịch vụ; cổng độ mật; ẩn danh hóa; trích xuất theo luật; vault.
- **Out:** Nghiệp vụ riêng của từng module; xác thực thật (chưa làm).

## 3. Cấu trúc bên trong

`index.mjs` (route quản trị/đăng nhập demo) · `db.mjs` · `quyen.mjs` · `phien.mjs` · `dich-vu.mjs` · `cong-do-mat.mjs` · `an-danh.mjs` · `trich-xuat.mjs` · `vault.mjs` · `gio.mjs` · `cau-hinh.mjs`

## 4. Phụ thuộc

Chỉ được phụ thuộc module nền tảng (`core`) + giao tiếp qua event/service — xem
`.claude/rules/module-boundaries.md`. Hằng số nghiệp vụ đọc từ `config/`.

## 5. Trạng thái & bước tiếp theo

- **Trạng thái (17/12/2026):** đã có bản chạy thử trên local, có test (`npm test`). Xem PLAN/PLAN.md để biết phần còn dở.
- **Tiếp theo:** theo PLAN/PLAN.md (mục `(e) chặn`).

## 6. Quyết định quan trọng

| Ngày | Quyết định | Lý do |
| ---- | ---------- | ----- |
- 18/12/2026: thêm đăng nhập thật (mat-khau.mjs, cột ten_dang_nhap/mat_khau_bam, `/api/dang-nhap` nhận ten_dang_nhap+mat_khau, khoá 5 lần/60s); test tests/dang-nhap.test.mjs.
