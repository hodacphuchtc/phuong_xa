# Biến môi trường — LÃNH ĐẠO PHƯỜNG XÃ

> Claude KHÔNG đọc/ghi file `.env*` (guardrail). File này chỉ LIỆT KÊ biến để người dùng
> tự điền vào `.env.local` của mình. Không bao giờ ghi GIÁ TRỊ thật vào đây — chỉ tên,
> mô tả, và nơi lấy.

## Giai đoạn nền tảng

| Biến | Mô tả | Bắt buộc | Nhạy cảm |
| ---- | ----- | -------- | -------- |
| `TELEGRAM_BOT_TOKEN__<MA_LANH_DAO>` (mã lãnh đạo do hệ thống phân quyền cấp, vd `LD01`) | Token bot Telegram của ĐÚNG một lãnh đạo (lấy từ BotFather). Một token / một lãnh đạo, không dùng chung | Khi làm bot | CÓ |
| `TELEGRAM_ALLOWED_USER_IDS__<MA_LANH_DAO>` | Telegram user id được phép chat với bot đó (danh sách, phân tách dấu phẩy) | Khi làm bot | Có |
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
