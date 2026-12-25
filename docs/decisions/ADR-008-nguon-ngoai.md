# ADR-008 — Nguồn ngoài: tìm trên Internet kèm theo hỏi–đáp bộ não

Ngày: 25/12/2026 · Trạng thái: chấp thuận (CEO) · Bổ sung ADR-006; thêm một ngoại lệ cho `co-lap-bo-nao.md` mục 8.

## Quyết định
Ô hỏi có hai chế độ: **Chỉ bộ não** (mặc định, không đổi so với ADR-006) và **Bộ não + nguồn ngoài**.
Chế độ thứ hai trả lời từ bộ não trước, sau đó mới gọi một lượt riêng cho Claude có công cụ WebSearch.
Kết quả hiện ở khối riêng “Nguồn ngoài — chưa xác thực”, đứng dưới; khác nhau thì ưu tiên bộ não.

## Rào chắn
- Lượt tìm ngoài chỉ nhận **câu hỏi đã che thông tin cá nhân** và ngày hôm nay. Không nhận đoạn trích, tiêu đề, câu hỏi trước hay câu trả lời của bộ não.
- Câu hỏi lấy từ lượt đã lưu trên máy chủ, không nhận chữ từ trình duyệt; qua cổng độ mật trước khi gửi.
- Chỉ bật đúng công cụ WebSearch; không tệp, không lệnh, không MCP; không truyền token của máy chủ.
- Máy chỉ giữ ý có đường dẫn nằm trong kết quả tìm kiếm thật; không có thì ghi “không tìm được”.
- Nhật ký `bo-nao.hoi-ngoai` ghi trước khi gửi, không ghi nội dung. Tắt: `config/bo-nao.json → hoiDap.ngoai.bat = false` (khởi động lại máy chủ).

## Giới hạn đã biết
- **Tên người viết không kèm xưng hô KHÔNG che được** — giao diện nhắc trước khi gửi.
- Máy kiểm đường dẫn có thật, KHÔNG kiểm nội dung trang có đúng như ý trả lời: người đọc phải đối chiếu.
