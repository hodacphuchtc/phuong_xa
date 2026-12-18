# Giao diện — quy tắc chuẩn (10 điều; khuôn theo AGENT_CEO, chốt 17/12/2026)

Mẫu xem được: `UI/mockup/hom-nay.html` (lãnh đạo), `UI/mockup/admin-khoi-tao.html` (quản trị). Màu/font: `thuong-hieu.md`.

1. **Khung 3 cột (lãnh đạo):** menu trái · giữa (thanh trên + nội dung) · cột "Trợ lý" phải. Quản trị: 2 cột (menu + nội dung).
2. **Menu lãnh đạo:** **Chính sách** (TRANG MẶC ĐỊNH, đứng đầu — bảng tin 3 tab: cả nước · thành phố · đơn vị; CEO chốt 18/12/2026) · Hôm nay · Trợ lý · Công việc · Lịch công tác · Văn bản · Báo cáo · Bộ não · Cài đặt. Menu quản trị: Đơn vị · Tin chính sách (hàng chờ duyệt) ·
   Người dùng & phân quyền · Kho văn bản chung · Bot Telegram · Nhật ký truy cập · Kiểm tra cô lập.
3. **Thanh trên luôn hiện danh tính phạm vi:** chip "Lãnh đạo · <Tên đơn vị>". **Không có chỗ chọn đơn vị** ở giao diện lãnh đạo.
4. **Mỗi câu trả lời của Trợ lý kèm chip nguồn** (ngọc): "Nguồn: Văn bản chung · Điều 5" / "<Đơn vị> · <Ghi chú>". Không nguồn = không khẳng định.
5. **Trang "Chính sách" là trang vào đầu tiên (mặc định); trang "Hôm nay":** 4 ô số lớn → "Việc cần chú ý" → "Lịch hôm nay". Một màn hình, không cuộn để thấy việc gấp.
6. **Chữ ≥ 16 px, số liệu lớn, tương phản AA;** trạng thái không chỉ dựa vào màu (luôn kèm chữ: "Còn 1 ngày").
7. **Mobile-first 360 px:** dưới 700 px menu thành thanh tab dưới, cột Trợ lý thành trang riêng; mục chạm ≥ 44 px.
8. **Tiếng Việt 100%,** ngày `dd/mm/yyyy`, giờ 24h; thuật ngữ theo `ngon-ngu-ui.md`. Mọi trang mẫu ghi rõ "Dữ liệu mẫu".
9. **Trạng thái trống/lỗi/đang tải có thiết kế** (chữ hướng dẫn việc tiếp theo), không để trang trắng.
10. **Mỗi trang = 1 file `.mjs` + 1 `.css` (khi có code),** hash routing, token từ `UI/tokens.css`; có smoke test mở từng trang.
