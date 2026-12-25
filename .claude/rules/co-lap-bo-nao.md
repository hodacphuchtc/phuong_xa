# Cô lập bộ não — mỗi đơn vị một vault, lãnh đạo chỉ đọc vault đơn vị mình + CHUNG

Nguồn quyết định: `docs/decisions/ADR-002-bo-nao-theo-don-vi-va-vault-chung.md` (thay một phần ADR-001) và `docs/decisions/ADR-004-cay-pham-vi-3-cap-va-quyen-admin.md` (cây cả nước → thành phố → phường; quyền admin). Cây phạm vi: nội dung chung chỉ chảy XUỐNG (cả nước → thành phố → phường), cấm cấp dưới chảy lên.

## Luật bất biến

1. **1 phường/xã = 1 vault Obsidian** tại `BO_NAO/<ma-don-vi>/` (vd `huong-tra`), có `.nao.json` ghi danh tính
   (`loai: "don-vi"`). Không có vault dùng chung giữa các đơn vị. Thêm **một** vault `BO_NAO/CHUNG/` (`loai: "chung"`)
   cho văn bản/chủ trương/chính sách của Nhà nước — chỉ đọc với lãnh đạo, chỉ admin nạp/sửa, KHÔNG chứa dữ liệu đơn vị nào.
2. **Mọi đường vào dữ liệu đều bị khóa:** bot Telegram, giao diện web, truy vấn, tác vụ nền nhận DUY NHẤT `NAO_ROOT`
   (vault đơn vị của người hỏi) + `CHUNG_ROOT` (chỉ đọc). Mọi đường dẫn `realpath` rồi kiểm `startsWith(ROOT + "/")`;
   từ chối symlink; **đơn vị lấy từ phiên đã xác thực, không từ tham số/nội dung chat**.
3. **Danh tính từ kênh xác thực:** bot token ↔ lãnh đạo ↔ đơn vị ↔ allowlist Telegram user id. Sai user id → im lặng.
4. **Đơn vị → CHUNG một chiều, bằng chữ:** `can_cu: ["CHUNG:<số-hiệu>#dieu-x"]`. Cấm link thoát vault, cấm chép nội dung.
   CHUNG không tham chiếu ngược về đơn vị.
5. **Phân quyền trong đơn vị:** `do_mat` + `chi_cho` lọc ở chỉ mục theo vai trò người hỏi.
6. **Admin cấu hình + đọc thẳng nội dung RIÊNG (ADR-004, thay ADR-002 mục 7):** mỗi lần đọc BẮT BUỘC ghi nhật ký `quan-tri.doc-rieng` (Chủ tịch đơn vị xem được). Nhật ký không ghi nội dung câu hỏi/trả lời.
7. **INPUT/OUTPUT tách theo mã:** `INPUT/<ma-don-vi>/`, `INPUT/CHUNG/`, `OUTPUT/<ma-don-vi>/`.
8. **Dữ liệu thật không vào git/repomix/log/prompt gửi dịch vụ ngoài:** `BO_NAO/*` (trừ `_MAU`, `_MAU_CHUNG`, README),
   `INPUT/*`, `OUTPUT/*` đã gitignore + `.repomixignore`.
   Ngoại lệ (ADR-006, CEO duyệt 25/12/2026): trợ lý hỏi–đáp gửi đoạn trích đã lọc quyền + che thông tin cá nhân cho Claude;
   đoạn “chỉ Chủ tịch” chỉ gửi khi chính Chủ tịch hỏi.
   Thêm ADR-008 (CEO duyệt 25/12/2026): khi người dùng tự chọn “Bộ não + nguồn ngoài”, CHỈ câu hỏi đã che được gửi đi tìm trên Internet, không kèm nội dung bộ não.
9. **Token bot Telegram** = bí mật: env/kho bí mật (`TELEGRAM_BOT_TOKEN__<MA>`), một token một lãnh đạo (xem `docs/architecture/env-vars.md`).

## Khi làm việc trong repo này (Claude Code / dev)

- KHÔNG mở/đọc/in nội dung bộ não thật (`BO_NAO/<mã>/…`, `BO_NAO/CHUNG/…`), `INPUT/<mã>/…`, `OUTPUT/<mã>/…` trừ khi
  người dùng yêu cầu rõ. Làm việc với `_MAU`, `_MAU_CHUNG` và script là đủ. Test dùng dữ liệu giả trong thư mục tạm.
- Tạo đơn vị: `node scripts/tao-don-vi.mjs <ma-don-vi> "<Tên đơn vị>"` · kho chung: `node scripts/tao-don-vi.mjs --chung`.
- Trước khi sao lưu / chuyển máy / phát hành: `node scripts/kiem-tra-co-lap-nao.mjs` phải xanh.
- Chuyển dữ liệu Air ↔ mini: `~/TRUYEN_DATA/LANH_DAO_PHUONG_XA/{INPUT,OUTPUT}` (skill `truyen-file-2-may`).
- Ví dụ trong ghi chú vault phải mô tả bằng lời, không viết cú pháp link thoát (máy canh sẽ bắt).
