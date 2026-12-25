# Stack & convention mặc định

## Stack

**Bản chạy thử trên máy (CEO ủy quyền chọn, 17/12/2026 — ADR-003):**

| Hạng mục | Chọn | Ghi chú |
| --- | --- | --- |
| Runtime | Node ≥ 22.5, ES module, **không gói ngoài** | không `npm install` → không rủi ro chuỗi cung ứng; mọi lệnh chạy được ngay |
| CSDL | SQLite có sẵn của Node (`node:sqlite`), file `data/app.db` (gitignore) | chuyển PostgreSQL khi lên bản thật — schema theo tiền tố module |
| Web | HTTP thuần của Node (`app/server.mjs`) + giao diện HTML/JS thuần (`app/web/`) | mockup/token ở `UI/` |
| Xác thực | Đăng nhập DEMO chọn tài khoản mẫu — CHỈ lắng nghe 127.0.0.1 | bản thật phải thay bằng xác thực thật (chưa làm) |
| Bot | Telegram qua `fetch` (`app/kenh/bot.mjs`), token từ biến môi trường; có mô phỏng trong giao diện | một token/một lãnh đạo |
| Test | `node --test tests/` | chạy: `npm test` |
| AI | Claude nền cho giao việc theo file và hỏi–đáp bộ não (ADR-006); còn lại trích xuất theo luật. Điểm gắn AI sau: `core/trich-xuat.mjs` (đầu vào đã qua `an-danh` + cổng độ mật) | |

Chạy: `npm run seed:lam-lai` (nạp dữ liệu MẪU) → `npm start` → mở http://127.0.0.1:3939 · Kiểm: `npm run check`.

## Convention đặt tên (điều chỉnh theo stack đã chốt)

- Thư mục/file: `kebab-case`.
- Biến/hàm đặt tên tiếng Anh; text hiển thị UI theo `.claude/rules/ngon-ngu-ui.md`.
- Hằng số nghiệp vụ: đọc từ `config/`, không hardcode (rule 4 module-boundaries).

## Nguyên tắc code

- Validate input tại biên (API/form); escape output khi render.
- Không file > 500 dòng — tách nhỏ.
- Sau thay đổi có ý nghĩa: chạy lint/test/build thật (Verification Loop — workflow.md).
