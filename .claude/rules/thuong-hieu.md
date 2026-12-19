# Thương hiệu — "Trợ lý Điều hành" (CEO chốt 17/12/2026)

Nguồn duy nhất: `config/thuong-hieu.json` (màu, font, bo góc). Sinh token: `node scripts/sinh-token-ui.mjs` → `UI/tokens.css`
(KHÔNG sửa tay tokens.css, KHÔNG hardcode mã màu trong CSS/JS). Xem trực quan: `UI/nhan-dien/bo-nhan-dien.html`.

1. **Tên:** "Trợ lý Điều hành" (trong giao diện); **tên ứng dụng trên màn hình chính điện thoại + tab trình duyệt = "Sếp"** (CEO chốt 18/12/2026; `config/thuong-hieu.json → tenManHinhChinh`; biểu tượng `app/web/apple-touch-icon.png` + `icon-192/512.png` vẽ từ `UI/nhan-dien/logo/app-icon-man-hinh-chinh.svg` (la bàn to, nền chàm tràn viền; xuất bằng `sips -s format png` rồi ép sang JPEG→PNG để bỏ kênh trong suốt), KHÔNG trong suốt; manifest `app/web/manifest.webmanifest`); dòng phụ "LÃNH ĐẠO PHƯỜNG · XÃ". Không đổi tên/đặt tên khác trong UI.
2. **Logo:** biểu tượng la bàn trong `UI/nhan-dien/logo/` (SVG là bản gốc, PNG chỉ để xem/gửi). Không kéo méo, đổi màu,
   thêm bóng; vùng an toàn ≥ ½ cao biểu tượng; nhỏ nhất 16 px (biểu tượng) / 120 px (logo ngang). Nền tối dùng `logo-ngang-nen-toi.svg`.
3. **Màu:** chàm `#1E3A8A` (chính) · ngọc `#0E9F8E` (nguồn/xác thực) · hổ phách `#F59E0B` (điểm nhấn/cảnh báo nhẹ) · nền sáng.
   Tỉ lệ 60/30/8/2. **CẤM** dùng đỏ–vàng cờ, hình sao, quốc huy làm thương hiệu (đỏ chỉ cho trạng thái lỗi/quá hạn).
4. **Không mascot.** Ảnh minh họa chỉ dùng khi thật cần, vẽ qua GPM theo `gpm-dieu-khien.md`, dữ liệu mẫu.
5. **Vai trò:** giao diện Lãnh đạo = thanh bên trắng; giao diện Quản trị = thanh bên chàm đậm + nhãn "QUẢN TRỊ" hổ phách
   (để không bao giờ nhầm hai giao diện).
6. **Chữ:** Be Vietnam Pro; thân 16–17 px (người dùng lớn tuổi); tiêu đề 700; số liệu lớn 700.
7. Mặc định chế độ Sáng; chế độ Tối dùng `mauToi` (`data-chu-de="toi"`).
