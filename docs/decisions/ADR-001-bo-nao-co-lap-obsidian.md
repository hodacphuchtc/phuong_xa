# ADR-001 — Bộ não thứ 2 theo vault Obsidian, cô lập tuyệt đối từng lãnh đạo

- **Ngày:** 17/12/2026
- **Trạng thái:** Đã chốt 17/12/2026 — **một phần bị thay thế bởi ADR-002** (đơn vị cô lập nay là ĐƠN VỊ + vault CHUNG; 3 lớp cô lập vẫn hiệu lực)

## Bối cảnh

Hệ thống phục vụ lãnh đạo nhiều phường/xã. Mỗi lãnh đạo cần một "bộ não thứ 2" lưu thông tin
đơn vị, công việc, lịch, văn bản, báo cáo; tương tác qua bot Telegram riêng và giao diện riêng.
Dữ liệu của phường/xã này là mật đối với phường/xã khác — một lần đọc chéo là sự cố nghiêm trọng.

## Quyết định

- Mỗi lãnh đạo có **một vault Obsidian riêng** `BO_NAO/<ma-don-vi>__<ma-ld>/`, sinh từ khuôn
  `BO_NAO/_MAU/` (đánh số 01–09/99: đơn vị, lãnh đạo, công việc, lịch công tác, văn bản, báo cáo,
  nhật ký, biểu mẫu, đính kèm, lưu trữ). Ghi chú là Markdown + frontmatter (`loai`, `do_mat`, `nguon`).
- Bộ não đầu tiên: `huong-tra__ld01` — đơn vị **Phường Hương Trà** (hồ sơ tại `01_DON_VI/ho-so-don-vi.md`).
- Cô lập theo 3 lớp: (1) **cấu trúc** — vault riêng, INPUT/OUTPUT tách theo mã; (2) **runtime** —
  mỗi bot/giao diện chỉ nhận `NAO_ROOT` của chủ, kiểm `realpath`, cấm symlink, danh tính lấy từ
  token bot + allowlist Telegram user id; (3) **máy canh** — `scripts/kiem-tra-co-lap-nao.mjs`.
- Mỗi lãnh đạo **một bot Telegram riêng** (một token/lãnh đạo, tạo qua BotFather) và một giao diện
  riêng (đăng nhập gắn với đúng một `maLanhDao`).
- `INPUT/` và `OUTPUT/` ở gốc dự án, liên kết ra `~/TRUYEN_DATA/LANH_DAO_PHUONG_XA/` bằng symlink
  (cùng mẫu AGENT_CEO) để chuyển dữ liệu Mac Air ↔ Mac mini. Dữ liệu thật gitignore.

## Lý do

- Vault Markdown phẳng: lãnh đạo tự mở được bằng Obsidian, không phụ thuộc DB; sao lưu/chuyển máy
  chỉ là chép thư mục.
- Tách vật lý theo thư mục khiến "đọc chéo" cần một lỗi cố ý ở tầng đường dẫn, dễ chặn và dễ kiểm
  hơn lọc theo cột `don_vi` trong một kho chung.
- Cùng phường nhưng khác lãnh đạo vẫn tách riêng: đúng yêu cầu "chỉ đọc bộ não của chính họ".

## Đường nâng cấp

- Khi số lãnh đạo lớn/cần truy vấn ngữ nghĩa: thêm chỉ mục tìm kiếm **riêng từng vault** (embedding
  lưu trong chính vault hoặc thư mục cùng mã), KHÔNG gộp chỉ mục chung.
- Khi cần dữ liệu dùng chung (văn bản pháp luật công khai): quy trình quản trị nạp bản sao có duyệt
  vào từng vault; viết ADR riêng trước khi làm.
- Chốt stack bot/giao diện/hosting ở ADR-003 (chưa làm).
