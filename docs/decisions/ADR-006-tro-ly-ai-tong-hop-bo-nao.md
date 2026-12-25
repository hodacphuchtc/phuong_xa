# ADR-006 — Trợ lý AI ghép câu trả lời từ bộ não

Ngày: 25/12/2026 · Trạng thái: chấp thuận (CEO) · Thay một phần: `co-lap-bo-nao.md` mục 8.

## Quyết định
Hỏi–đáp trong tab Bộ não được gửi **đoạn trích đã lọc quyền** cho Claude (Anthropic, ngoài máy) để viết câu trả lời mạch lạc.
CEO chọn gửi cả nội dung “Chỉ Chủ tịch” — **chỉ khi chính Chủ tịch hỏi** (Phó được ủy quyền vẫn xem trên máy nhưng không gửi).

## Rào chắn
- Trước khi gửi: che SĐT, CCCD/CMND, email, họ tên có xưng hô (tên đứng trơ KHÔNG che được); máy thay lại sau khi nhận.
- Tiến trình AI không có công cụ, MCP, hook; nội dung đi qua stdin; không truyền token của máy chủ; không lưu phiên.
- Máy kiểm từng ý: nguồn có thật, mọi con số nằm trong đúng nguồn được dẫn, đa số từ ngữ có trong nguồn. Trượt thì bỏ; hỏng thì trả bản trích.
- Nhật ký `bo-nao.hoi-ai` chỉ ghi số nguồn, không ghi nội dung. Tắt: `config/bo-nao.json → hoiDap.ai.bat = false` (khởi động lại máy chủ).

## Giới hạn đã biết
Máy không phát hiện được ý diễn đạt sai nghĩa hay đảo ý; giao diện luôn kèm trích nguyên văn và nhắc đối chiếu bản gốc.
Mật nhà nước đã bị chặn từ cổng nạp.
