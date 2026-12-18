# OVERVIEW — Module Bảng tin chủ trương – chính sách (cả nước · thành phố · phường)

## 1. Mục đích

Mỗi sáng Chủ tịch thấy 5 tin chủ trương–chính sách nóng nhất ở 3 khối: **cả nước**, **thành phố cấp trên**, **đơn vị mình**; mỗi tin có tóm tắt ngắn, chip nguồn, ảnh minh họa (vẽ qua GPM). Quyền xem theo CÂY phạm vi (ADR-004).

## 2. Phạm vi (In / Out)

- **In:** bảng `cs_tin`, `cs_anh`; quét nguồn chính thống → HÀNG CHỜ → quản trị duyệt; điểm nóng do code tính; ảnh minh họa (đăng ký + soát chữ); API + giao diện lãnh đạo/quản trị.
- **Out:** quyền/cây phạm vi (core/pham-vi); đường dẫn bộ não (core/duong-nao); vẽ ảnh bằng GPM (`scripts/gpm`, `scripts/chinh-sach/ve-anh-tin.mjs`); AI tóm tắt (chưa gọi AI ngoài).

## 3. Cấu trúc bên trong

`index.mjs` (schema + route) · `quet.mjs` (allowlist, tải, đọc RSS/Atom, chuẩn hóa — mọi thứ lấy về là DỮ LIỆU KHÔNG TIN CẬY) · `xep-hang.mjs` (điểm nóng + top-N, hàm thuần) · `tom-tat.mjs` (làm sạch/rút gọn) · `anh.mjs` (lời nhắc vẽ ảnh chỉ chứa chủ đề chung) · `cau-hinh.mjs` (đọc `config/chinh-sach.json`, `config/nguon-tin.json`).

## 4. Phụ thuộc

Chỉ `core`: `pham-vi` (`dkPhamVi`), `quyen`, `nhat-ky` (`ghiDocRieng`), `cong-do-mat`, `an-danh`, `gio`, `dich-vu` (đăng ký `chinh-sach.napHangCho`, `quetTatCa`, `bangTin`). Ghi bảng `cs_*`.

## 5. Trạng thái & bước tiếp theo

- **Trạng thái (18/12/2026):** trang tin 3 tab + chi tiết + trích dẫn nguồn chạy được; 18 tin thật đang ở hàng chờ (`data/app.db`). Cổng chính thống kiểm tra đều không có RSS nên quét tự động chưa dùng được (cơ chế RSS giữ sẵn, nguồn `bat:false`); tin do quản trị nạp (`scripts/chinh-sach/nap-tin-that.mjs`, kiểm link sống trước khi ghi) hoặc nhập tay. Chưa vẽ ảnh thật (cần Mac mini + GPM).
- **Chưa làm:** quét nguồn thật; quét tin riêng đơn vị ("tin nhắc tới Hương Trà") — hiện nhập tay; AI tóm tắt; gán `ma_cha` cho đơn vị THẬT trong `data/app.db` (cần duyệt vì là dữ liệu thật).
- Việc chặn: xem `(e)` ở PLAN/PLAN.md hạng mục 6.x.

## 6. Quyết định quan trọng

| Ngày | Quyết định | Lý do |
| ---- | ---------- | ----- |
| 18/12/2026 | Điểm nóng tính khi ĐỌC (không lưu bảng `cs_xep_hang` như plan ban đầu) | dữ liệu dẫn xuất nhỏ, tránh bản sao lệch; trọng số ở config |
| 18/12/2026 | `cs_nguon` không thành bảng — nguồn là cấu hình `config/nguon-tin.json` | một nguồn sự thật, không đồng bộ hai nơi |
| 18/12/2026 | Quản trị xem bảng tin "như Chủ tịch đơn vị X" qua `?ma_don_vi=`, mọi lần mở tin riêng ghi nhật ký | ADR-004 |
| 18/12/2026 | Ảnh chưa soát chữ KHÔNG hiện cho lãnh đạo | luật `gpm-dieu-khien` điều 9 |
