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

## BÀN GIAO PHIÊN GẦN NHẤT (25/12/2026 — ghi đè mỗi phiên)

1. **Vừa xong:** (a) tra cứu + tải văn bản pháp luật cho Chủ tịch phường (73 đầu văn bản, 68 có tệp chính, 121 tệp) vào `OUTPUT/CHUNG/van-ban-phap-luat/{quoc-gia,da-nang}/` + `OUTPUT/huong-tra/van-ban-phap-luat/` (gitignore, KHÔNG thuộc hạng mục PLAN). **Chưa nạp bộ não.** (b) đã push `e63d514`: máy chủ dự phòng khi chưa đăng nhập (đã cài, CHƯA nghiệm thu — `docs/sop/KHOI-DONG-LAI-MAY.md`).
2. **Đang dở:** (a) văn bản pháp luật — chờ CEO quyết 3 việc trong `OUTPUT/huong-tra/van-ban-phap-luat/BAO-CAO-PHUONG-AN-BO-NAO.md` mục 5 (đợt 1: 38 văn bản, 33 tách đủ Điều; đổi sang 1 Điều = 1 ghi chú + nâng xếp hạng tìm; bố cục 3 tầng). Danh mục: `DANH-MUC-VAN-BAN.csv`. (b) **phiên Claude khác đang làm GĐ 13/14** (`modules/bo-nao/`, `modules/core/mau/`, PLAN.md chưa commit) — đừng gom. (c) cũ: icon 3D · 8.6 · 8.7 · 9.9 · 0.1c · 0.1e · 0.2 · 0.3 · 1.3 · 2.2 · 3.2 · 5.1 · đo 360/390 px; còn `window.confirm` ở `trang-ns.mjs`, `trang-gf.mjs`.
3. **Chặn NGƯỜI/NGOÀI:** 3 quyết định ở mục 2a · nghiệm thu GĐ 10–14 trên web thật · khởi động lại không đăng nhập để nghiệm thu máy chủ dự phòng · token Telegram · email tài khoản (8.7) · chốt 9.4/9.9 · dữ liệu thật của Phường.
4. **Đã đo, đừng đo lại:** thử 10 câu hỏi (đúng văn bản đầu / top 5): 1 văn bản = 1 ghi chú 1/10, 4/10; tách theo Điều 4/10, 7/10; thêm xếp hạng BM25 (mô phỏng) 7/10, 10/10. Bản quét của Chính phủ/Đảng OCR được bằng Vision `vi-VT` tại chỗ. Claude nền đọc 1 PDF ~10 giây; cổng nhà nước không có RSS; Google News RSS ~50 bài/90 ngày.
5. **Cạm bẫy:** (a) **NĐ 129, 128, 120/2025 + QĐ 91/2026 Đà Nẵng hết hạn 01/3/2027; Luật NSNN 59/2026 hiệu lực 01/01/2027 (chưa có văn bản gốc).** (b) macOS không phân biệt hoa/thường: tạo `BO_NAO/chung/tinh-tp/...` sẽ lọt vào `BO_NAO/CHUNG` → phường nào cũng đọc; phải chuyển 3 tầng trước. (c) PDF luật có chữ Unicode tách dấu + số chú thích trước "Điều" → chuẩn hóa NFKC, kiểm dãy Điều liên tục; docx Công báo đọc bằng `unzip -p f 'word*document.xml'`. (d) `cv-tab`/`cv-tabs` là lớp có sẵn; hộp thoại phải trên `.menu`. (e) lệnh thử đặt `KHONG_GHI_BO_NAO=1`; `seed:lam-lai` xóa DB thật; mẫu `config/loi-chuc.json` sửa xong phải kickstart. (f) không đăng nhập FB/GPM để cào. (g) không có `npm run plan:tien-do`.
6. **Lệnh:** `npm run check` · `launchctl kickstart -k gui/$(id -u)/vn.satarobo.lanh-dao-server` (cổng 3940) · xem `data/giam-sat.log`, `data/du-phong.log`.
7. **Phiên vận hành 25/12 (song song):** (a) **hệ thống DÙNG THẬT** — đã xóa dữ liệu thử (nhân sự, công việc, chỉ tiêu, báo cáo, họp, văn bản) và đơn vị thử; chỉ còn 3 tài khoản hoạt động (quản trị + 2 quyền Chủ tịch), 5 tài khoản phó/văn phòng/trưởng phòng đã KHÓA (`hoat_dong=0`, mở lại được) → 8.7 chỉ cần khi mở lại; bản sao trước khi xóa `data/sao-luu/truoc-don-20261225/`; 5 ghi chú bộ não cũ GIỮ (CEO: dữ liệu thật). (b) Web không tự lên sau khởi động vì **tự đăng nhập không chạy** (25/12: bật 11:25, đăng nhập 15:29, chưa rõ vì sao) → máy chủ dự phòng đã cài, nghiệm thu = khởi động lại, không đăng nhập, mở web bằng 4G.


## TRẠNG THÁI (cập nhật 25/12/2026)

**Đã xong:** bộ khung dự án · cô lập bộ não theo cây 3 cấp (ADR-002/004) · thương hiệu + giao diện điện thoại · web thật chutich.agentceo.vn (cổng 3940, giám sát 60 giây) · các giai đoạn đã tick trong `PLAN/PLAN.md` (48/65 ô ngày 25/12).

**Đang dở:** GĐ 13–14 (hỏi–đáp bộ não, mẫu tài liệu) · kho văn bản chung cho bộ não (chờ duyệt) · bot Telegram thật (1.3) · đo trên văn bản/mẫu báo cáo thật (2.2, 3.2) · 5.1.

**Bước tiếp theo:** (1) CEO trả lời 3 quyết định bộ não → viết công cụ nạp kho chung (tách Điều/khoản) + nâng xếp hạng, thử lại 10 câu trước khi nạp thật. (2) Lấy văn bản Luật NSNN 59/2026 và các văn bản còn thiếu. (3) Nghiệm thu GĐ 13–14 + máy chủ dự phòng.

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
| 19/12/2026 | Giao việc theo file: AI chỉ ĐỀ XUẤT → "Chờ duyệt", chỉ Chủ tịch/Phó duyệt (`coThe.duyetGiao`); AI = luật + Claude nền (thư mục tạm ngoài dự án, chỉ Read, không gửi họ tên nhân sự, hạn chế→không gọi AI) | CEO chốt 19/12: máy đề xuất có thể sai |
| 19/12/2026 | Xóa việc = ẩn hẳn (cột `da_xoa`, giữ vết DB, không hiện/thống kê); chỉ Chủ tịch/Phó | CEO: "coi như công việc đó không tồn tại" |
| 19/12/2026 | Mọi nhập/xử lý phải có chỉ báo "đang xử lý" + file mẫu tải về; hộp thoại ✕ góc phải | CEO — rule `giao-dien.md` 13–14 |
| 25/12/2026 | Thêm LaunchDaemon DỰ PHÒNG (chỉ chạy khi chưa đăng nhập) — thay quyết định 21/12 "không dùng LaunchDaemon"; CEO tự chạy lệnh cài | Tự đăng nhập không chạy nên web ngừng 4 giờ |
| 25/12/2026 | Bắt đầu dùng thật: xóa dữ liệu chạy thử, khóa 5 tài khoản chưa dùng | CEO: dữ liệu thử không được lẫn vào dữ liệu thật |

## CẢNH BÁO / CẠM BẪY (đã trả giá, đừng lặp lại)

- **Máy canh cô lập từng bắt lỗi giả trong chính văn bản quy tắc** (ví dụ link thoát vault viết nguyên văn bị coi là vi phạm): ví dụ trong ghi chú vault phải mô tả bằng lời, không viết cú pháp link thoát.
- **Repo GitHub CÔNG KHAI: không đưa ID/URL chia sẻ (thư mục Drive…), token, dữ liệu thật vào tệp được commit** — để ở `config/*.local.json`/env (gitignore); gitleaks chặn commit là đúng, đừng `--no-verify`.
- **`data/app.db` là DỮ LIỆU THẬT từ 25/12: cấm `npm run seed:lam-lai`; thử nghiệm trên bản sao (`VACUUM INTO`, không `cp` vì dữ liệu mới nằm ở tệp WAL).**
- **Đường dẫn dự án có dấu cách: dùng `fileURLToPath`, không `new URL(...).pathname`** — bộ giám sát đã ghi nhật ký lạc thư mục mà không báo lỗi.
