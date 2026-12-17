# LÃNH ĐẠO PHƯỜNG XÃ

## GUARDRAILS (tuân thủ tuyệt đối)

1. KHÔNG đọc/ghi/in `.env*`, `secrets/**`, token, key, password.
2. Dữ liệu cá nhân/nhạy cảm của người dùng cuối: không đưa vào prompt/log/seed/output.
3. Không chạy production/migration/deploy khi chưa duyệt.
4. Tuân thủ `.claude/rules/module-boundaries.md` — vi phạm ranh giới module là lỗi
   nghiêm trọng, dừng lại và hỏi.
5. Ngôn ngữ giao diện/tài liệu: Tiếng Việt (chi tiết: `.claude/rules/ngon-ngu-ui.md`).
6. **Cô lập bộ não:** mỗi phường/xã một vault Obsidian (`BO_NAO/<mã-đơn-vị>/`) + một vault CHUNG chỉ-đọc (`BO_NAO/CHUNG/`); lãnh đạo chỉ đọc vault đơn vị mình + CHUNG; CẤM đọc chéo giữa phường/xã. Không mở nội dung `BO_NAO/<mã>/`, `INPUT/<mã>/`, `OUTPUT/<mã>/` trừ khi được yêu cầu rõ. Chi tiết: `.claude/rules/co-lap-bo-nao.md`.

## DỰ ÁN

Hệ thống hỗ trợ lãnh đạo phường/xã điều hành.
Nguồn yêu cầu: `docs/brd/`. Lộ trình thi công: `PLAN.md` gốc dự án (checkbox, khuôn 4 dòng).
Mỗi phường/xã có 1 bộ não Obsidian riêng (`BO_NAO/<mã-đơn-vị>/`, kèm vault CHUNG cho văn bản Nhà nước); có giao diện Quản trị (admin) và giao diện Lãnh đạo; mỗi lãnh đạo có 1 bot Telegram riêng. Dữ liệu vào/ra: `INPUT/`, `OUTPUT/` (liên kết `~/TRUYEN_DATA/LANH_DAO_PHUONG_XA/` để chuyển giữa Mac Air ↔ Mac mini).
Quyết định kiến trúc: `docs/decisions/ADR-*`. Stack: (chưa chốt — điền khi bắt đầu code).

## QUYỀN TỰ CHỦ (đã được cấp)

- Mọi thao tác TRONG thư mục dự án (chạy lệnh, sửa file, test/build): tự làm, KHÔNG hỏi lại.
- NGOẠI LỆ = DỪNG BẮT BUỘC (mọi mode): commit/push · deploy · migration production ·
  ghi/xóa DỮ LIỆU THẬT · tác động ra ngoài thư mục dự án · việc ngoài plan đã duyệt —
  và phải nói rõ làm gì, vì sao cần duyệt. Chi tiết: `.claude/rules/workflow.md`.

## XỬ LÝ MÂU THUẪN CHỈ DẪN

- Một skill/rule nói khác plan hiện hành hoặc CLAUDE.md → DỪNG, trình bày cả hai phía,
  hỏi tôi. Không tự chọn, không tự hoà giải, không "tổng hợp cả hai".

## QUY TẮC LÀM VIỆC

- Trước khi sửa code trong module nào: ĐỌC `OVERVIEW.md` của module đó.
- Mode do máy tự phân tích rồi báo 1 dòng `Mode: <plan|tự chạy|hỏi> — vì <lý do>`;
  ma trận R-cao/C-cao ở `.claude/rules/workflow.md`.
- Hằng số/ngưỡng nghiệp vụ: đọc từ `config/`, không hardcode.
- Sau build: chạy test/build thật, không xác nhận suông.
- Thi công theo PLAN.md kiểu GÓI: xong MỘT hạng mục → tick checkbox (CHỈ khi đã kiểm
  chứng) → báo cáo 3 dòng (đã làm / kiểm chứng / tiếp theo) → đi tiếp, KHÔNG dừng chờ;
  báo cáo tổng hợp cuối gói; chỉ dừng ở điểm DỪNG BẮT BUỘC.
- Quy trình 6 bước theo handle: `/B1_y_tuong` → `/B2_lo_trinh` → `/B3_thi_cong` →
  `/B4_nghiem_thu` → `/B5_luu_code` → `/B6_trien_khai` + `/B6_xuat_ban`.
  Phát triển & test trên LOCAL; chỉ `/B6_xuat_ban` mới đưa lên môi trường thật (cổng
  2 lớp qua Preview).
- Đầu phiên dùng `/mo_session`, cuối phiên dùng `/dong_session`.
- Chi tiết: `.claude/rules/` (workflow, security, module-boundaries, co-lap-bo-nao, tech-defaults,
  ngon-ngu-ui).

## TRẠNG THÁI (cập nhật 17/12/2026)

### ĐÃ XONG

- Khởi tạo bộ khung dự án (skill `khoi-tao-du-an`): CLAUDE.md, PLAN.md, `.claude/`,
  docs/, config/, `scripts/check-structure.mjs` — `node scripts/check-structure.mjs` xanh.
- Bộ não Obsidian cô lập THEO ĐƠN VỊ + vault CHUNG (17/12, ADR-002 thay một phần ADR-001): khuôn `_MAU`/`_MAU_CHUNG`, vault `huong-tra` (Phường Hương Trà) + `CHUNG`, `scripts/tao-don-vi.mjs`, `scripts/kiem-tra-co-lap-nao.mjs` (test dương + âm xanh), rule `co-lap-bo-nao`.
- Điều khiển GPM vẽ ảnh qua ChatGPT (CEO duyệt rule 17/12): `config/gpm.json`, `scripts/gpm/`, `.claude/rules/gpm-dieu-khien.md`.
- Bộ nhận diện "Trợ lý Điều hành" (CEO chốt hướng A chàm–ngọc, không mascot): `config/thuong-hieu.json`, logo SVG/PNG `UI/nhan-dien/logo/`, `scripts/sinh-token-ui.mjs`→`UI/tokens.css`, rule `thuong-hieu.md` + `giao-dien.md`, trang xem `UI/nhan-dien/bo-nhan-dien.html`, mockup `UI/mockup/{hom-nay,admin-khoi-tao}.html` (dữ liệu mẫu).
- `INPUT/`, `OUTPUT/` + symlink `~/TRUYEN_DATA/LANH_DAO_PHUONG_XA/{INPUT,OUTPUT}` (mẫu AGENT_CEO); dữ liệu thật gitignore.

### ĐANG DỞ

- Chưa có — dự án vừa khởi tạo, chưa bắt đầu hạng mục nào.

### BƯỚC TIẾP THEO (theo thứ tự)

1. Điền hồ sơ thật cho vault `huong-tra` (thông tin căn bản, chính sách riêng, lãnh đạo) — do CEO/admin tự nhập; nạp văn bản Nhà nước vào `CHUNG`; thêm phường/xã bằng `scripts/tao-don-vi.mjs`.
1b. CEO đọc duyệt BRD `docs/brd/tro-ly-dieu-hanh-chu-tich-phuong.md` (đã viết nháp 17/12) và chốt ADR-003 (stack) — rồi thi công Gói A (PLAN GĐ1).
2. PLAN GĐ1–3 (Gói A–C) đã lập khuôn (a)–(e); Gói D–F lập sau khi A–C nghiệm thu.
3. Chốt stack vào `.claude/rules/tech-defaults.md` + ADR-003 (stack).

### CHỜ NGOÀI (thiếu key/env/dịch vụ — ghi vào đây rồi làm tiếp, đừng dừng)

- Danh sách lãnh đạo Phường Hương Trà (tên, chức vụ, Telegram user id) — để cấp quyền + allowlist bot.
- Token bot Telegram cho MỖI lãnh đạo (BotFather) — để chạy bot riêng; điền vào env, không đưa vào repo.
- Chốt stack bot/giao diện/hosting (ADR-003: 4 điểm — CSDL, hosting, nhà cung cấp AI, Zalo) — để bắt đầu code.
- Từ Phường Hương Trà (đã xóa nhạy cảm): danh sách phòng/ban + người đứng đầu · danh mục chỉ tiêu KT–XH năm · 3–5 mẫu báo cáo các phòng · 10–20 văn bản chỉ đạo không mật — để làm Gói A–C.
- CEO xác nhận: AI chạy qua API chỉ với tài liệu không mật; người nhập liệu chính = Văn phòng.

## QUYẾT ĐỊNH QUAN TRỌNG

| Ngày | Quyết định | Lý do |
| ---- | ---------- | ----- |
| 17/12/2026 | Vault Obsidian THEO ĐƠN VỊ (phường/xã) + vault CHUNG chỉ-đọc, cô lập 3 lớp — ADR-002 (thay một phần ADR-001); admin/lãnh đạo tách giao diện | CEO yêu cầu: dữ liệu mật giữa phường/xã, cấm đọc chéo |
| 17/12/2026 | Dùng bộ khung chuẩn từ skill `khoi-tao-du-an` | Tái dùng hệ điều hành đã kiểm chứng: não 4 tầng, nghiệm thu bằng DEMO, decision log, sổ sẹo |
| 17/12/2026 | CHUNG nạp thủ công + quét nguồn công khai của Nhà nước (qua hàng chờ duyệt); nội dung `mat` của đơn vị chỉ Chủ tịch xem; admin chỉ cấu hình, đọc nội dung phải "mở khóa khẩn cấp" có nhật ký + báo Chủ tịch — ADR-002 | CEO chốt 17/12/2026 |
| 17/12/2026 | Phương án ứng dụng cho Chủ tịch phường: "Nhiệm vụ" là xương sống; số liệu do code tính, AI chỉ trích xuất/diễn đạt; có nguồn mọi nhận định; mật nhà nước bị chặn ở cổng nạp; lộ trình Gói A–F (A–C là lõi); thêm module `chi-tieu`, `cuoc-hop`, `phan-tich` | CEO duyệt phương án 17/12/2026 (nguồn: 2 tài liệu của Phường) |
| 17/12/2026 | Thương hiệu "Trợ lý Điều hành", hướng A chàm–ngọc, không mascot; GPM dùng chung hồ sơ "gpm tool", ChatGPT = SataRobocs2 | CEO chốt 17/12/2026 |

## CẢNH BÁO / CẠM BẪY (đã trả giá, đừng lặp lại)

- **Máy canh cô lập từng bắt lỗi giả trong chính văn bản quy tắc** (ví dụ link thoát vault viết nguyên văn bị coi là vi phạm): ví dụ trong ghi chú vault phải mô tả bằng lời, không viết cú pháp link thoát.
- (chưa có thêm — mỗi lần trả giá, ghi 1 dòng: **bài học in đậm** + vì sao, để session sau
  không lặp lại)
