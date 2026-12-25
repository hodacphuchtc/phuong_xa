# OVERVIEW — Module Nạp bộ não (chat · giọng nói · tệp · link · Google Drive)

> 25/12/2026: thêm `POST /api/bo-nao/theo-mau` (thống kê rồi điền tệp mẫu Office) — `theo-mau.mjs` (đếm + điền), `theo-mau-ke-hoach.mjs` (đọc mẫu: luật + AI), đọc/ghi tệp ở `core/mau/`, số liệu qua dịch vụ `cong-viec.thongKeKy`. Xem ADR-006.

## 1. Mục đích

Đưa thông tin vào bộ não (vault Obsidian) của đơn vị: Chủ tịch nạp NGAY (gõ/nói/đính kèm tệp/dán link) hoặc đẩy tệp lên thư mục Google Drive để máy tự nạp lúc 4:00 sáng; tệp đã nạp bị XÓA khỏi thư mục Drive để không nạp lại.

## 2. Phạm vi (In / Out)

- **In:** `ghi-nho.mjs` (quy hoạch thư mục + liên kết Obsidian) · đọc chữ từ tệp dùng `core/doc-tep.mjs` · `doc-link.mjs` (đọc link có rào SSRF) · `drive.mjs` (đồng bộ thư mục Drive) · bảng `bn_ghi_chu` (chỉ mục nhanh), `bn_da_nap` (sổ chống nạp lại), `bn_dong_bo` (lịch sử đồng bộ).
- **Out:** tra cứu (van-ban.tim đọc vault qua core/duong-nao); đường dẫn vault (core).

## 3. Quy hoạch trong vault (config/bo-nao.json)

`05_VAN_BAN · 06_BAO_CAO · 04_LICH_CONG_TAC · 03_CONG_VIEC · 08_MAU_BIEU · 11_GHI_CHEP` / `<năm>` / `YYYY-MM-DD-<tiêu-đề>.md`; tệp gốc ở `09_DINH_KEM/<năm>/`; hub chủ đề `10_CHU_DE/<chủ-đề>.md`; mỗi thư mục loại có `_CHI_MUC.md`. Ghi chú có frontmatter (loai, do_mat, ngay, nguon, so_hieu, chu_de, lien_quan, hash) và mục "Liên kết" dùng [[wikilink]]: chỉ mục · chủ đề · ghi chú liên quan · tệp gốc · link nguồn. Mật nhà nước bị chặn ở cổng; độ mật "hạn chế" ghi `do_mat: mat`.

## 4. Drive (CEO chốt 18/12/2026)

**Đang dùng (đã kết nối 18/12):** thư mục Drive chia sẻ "bất kỳ ai có liên kết" (`config/bo-nao.json → drive.thuMucCongKhaiId`, tên thư mục BO_NAO): máy chủ đọc danh sách (embeddedfolderview) + tải tệp (Google Docs xuất docx, Sheets csv), ghi sổ id đã nạp (`bn_drive_id`) nên KHÔNG nạp lại; vì chỉ có quyền đọc nên KHÔNG xóa được tệp trên Drive. Ai có link đều đọc được tệp trong thư mục → đừng để tài liệu nhạy cảm; muốn xóa tệp sau khi nạp thì dùng cách bên dưới.

Cách 2 (tùy chọn): cài Google Drive cho máy tính trên Mac mini; thư mục đồng bộ đặt ở `config/bo-nao.json → drive.duongDan` (hoặc biến `BO_NAO_DRIVE_DIR`). Thư mục con = mã đơn vị (huong-tra, da-nang, vn). LaunchAgent `vn.satarobo.lanh-dao-nap-bo-nao` chạy `scripts/bo-nao/dong-bo-drive.mjs` lúc 4:00; nút "Nạp vào bộ não ngay" gọi cùng quy trình. Chỉ XÓA tệp sau khi ghi chú đã nằm trong vault + sổ chống nạp lại; tệp lỗi/mật giữ nguyên. Tệp Google Docs gốc (.gdoc) không đọc được: tải về .docx/.pdf.

## 5. Trạng thái & bước tiếp theo

- **Trạng thái (18/12/2026):** code + 9 test xanh + soi giao diện (vault giả). **Đã kết nối thư mục Drive công khai** (đọc được, hiện RỖNG); chưa thử với tệp thật — thả thử 1 tệp rồi bấm "Nạp từ Drive ngay".
- **Chưa làm:** đọc bản quét ảnh (OCR) và .xlsx; link cần đăng nhập/JavaScript (báo "không đọc được", yêu cầu dán nội dung); sinh nhiệm vụ từ ghi chú.
- Việc chặn: xem `(e)` ở PLAN/PLAN.md 7.7.

- **25/12/2026:** hỏi–đáp chat (13.1, 13.2) + xuất theo mẫu đơn vị (14) đã chạy web thật; điền tệp mẫu (14.3) đã push, chờ khởi động lại máy chủ và biểu mẫu thật.
- **Cạm bẫy điền mẫu:** mẫu do người dùng soạn có ô trống mang cỡ chữ rác, công thức `SUM(C4)` một ô, tiêu đề 2 tầng + dòng đánh số cột, tên phòng in sẵn — đã có test trong `tests/theo-mau.test.mjs`, sửa gì ở `core/mau/` phải soát lại bằng tệp xuất từ LibreOffice. Đọc/ghi ô Excel phải qua chỉ mục (từng mất 10 giây với 2.000 dòng).

## 6. Quyết định quan trọng

| Ngày | Quyết định | Lý do |
| ---- | ---------- | ----- |
| 18/12/2026 | Drive qua ứng dụng Google Drive trên máy (thư mục cục bộ), không qua kết nối Claude | chạy nền không cần phiên; xóa được tệp đã nạp |
| 18/12/2026 | Link: mọi https công khai, rào SSRF (chặn IP riêng/loopback/CGNAT, cổng ≠443, chuyển hướng lại kiểm) | CEO chọn; tránh lừa máy chủ mở địa chỉ nội bộ |

## 7. Hỏi–đáp trong tab Bộ não (PLAN 13.1, 25/12/2026)

`hoi-dap.mjs`: `/api/bo-nao/hoi` (tìm qua `van-ban.tim`, `tong-hop.mjs` cho Claude ghép câu trả lời, máy kiểm lại, hỏng thì trả bản trích — ADR-006; câu hỏi “mới nhất / vừa nạp” lấy theo sổ nạp `bn_ghi_chu`) · `/api/bo-nao/xuat` (dựng từ đúng câu trả lời đã hiện, theo mã lượt hỏi của chính người đó; không nhận nội dung từ trình duyệt) · `/api/bo-nao/tep` (chỉ người tạo tải được; lưu `OUTPUT/<mã>/bo-nao-tra-cuu/`). Giao diện: `app/web/trang-bn-chat.mjs` + `bo-nao.css`. Cấu hình: `config/bo-nao.json → hoiDap`. Giới hạn: ảnh và PDF quét chỉ lưu đính kèm, chưa đọc được chữ; hội thoại của cửa sổ chat được lưu theo phiên (mục GĐ 15 ở mục 5).

- **25/12/2026 (giao diện chat):** một nút 📎 cho cả “nạp tài liệu” và “điền theo biểu mẫu”; tệp tạo ra hiện thành thẻ tệp (bấm để xem, ⬇ để tải); gõ “xuất file Word/Excel/PowerPoint/PDF” là tự tạo từ câu trả lời (`app/web/bn-yeu-cau.mjs`). 
- **25/12/2026 (lưu phiên, GĐ 15, ADR-007):** `phien.mjs` — bảng `bn_phien`, `bn_tin`, `bn_tep`; chỉ cửa sổ chat (yêu cầu có trường `phien`) mới lưu; chỉ người tạo xem được; tệp tra cứu bị dọn thì tạo lại khi bấm; dọn theo `config/bo-nao.json → phien`. Giao diện: `app/web/bn-phien.mjs`. Mở lại phiên không khôi phục tệp đang hỏi riêng.
- **25/12/2026 (nguồn ngoài, GĐ 16, ADR-008):** `nguon-ngoai.mjs` + `POST /api/bo-nao/hoi-ngoai {tin}` — gọi riêng sau phần bộ não, chỉ gửi câu hỏi đã che (tên đứng trơ không che được), chỉ công cụ WebSearch, hàng đợi riêng; chỉ giữ ý có đường dẫn thật. Cấu hình `config/bo-nao.json → hoiDap.ngoai`.
