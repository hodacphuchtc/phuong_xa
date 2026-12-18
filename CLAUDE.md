# LÃNH ĐẠO PHƯỜNG XÃ

## GUARDRAILS (tuân thủ tuyệt đối)

1. KHÔNG đọc/ghi/in `.env*`, `secrets/**`, token, key, password.
2. Dữ liệu cá nhân/nhạy cảm của người dùng cuối: không đưa vào prompt/log/seed/output.
3. Không chạy production/migration/deploy khi chưa duyệt.
4. Tuân thủ `.claude/rules/module-boundaries.md` — vi phạm ranh giới module là lỗi
   nghiêm trọng, dừng lại và hỏi.
5. Ngôn ngữ giao diện/tài liệu: Tiếng Việt (chi tiết: `.claude/rules/ngon-ngu-ui.md`).
6. **Cô lập bộ não:** mỗi phường/xã một vault Obsidian (`BO_NAO/<mã-đơn-vị>/`) + một vault CHUNG chỉ-đọc (`BO_NAO/CHUNG/`); lãnh đạo chỉ đọc vault đơn vị mình + vault chung của các cấp trên trực tiếp (thành phố, cả nước — ADR-004); CẤM đọc chéo giữa phường/xã; admin đọc nội dung riêng được nhưng luôn có nhật ký. Không mở nội dung `BO_NAO/<mã>/`, `INPUT/<mã>/`, `OUTPUT/<mã>/` trừ khi được yêu cầu rõ. Chi tiết: `.claude/rules/co-lap-bo-nao.md`.

## DỰ ÁN

Hệ thống hỗ trợ lãnh đạo phường/xã điều hành.
Nguồn yêu cầu: `docs/brd/`. Lộ trình thi công: `PLAN/PLAN.md` (thư mục `PLAN/`) (checkbox, khuôn 4 dòng).
Mỗi phường/xã có 1 bộ não Obsidian riêng (`BO_NAO/<mã-đơn-vị>/`, kèm vault CHUNG cho văn bản Nhà nước); có giao diện Quản trị (admin) và giao diện Lãnh đạo; mỗi lãnh đạo có 1 bot Telegram riêng. Dữ liệu vào/ra: `INPUT/`, `OUTPUT/` (liên kết `~/TRUYEN_DATA/LANH_DAO_PHUONG_XA/` để chuyển giữa Mac Air ↔ Mac mini).
Quyết định kiến trúc: `docs/decisions/ADR-*`. Stack bản chạy thử: Node ≥ 22.5 không gói ngoài + SQLite có sẵn (ADR-003, `.claude/rules/tech-defaults.md`).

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
- Thi công theo PLAN/PLAN.md kiểu GÓI: xong MỘT hạng mục → tick checkbox (CHỈ khi đã kiểm
  chứng) → báo cáo 3 dòng (đã làm / kiểm chứng / tiếp theo) → đi tiếp, KHÔNG dừng chờ;
  báo cáo tổng hợp cuối gói; chỉ dừng ở điểm DỪNG BẮT BUỘC.
- Quy trình 6 bước theo handle: `/B1_y_tuong` → `/B2_lo_trinh` → `/B3_thi_cong` →
  `/B4_nghiem_thu` → `/B5_luu_code` → `/B6_trien_khai` + `/B6_xuat_ban`.
  Phát triển & test trên LOCAL; chỉ `/B6_xuat_ban` mới đưa lên môi trường thật (cổng
  2 lớp qua Preview).
- Đầu phiên dùng `/mo_session`, cuối phiên dùng `/dong_session`.
- Chi tiết: `.claude/rules/` (workflow, security, module-boundaries, co-lap-bo-nao, tech-defaults,
  ngon-ngu-ui).

## BÀN GIAO PHIÊN GẦN NHẤT (18/12/2026 — ghi đè mỗi phiên)

1. **Vừa xong (CHƯA commit):** GĐ 7 — cây phạm vi 3 cấp (ADR-004), bộ não 3 tầng + máy canh, module `chinh-sach`, giao diện trang tin 3 tab (cả nước · thành phố · phường) kiểu cổng tin + bài chi tiết có "Trích dẫn nguồn". `npm run check` xanh (60 test). **DB THẬT** (đã sao lưu `data/sao-luu/app-truoc-gan-cay-*.db`): gán huong-tra → da-nang → vn; nạp **18 tin thật** (5 cả nước · 8 Đà Nẵng · 5 Hương Trà) vào HÀNG CHỜ, link đã kiểm sống 18/18.
2. **Đang dở:** 7.3 (chờ CEO duyệt 18 tin) · 7.4 (vẽ ảnh GPM) + 1.3 · 2.2 · 3.2 · 5.1 · 0.1c · 0.1e.
3. **Chặn:** NGƯỜI — bấm "Duyệt tất cả" ở Quản trị → Tin chính sách; khởi động lại server để chạy mã mới; chuyển vault thật sang bố cục mới (chưa — CEO chọn "chưa chuyển"); CEO bấm thử. NGOÀI — Mac mini + GPM (ảnh); token bot Telegram. Cổng Chính phủ/Đà Nẵng/Nhân Dân KHÔNG có RSS → không quét tự động được, tin hằng ngày do quản trị nạp (`node scripts/chinh-sach/nap-tin-that.mjs <tệp.json> --ghi`) hoặc nhập tay trên giao diện.
4. **Đã đo, đừng đo lại:** npm run check 60/60 · trang tin soi trên trình duyệt thật (tab, chi tiết, trích dẫn) · 18/18 link sống.
5. **Lịch quét tin (CEO chốt 18/12):** mỗi ngày TRƯỚC 7h, tối đa 5 cả nước + 5 thành phố + 10 phường; tin sạch từ nguồn chính thống tự hiện (có nhật ký). LaunchAgent `vn.satarobo.lanh-dao-quet-tin` (5:30, ngoài thư mục dự án) gọi `claude -p "/quet_tin"` qua `scripts/chinh-sach/chay-quet-ngay.sh`; nhật ký `data/tin-ngay/nhat-ky.log`. Tắt: `launchctl bootout gui/$(id -u)/vn.satarobo.lanh-dao-quet-tin`.
6. **18/12 tối — thêm:** giao diện ĐIỆN THOẠI rà soát toàn bộ (thanh tab dưới có nhãn, bảng→thẻ, hộp thoại toàn màn); Chính sách là trang MẶC ĐỊNH; ảnh THẬT cắt 16:9 (20/21 tin); module `bo-nao` (nạp chat/giọng nói/tệp/link + Drive 4:00 + nút nạp ngay, LaunchAgent `vn.satarobo.lanh-dao-nap-bo-nao`); ảnh AI vẽ bằng ChatGPT/GPM steg.owner theo cách AGENT_CEO (đã vẽ thử OK); ảnh thật đặt trọn khung 16:9 trên nền mờ (không cắt đầu). **Drive ĐÃ KẾT NỐI** (thư mục công khai BO_NAO, hiện rỗng; không xóa được tệp trên Drive — dùng sổ id chống nạp lại). Giao diện thiết kế lại (menu 5 mục chính + Thêm, thẻ nhanh, 3D, độ mật 2 mức). **Chờ NGƯỜI:** thả thử 1 tệp vào Drive để nghiệm thu; khởi động lại máy chủ (`launchctl kickstart -k gui/$(id -u)/vn.satarobo.lanh-dao-server`).
7. **18/12 tối (3):** Chính sách = 3 phạm vi 3D + 3 mốc (Hôm nay/1 tuần/1 tháng) ≤ 6 tin; quét 6/6/6 mỗi ngày; tin > 30 ngày TỰ XÓA; tin phường KHÔNG lấy từ cổng phường (xem `.claude/rules/nguon-tin-phuong-xa.md`, áp cho phường mới). **Cảnh báo:** `modules/bo-nao/index.mjs` đang bị một phiên khác sửa (liên kết Drive từng đơn vị, ghi bảng `cfg_cai_dat` của core) → `npm run check` ĐỎ ở máy canh ranh giới module (test vẫn xanh 76/76) — chưa xử lý, cần thống nhất với phiên đó.
8. **Cạm bẫy:** `npm run seed:lam-lai` xóa cả DB → mất tài khoản thật. Server cũ (`node app/server.mjs`, cổng 3939) đang chạy mã CŨ — tắt và chạy lại. `thu-nghiem` trong DB thật chưa có cha (là đơn vị mẫu). Tin thật ghi tóm tắt bằng lời hệ thống, không chép nguyên văn; tin dự thảo ghi rõ "Dự thảo". Admin chỉ đọc thẳng ở module chinh-sach.
7. **Vận hành web thật (19/12/2026):** server chạy bằng launchd `~/Library/LaunchAgents/vn.satarobo.lanh-dao-server.plist` (cổng 3940, `CHE_DO_CONG_KHAI=1` tắt đăng nhập demo, token bot Chủ tịch nằm trong plist quyền 600) → https://chutich.agentceo.vn (tunnel `mac-mini`, host khai ở `AGENT_ADMIN/config/ten-mien.json`). Dừng/chạy: `launchctl bootout|bootstrap gui/$(id -u) <plist>`. Tài khoản `admin`, `ct.huongtra`… — mật khẩu ở `OUTPUT/huong-tra/tai-khoan-dang-nhap.txt`; ghi chú đăng nhập trong bộ não chỉ Chủ tịch + admin hỏi được. Telegram admin: chờ ID + token bot riêng.
9. **Lệnh:** `npm run check` · `node scripts/chinh-sach/nap-tin-that.mjs` (chạy thử, kiểm link) · `node scripts/gan-cay-don-vi.mjs` (chạy thử).

## TRẠNG THÁI (cập nhật 18/12/2026)

### ĐÃ XONG

- Khởi tạo bộ khung dự án (skill `khoi-tao-du-an`): CLAUDE.md, PLAN/PLAN.md, `.claude/`,
  docs/, config/, `scripts/check-structure.mjs` — `node scripts/check-structure.mjs` xanh.
- Bộ não Obsidian cô lập THEO ĐƠN VỊ + vault CHUNG (17/12, ADR-002 thay một phần ADR-001): khuôn `_MAU`/`_MAU_CHUNG`, vault `huong-tra` (Phường Hương Trà) + `CHUNG`, `scripts/tao-don-vi.mjs`, `scripts/kiem-tra-co-lap-nao.mjs` (test dương + âm xanh), rule `co-lap-bo-nao`.
- Điều khiển GPM vẽ ảnh qua ChatGPT (CEO duyệt rule 17/12): `config/gpm.json`, `scripts/gpm/`, `.claude/rules/gpm-dieu-khien.md`.
- Bộ nhận diện "Trợ lý Điều hành" (CEO chốt hướng A chàm–ngọc, không mascot): `config/thuong-hieu.json`, logo SVG/PNG `UI/nhan-dien/logo/`, `scripts/sinh-token-ui.mjs`→`UI/tokens.css`, rule `thuong-hieu.md` + `giao-dien.md`, trang xem `UI/nhan-dien/bo-nhan-dien.html`, mockup `UI/mockup/{hom-nay,admin-khoi-tao}.html` (dữ liệu mẫu).
- Bản chạy thử local Gói A–C + họp + đề xuất quyết định + hỏi–đáp + báo cáo điều hành (17/12): `modules/{core,cong-viec,van-ban,chi-tieu,bao-cao,cuoc-hop,phan-tich}`, `app/` (máy chủ, giao diện, bot, seed), `tests/` 29 test xanh, `scripts/kiem-ranh-gioi-module.mjs`, cổng độ mật chặn mật nhà nước, ẩn danh hóa trước AI, kiểm đối chiếu 6 loại lỗi có nguồn.
- Lộ trình chuyển vào thư mục `PLAN/` (PLAN/PLAN.md).
- GĐ 7 (18/12): cây phạm vi 3 cấp + bộ não 3 tầng + module `chinh-sach` + giao diện Chính sách (xem PLAN 7.1–7.5; ADR-004).
- `INPUT/`, `OUTPUT/` + symlink `~/TRUYEN_DATA/LANH_DAO_PHUONG_XA/{INPUT,OUTPUT}` (mẫu AGENT_CEO); dữ liệu thật gitignore.

### ĐANG DỞ

- Bản CHẠY THỬ LOCAL đã có (CEO ủy quyền 17/12/2026): chạy `npm run seed:lam-lai && npm start` → http://127.0.0.1:3939 (đăng nhập demo chọn tài khoản MẪU). Code ở `app/` + `modules/`, test `npm test` (29 test), kiểm `npm run check`. Dữ liệu trong `data/` (gitignore) là DỮ LIỆU GIẢ có lỗi cài sẵn.
- Đăng nhập: có đăng nhập THẬT tên + mật khẩu (scrypt, khoá 60s sau 5 lần sai) + đăng nhập demo; tài khoản tạo bằng `scripts/tao-tai-khoan.mjs`; vẫn chỉ 127.0.0.1, chưa đổi mật khẩu/HTTPS.
- Chưa làm / dở (xem PLAN/PLAN.md): 1.3 bot Telegram thật (thiếu token) · 2.2 đo độ chính xác trích xuất trên văn bản thật · 3.2 thử mẫu báo cáo thật · 5.1 kiểm thẩm quyền/thể thức + công cụ nạp/quét CHUNG (0.1e) · xuất .docx đúng mẫu Phường · xác thực thật (hiện là đăng nhập demo, chỉ 127.0.0.1) · AI ngoài (chưa gọi; trích xuất theo luật).

### BƯỚC TIẾP THEO (theo thứ tự)

1. CEO bấm thử bản local (README.md mục "Chạy thử") rồi góp ý — đặc biệt trang Hôm nay, Công việc, Văn bản (nạp + duyệt đề xuất), Chỉ tiêu, Báo cáo (đối chiếu/đánh giá phòng/xuất báo cáo), Trợ lý.
2. Nạp thật (CEO/Phường): danh sách phòng/ban + chỉ tiêu năm + mẫu báo cáo + văn bản chỉ đạo không mật → đo lại 2.2 và 3.2 bằng dữ liệu Phường (đã xóa nhạy cảm).
3. Token bot Telegram + Telegram ID lãnh đạo → hoàn tất 1.3.
4. Điền hồ sơ thật cho vault `huong-tra`; nạp văn bản Nhà nước vào `CHUNG` (0.1e).
5. Chốt 4 điểm ADR-003 cho bản thật (CSDL, hosting, nhà cung cấp AI, Zalo) + xác thực thật trước khi cho người dùng thật vào.

### CHỜ NGOÀI (thiếu key/env/dịch vụ — ghi vào đây rồi làm tiếp, đừng dừng)

- URL kênh RSS chính thống để quét tin chính sách (Cổng Chính phủ, cổng thành phố Đà Nẵng…) — điền vào `config/nguon-tin.json` rồi bật `bat:true`; Mac mini + hồ sơ GPM để vẽ ảnh minh họa tin.
- Danh sách lãnh đạo Phường Hương Trà (tên, chức vụ, Telegram user id) — để cấp quyền + allowlist bot.
- Token bot Telegram cho các lãnh đạo CÒN LẠI (BotFather) — bot Chủ tịch @CT_Huong_Tra_Bot đã có (token cần xoay vì lộ); điền vào env, không đưa vào repo.
- Chốt cho BẢN THẬT (ADR-003, 4 điểm — CSDL, hosting, nhà cung cấp AI, Zalo) + xác thực thật. Bản chạy thử local không cần.
- Từ Phường Hương Trà (đã xóa nhạy cảm): danh sách phòng/ban + người đứng đầu · danh mục chỉ tiêu KT–XH năm · 3–5 mẫu báo cáo các phòng · 10–20 văn bản chỉ đạo không mật — để làm Gói A–C.
- CEO xác nhận: AI chạy qua API chỉ với tài liệu không mật; người nhập liệu chính = Văn phòng.

## QUYẾT ĐỊNH QUAN TRỌNG

| Ngày | Quyết định | Lý do |
| ---- | ---------- | ----- |
| 17/12/2026 | Vault Obsidian THEO ĐƠN VỊ (phường/xã) + vault CHUNG chỉ-đọc, cô lập 3 lớp — ADR-002 (thay một phần ADR-001); admin/lãnh đạo tách giao diện | CEO yêu cầu: dữ liệu mật giữa phường/xã, cấm đọc chéo |
| 18/12/2026 | Cây phạm vi 3 cấp (cả nước → thành phố → phường) + admin ĐỌC THẲNG nội dung riêng (có nhật ký, Chủ tịch xem được) — ADR-004; Hương Trà thuộc Đà Nẵng; tin chính sách chỉ quét từ cổng chính thống, qua hàng chờ duyệt | CEO duyệt plan 18/12/2026 |
| 17/12/2026 | Dùng bộ khung chuẩn từ skill `khoi-tao-du-an` | Tái dùng hệ điều hành đã kiểm chứng: não 4 tầng, nghiệm thu bằng DEMO, decision log, sổ sẹo |
| 17/12/2026 | CHUNG nạp thủ công + quét nguồn công khai của Nhà nước (qua hàng chờ duyệt); nội dung `mat` của đơn vị chỉ Chủ tịch xem; admin chỉ cấu hình, đọc nội dung phải "mở khóa khẩn cấp" có nhật ký + báo Chủ tịch — ADR-002 | CEO chốt 17/12/2026 |
| 17/12/2026 | Phương án ứng dụng cho Chủ tịch phường: "Nhiệm vụ" là xương sống; số liệu do code tính, AI chỉ trích xuất/diễn đạt; có nguồn mọi nhận định; mật nhà nước bị chặn ở cổng nạp; lộ trình Gói A–F (A–C là lõi); thêm module `chi-tieu`, `cuoc-hop`, `phan-tich` | CEO duyệt phương án 17/12/2026 (nguồn: 2 tài liệu của Phường) |
| 18/12/2026 | Đăng nhập thật bằng tên đăng nhập + mật khẩu băm scrypt; mật khẩu bản rõ chỉ ở OUTPUT (gitignore) | CEO muốn đăng nhập thật trên máy local |
| 17/12/2026 | Thương hiệu "Trợ lý Điều hành", hướng A chàm–ngọc, không mascot; GPM dùng chung hồ sơ "gpm tool", ChatGPT = SataRobocs2 | CEO chốt 17/12/2026 |

## CẢNH BÁO / CẠM BẪY (đã trả giá, đừng lặp lại)

- **Máy canh cô lập từng bắt lỗi giả trong chính văn bản quy tắc** (ví dụ link thoát vault viết nguyên văn bị coi là vi phạm): ví dụ trong ghi chú vault phải mô tả bằng lời, không viết cú pháp link thoát.
- (chưa có thêm — mỗi lần trả giá, ghi 1 dòng: **bài học in đậm** + vì sao, để session sau
  không lặp lại)
