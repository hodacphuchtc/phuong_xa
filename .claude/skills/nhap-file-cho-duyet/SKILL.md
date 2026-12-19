---
name: nhap-file-cho-duyet
description: Mẫu chuẩn của dự án LÃNH ĐẠO PHƯỜNG XÃ cho mọi tính năng "nhập TỆP/thông tin → hệ thống đọc, đề xuất → người có thẩm quyền duyệt mới có hiệu lực" (giao việc theo file, nhập nhân sự, nạp văn bản…), kèm BẮT BUỘC chỉ báo "đang xử lý". Dùng khi người dùng yêu cầu thêm/sửa chức năng nhập file, import Excel/CSV, AI đọc văn bản, hàng chờ duyệt, hoặc nói "nhập file", "import", "giao việc theo file", "chờ duyệt", "phải có biểu tượng đang xử lý".
---

# Nhập file → đọc → đề xuất → duyệt (dự án Lãnh đạo phường xã)

## Nguyên tắc cốt lõi (đã chốt với CEO)
1. **Hệ thống chỉ ĐỀ XUẤT, con người DUYỆT.** Kết quả đọc (luật hoặc AI) có thể sai → vào hàng "Chờ duyệt"; chỉ Chủ tịch/Phó (`coThe.duyetGiao`) duyệt mới tạo nhiệm vụ thật. Văn phòng nhập được, không duyệt.
2. **Luôn có chỉ báo ĐANG XỬ LÝ** cho mọi nhập/xử lý (rule `giao-dien.md` điều 13): `dangXuLy`, `quayNut`, `dangTai` trong `app/web/ui.mjs`; việc nền có dòng trạng thái + vòng quay từng tệp.
3. **Người dùng không phải chọn thứ hệ thống tự suy ra được** (ví dụ ngày ban hành đọc từ nội dung — `docNgayVanBan`).
4. **Luôn cung cấp FILE MẪU tải về** (Excel đúng tên cột + văn bản PDF mẫu) ngay trong màn nhập: `/api/giao-file/mau`, `UI/mau-xuat/`.

## Các bước thi công
1. **Đọc chữ:** `modules/core/doc-tep.mjs` (docx/pdf/txt/xlsx/csv/pptx; ảnh & PDF quét cần AI). Qua `kiemTraNap` (mật nhà nước → từ chối cả tệp).
2. **Tầng luật (tức thì, offline):** `core/trich-xuat.mjs` (mẫu câu; đã nối dòng PDF ngắt theo khổ giấy), `van-ban/bang-de-xuat.mjs` (cột Excel/CSV theo tên tiêu đề).
3. **Tầng AI nền (tùy chọn):** `van-ban/ai-doc.mjs` — Claude Code ở thư mục tạm ngoài dự án, chỉ `Read` tệp job, hàng đợi 1 job, timeout + ngân sách trong `config/nghiep-vu.json → giaoFile`. Gửi AI: nội dung đã `anDanh` + TÊN phòng (KHÔNG họ tên nhân sự). Mức hạn chế/nghi mật: không gọi AI. Kết quả AI qua `kiemLuocDo`: đổi tên→id chính xác, bỏ mục không có căn cứ thật trong văn bản, bỏ khóa lạ. AI không ra gì → giữ kết quả luật.
4. **Hàng chờ:** `vb_de_xuat` (+ cảnh báo thiếu/trùng/hạn qua), tab "Chờ duyệt" (`app/web/trang-gf.mjs`), chấm số đỏ (`GET /api/de-xuat-nv/dem`). Duyệt nhiều chặn mục thiếu phòng chủ trì/hạn/đầu mối.
5. **An toàn:** đơn vị lấy từ phiên; nhật ký chỉ ghi số lượng, không ghi nội dung/tên/ngày sinh; kiểm thử KHÔNG ghi vault thật (`KHONG_GHI_BO_NAO=1` trong `tests/helpers.mjs`).
6. **Kiểm thử:** AI dùng `claude` GIẢ qua `GIAO_FILE_CLAUDE` (tốt/lỗi/rỗng/bịa/độc hại), không gọi AI thật trong test; một lần thử thật phải được người dùng duyệt (tốn hạn mức).

## Danh sách kiểm trước khi báo xong
- [ ] Bấm nút → thấy ngay vòng quay + chữ "Đang …"; xong thì nút trở lại; lỗi hiện thông báo rõ.
- [ ] Việc nền: từng tệp có trạng thái; đóng hộp thoại vẫn chạy; có chỗ xem kết quả.
- [ ] Có file mẫu tải về và file mẫu nhập lại được không lỗi.
- [ ] Đo không tràn ngang ở 360/390 px; `npm run check` xanh.
