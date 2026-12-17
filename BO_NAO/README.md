# BO_NAO — bộ não thứ 2 theo ĐƠN VỊ (vault Obsidian)

- Mỗi phường/xã = **một vault Obsidian riêng** `BO_NAO/<ma-don-vi>/` (vd `huong-tra`). Lãnh đạo của đơn vị đó dùng chung vault.
- `BO_NAO/CHUNG/` = vault văn bản chung của Nhà nước (chỉ đọc với lãnh đạo, admin nạp). Không chứa dữ liệu riêng đơn vị nào.
- Mở vault: Obsidian → *Open folder as vault* → chọn đúng một thư mục (KHÔNG mở thư mục BO_NAO).
- `_MAU/` (khuôn đơn vị) và `_MAU_CHUNG/` (khuôn CHUNG) được commit; vault thật chứa dữ liệu thật → **gitignore**.
- Tạo đơn vị: `node scripts/tao-don-vi.mjs <ma-don-vi> "<Tên đơn vị>"` · tạo kho chung: `node scripts/tao-don-vi.mjs --chung`.
- Kiểm cô lập: `node scripts/kiem-tra-co-lap-nao.mjs` (link thoát vault, symlink, lẫn mã/tên đơn vị, CHUNG sạch).
- Quy tắc: `.claude/rules/co-lap-bo-nao.md` · quyết định: `docs/decisions/ADR-002-bo-nao-theo-don-vi-va-vault-chung.md`.
