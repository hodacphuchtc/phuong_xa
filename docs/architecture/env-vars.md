# Biến môi trường — LÃNH ĐẠO PHƯỜNG XÃ

> Claude KHÔNG đọc/ghi file `.env*` (guardrail). File này chỉ LIỆT KÊ biến để người dùng
> tự điền vào `.env.local` của mình. Không bao giờ ghi GIÁ TRỊ thật vào đây — chỉ tên,
> mô tả, và nơi lấy.

## Giai đoạn nền tảng

| Biến | Mô tả | Bắt buộc | Nhạy cảm |
| ---- | ----- | -------- | -------- |
| `TELEGRAM_BOT_TOKEN__<MA_DON_VI>__<ID_NGUOI_DUNG>` (vd `TELEGRAM_BOT_TOKEN__HUONG_TRA__2`) | Token bot Telegram của ĐÚNG một lãnh đạo (BotFather); `MA_DON_VI` viết hoa, gạch ngang → gạch dưới; `ID_NGUOI_DUNG` = id trong bảng người dùng. Một token / một lãnh đạo | Khi chạy bot thật | CÓ |
| `LDPX_SMTP_TAI_KHOAN` · `LDPX_SMTP_MAT_KHAU` | Hộp thư gửi thư mật khẩu tạm/kích hoạt (máy chủ, cổng, tên hiển thị ở `config/email.json`). Mật khẩu hộp thư có thể thay bằng Keychain: service `lanh-dao-phuong-xa`, account `smtp`. Đặt trong biến môi trường của tác vụ launchd, KHÔNG ghi vào repo. |
| (không còn dùng) `TELEGRAM_ALLOWED_USER_IDS__…` | Thay bằng cột `telegram_id` của người dùng trong CSDL — chỉ đúng người đó được bot trả lời | — | — |
| `CONG` | Cổng máy chủ chạy thử (mặc định 3939, chỉ lắng nghe 127.0.0.1) | Không | Không |
| `NAO_ROOT` | Đường dẫn vault của MỘT đơn vị (phường/xã) mà tiến trình được phép đọc (mỗi tiến trình một giá trị) | Khi làm bot/web | Không |
| `CHUNG_ROOT` | Đường dẫn vault CHUNG, mở CHỈ-ĐỌC cho mọi tiến trình lãnh đạo | Khi làm bot/web | Không |
| (còn lại điền khi chốt stack — vd `DATABASE_URL`) | | | |

## Quy tắc

- Biến nhạy cảm (key, token, mật khẩu): chỉ nằm trong `.env*` (đã gitignore) hoặc kho
  bí mật của hạ tầng — không vào code, log, tài liệu, commit message.
- Thêm biến mới = thêm MỘT dòng vào bảng này trong cùng PR/commit — người sau đọc bảng
  là dựng lại được môi trường.
- Nên có script kiểm tra biến (thiếu/thừa/đảo khóa) mà KHÔNG in giá trị — xem mẫu
  `check:env` của dự án gốc.
