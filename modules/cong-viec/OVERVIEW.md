# OVERVIEW — Module Công việc (giao việc/chỉ đạo)

## 1. Mục đích

Sổ nhiệm vụ: chủ trì/phối hợp/hạn/trạng thái/bằng chứng, cảnh báo sắp hạn/quá hạn/tồn đọng, nhắc việc, vòng đời báo xong → Chủ tịch xác nhận.

## 2. Phạm vi (In / Out)

- **In:** bảng `cv_*`; nhãn trạng thái từ config; thống kê theo phòng; nhắc việc.
- **Out:** Nạp văn bản (van-ban); họp (cuoc-hop).

## 3. Cấu trúc bên trong

`index.mjs` · `trang-thai.mjs` (hàm thuần nhãn trạng thái)

## 4. Phụ thuộc

Chỉ được phụ thuộc module nền tảng (`core`) + giao tiếp qua event/service — xem
`.claude/rules/module-boundaries.md`. Hằng số nghiệp vụ đọc từ `config/`.

## 5. Trạng thái & bước tiếp theo

- **Trạng thái (17/12/2026):** đã có bản chạy thử trên local, có test (`npm test`). Xem PLAN/PLAN.md để biết phần còn dở.
- **Tiếp theo:** theo PLAN/PLAN.md (mục `(e) chặn`).

## 6. Quyết định quan trọng

| Ngày | Quyết định | Lý do |
| ---- | ---------- | ----- |
