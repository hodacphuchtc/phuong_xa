# OVERVIEW — Module Công việc (giao việc/chỉ đạo)

## 1. Mục đích

Sổ nhiệm vụ: chủ trì/phối hợp/hạn/trạng thái/bằng chứng, cảnh báo sắp hạn/quá hạn/tồn đọng, nhắc việc, vòng đời báo xong → Chủ tịch xác nhận.

## 2. Phạm vi (In / Out)

- **In:** bảng `cv_*`; nhãn trạng thái từ config; thống kê theo phòng; nhắc việc.
- **Out:** Nạp văn bản (van-ban); họp (cuoc-hop).

## 3. Cấu trúc bên trong

`index.mjs` (CRUD, đầu mối, đánh giá, xóa ẩn `da_xoa`) · `trang-thai.mjs` (nhãn) · `dashboard.mjs` (kỳ tuần/tháng/quý/năm/tùy chọn, lọc/tìm, tồn đọng) · `bao-cao-ky.mjs` (báo cáo tuần thứ 5→thứ 4, tháng mốc ngày 19) · `api-bao-cao.mjs` (API + xuất) · `xuat/` (html·docx·xlsx·pptx·pdf, mẫu `mo-hinh-tim-kiem.mjs`)

## 4. Phụ thuộc

Chỉ được phụ thuộc module nền tảng (`core`) + giao tiếp qua event/service — xem
`.claude/rules/module-boundaries.md`. Hằng số nghiệp vụ đọc từ `config/`.

## 5. Trạng thái & bước tiếp theo

- **Trạng thái (19/12/2026):** GĐ 10–12 xong, đã chạy máy chủ thật, 136 test xanh. Giao việc theo file nằm ở `modules/van-ban/` (hàng chờ `vb_de_xuat`); nhân sự ở `modules/nhan-su/`; lịch nền ở `app/lich-nen.mjs`.
- **Tiếp theo:** CEO bấm thử (PLAN mục 10–12, dòng `(b) chờ anh`); icon 3D bằng GPM chưa làm.

## 6. Quyết định quan trọng

| Ngày | Quyết định | Lý do |
| ---- | ---------- | ----- |
