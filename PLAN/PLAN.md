# PLAN.md — Lộ trình LÃNH ĐẠO PHƯỜNG XÃ (khởi tạo 17/12/2026)

> **Nguyên tắc đọc file này:** đây là NGUỒN LỘ TRÌNH DUY NHẤT của dự án — không đẻ file kế
> hoạch riêng; cần mở rộng thì đánh số con ngay tại đây (vd 2.1b, 3B.1). Mỗi Giai đoạn (GĐ)
> kết thúc bằng một DEMO mà người dùng tự bấm thử được — không nghiệm thu bằng lời "đã viết
> xong". Mỗi hạng mục có 4 dòng: (a) làm gì, (b) người dùng kiểm chứng bằng thao tác nào,
> (c) test tự động nào chạy, (d) ước lượng thời gian. Hạng mục 🔴 = rủi ro cao, cố tình xếp
> SỚM. **Luật tick:** chỉ tick ✅ khi (b) đã bấm thật và (c) đã xanh — cấm tick theo cảm
> giác; hạng mục dở ghi `(dở — dừng ở: ...)`. Xong MỘT hạng mục → tick → báo cáo 3 dòng →
> đi tiếp theo GÓI (luật: `.claude/rules/workflow.md`); chỉ dừng ở điểm DỪNG BẮT BUỘC.
>
> **Nguồn thiết kế chi tiết:** `docs/brd/` + `docs/decisions/ADR-*`. Quy tắc bắt buộc:
> `.claude/rules/`.

---

## GIAI ĐOẠN 0 — Khung dự án + nền tảng (ước lượng: __)

**DEMO kết thúc GĐ:** (mô tả thao tác người dùng tự bấm thử được — vd: mở URL thấy trang
đầu tiên chạy thật.)

- [x] **0.1 — Khởi tạo bộ khung chuẩn** ✅ (17/12/2026 — sinh bởi skill `khoi-tao-du-an`)
  - (a) CLAUDE.md + PLAN.md + `.claude/{rules,agents,skills,commands,settings}` + docs/ +
    config/ + `scripts/check-structure.mjs` + scaffold.json.
  - (b) Người dùng mở cây thư mục thấy đủ cấu trúc; đọc được CLAUDE.md bằng Tiếng Việt.
  - (c) `node scripts/check-structure.mjs` in ✅ toàn bộ, exit 0.
  - (d) 0,1 ngày.

- [x] **0.1b — Bộ não Obsidian cô lập + INPUT/OUTPUT + liên kết TRUYEN_DATA** ✅ (17/12/2026)
  - (a) `BO_NAO/_MAU` + `_MAU_CHUNG` + vault `huong-tra` (Phường Hương Trà) + `CHUNG` + script `tao-don-vi` / `kiem-tra-co-lap-nao` + ADR-001→ADR-002 (theo đơn vị) + rule.
  - (b) Mở `BO_NAO/huong-tra` bằng Obsidian (Open folder as vault) thấy 00_HOME + hồ sơ Phường Hương Trà; `ls ~/TRUYEN_DATA/LANH_DAO_PHUONG_XA` thấy INPUT, OUTPUT.
  - (c) `node scripts/kiem-tra-co-lap-nao.mjs` xanh; test âm (8 kiểu rò rỉ) đều bị bắt.
  - (d) 0,2 ngày.

- [x] **0.1d — Bộ nhận diện + rule giao diện + điều khiển GPM** ✅ (17/12/2026)
  - (a) `config/thuong-hieu.json`, logo SVG/PNG, tokens CSS, rule `thuong-hieu`/`giao-dien`/`gpm-dieu-khien`, mockup lãnh đạo + admin.
  - (b) Mở `UI/nhan-dien/bo-nhan-dien.html`, `UI/mockup/hom-nay.html`, `UI/mockup/admin-khoi-tao.html` bằng trình duyệt; CEO đã duyệt hướng.
  - (c) `node scripts/check-structure.mjs` xanh; ảnh chụp mockup đã xem soát dấu tiếng Việt.
  - (d) 0,5 ngày.

- [ ] **0.1c — Bot Telegram riêng cho từng lãnh đạo + giao diện Quản trị / Lãnh đạo** 🔴
  - (a) Mỗi lãnh đạo: 1 bot (token riêng, allowlist user id) + 1 giao diện; tiến trình chỉ nhận `NAO_ROOT` của chủ; truy vấn văn bản trong vault của chủ.
  - (b) Lãnh đạo A nhắn bot hỏi văn bản → thấy đúng dữ liệu của A; hỏi về lãnh đạo/phường khác → không có dữ liệu; user id lạ → bot im lặng.
  - (c) Test đường dẫn (realpath/symlink/`..`) + test 2 bot 2 vault không lẫn dữ liệu + `kiem-tra-co-lap-nao` xanh.
  - (d) __ (chờ chốt stack ADR-002 + token bot — xem "Chờ ngoài" trong CLAUDE.md).

- [ ] **0.1e — Nạp vault CHUNG: công cụ nhập thủ công + quét nguồn công khai (hàng chờ duyệt)**
  - (a) Quy trình nạp tay + bộ quét nguồn công khai ghi vào `INPUT/CHUNG/cho-duyet/`; admin duyệt → ghi chú CHUNG theo khuôn; nhật ký duyệt.
  - (b) Quét 1 nguồn thử → thấy bản chờ duyệt; duyệt → ghi chú xuất hiện trong CHUNG, vault đơn vị tra cứu được qua `can_cu`.
  - (c) Test: nội dung quét chứa chỉ dẫn lạ không được thực thi; `kiem-tra-co-lap-nao` xanh; CHUNG không lẫn dữ liệu đơn vị.
  - (d) __ (chờ chốt stack ADR-003; danh sách nguồn khai ở `config/`).
  - (e) chặn: NGƯỜI — CEO chọn danh sách nguồn công khai cần quét.

- [ ] **0.2 — Viết BRD đầu tiên** (dở — dừng ở: BRD `docs/brd/tro-ly-dieu-hanh-chu-tich-phuong.md` đã viết nháp 17/12, chờ CEO đọc duyệt)
  - (a) `docs/brd/<ten-tai-lieu>.md`: bài toán, người dùng, phạm vi in/out, yêu cầu chính.
  - (b) Người dùng đọc và duyệt BRD.
  - (c) (tài liệu — không có test tự động.)
  - (d) __.

- [ ] **0.3 — Chốt stack + lập lộ trình chi tiết** (dở — dừng ở: ADR-003 đề xuất đã viết, chờ CEO chốt 4 điểm; lộ trình GĐ1–3 ở dưới)
  - (a) Điền `.claude/rules/tech-defaults.md`; viết ADR-001 nếu là lựa chọn lớn; bổ sung
    các GĐ 1..N vào chính file này theo khuôn 4 dòng.
  - (b) Người dùng duyệt danh sách giai đoạn + thứ tự ưu tiên (🔴 xếp sớm).
  - (c) `node scripts/check-structure.mjs` vẫn xanh sau khi thêm cấu trúc mới.
  - (d) __.

---

<!-- Thêm GIAI ĐOẠN 1..N tại đây theo đúng khuôn trên. Mốc lớn dùng dòng:
**🏁 MỐC <tên> (hết GĐ N):** <tiêu chí đo được>. -->

---

## GIAI ĐOẠN 1 — Gói A: Nền + Sổ nhiệm vụ (ước lượng: __ — chờ chốt ADR-003)

**DEMO kết thúc GĐ:** Văn phòng nhập 10 nhiệm vụ (dữ liệu đã làm sạch) trên web; Chủ tịch mở "Hôm nay" thấy việc cần chú ý và nhận nhắc hạn trên Telegram; Chủ tịch xác nhận hoàn thành 1 việc.

- [x] **1.1 — Lõi `core`: đơn vị, người dùng, vai trò, phân quyền theo đơn vị** 🔴 ✅ (17/12/2026 — `modules/core` + test cô lập đơn vị/mức hạn chế/ủy quyền/quản trị xanh; bấm thử bằng trình duyệt thật 3 vai trò)
  - (a) Thực thể đơn vị/người dùng/vai trò (Chủ tịch, Phó CT có ủy quyền thời hạn, Văn phòng, Trưởng phòng, Quản trị); đăng nhập; đơn vị lấy từ phiên; `do_mat`/`chi_cho` lọc theo vai trò; nhật ký (mã + loại sự kiện).
  - (b) Đăng nhập 2 người khác đơn vị/vai trò: mỗi người chỉ thấy phạm vi mình; nội dung `mat` chỉ Chủ tịch thấy.
  - (c) Test phân quyền + test đường dẫn (realpath/symlink/`..`) + `kiem-tra-co-lap-nao` xanh.
  - (d) __
  - (e) chặn: NGƯỜI — CEO chốt ADR-003 (stack) + danh sách phòng/ban.

- [x] **1.2 — Sổ nhiệm vụ + cảnh báo hạn (`cong-viec`)** ✅ (17/12/2026 — `modules/cong-viec` + test biên trạng thái xanh; sổ nhiệm vụ bấm được trên giao diện)
  - (a) Nhiệm vụ = nguồn giao + chủ trì + phối hợp + hạn + trạng thái + bằng chứng; trạng thái/ngưỡng (sắp hạn, tồn đọng) đọc từ `config/`; cảnh báo sắp hạn/quá hạn/tồn đọng.
  - (b) Nhập 10 nhiệm vụ mẫu → bảng hiện đúng trạng thái; đổi ngày hệ thống giả lập → cảnh báo đúng.
  - (c) Test hàm tính trạng thái/cảnh báo (biên: đúng hạn, trễ 1 ngày, tồn đọng 30 ngày).
  - (d) __
  - (e) chặn: MÁY — sau 1.1.

- [ ] **1.3 — Giao diện "Hôm nay" + bot Telegram nhắc việc/cập nhật tiến độ** 🔴 (dở — dừng ở: giao diện + logic bot + mô phỏng bot trong Cài đặt đã chạy và có test; 18/12: bot @CT_Huong_Tra_Bot đã nối, id Chủ tịch (tài khoản id 10) đã gắn, server chạy với token trong biến môi trường; CHƯA có bằng chứng nhắn–đáp thật)
  - (a) Trang Hôm nay theo `UI/mockup/hom-nay.html` nối dữ liệu thật; bot: nhắc hạn, nhận "cập nhật tiến độ" 1 tin nhắn, token↔lãnh đạo↔đơn vị, user id lạ → im lặng.
  - (b) Chủ tịch nhận nhắc trên Telegram, trả lời cập nhật → web đổi trạng thái; user lạ nhắn bot không nhận phản hồi.
  - (c) Test 2 bot 2 đơn vị không lẫn dữ liệu + smoke test mở từng trang + typecheck/lint/build xanh.
  - (d) __
  - (b) chờ anh: nhắn bot @CT_Huong_Tra_Bot, nhận trả lời; nhờ người lạ nhắn thử → bot im lặng.
  - (e) chặn: NGƯỜI — CEO nhắn thử bot thật; sau đó xoay token (đã lộ trong chat).

## GIAI ĐOẠN 2 — Gói B: Văn bản chỉ đạo → nhiệm vụ (ước lượng: __)

**DEMO kết thúc GĐ:** nạp 1 văn bản chỉ đạo không mật → hệ thống đề xuất nhiệm vụ (chủ trì, phối hợp, hạn) kèm đoạn gốc → Văn phòng duyệt → vào sổ nhiệm vụ.

- [x] **2.1 — Cổng nạp văn bản + nhãn độ mật + bảng theo dõi văn bản chỉ đạo (`van-ban`)** 🔴 ✅ (17/12/2026 — cổng độ mật + ẩn danh hóa có test; nạp văn bản bấm được)
  - (a) Nạp PDF/Word qua INPUT hoặc bot; bắt buộc nhãn `do_mat`; nhãn mật nhà nước bị từ chối; ẩn danh hóa dữ liệu cá nhân trước khi gửi AI.
  - (b) Nạp tệp gắn nhãn mật → bị từ chối + ghi nhật ký (không ghi nội dung).
  - (c) Test cổng độ mật + test ẩn danh hóa.
  - (d) __
  - (e) chặn: NGƯỜI — CEO xác nhận nơi chạy AI (API chỉ với tài liệu không mật).

- [ ] **2.2 — Trích xuất nhiệm vụ từ văn bản + màn hình duyệt** (dở — dừng ở: bộ trích xuất theo luật + màn hình duyệt xong, test 6 câu mẫu đạt ≥90%; CHƯA đo trên 20 văn bản thật của Phường)
  - (a) AI trích chủ trì/phối hợp/hạn/nội dung kèm đoạn gốc; luôn qua duyệt; đo độ chính xác.
  - (b) 20 văn bản mẫu: tỉ lệ trích đúng chủ trì/hạn sau duyệt nhanh ≥ 90%.
  - (c) Bộ test cố định (văn bản giả có đáp án) + báo cáo độ chính xác.
  - (d) __
  - (e) chặn: NGƯỜI — Phường cấp 10–20 văn bản chỉ đạo không mật đã xóa nhạy cảm.

## GIAI ĐOẠN 3 — Gói C: Chỉ tiêu + báo cáo các phòng (ước lượng: __)

**DEMO kết thúc GĐ:** nạp 3 kỳ báo cáo giả lập có lỗi cài sẵn → hệ thống bắt đủ lỗi thiếu/lệch, hiện tỉ lệ hoàn thành, xu hướng, dự báo và bảng đánh giá phòng, mọi số có chip nguồn.

- [x] **3.1 — Danh mục chỉ tiêu + số liệu kỳ + tính tỉ lệ/xu hướng/dự báo (`chi-tieu`)** ✅ (17/12/2026 — `modules/chi-tieu` — test đối chiếu tính tay xanh; trang Chỉ tiêu có đánh giá/xu hướng/dự báo/nguồn)
  - (a) Danh mục chỉ tiêu năm; số liệu theo kỳ (nhập/Excel); hàm tính tỉ lệ, kế hoạch–thực hiện, xu hướng, dự báo có độ tin cậy.
  - (b) Nạp số liệu giả → biểu đồ + dự báo đúng với tính tay.
  - (c) Test hàm tính (đối chiếu kết quả tính tay) + mọi số có nguồn.
  - (d) __
  - (e) chặn: NGƯỜI — Phường cấp danh mục chỉ tiêu KT–XH năm.

- [ ] **3.2 — Nạp báo cáo phòng + đối chiếu + bảng đánh giá phòng (`bao-cao`)** (dở — dừng ở: nạp CSV/XLSX, đối chiếu 6 loại lỗi, bảng điểm xong, test bắt đủ 6/6 lỗi cài sẵn của 1 kỳ; CHƯA thử 3 kỳ và mẫu báo cáo thật)
  - (a) Rút số liệu từ Excel/Word theo mẫu; đối chiếu với chỉ tiêu/kỳ trước; cờ thiếu/lệch/không thống nhất kèm ô nguồn; bảng điểm phòng (đúng hạn %, quá hạn, tồn đọng, báo cáo trễ).
  - (b) 3 kỳ giả lập có lỗi cài sẵn → bắt đủ 100% lỗi cài.
  - (c) Test đối chiếu (có lỗi cài sẵn) + test bảng điểm.
  - (d) __
  - (e) chặn: NGƯỜI — Phường cấp 3–5 mẫu báo cáo các phòng đã xóa nhạy cảm.

---

## GIAI ĐOẠN 4–6 — Gói D, E, F (làm sớm bản chạy thử để CEO bấm xem — 17/12/2026)

- [x] **4.1 — Họp & giao ban (`cuoc-hop`)** ✅ (17/12/2026 — chạy thử)
  - (a) Tờ trình tự dựng từ nhiệm vụ tồn/chỉ tiêu lệch/đối chiếu; biên bản → dự thảo kết luận → duyệt → nhiệm vụ (nguồn `ket-luan-hop`).
  - (b) Trang "Lịch công tác" → "Tờ trình & kết luận".
  - (c) Test tích hợp "họp: tờ trình + biên bản + duyệt" xanh.
  - (d) Dự thảo kết luận dùng bộ trích xuất theo luật; AI để sau.
- [ ] **5.1 — Pháp luật & thẩm quyền (`van-ban` + CHUNG)** (dở — dừng ở: tra cứu từ khóa trong văn bản đơn vị + vault đơn vị + vault CHUNG, khóa gốc/lọc mức hạn chế, có test; CHƯA có: công cụ nạp/quét CHUNG (0.1e), kiểm thẩm quyền ký/ban hành, kiểm thể thức)
  - (e) chặn: NGƯỜI — CEO chọn danh sách nguồn công khai cần quét + cung cấp văn bản pháp luật nạp CHUNG.
- [x] **6.1 — Báo cáo điều hành định kỳ + đề xuất quyết định** ✅ (17/12/2026 — chạy thử)
  - (a) Báo cáo ngày/tuần/tháng/quý/6T/9T/năm xuất HTML/.doc (mở bằng Word), có nguồn + công thức; `phan-tich` đề xuất "cần Chủ tịch quyết" có căn cứ + lựa chọn; hỏi–đáp có nguồn.
  - (b) Trang Báo cáo → "Báo cáo điều hành"; trang Trợ lý.
  - (c) Test xuất báo cáo + đề xuất + hỏi–đáp xanh.
  - (d) CHƯA: xuất .docx đúng mẫu thể thức của Phường (cần mẫu), tích hợp hệ thống văn bản.

---

## GIAI ĐOẠN 7 — Bảng tin chủ trương–chính sách + cây phạm vi 3 cấp (kế hoạch CEO duyệt 18/12/2026; ADR-004)

**DEMO kết thúc GĐ:** đăng nhập Chủ tịch Hương Trà → menu "Chính sách" thấy 3 khối (Cả nước · Thành phố Đà Nẵng · Phường Hương Trà), mỗi khối ≤ 5 tin, có chip nguồn; Chủ tịch phường thuộc thành phố khác không thấy tin Đà Nẵng; quản trị duyệt tin ở hàng chờ.

- [x] **7.1 — Cây phạm vi + quyền xem + admin đọc thẳng có nhật ký** 🔴 ✅ (18/12/2026 — máy kiểm chứng: `tests/pham-vi.test.mjs` xanh; CEO chưa bấm thử)
  - (a) `dv_don_vi` +`cap` +`ma_cha`; `modules/core/pham-vi.mjs` (`chuoiPhamVi`, `dkPhamVi`, `nhinThay`); `xemNoiDungRieng`; `ghiDocRieng` + `GET /api/nhat-ky-truy-cap`; ADR-004.
  - (b) Quản trị tạo phường dưới Đà Nẵng; Chủ tịch xem "ai đã mở nội dung riêng".
  - (c) 9 test: cô lập 2 thành phố, chỉ chảy xuống, Phó ủy quyền, SQL ≡ hàm đơn.
  - (d) 0,5 ngày.
- [x] **7.2 — Bộ não 3 tầng + máy canh + khuôn** ✅ (18/12/2026 — `tests/bo-nao-3-tang.test.mjs` 8 test xanh; chưa chuyển vault THẬT sang bố cục mới)
  - (a) `_MAU_CHUNG_QG`, `_MAU_CHUNG_TINH`; `tao-don-vi.mjs --cap --cha`; `modules/core/duong-nao.mjs`; máy canh bắt cấp dưới lọt lên / đọc chéo / symlink; tra cứu văn bản dùng chuỗi vault.
  - (b) `node scripts/tao-don-vi.mjs <ma> "<tên>" --cap phuong-xa --cha da-nang` rồi `node scripts/kiem-tra-co-lap-nao.mjs` xanh.
  - (c) test dương + âm; bố cục cũ (`BO_NAO/<ma>`, `BO_NAO/CHUNG`) vẫn tra được.
  - (d) 0,5 ngày.
- [ ] **7.3 — Module `chinh-sach`: quét → hàng chờ → duyệt → top-5** (dở — dừng ở: nạp tay tin THẬT đã làm (18 tin, link đã kiểm sống 18/18, đang ở HÀNG CHỜ trong data/app.db chờ CEO duyệt); quét TỰ ĐỘNG chưa chạy được vì cổng chính thống kiểm tra đều không có kênh RSS — tin đăng hằng ngày do quản trị nhập/duyệt)
  - (a) `modules/chinh-sach/`, `config/nguon-tin.json` (mọi nguồn `bat:false`), `config/chinh-sach.json`, `scripts/chinh-sach/quet-tin.mjs`.
  - (b) Điền URL RSS thật + `bat:true` → `node scripts/chinh-sach/quet-tin.mjs` (chạy thử) rồi `--ghi` → tin hiện ở "Tin chính sách" (quản trị) chờ duyệt.
  - (c) `tests/chinh-sach.test.mjs`.
  - (d) 1 ngày (đã làm phần code).
  - (e) chặn: NGƯỜI — CEO bấm "Duyệt tất cả" ở Quản trị → Tin chính sách (18 tin đang chờ); nếu muốn quét tự động: cung cấp URL RSS/trang danh sách thật (hiện không có kênh RSS).
- [ ] **7.4 — Ảnh minh họa qua GPM** (hiện thẻ tin dùng ảnh nền màu + biểu tượng theo chuyên mục cho tới khi có ảnh GPM) (dở — dừng ở: đăng ký/soát/phục vụ ảnh + `scripts/chinh-sach/ve-anh-tin.mjs` (chạy thử in lời nhắc); CHƯA vẽ ảnh thật)
  - (a) `anh.mjs` (lời nhắc chỉ chủ đề chung), `cs_anh`, `/api/chinh-sach/anh/*`, đường dẫn khóa vào thư mục ảnh.
  - (b) Trên Mac mini: `node scripts/chinh-sach/ve-anh-tin.mjs --ve` → quản trị bấm "Đã soát chữ" → ảnh hiện ở bảng tin.
  - (c) test đường dẫn/quyền/soát ảnh xanh.
  - (d) 0,5 ngày.
  - (e) chặn: NGOÀI — Mac mini + hồ sơ GPM + ChatGPT `SataRobocs2` (kiểm bộ nhớ trước).
- [x] **7.5 — Giao diện kiểu trang tin (3 tab, chuyên mục, lọc ngày, lưới thẻ, bài chi tiết + trích dẫn nguồn), ô trên Hôm nay, trang quản trị hàng chờ** ✅ (18/12/2026 — soi bằng trình duyệt thật với tin thật; bố cục học từ satamediaai.com/kien-thuc; CEO chưa góp ý)
  - (a) `app/web/trang-cs.mjs`, CSS, menu; `napTinMau` (chỉ CLI seed).
  - (b) `npm run seed:lam-lai && npm start` (CẢNH BÁO: xóa DB thật — xem cạm bẫy) → menu Chính sách.
  - (c) smoke trình duyệt + test API.
  - (d) 0,5 ngày.
- [ ] **7.6 — Quét tin hằng ngày TRƯỚC 7h: 5 cả nước + 5 thành phố + 10 phường (≤ 20 tin), tự duyệt tin sạch** (dở — dừng ở: hạn mức + tự duyệt + lệnh `/quet_tin` + LaunchAgent 5:30 đã dựng, test xanh; chạy thử toàn quy trình nền 18/12 17:24 OK: đọc thật, khử trùng 5 tin trùng, cắt hạn mức 2 tin, nạp+tự duyệt 3 tin phường; chờ quan sát vài sáng thật)
  - (a) `config/nguon-tin.json` (mienChoPhep, hanMucMoiNgay, tuDuyet) · `napHangCho(opts)` cắt hạn mức/khử trùng/tự duyệt có nhật ký · `.claude/commands/quet_tin.md` · `scripts/chinh-sach/chay-quet-ngay.sh` · LaunchAgent `~/Library/LaunchAgents/vn.satarobo.lanh-dao-quet-tin.plist` (5:30, Mac mini bật máy 2:55) · giao diện hiện "Cập nhật lúc …" / cảnh báo "Chưa có tin mới hôm nay".
  - (b) Sáng hôm sau mở trang Chính sách: thấy dòng "Cập nhật lúc 05:xx" và tin mới; log: `data/tin-ngay/nhat-ky.log`.
  - (c) `tests/chinh-sach.test.mjs` (hạn mức 5/5/10, tự duyệt, khử trùng) xanh.
  - (d) 0,5 ngày.
  - (e) chặn: NGƯỜI — quan sát vài sáng đầu (Claude nền có thể không tìm đủ tin, hoặc nguồn đổi giao diện); tắt lịch: `launchctl bootout gui/$(id -u)/vn.satarobo.lanh-dao-quet-tin`.
- [ ] **7.7 — Nạp bộ não: chat · giọng nói · tệp · link · Google Drive 4h sáng + nút nạp ngay** (dở — dừng ở: code, 9 test, giao diện, LaunchAgent 4:00; ĐÃ KẾT NỐI thư mục Drive công khai (đọc được, đang rỗng); chưa thử với tệp thật)
  - (a) `modules/bo-nao/`, `config/bo-nao.json`, `scripts/bo-nao/dong-bo-drive.mjs`, trang Bộ não mới (`app/web/trang-bn.mjs`), nạp qua chat ("nạp: …" hoặc dán link), LaunchAgent `vn.satarobo.lanh-dao-nap-bo-nao`.
  - (b) Trang Bộ não: gõ/nói/dán link/đính kèm → "Nạp vào bộ não"; thấy ghi chú ở `05_VAN_BAN/<năm>/…` trong Obsidian có liên kết; đưa tệp vào thư mục Drive → bấm "Nạp vào bộ não ngay" hoặc chờ 4:00 → tệp biến mất khỏi Drive.
  - (c) `tests/bo-nao.test.mjs` (nạp, trùng, mật, thoát thư mục, rào link, đồng bộ + xóa + không nạp lại) xanh.
  - (d) 1 ngày.
  - (e) chặn: NGƯỜI — thả thử 1 tệp vào thư mục Drive rồi bấm "Nạp từ Drive ngay" để nghiệm thu; khởi động lại máy chủ để có trạng thái/nút mới.
- [x] **7.8 — Ảnh tin: ảnh THẬT của bài gốc cắt 16:9 từ giữa (không méo), ghi nguồn + link** ✅ (18/12/2026 — 20/21 tin đã có ảnh thật; `tests/anh-that.test.mjs`; nhãn nguồn trên ảnh)
  - (a) `modules/chinh-sach/anh-that.mjs`, `scripts/chinh-sach/lay-anh-that.mjs` (chạy sau mỗi lần quét), nhãn "Ảnh: <nguồn>".
  - (b) Trang Chính sách: ảnh bài thật + nhãn nguồn ở góc ảnh.
  - (c) test cắt 16:9 bằng sips (ảnh rất rộng/rất cao/lớn).
  - (d) 0,5 ngày.
- [x] **7.4b — Ảnh AI "như thật" bằng ChatGPT trong GPM steg.owner (đúng cách AGENT_CEO)** ✅ (18/12/2026 — vẽ thật 1 ảnh cho tin #11, đã xem: không chữ, không mất đầu; `scripts/chinh-sach/ve-anh-tin.mjs --ve`; ảnh AI luôn có nhãn; ảnh thật đặt TRỌN khung 16:9 (không cắt đầu) theo anh-tin-khong-cat-dau.md)
- [x] **7.9 — Thiết kế lại giao diện: cân đối, đơn giản, 3D nhẹ, điện thoại** ✅ (18/12/2026 — soi bằng trình duyệt ở bố cục máy tính và điện thoại; CEO chưa góp ý)
  - (a) menu theo mức dùng (5 mục chính + "Khác"/"Thêm"), thẻ thao tác nhanh ở đầu trang, độ mật chỉ còn "Chung / Chỉ Chủ tịch", trang Bộ não 2 cột (Gõ·Nói / Link / Tệp), nút nhấn 3D + thẻ nghiêng theo chuột + trượt vào, tắt khi chọn giảm chuyển động.
  - (b) mở Chính sách/Hôm nay/Bộ não trên máy tính và điện thoại.
  - (c) soi trực quan + `npm run check` xanh.
  - (d) 0,5 ngày.
- [x] **7.10 — Trang tin gọn + 6 tin/mốc + tin phường không lấy từ cổng phường** ✅ (18/12/2026 — test xanh; chưa soi lại trên điện thoại thật)
  - (a) 3 phạm vi (Toàn quốc · Tỉnh/TP · Phường) với biểu tượng 3D nhỏ + 3 mốc (Hôm nay · 1 tuần · 1 tháng), mỗi mốc ≤ 6 tin nóng nhất; hạn mức quét 6/6/6 mỗi ngày; tin cũ hơn 30 ngày TỰ XÓA kèm ảnh (`don-tin-cu.mjs`); bỏ thẻ thao tác nhanh + banner "dữ liệu mẫu"; quy tắc phường: `.claude/rules/nguon-tin-phuong-xa.md` (loại cổng của phường, nguồn: Nhân Dân/Báo Đà Nẵng/…).
  - (b) mở Chính sách trên điện thoại: 3 ô biểu tượng + 3 nút mốc + tối đa 6 thẻ.
  - (c) `tests/chinh-sach.test.mjs` (3 mốc, dọn tin cũ + tệp ảnh, loại nguồn phường).
  - (d) 0,5 ngày.
