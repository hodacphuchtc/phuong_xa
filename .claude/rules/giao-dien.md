# Giao diện — quy tắc chuẩn (10 điều; khuôn theo AGENT_CEO, chốt 17/12/2026)

Mẫu xem được: `UI/mockup/hom-nay.html` (lãnh đạo), `UI/mockup/admin-khoi-tao.html` (quản trị). Màu/font: `thuong-hieu.md`.

1. **Khung 3 cột (lãnh đạo):** menu trái · giữa (thanh trên + nội dung) · cột "Trợ lý" phải. Quản trị: 2 cột (menu + nội dung).
2. **Menu lãnh đạo:** **Thông tin** (đổi tên từ "Chính sách" 19/12/2026; TRANG MẶC ĐỊNH, đứng đầu — bảng tin 3 tab: cả nước · thành phố · đơn vị; CEO chốt 18/12/2026) · Công việc (mục "Hôm nay" đã bỏ khỏi menu 19/12/2026) · Trợ lý · Lịch công tác · Văn bản · Báo cáo · Bộ não · Cài đặt. Menu quản trị: Đơn vị · Tin chính sách (hàng chờ duyệt) ·
   Người dùng & phân quyền · Kho văn bản chung · Bot Telegram · Nhật ký truy cập · Kiểm tra cô lập.
3. **Thanh trên luôn hiện danh tính phạm vi:** chip "Lãnh đạo · <Tên đơn vị>". **Không có chỗ chọn đơn vị** ở giao diện lãnh đạo.
4. **Mỗi câu trả lời của Trợ lý kèm chip nguồn** (ngọc): "Nguồn: Văn bản chung · Điều 5" / "<Đơn vị> · <Ghi chú>". Không nguồn = không khẳng định.
5. **Trang "Chính sách" là trang vào đầu tiên (mặc định); trang "Hôm nay":** 4 ô số lớn → "Việc cần chú ý" → "Lịch hôm nay". Một màn hình, không cuộn để thấy việc gấp.
6. **Chữ ≥ 16 px, số liệu lớn, tương phản AA;** trạng thái không chỉ dựa vào màu (luôn kèm chữ: "Còn 1 ngày").
7. **Mobile-first 360 px:** dưới 700 px menu thành thanh tab dưới, cột Trợ lý thành trang riêng; mục chạm ≥ 44 px.
8. **Tiếng Việt 100%,** ngày `dd/mm/yyyy`, giờ 24h; thuật ngữ theo `ngon-ngu-ui.md`. Mọi trang mẫu ghi rõ "Dữ liệu mẫu".
9. **Trạng thái trống/lỗi/đang tải có thiết kế** (chữ hướng dẫn việc tiếp theo), không để trang trắng.
10. **Mỗi trang = 1 file `.mjs` + 1 `.css` (khi có code),** hash routing, token từ `UI/tokens.css`; có smoke test mở từng trang.
11. **KHÔNG BAO GIỜ tràn ngang trên điện thoại (lỗi đã gặp 18/12/2026: trang bị kéo lệch trái/phải).** Bắt buộc:
    - Lưới/khung chính dùng `minmax(0,1fr)`, KHÔNG dùng `1fr` trần; phần tử con của lưới/flex đặt `min-width:0` (nếu không, ô nhập, bảng, chữ dài sẽ nới rộng cả trang).
    - Không đặt chiều rộng cố định bằng px lớn hơn 320 cho khối nằm trong luồng; dùng `max-width:100%`; bảng rộng → bọc cuộn ngang RIÊNG của bảng, không cuộn cả trang.
    - Khối "chống tràn ngang" ở CUỐI `app/web/app.css` (`overflow-x:clip`, `min-width:0`, `overflow-wrap:anywhere`) là chốt chặn — không xóa, thêm CSS mới phía TRÊN nó.
    - Mỗi trang/tính năng giao diện mới: đo ở 360 và 390 px (đặt trang trong iframe rộng 360/390, so `scrollWidth` với `clientWidth`; chênh = lỗi) trước khi báo xong. `tests/giao-dien-di-dong.test.mjs` canh các chốt chặn trên.
    - Điện thoại hay giữ CSS/JS cũ: mọi đường dẫn giao diện được server gắn `?v=<mốc sửa>` (`giaoDienCoPhienBan` trong `app/server.mjs`) — không bỏ cơ chế này, không tự gõ `?v=` vào file.
    - Nhập giọng nói trên điện thoại: dùng micro TRÊN BÀN PHÍM của máy (chạy mọi trình duyệt); không dựa vào Web Speech API (iPhone không chạy được).
12. **Biểu tượng màn hình chính iPhone (lỗi đã gặp 18/12/2026: ra chữ "T"/"S" thay vì la bàn).** iPhone chỉ lưu biểu tượng nếu tệp ảnh được phép đệm: ảnh/manifest PHẢI trả `Cache-Control: public, max-age=…`, KHÔNG được `no-store` (server đã tách riêng ảnh khỏi mã/CSS — đừng gộp lại). Ảnh `apple-touch-icon.png` 180×180, không kênh trong suốt, nền tràn viền. Sau khi sửa biểu tượng, người dùng phải XÓA lối tắt cũ, mở lại trang bằng Safari (đợi vài giây cho trang tải xong) rồi mới "Thêm vào MH chính".
13. **MỌI thao tác nhập/xử lý PHẢI cho người dùng thấy hệ thống ĐANG LÀM VIỆC (CEO chốt 19/12/2026: "nhập và xử lý bất kỳ file hoặc thông tin nào cũng luôn phải có cơ chế hiển thị đang xử lý").** Không để người dùng bấm xong mà màn hình đứng im.
    - **Có sẵn, tự động:** mọi lệnh gọi `get/post/api` trong `app/web/ui.mjs` kéo dài > 0,3 giây tự hiện thanh chạy ở đầu trang + nhãn "Đang xử lý…" có vòng quay (`.xl-toan-cuc`). Không tự gọi `fetch` trực tiếp trong giao diện — đi qua `api`; việc không qua mạng nhưng lâu (đọc tệp, tính toán) bọc bằng `dangXuLy(() => …)`.
    - **Nút kích hoạt xử lý:** bọc bằng `quayNut(nut, "Đang …", async () => …)` (khóa nút, hiện vòng quay + chữ động từ, tự trả lại). Chữ nút nói rõ việc đang làm ("Đang đọc và phân tích…", "Đang tạo báo cáo…"), không chỉ "Đang tải".
    - **Khối/danh sách đang tải:** dùng `dangTai("…")` (vòng quay + chữ), không để chữ trơn hay trang trống.
    - **Việc chạy nền lâu (AI đọc tệp, xuất PDF, nhập hàng loạt):** từng mục có dòng trạng thái riêng kèm vòng quay (`.quay-vong`) và chuyển sang ✅/⚠️ khi xong; có thăm dò trạng thái; đóng hộp thoại vẫn chạy nền và có nơi xem lại kết quả.
    - Tôn trọng `prefers-reduced-motion` (đã có trong CSS); không chặn người dùng bằng màn che toàn trang trừ khi bắt buộc.
    - Mỗi tính năng mới có nhập/xử lý: kiểm tay "bấm xong thấy ngay phản hồi" trước khi báo xong; `tests/giao-dien-di-dong.test.mjs` canh các hàm chỉ báo còn tồn tại.
    - Quy trình đầy đủ cho mẫu "nhập tệp → đọc → đề xuất → duyệt": skill dự án `.claude/skills/nhap-file-cho-duyet/SKILL.md`.
14. **Hộp thoại/cửa sổ nổi luôn có nút ✕ ở GÓC TRÊN BÊN PHẢI** (CEO 19/12/2026; ban đầu đặt bên trái, anh chỉnh lại bên phải) — đã làm sẵn trong `hopThoai()` (ui.mjs: ✕ góc phải + phím Esc + bấm ra ngoài); không tự dựng hộp thoại riêng. **Lịch:** ô ngày KHÔNG có số ở góc; hiện tối đa 2 việc + dòng "Tổng N việc ▸" Ở MỌI NGÀY CÓ VIỆC (kể cả 1–2 việc) (màu đỏ/vàng theo mức nặng nhất); bấm ô mở "Công việc ngày…" chia ĐẾN HẠN / BẮT ĐẦU / ĐANG CHẠY, xếp việc nặng trước, chữ đầy đủ; điện thoại chỉ hiện số + chấm màu.
