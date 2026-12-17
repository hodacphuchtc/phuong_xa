# OVERVIEW — Module Họp & giao ban

## 1. Mục đích

Tờ trình nội dung họp tự dựng, biên bản → dự thảo kết luận → duyệt → nhiệm vụ.

## 2. Phạm vi (In / Out)

- **In:** bảng `ch_*`; gọi cong-viec/chi-tieu/bao-cao qua sổ dịch vụ.
- **Out:** Lịch công tác tổng quát (chưa làm thêm).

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
