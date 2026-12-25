# Sau khi máy tắt / khởi động lại: web chutich.agentceo.vn

## Đã biết (đo ngày 25/12/2026)
- Đường hầm Cloudflare chạy ngay khi máy bật. Máy chủ web và bộ giám sát chỉ chạy SAU KHI đăng nhập macOS.
- Tự đăng nhập đã cấu hình nhưng ngày 25/12 không diễn ra: máy bật 11:25, đăng nhập 15:29; log đường hầm ghi lỗi nối cổng 3940 lúc 15:27.

## Vào không được thì làm
1. Từ Air: Chia sẻ màn hình tới Mac mini qua Tailscale, đăng nhập. Chờ khoảng 1 phút.
2. Máy tắt hẳn (bấm Tắt máy): phải bấm nút nguồn. Mất điện rồi có lại thì máy tự bật (`autorestart=1`).

## Máy chủ dự phòng (chạy trước khi đăng nhập) — ĐÃ CÀI 25/12/2026, CHƯA NGHIỆM THU
- Cài: `sudo bash "<thư-mục-dự-án>/scripts/may-chu-du-phong/cai.sh"`
- Gỡ: `sudo bash "<thư-mục-dự-án>/scripts/may-chu-du-phong/go.sh"`
- Lúc đăng nhập web có thể gián đoạn khoảng 10–20 giây khi bản chính nhận lại cổng.
- Khi chưa đăng nhập: web chạy; gửi email và AI đọc tệp có thể lỗi (cần Keychain). Đăng nhập xong, bản chính tự nhận lại.
- Nghiệm thu: khởi động lại, KHÔNG đăng nhập, mở web bằng điện thoại dùng 4G. Chưa thử thì chưa tính là xong.
