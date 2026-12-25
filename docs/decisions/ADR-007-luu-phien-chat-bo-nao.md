# ADR-007 — Lưu phiên chat bộ não và tài liệu đã tạo

- **Ngày:** 25/12/2026
- **Trạng thái:** Đã duyệt và thực hiện 25/12/2026 (PLAN GĐ 15).

## Bối cảnh

Hội thoại hỏi–đáp chỉ nằm trong trang đang mở: tải lại là mất, không xem lại được và không tải lại được tài liệu đã tạo. Mã lượt hỏi để xuất tệp chỉ giữ trong bộ nhớ máy chủ (tối đa 50 lượt, 1 giờ).

## Đã chốt

1. **Cách lưu:** lưu chữ (câu hỏi, kết quả dạng JSON) trong CSDL; tệp có hạn.
2. **Giữ phiên:** 3 tháng tính từ lần dùng cuối; phiên được ghim không tự xóa.
3. **Giữ tệp tra cứu đã xuất:** 90 ngày; sau đó xóa, bấm vào thẻ thì tạo lại từ câu trả lời đã lưu.
4. **Ai xem được:** chỉ người tạo. Quản trị không xem được qua ứng dụng.

Hệ quả cần biết: hạn tệp (90 ngày) gần bằng hạn phiên (3 tháng), nên việc tạo lại chủ yếu dùng cho phiên được ghim.

## Thiết kế

- Module `bo-nao`, ba bảng mới `bn_phien` (chủ, đơn vị, tên, ghim, lần dùng cuối), `bn_tin` (phiên, câu hỏi, kết quả JSON, ngày của lượt hỏi) và `bn_tep` (tệp đã tạo). Số ngày giữ đặt ở `config/bo-nao.json`.
- Số ngày giữ là hạn xóa hẳn: phiên quá hạn bị xóa cùng tin và tệp của nó. Người dùng xóa phiên cũng vậy.
- Dọn tự động chỉ xóa tệp có ghi trong bảng phiên; không đụng tệp đã có từ trước.
- Tệp điền theo mẫu không tạo lại y hệt được (số liệu thay đổi, tệp mẫu không lưu) nên giữ theo tuổi của phiên.
- Tệp tạo lại dùng ngày của lượt hỏi, không dùng ngày hôm nay; trình bày theo mẫu hiện hành.
- Bản HTML chỉ dựng khi bấm xem.
- Tệp nạp vào bộ não chỉ lưu tên, không chép thêm bản.
- Mỗi lần mở phiên hoặc xuất tệp kiểm lại: đúng chủ, đúng đơn vị, đúng mức được xem (kể cả khi vai thật khác vai đang xem). Người không còn quyền thì phần “chỉ Chủ tịch” không hiện.
- Người không còn quyền cũng không thấy tên phiên. Nội dung chỉ nằm trong ba bảng này; nhật ký vẫn không ghi nội dung.
- Giao diện: “+ Phiên mới”, danh sách 20 phiên mỗi lần (đổi tên, ghim, xóa), mục “Tài liệu đã tạo”; điện thoại mở bằng nút “Lịch sử”.

## Giới hạn

- Hội thoại trước đây không khôi phục được.
- Mở lại phiên cũ hỏi tiếp được, nhưng trợ lý chỉ dựa vào câu hỏi ngay trước.
- Xóa phiên không xóa khỏi bản sao lưu đã có. Ổ máy chủ chưa bật mã hóa: nên bật.
