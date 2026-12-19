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

## BÀN GIAO PHIÊN GẦN NHẤT (19/12/2026 chiều — ghi đè mỗi phiên)

0. **Phiên giao diện (19/12 chiều):** Bộ não: khối "Nạp vào bộ não — 3 bước" làm cân đối (CSS `.bn-chon.doc`, `.bn-3b .bn-tom` ở `app/web/app.css`; cột 3 = "Xác nhận & nạp"). Ô tìm trên thanh đầu trang BỎ ở `#/bo-nao`, `#/cong-viec`, `#/cai-dat` (danh sách trong `dungVo`, `app/web/app.mjs`, thay bằng `.tk-trong`); còn ở Thông tin. Chưa đo 360/390 px, chưa xem trực quan sau sửa.

1. **Vừa xong (11.3 nhân sự, 133 test xanh):** thêm SĐT + email (chuẩn hóa giữ số 0, +84, Excel rụng 0) · tìm không dấu/theo SĐT · xóa theo chọn/một người/toàn bộ (cần xác nhận khi là đầu mối việc mở) · MỘT nút "Tải file mẫu" = phục vụ `OUTPUT/<mã-đơn-vị>/mau-nhap-nhan-su.xlsx` (có thì dùng, không thì sinh 10 người giả) · xem trước import đủ cột · **sinh nhật hôm nay**: nút đỏ ở Công việc + 3 tin Zalo/người (`config/loi-chuc.json`, bảng `ns_loi_chuc`, `app/web/trang-sn.mjs`) · ẩn khối "Tính năng đang phát triển" ở Tổng quan. Commit gộp cả cụm GĐ 10–11 + 9 vì không tách được (test chạy trên cả cây).
2. **Đang dở:** 8.6 · 8.7 · GĐ 9 (9.9 chờ CEO chọn phương án, ADR-005) · 10.0–10.4, 11.1, 11.2, 11.4 (code+test xong, CHƯA tick: chờ CEO bấm thử) · 0.1c · 0.1e · 0.2 · 0.3 · 1.3 · 2.2 · 3.2 · 5.1.
3. **Chặn NGƯỜI:** CEO nhập thử 10 nhân sự (file mẫu), thử sinh nhật (nhập 1 người sinh hôm nay), sửa 2 dòng trùng SĐT/email trong file mẫu · CEO chốt 9.4/9.9 · nghiệm thu 7.6/7.7 · token/ID Telegram · dữ liệu thật của Phường.
4. **Đã đo, đừng đo lại:** cổng Chính phủ/Nhân Dân/Đà Nẵng/phường KHÔNG có RSS (tin qua `/quet_tin`); Gemini trong GPM sai tài khoản → dùng ChatGPT; ảnh lệch > 6% đặt TRỌN trên nền mờ; máy chủ chạy code CŨ cho đến khi kickstart (đã xin phép lệnh này trong phiên, mỗi phiên phải xin lại).
5. **Cạm bẫy:** `npm run seed:lam-lai` xóa DB thật · `replaceChildren(null)` in "null" → lọc null (`...[a,b].filter(Boolean)`) · test dùng `khoiDongThu` đọc thật `OUTPUT/huong-tra` (không ghi) · ID Drive chỉ ở `config/bo-nao.local.json` · nhiều phiên cùng repo: stage theo đường dẫn.
6. **Vận hành:** web thật launchd `vn.satarobo.lanh-dao-server` (cổng 3940) → https://chutich.agentceo.vn; khởi động lại: `launchctl kickstart -k gui/$(id -u)/vn.satarobo.lanh-dao-server`. **Lệnh:** `node --test tests/` · `npm run check`.

7. **Phiên GĐ 9 — tin tiêu cực (19/12, 135 test xanh):** module `modules/phan-anh/` (bảng `pa_tin`, CHỈ Chủ tịch xem; Văn phòng/Phó chỉ THÊM) + xuất HTML/Word/Excel/PowerPoint/PDF (`xuat/`, Node thuần, PDF qua Chrome ẩn) + lưu bộ não (`bo-nao.nap`, độ mật hạn chế) + tìm CHỈ trong tin chính sách (`/api/chinh-sach/tim`) + bấm thẻ Toàn quốc/Tỉnh/Phường mặc định "Hôm nay" (trống thì hiện tin gần nhất). Quét 4:00 hằng ngày (đổi từ 5:30; plist `vn.satarobo.lanh-dao-quet-tin`): `/quet_tin` rồi `/quet_tin_tieu_cuc`. **Làm tiếp:** xem nhật ký 4:00 sáng 20/12 (`data/tin-ngay/nhat-ky.log`) → nghiệm thu 9.2; chờ CEO chọn phương án mạng xã hội (9.9, `docs/decisions/ADR-005`).
   **Đã đo:** Google News RSS không đăng nhập cho ~50 bài/90 ngày; DuckDuckGo/Bing/FB plugin/cổng góp ý Đà Nẵng (tường lửa) KHÔNG dùng được; API Meta/TikTok chỉ cho nhà nghiên cứu. **Cạm bẫy:** "phường Hương Trà" còn là phường của HUẾ (loại bài huengaynay/Huế); KHÔNG đăng nhập Facebook/GPM để cào (CEO: tránh khóa nick); vietnam.vn chặn máy đọc — đừng vượt chặn; `khoang` "quy" (3 tháng) chỉ có ở tiêu cực, tin chung phải reset về "ngay".

## TRẠNG THÁI (cập nhật 18/12/2026)

### ĐÃ XONG

- Khởi tạo bộ khung dự án (skill `khoi-tao-du-an`): CLAUDE.md, PLAN/PLAN.md, `.claude/`,
  docs/, config/, `scripts/check-structure.mjs` — `node scripts/check-structure.mjs` xanh.
- Bộ não Obsidian cô lập THEO ĐƠN VỊ + vault CHUNG (17/12, ADR-002 thay một phần ADR-001): khuôn `_MAU`/`_MAU_CHUNG`, vault `huong-tra` (Phường Hương Trà) + `CHUNG`, `scripts/tao-don-vi.mjs`, `scripts/kiem-tra-co-lap-nao.mjs` (test dương + âm xanh), rule `co-lap-bo-nao`.
- Điều khiển GPM vẽ ảnh qua ChatGPT (CEO duyệt rule 17/12): `config/gpm.json`, `scripts/gpm/`, `.claude/rules/gpm-dieu-khien.md`.
- Bộ nhận diện "Trợ lý Điều hành" (CEO chốt hướng A chàm–ngọc, không mascot): `config/thuong-hieu.json`, logo SVG/PNG `UI/nhan-dien/logo/`, `scripts/sinh-token-ui.mjs`→`UI/tokens.css`, rule `thuong-hieu.md` + `giao-dien.md`, trang xem `UI/nhan-dien/bo-nhan-dien.html`, mockup `UI/mockup/{hom-nay,admin-khoi-tao}.html` (dữ liệu mẫu).
- Bản chạy thử local Gói A–C + họp + đề xuất quyết định + hỏi–đáp + báo cáo điều hành (17/12): `modules/{core,cong-viec,van-ban,chi-tieu,bao-cao,cuoc-hop,phan-tich}`, `app/` (máy chủ, giao diện, bot, seed), `tests/` 29 test xanh, `scripts/kiem-ranh-gioi-module.mjs`, cổng độ mật chặn mật nhà nước, ẩn danh hóa trước AI, kiểm đối chiếu 6 loại lỗi có nguồn.
- Lộ trình chuyển vào thư mục `PLAN/` (PLAN/PLAN.md).
- GĐ 7 (18/12, PLAN 7.1–7.10): cây phạm vi 3 cấp (ADR-004) + bộ não 3 tầng + bảng tin chính sách (3 phạm vi × 3 mốc, ảnh thật/AI, quét hằng ngày 5:30, tự dọn > 30 ngày) + nạp bộ não (chat/giọng nói/tệp/link/Drive 4:00) + giao diện điện thoại/3D. Đã commit `5303bf2`, đã push.
- `INPUT/`, `OUTPUT/` + symlink `~/TRUYEN_DATA/LANH_DAO_PHUONG_XA/{INPUT,OUTPUT}` (mẫu AGENT_CEO); dữ liệu thật gitignore.

### ĐANG DỞ

- Bản CHẠY THỬ LOCAL đã có (CEO ủy quyền 17/12/2026): chạy `npm run seed:lam-lai && npm start` → http://127.0.0.1:3939 (đăng nhập demo chọn tài khoản MẪU). Code ở `app/` + `modules/`, test `npm test` (29 test), kiểm `npm run check`. Dữ liệu trong `data/` (gitignore) là DỮ LIỆU GIẢ có lỗi cài sẵn.
- Đăng nhập: có đăng nhập THẬT tên + mật khẩu (scrypt, khoá 60s sau 5 lần sai) + đăng nhập demo; tài khoản tạo bằng `scripts/tao-tai-khoan.mjs`; vẫn chỉ 127.0.0.1, chưa đổi mật khẩu/HTTPS.
- Chưa làm / dở (xem PLAN/PLAN.md): 1.3 bot Telegram thật (thiếu token) · 2.2 đo độ chính xác trích xuất trên văn bản thật · 3.2 thử mẫu báo cáo thật · 5.1 kiểm thẩm quyền/thể thức + công cụ nạp/quét CHUNG (0.1e) · xuất .docx đúng mẫu Phường · xác thực thật (hiện là đăng nhập demo, chỉ 127.0.0.1) · AI ngoài (chưa gọi; trích xuất theo luật).

### BƯỚC TIẾP THEO (theo thứ tự)

1. Nghiệm thu 7.6/7.7 (xem bàn giao mục 3) rồi xử lý máy canh ranh giới đang đỏ (bo-nao ghi `cfg_cai_dat`).
2. CEO góp ý giao diện mới; nạp thật (CEO/Phường): phòng/ban + chỉ tiêu năm + mẫu báo cáo + văn bản chỉ đạo không mật → đo lại 2.2 và 3.2.
3. Token bot Telegram các lãnh đạo còn lại + Telegram ID → hoàn tất 1.3; chuyển vault thật sang bố cục 3 tầng khi CEO chốt (hiện bố cục cũ vẫn dùng được).
4. Chốt 4 điểm ADR-003 cho bản thật (CSDL, hosting, nhà cung cấp AI, Zalo) + xác thực thật; cân nhắc chuyển repo GitHub sang Private.

### CHỜ NGOÀI (thiếu key/env/dịch vụ — ghi vào đây rồi làm tiếp, đừng dừng)

- (Đã gỡ) RSS: các cổng chính thống không có RSS — tin hằng ngày qua `/quet_tin`; vẽ ảnh AI chạy được trên Mac mini (GPM + ChatGPT).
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
| 18/12/2026 | Tin phường KHÔNG lấy từ cổng điện tử của phường; lấy báo/cổng chính thống khác; tin > 30 ngày tự xóa; quét tối đa 6/6/6 mỗi ngày — `.claude/rules/nguon-tin-phuong-xa.md` | CEO chốt 18/12/2026: tránh trùng, tiết kiệm tài nguyên; áp cho mọi phường |
| 18/12/2026 | Ảnh thật đặt TRỌN khung 16:9 (cắt nhẹ chỉ khi lệch ≤ 6%); ảnh AI vẽ bằng ChatGPT/GPM steg.owner, luôn có nhãn AI | bài học AGENT_CEO: cắt giữa làm mất đầu người; CEO duyệt 18/12 |
| 18/12/2026 | Độ mật chỉ còn 2 mức hiển thị: Chung / Chỉ Chủ tịch | "Nội bộ" và "Thường" không khác nhau về ai xem — CEO muốn gọn |
| 17/12/2026 | Dùng bộ khung chuẩn từ skill `khoi-tao-du-an` | Tái dùng hệ điều hành đã kiểm chứng: não 4 tầng, nghiệm thu bằng DEMO, decision log, sổ sẹo |
| 17/12/2026 | CHUNG nạp thủ công + quét nguồn công khai của Nhà nước (qua hàng chờ duyệt); nội dung `mat` của đơn vị chỉ Chủ tịch xem; admin chỉ cấu hình, đọc nội dung phải "mở khóa khẩn cấp" có nhật ký + báo Chủ tịch — ADR-002 | CEO chốt 17/12/2026 |
| 17/12/2026 | Phương án ứng dụng cho Chủ tịch phường: "Nhiệm vụ" là xương sống; số liệu do code tính, AI chỉ trích xuất/diễn đạt; có nguồn mọi nhận định; mật nhà nước bị chặn ở cổng nạp; lộ trình Gói A–F (A–C là lõi); thêm module `chi-tieu`, `cuoc-hop`, `phan-tich` | CEO duyệt phương án 17/12/2026 (nguồn: 2 tài liệu của Phường) |
| 18/12/2026 | Đăng nhập thật bằng tên đăng nhập + mật khẩu băm scrypt; mật khẩu bản rõ chỉ ở OUTPUT (gitignore) | CEO muốn đăng nhập thật trên máy local |
| 17/12/2026 | Thương hiệu "Trợ lý Điều hành", hướng A chàm–ngọc, không mascot; GPM dùng chung hồ sơ "gpm tool", ChatGPT = SataRobocs2 | CEO chốt 17/12/2026 |

## CẢNH BÁO / CẠM BẪY (đã trả giá, đừng lặp lại)

- **Máy canh cô lập từng bắt lỗi giả trong chính văn bản quy tắc** (ví dụ link thoát vault viết nguyên văn bị coi là vi phạm): ví dụ trong ghi chú vault phải mô tả bằng lời, không viết cú pháp link thoát.
- **Repo GitHub CÔNG KHAI: không đưa ID/URL chia sẻ (thư mục Drive…), token, dữ liệu thật vào tệp được commit** — để ở `config/*.local.json`/env (gitignore); gitleaks chặn commit là đúng, đừng `--no-verify`.
- (chưa có thêm — mỗi lần trả giá, ghi 1 dòng: **bài học in đậm** + vì sao, để session sau
  không lặp lại)
