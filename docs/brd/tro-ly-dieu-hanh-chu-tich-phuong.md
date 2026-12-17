# BRD — Trợ lý Điều hành cho Chủ tịch UBND phường (pilot: Phường Hương Trà)

- **Ngày:** 17/12/2026 · **Trạng thái:** NHÁP — chờ CEO đọc duyệt (phương án đã duyệt cùng ngày; kế hoạch gốc ở `~/.claude/plans/` phiên 17/12)
- **Nguồn yêu cầu:** 2 tài liệu của Phường (`INPUT/huong-tra/YEU_CAU/`: Bản mô tả công việc Chủ tịch UBND phường — Phụ lục III, Tờ trình 79/TTr-UBND 08/05/2026; "Chức năng phục vụ công tác lãnh đạo, chỉ đạo điều hành"). Dữ liệu thật nằm trong INPUT, không chép vào repo.

## 1. Bài toán
Chủ tịch UBND phường điều hành 7 nhóm nhiệm vụ (điều hành UBND; thi hành pháp luật, QP–AN; công sở–tài sản–ngân sách; khiếu nại–tố cáo–tiếp dân; ủy quyền Phó Chủ tịch; môi trường–PCCC–thiên tai; nhiệm vụ cấp trên giao) nhưng thông tin phân tán (văn bản chỉ đạo, báo cáo các phòng, chỉ tiêu KT–XH). Cần một công cụ **tham mưu**: gom nhiệm vụ, cảnh báo tiến độ, đối chiếu số liệu, chuẩn bị họp, tra cứu pháp luật, tổng hợp báo cáo — mọi kết luận **có căn cứ và nguồn kiểm tra được**.

## 2. Người dùng
| Vai trò | Việc chính |
| --- | --- |
| Chủ tịch | Xem bảng điều hành, quyết định, giao việc (1 chạm/giọng nói), xác nhận hoàn thành, hỏi–đáp |
| Phó Chủ tịch | Như Chủ tịch trong phạm vi **ủy quyền có thời hạn** (ghi nhận ủy quyền) |
| Văn phòng (chuyên viên tổng hợp) | Người nhập liệu chính: nạp văn bản/báo cáo, duyệt kết quả trích xuất, tổng hợp |
| Trưởng phòng/ban, công chức phụ trách | Cập nhật tiến độ phần mình (1 tin nhắn bot), nộp báo cáo |
| Quản trị hệ thống | Khởi tạo đơn vị, cấp quyền, nạp kho CHUNG, xem nhật ký — không đọc nội dung (ADR-002) |

## 3. Phạm vi
**In (lõi — Gói A–C):** sổ nhiệm vụ + cảnh báo hạn; văn bản chỉ đạo → nhiệm vụ; danh mục chỉ tiêu KT–XH + tỉ lệ/xu hướng/dự báo; đối chiếu báo cáo các phòng; bảng đánh giá phòng; bảng điều hành; hỏi–đáp có nguồn; bot Telegram.
**In (mở rộng — Gói D–F):** họp/giao ban + kết luận; pháp luật & thẩm quyền; báo cáo định kỳ ngày→năm xuất Word/PDF; đề xuất cần Chủ tịch quyết.
**Out (giai đoạn này):** tích hợp hệ thống văn bản/Trục liên thông/dịch vụ công; xử lý tài liệu mật nhà nước; thay thế phần mềm quản lý văn bản; ký số.

## 4. Yêu cầu chức năng (theo tài liệu của Phường)
Chức năng bắt buộc CN1–CN10 và 7 màn hình phải có → bản đồ chi tiết ở kế hoạch phương án; tóm tắt:
- CN1 chỉ tiêu KT–XH · CN2 theo dõi/cảnh báo nhiệm vụ · CN3 trích xuất nhiệm vụ từ văn bản chỉ đạo · CN4 đối chiếu báo cáo phòng · CN5 tổng hợp theo phòng/người đứng đầu · CN6 chuẩn bị họp–kết luận · CN7 tra cứu pháp luật/thẩm quyền · CN8 phân tích–dự báo–đề xuất · CN9 theo dõi ngân sách/tài sản/QP–AN/tiếp dân · CN10 báo cáo định kỳ tự động.
- Phân tích bắt buộc: tỉ lệ hoàn thành; kế hoạch vs thực hiện; xu hướng; dự báo; cảnh báo sắp hạn/quá hạn; tồn đọng kéo dài; lĩnh vực/đơn vị cần tập trung; đề xuất cần Chủ tịch quyết.
- Màn hình: bảng điều hành tổng thể · chỉ tiêu KT–XH · nhiệm vụ được giao · văn bản chỉ đạo · đánh giá phòng/đơn vị · hỏi–đáp ngôn ngữ tự nhiên · xuất báo cáo + truy xuất tài liệu gốc.

## 5. Yêu cầu phi chức năng (bất biến)
1. **Có căn cứ:** mọi con số/nhận định kèm nguồn (tệp, trang/ô, ngày nạp); không nguồn = không khẳng định.
2. **Số liệu do code tính** (hàm xác định có test); AI chỉ trích xuất/diễn đạt/hỏi–đáp; đề xuất AI mang nhãn "Gợi ý — Chủ tịch quyết định".
3. **Độ mật:** tệp nạp gắn nhãn `do_mat`; tài liệu mật nhà nước bị từ chối nạp; dữ liệu cá nhân ẩn danh hóa trước khi gửi AI; không export hàng loạt.
4. **Cô lập:** theo ADR-002 (vault theo đơn vị + CHUNG; `mat` chỉ Chủ tịch).
5. **Nhật ký** chỉ ghi mã + loại sự kiện. **Cấu hình nghiệp vụ** (trạng thái, ngưỡng, kỳ báo cáo) đọc từ `config/`.
6. Tiếng Việt 100%; thương hiệu & giao diện theo `thuong-hieu.md`, `giao-dien.md`; mobile-first.

## 6. Tiêu chí nghiệm thu (DEMO)
Kịch bản "một tuần của Chủ tịch" trên dữ liệu giả có lỗi cài sẵn: nạp văn bản chỉ đạo → ra nhiệm vụ (qua duyệt) → nhắc hạn Telegram → báo cáo phòng lệch bị bắt → bảng đánh giá phòng → họp giao ban → báo cáo tuần xuất Word. Ngưỡng cụ thể từng gói: PLAN.md.

## 7. Giả định & câu hỏi mở
- AI chạy qua API chỉ với tài liệu không mật (đề xuất) — CEO xác nhận. Người nhập liệu chính = Văn phòng. Có thêm kênh Zalo hay không (để sẵn lớp tách kênh).
- Cần từ Phường: danh sách phòng/ban; danh mục chỉ tiêu năm; 3–5 mẫu báo cáo đã xóa nhạy cảm; 10–20 văn bản chỉ đạo không mật. (Xem "Chờ ngoài" trong CLAUDE.md.)
