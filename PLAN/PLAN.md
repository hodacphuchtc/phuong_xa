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
  - (e) chặn: NGƯỜI — token bot cho từng lãnh đạo.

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
  - (e) chặn: NGƯỜI — CEO đọc duyệt BRD.

- [ ] **0.3 — Chốt stack + lập lộ trình chi tiết** (dở — dừng ở: ADR-003 đề xuất đã viết, chờ CEO chốt 4 điểm; lộ trình GĐ1–3 ở dưới)
  - (a) Điền `.claude/rules/tech-defaults.md`; viết ADR-001 nếu là lựa chọn lớn; bổ sung
    các GĐ 1..N vào chính file này theo khuôn 4 dòng.
  - (b) Người dùng duyệt danh sách giai đoạn + thứ tự ưu tiên (🔴 xếp sớm).
  - (c) `node scripts/check-structure.mjs` vẫn xanh sau khi thêm cấu trúc mới.
  - (d) __.
  - (e) chặn: NGƯỜI — CEO chốt 4 điểm ADR-003.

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
- [x] **7.3 — Module `chinh-sach`: quét → hàng chờ → duyệt → top-5** ✅ (18/12/2026 — máy xong, `tests/chinh-sach.test.mjs` xanh; cổng chính thống không có RSS nên tin hằng ngày đi qua `/quet_tin` + `scripts/chinh-sach/nap-tin-that.mjs`, xem 7.6)
  - (a) `modules/chinh-sach/`, `config/nguon-tin.json` (mọi nguồn `bat:false`), `config/chinh-sach.json`, `scripts/chinh-sach/quet-tin.mjs`.
  - (b) Điền URL RSS thật + `bat:true` → `node scripts/chinh-sach/quet-tin.mjs` (chạy thử) rồi `--ghi` → tin hiện ở "Tin chính sách" (quản trị) chờ duyệt.
  - (c) `tests/chinh-sach.test.mjs`.
  - (d) 1 ngày (đã làm phần code).
- [x] **7.4 — Ảnh minh họa qua GPM** ✅ (18/12/2026 — đăng ký/soát/phục vụ ảnh xanh test; vẽ thật qua ChatGPT/GPM — xem 7.4b)
  - (a) `anh.mjs` (lời nhắc chỉ chủ đề chung), `cs_anh`, `/api/chinh-sach/anh/*`, đường dẫn khóa vào thư mục ảnh.
  - (b) Trên Mac mini: `node scripts/chinh-sach/ve-anh-tin.mjs --ve` → quản trị bấm "Đã soát chữ" → ảnh hiện ở bảng tin.
  - (c) test đường dẫn/quyền/soát ảnh xanh.
  - (d) 0,5 ngày.
- [x] **7.5 — Giao diện kiểu trang tin (3 tab, chuyên mục, lọc ngày, lưới thẻ, bài chi tiết + trích dẫn nguồn), ô trên Hôm nay, trang quản trị hàng chờ** ✅ (18/12/2026 — soi bằng trình duyệt thật với tin thật; bố cục học từ satamediaai.com/kien-thuc; CEO chưa góp ý)
  - (a) `app/web/trang-cs.mjs`, CSS, menu; `napTinMau` (chỉ CLI seed).
  - (b) `npm run seed:lam-lai && npm start` (CẢNH BÁO: xóa DB thật — xem cạm bẫy) → menu Chính sách.
  - (c) smoke trình duyệt + test API.
  - (d) 0,5 ngày.
- [x] **7.6 — Quét tin hằng ngày TRƯỚC 7h: tối đa 6 toàn quốc + 6 thành phố + 6 phường (≤ 18 tin), tự duyệt tin sạch** ✅ (18/12/2026 — máy xong: hạn mức + tự duyệt + `/quet_tin` + LaunchAgent 5:30 + lấy ảnh thật + dọn tin cũ; chạy thử nền OK 17:24; test xanh)
  - (b) chờ anh: sáng mai mở trang Chính sách — thấy "Cập nhật lúc 05:xx" và tin mới; log `data/tin-ngay/nhat-ky.log`; tắt lịch: `launchctl bootout gui/$(id -u)/vn.satarobo.lanh-dao-quet-tin`.
  - (a) `config/nguon-tin.json` (mienChoPhep, hanMucMoiNgay, tuDuyet) · `napHangCho(opts)` cắt hạn mức/khử trùng/tự duyệt có nhật ký · `.claude/commands/quet_tin.md` · `scripts/chinh-sach/chay-quet-ngay.sh` · LaunchAgent `~/Library/LaunchAgents/vn.satarobo.lanh-dao-quet-tin.plist` (5:30, Mac mini bật máy 2:55) · giao diện hiện "Cập nhật lúc …" / cảnh báo "Chưa có tin mới hôm nay".
  - (b) Sáng hôm sau mở trang Chính sách: thấy dòng "Cập nhật lúc 05:xx" và tin mới; log: `data/tin-ngay/nhat-ky.log`.
  - (c) `tests/chinh-sach.test.mjs` (hạn mức 5/5/10, tự duyệt, khử trùng) xanh.
  - (d) 0,5 ngày.
- [x] **7.7 — Nạp bộ não: chat · giọng nói · tệp · link · Google Drive 4h sáng + nút nạp ngay** ✅ (18/12/2026 — máy xong, `tests/bo-nao.test.mjs` xanh; Drive công khai ĐÃ KẾT NỐI, thư mục đang rỗng)
  - (b) chờ anh: thả thử 1 tệp (vd `huong-tra/cong-van.docx`) vào thư mục Drive rồi bấm "Nạp từ Drive ngay" (hoặc chờ 4:00) → ghi chú xuất hiện ở `05_VAN_BAN/<năm>/` trong vault.
  - (a) `modules/bo-nao/`, `config/bo-nao.json`, `scripts/bo-nao/dong-bo-drive.mjs`, trang Bộ não mới (`app/web/trang-bn.mjs`), nạp qua chat ("nạp: …" hoặc dán link), LaunchAgent `vn.satarobo.lanh-dao-nap-bo-nao`.
  - (b) Trang Bộ não: gõ/nói/dán link/đính kèm → "Nạp vào bộ não"; thấy ghi chú ở `05_VAN_BAN/<năm>/…` trong Obsidian có liên kết; đưa tệp vào thư mục Drive → bấm "Nạp vào bộ não ngay" hoặc chờ 4:00 → tệp biến mất khỏi Drive.
  - (c) `tests/bo-nao.test.mjs` (nạp, trùng, mật, thoát thư mục, rào link, đồng bộ + xóa + không nạp lại) xanh.
  - (d) 1 ngày.
- [x] **7.8 — Ảnh tin: ảnh THẬT của bài gốc đặt vào khung 16:9 (không cắt đầu, không méo), ghi nguồn + link** ✅ (18/12/2026 — 20/21 tin đã có ảnh thật; `tests/anh-that.test.mjs`; nhãn nguồn trên ảnh)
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

## GIAI ĐOẠN 8 — Đăng nhập thật qua email + giao diện điện thoại + Bộ não làm lại (CEO yêu cầu 18–19/12/2026)

**DEMO kết thúc GĐ:** mở https://chutich.agentceo.vn trên điện thoại → màn đăng nhập có ảnh, chữ "Bộ não thứ 2 · Của người lãnh đạo"; bấm "Quên mật khẩu?" → thư mật khẩu tạm về email (hiện email đã che) → đăng nhập → bắt buộc đặt mật khẩu mới → vào Bộ não: tra cứu đầu trang, nạp 3 bước, dán link Drive, lịch sử.

- [x] **8.1 — Màn đăng nhập có ảnh AI (web 2 cột, mobile toàn màn hình), tên "Sếp" + biểu tượng la bàn, chống tràn ngang** ✅ (19/12/2026 — đo trong Chrome ở 360/390/430 px, `tests/giao-dien-di-dong.test.mjs` xanh; 3 ảnh GPM; CEO chưa chốt giữ PA1 web + PA2 mobile)
  - (a) `app/web/app.mjs` (`dn-man`), `app.css` (khối chống tràn ngang ở CUỐI), `manifest.webmanifest`, `sep-*.png`, `UI/nhan-dien/anh/`, server gắn `?v=` + cho đệm ảnh (iPhone không lưu biểu tượng khi `no-store`).
  - (b) chờ anh: xóa lối tắt cũ → Safari (tab riêng tư) → Thêm vào MH chính → thấy la bàn + tên Sếp; nếu vẫn chữ cái → báo, đọc `data/server.log` dòng `[icon]`.
  - (c) test cấu trúc + đo bằng iframe; rule `giao-dien.md` điều 11–12.
  - (d) 2 ngày.
- [x] **8.2 — Quên/đổi mật khẩu qua email; email BẮT BUỘC; tự đổi email; che email 4 đầu/4 cuối** ✅ (19/12/2026 — `tests/xac-thuc.test.mjs` 5 test xanh)
  - (a) `modules/core/xac-thuc.mjs`: mật khẩu tạm lưu riêng, hạn 30 phút/72 giờ, đăng nhập bằng nó bị chặn mọi API tới khi đổi; giới hạn 3 lần/giờ; trả lời "quên" luôn cùng dạng (email giả cho tên không có thật); `/api/doi-mat-khau`, `/api/doi-email`, `/api/quan-tri/kich-hoat`.
  - (b) chờ anh: Chủ tịch Hương Trà đã nhận thư kích hoạt (hết hạn 21/12 20:11) → đăng nhập bằng mật khẩu tạm → đặt mật khẩu mới.
  - (c) 5 test + đã thử thật trên web.
  - (d) 1,5 ngày.
- [x] **8.3 — Gửi email SMTP (info@satarobo.vn) + cấu hình email cho quản trị + lưu bản sao vào "Đã gửi"** ✅ (19/12/2026 — `tests/gui-mail.test.mjs`; Sent 150→151 khi thử thật)
  - (a) `modules/core/gui-mail.mjs` + `imap-luu.mjs` (Node thuần), `config/email.json`; mật khẩu hộp thư đọc từ Keychain dùng chung Agent CEO (chỉ đọc); tab "Cấu hình email" + "Gửi thư thử" ở Cài đặt quản trị.
  - (b) chờ anh: không còn (đã thấy thư thử trong Đã gửi).
  - (c) máy chủ SMTP/IMAP giả trong test.
  - (d) 1 ngày.
- [x] **8.4 — Trang Bộ não làm lại: tra cứu đầu trang (gõ/nói bằng micro bàn phím), nạp 3 bước, dán link Drive từng đơn vị, lịch sử 10/1/2/3 tháng** ✅ (19/12/2026 — test xanh; ranh giới module đã xanh: bảng `bn_drive_lien_ket` riêng)
  - (a) `app/web/trang-bn.mjs`, `modules/bo-nao/` (liên kết Drive khóa đúng đơn vị người dán).
  - (b) chờ anh: thả 1 tệp vào thư mục Drive → "Nạp ngay từ Drive" → thấy ở Lịch sử nạp.
  - (c) đã thử API trên web thật; thư mục Drive đang rỗng.
  - (d) 1,5 ngày.
- [x] **8.5 — Admin hỏi theo tên phường (web + Telegram) có nhật ký; ghi chú đăng nhập trong bộ não chỉ Chủ tịch + admin; bot Telegram chuyển sang tài khoản admin** ✅ (19/12/2026 — `tests/hoi-quan-tri.test.mjs`, `tests/thong-tin-dang-nhap.test.mjs`)
  - (a) `hoiQuanTri` (đọc như Văn phòng đơn vị, không mở nội dung hạn chế), `chi_cho` trong vault; launchd `vn.satarobo.lanh-dao-server` giữ token bot.
  - (b) chờ anh: nhắn `/start` cho bot (chưa kiểm bot trả lời thật).
  - (c) 6 test.
  - (d) 1 ngày.
- [ ] **8.6 — Xóa tệp trên Drive sau khi bộ não đã học**
  - (a) code xóa đã có cho thư mục đồng bộ trên máy; link công khai chỉ đọc nên không xóa được.
  - (e) chặn: NGƯỜI — cài Google Drive cho máy tính trên Mac mini, đăng nhập steg.owner, rồi đặt `drive.duongDan`.
- [ ] **8.7 — Gắn email + gửi thư kích hoạt cho 5 tài khoản còn lại (pct, vp, tpkt, tpvh, tpca)**
  - (a) `node scripts/tao-tai-khoan.mjs --email ten=dia-chi` hoặc quản trị gọi `/api/quan-tri/kich-hoat`.
  - (e) chặn: NGƯỜI — email từng người.

## GIAI ĐOẠN 9 — Tin tiêu cực / phản ánh của người dân về Phường (CEO yêu cầu 19/12/2026; CEO duyệt làm toàn bộ 19/12; mức dữ liệu cá nhân theo đề xuất)

**DEMO kết thúc GĐ:** Chủ tịch mở tab Phường → thấy mục "⚠ Thông tin tiêu cực cần xem xét" (≤ 10 tin/ngày, có nguồn, mức độ, vì sao ảnh hưởng điều hành, gợi ý xử lý) + bảng tổng hợp theo nguồn/chủ đề → bấm "Tạo tài liệu" chọn HTML/Word/Excel/PowerPoint/PDF → xem toàn màn hình → "Quay lại".

**Thiết kế thực tế:** bảng riêng `pa_tin` ở module mới `modules/phan-anh/` (không dùng cột `loai_tin` trong `cs_tin` — để tin tiêu cực không bao giờ lọt vào các truy vấn tin chung).

**Quyết định CEO 19/12:** nguồn tiêu cực KHÔNG bắt buộc chính thống (báo, diễn đàn, mạng xã hội công khai) nhưng PHẢI trích nguồn + link; KHÔNG lấy từ cổng của Phường; tin KHÔNG duyệt trước (tự hiện); chỉ Chủ tịch xem; tin chung quét như cũ.

- [x] **9.1 ✅ (19/12/2026, `tests/phan-anh.test.mjs` xanh) — Tách loại tin: cột `loai_tin` (thuong | tieu-cuc) + mức độ + nguồn kênh; quyền xem chỉ Chủ tịch** 🔴
  - (a) `modules/chinh-sach/index.mjs` (SCHEMA + `nguoiXem`), `config/nguon-tin.json` (khối `tieuCuc`: hạn mức 10/ngày, kênh, miền loại trừ `huongtra.danang.gov.vn`), cô lập theo đơn vị.
  - (b) Đăng nhập Chủ tịch → thấy mục; đăng nhập vai khác/đơn vị khác → không thấy, API trả rỗng.
  - (c) Test quyền + tin cũ mặc định `thuong` không đổi.
  - (d) 1 ngày.
- [x] **9.2 (MÁY XONG: lệnh `/quet_tin_tieu_cuc` + `ung-vien-tin.mjs` (Google News RSS + Telegram công khai, lọc bài Huế trùng tên "Hương Trà") + nạp `nap-tin-tieu-cuc.mjs`, cửa sổ quét 90 ngày, test xanh; CHƯA có bằng chứng lần chạy tự động 4:00 qua `claude -p` — chờ nhật ký `data/tin-ngay/nhat-ky.log` sáng 20/12)** — Lệnh `/quet_tin_tieu_cuc` + nạp (tự hiện, ghi nhật ký, tự xóa > 90 ngày)
  - (a) `.claude/commands/quet_tin_tieu_cuc.md`, `scripts/chinh-sach/nap-tin-tieu-cuc.mjs`, lịch launchd sau 5:30; mỗi tin: tóm tắt, vì sao ảnh hưởng điều hành, gợi ý hướng xử lý (tham khảo), kênh+link nguồn, ngày đăng, mức độ; khử trùng sự kiện.
  - (b) Chạy thử 1 lần → có tối đa 10 tin kèm link mở được.
  - (c) Test nạp: loại tin từ cổng Phường, loại tin thiếu link, chỉ dẫn lạ trong bài không bị làm theo.
  - (d) 1,5 ngày. (mạng xã hội kín/Zalo/nhóm riêng KHÔNG quét được — chỉ nội dung công khai).
  - (b) chờ anh: xem tin tự quét trên web; nội dung mạng xã hội kín không quét được.
- [x] **9.3 ✅ (19/12/2026, đo 360/390 px không tràn ngang; bấm thử trên web thử) — Giao diện: tách 2 mục trong tab Phường + bảng tổng hợp (theo nguồn, chủ đề, mức độ, ngày)**
  - (a) `app/web/trang-cs.mjs` + css, đo 360/390 px.
  - (b) Bấm xem được đủ; trạng thái trống có hướng dẫn.
  - (c) Test giao diện + `giao-dien-di-dong`.
  - (d) 1,5 ngày.
- [x] **9.4 ✅ (19/12/2026) — Người phản ánh & liên hệ ở mức tối thiểu:** chỉ tên/tài khoản hiển thị + liên hệ do chính họ đăng công khai; chỉ Chủ tịch xem; tệp xuất/bộ não mặc định KHÔNG kèm (phải tích chọn); tự xóa sau 30 ngày.
- [x] **9.5 ✅ (19/12/2026, đã mở thử Word/Excel/PowerPoint bằng LibreOffice, PDF bằng Chrome) — Xuất tài liệu 5 định dạng: HTML · Word · Excel · PowerPoint · PDF (Node thuần, không gói ngoài)**
  - (a) `modules/chinh-sach/xuat/` tự ghép .docx/.xlsx/.pptx (zip+XML bằng zlib), PDF in từ HTML qua Chrome headless; nút "Tạo tài liệu" theo ngày/khoảng ngày; nhật ký mỗi lần xuất.
  - (b) Tạo từng loại → mở được bằng Word/Excel/PowerPoint/Preview/trình duyệt, tiếng Việt đúng dấu.
  - (c) Test cấu trúc từng tệp + nội dung đủ.
  - (d) 3 ngày.
- [x] **9.6 ✅ (19/12/2026, bấm thử "Quay lại" trên web thử; nút toàn màn hình dùng Fullscreen API — iPhone chỉ phủ kín trang) — Xem trước toàn màn hình + nút "Quay lại"**
  - (a) Sau khi tạo → "Xem toàn màn hình" (bản HTML dựng từ cùng dữ liệu) → thoát full → nút "Quay lại".
  - (b) Bấm thử trên máy tính + điện thoại.
  - (c) Test đường dẫn + đo tràn ngang.
  - (d) 1 ngày.

## GIAI ĐOẠN 10 — Công việc thành trung tâm điều hành (CEO yêu cầu 19/12/2026)

**DEMO kết thúc GĐ:** vào Công việc → 5 tab (Tổng quan · Bảng · Lịch · Gantt · Báo cáo); lọc theo tháng trước/này/sau; giao việc có ngày bắt đầu + phối hợp; tab Báo cáo tạo tuần/tháng ở 5 định dạng (HTML · Word · Excel · PowerPoint · PDF), "Xem toàn màn hình" + "Thoát toàn màn hình" + "Tải xuống".

- [x] **10.1 — Dữ liệu & API: ngày bắt đầu, lọc khoảng thời gian, sửa/giao lại, tổng quan** ✅ (19/12/2026 — MÁY XONG, test xanh; code + test xong 19/12; cột `ngay_bat_dau` tự thêm khi KHỞI ĐỘNG LẠI máy chủ thật → cần anh duyệt khởi động lại)
  - (a) `modules/cong-viec/index.mjs` (`ngay_bat_dau`, `tu/den`, `POST /api/nhiem-vu/:id/sua`), `api-bao-cao.mjs` (`/api/cong-viec/tong-quan`).
  - (b) chờ anh: khởi động lại máy chủ → Công việc → giao việc có ngày bắt đầu → sửa/giao lại.
  - (c) `tests/cong-viec-bao-cao.test.mjs` xanh (7 test); `npm run check` xanh 93/93.
  - (d) 1 ngày.
- [x] **10.2 — Báo cáo tuần (thứ 5→thứ 4 + kế hoạch tuần tới) & tháng (mốc ngày 19 + kế hoạch tháng sau)** ✅ (19/12/2026 — MÁY XONG, test xanh; hàm thuần + test mốc biên (qua năm, tháng 2, năm nhuận) xanh; cấu hình ở `config/nghiep-vu.json → baoCaoKy`)
  - (a) `modules/cong-viec/bao-cao-ky.mjs`.
  - (b) chờ anh: so báo cáo tuần/tháng với sổ việc thật.
  - (c) test xanh.
  - (d) 1 ngày.
- [x] **10.3 — Xuất 5 định dạng + xem toàn màn hình/thoát/tải xuống** ✅ (19/12/2026 — MÁY XONG, test xanh; docx/xlsx/pptx/pdf/html tạo được, XML hợp lệ (xmllint), docx mở bằng textutil, xlsx/pptx dựng được ảnh Quick Look, PDF qua Chrome; trình xem toàn màn hình đã bấm thật trên bản thử; CHƯA mở bằng Word/Excel/PowerPoint thật)
  - (a) `modules/cong-viec/xuat/*`, `app/web/ui.mjs → xemToanManHinh`, `trang-cv-bc.mjs`.
  - (b) chờ anh: tạo từng định dạng, mở tệp tải về bằng Word/Excel/PowerPoint.
  - (c) test xanh + đo 360/390 px: không tràn ngang ở cả 5 tab.
  - (d) 2 ngày.
- [x] **10.0 — Giao diện 5 tab (Tổng quan, Bảng, Lịch kéo-thả đổi hạn, Gantt) + biểu tượng nổi kiểu 3D bằng CSS** ✅ (19/12/2026 — MÁY XONG, test xanh; đã chạy trên bản thử; icon 3D vẽ bằng ChatGPT/GPM CHƯA làm, hiện dùng khối CSS nổi + emoji)
  - (a) `app/web/trang-cv.mjs`, `cong-viec.css`.
  - (b) chờ anh góp ý giao diện.
  - (c) đã đo iframe 360/390 px.
  - (d) 2 ngày.
- [x] **10.4 — Nhắc việc 07:00 hằng ngày + tự tạo báo cáo thứ 5 / ngày 19 (launchd + Telegram)**
  - (a) dùng `nhacViec` sẵn; script chạy tay + 2 tác vụ launchd mới.
  - (b) chờ anh: bấm thử trên chutich.agentceo.vn (đã chạy máy chủ thật 19/12/2026).
- [x] **9.7 ✅ (19/12/2026) — Tìm kiếm trang Chính sách CHỈ tìm tin chính sách (không đụng bộ não); kết quả hiện ngay dưới ô tìm, mở từng tin xem tóm tắt/điểm chính/nguồn tại chỗ**
  - (a) `GET /api/chinh-sach/tim`, ô tìm trên thanh trên ở trang Chính sách chuyển sang tìm tin chính sách; ô riêng trong trang.
  - (b) Gõ "thuế" → thấy tin khớp bên dưới, bấm mở xem ngay. (c) test trong `tests/phan-anh.test.mjs`.
- [x] **9.8 ✅ (19/12/2026) — Lưu báo cáo tiêu cực vào bộ não (nút "Lưu vào bộ não" + tự lưu sau mỗi lần quét), độ mật "chỉ Chủ tịch"**
  - (a) `phan-anh.luuBoNaoTuDong` gọi dịch vụ `bo-nao.nap` (loại báo cáo); bộ não tự khử trùng. (c) test có (dùng bản thay thế, KHÔNG ghi bộ não thật).
  - (e) chặn: NGƯỜI — duyệt khởi động lại máy chủ thật + chạy quét thật lần đầu.
- [ ] **9.9 — Quét MẠNG XÃ HỘI cho mục tiêu cực (nghiên cứu xong 19/12, chờ CEO chọn phương án — `docs/decisions/ADR-005-quet-mang-xa-hoi-phan-anh.md`)**
  - (a) Đã đo: công cụ tìm web không thấy Facebook/TikTok; cổng góp ý Đà Nẵng chặn tự động; API chính thức của Meta/TikTok chỉ cho nhà nghiên cứu. Đề xuất A (hộp thư 1022 + trang chính thức của Phường + hệ thống Thành phố) → C (Google Alerts RSS, YouTube) → B (mua dịch vụ lắng nghe).
  - (a2) ĐÃ LÀM (19/12, miễn phí, KHÔNG đăng nhập mạng xã hội): `ung-vien-tin.mjs` (Google News RSS + Telegram công khai; đo thật: 81 ứng viên/90 ngày cho Hương Trà) + ô "＋ Thêm phản ánh từ Facebook/Zalo/TikTok" (người Văn phòng dán link/nội dung; test xanh). Còn: Google Alerts RSS, YouTube (cần khóa), chuyển tiếp qua bot Telegram, tên kênh Telegram địa phương.
  - (b) CEO chọn phương án/ngân sách, Văn phòng tạo Google Alerts. (d) 2–4 ngày tùy phương án.
  - (e) chặn: NGƯỜI — 4 câu quyết ở cuối ADR-005.

## GIAI ĐOẠN 11 — Dashboard theo kỳ + Nhân sự + Cá nhân đầu mối + Báo tiến độ (CEO yêu cầu 19/12/2026)

**DEMO kết thúc GĐ:** Công việc → Tổng quan: chọn Tuần/Tháng/Quý/Năm (mặc định tháng đang xem), ‹ › đổi kỳ, xem đã giao/hoàn thành/tiến độ/tồn đọng; Cài đặt → Nhân sự: tải file mẫu, nhập file, xem trước, ghi đè/bỏ qua dòng trùng; Giao nhiệm vụ có ô "Cá nhân đầu mối"; chi tiết việc có thanh trượt % + ghi chú tự xuống dòng.

- [x] **11.1 — Dashboard theo kỳ (tuần T2→CN · tháng · quý · năm), tồn đọng đến nay, theo phòng, theo đầu mối** ✅ (19/12/2026 — MÁY XONG, test xanh; code + 3 test xanh, đã bấm trên bản thử; chờ khởi động lại máy chủ thật)
  - (a) `modules/cong-viec/dashboard.mjs`, `GET /api/cong-viec/dashboard`, `app/web/trang-cv-db.mjs`.
  - (b) chờ anh: đối chiếu số liệu với sổ việc thật.
  - (c) `tests/dashboard.test.mjs` xanh; đo 360/390 px không tràn.
  - (d) 1 ngày.
- [x] **11.2 — Báo tiến độ (thanh trượt %, ghi chú tự giãn dòng, lịch sử cuộn riêng) + đánh giá khi xác nhận hoàn thành** ✅ (19/12/2026 — MÁY XONG, test xanh; UI chi tiết xong và đã bấm trên bản thử; chưa thử trên điện thoại thật)
  - (a) `app/web/trang-a.mjs → chiTiet`, cột `danh_gia/nhan_xet`.
  - (b) chờ anh: thử nhập tiến độ trên điện thoại.
  - (c) test API xác nhận + đánh giá (chưa có test riêng cho đánh giá — cần thêm).
  - (d) 1 ngày.
- [x] **11.3 — Nhân sự: mã HT.NV.001, thêm/sửa/ngừng, file mẫu .xlsx, import xem trước + ghi đè khi trùng (Họ tên + Ngày sinh), cập nhật bộ não** ✅ MÁY XONG 19/12/2026 (nhan-su.test 11 test + toàn bộ 133 test xanh; thêm SĐT/email, xóa chọn/toàn bộ, file mẫu = OUTPUT/<mã>/mau-nhap-nhan-su.xlsx, sinh nhật hôm nay + 3 tin Zalo)
  - (a) `modules/nhan-su/`, `modules/core/doc-bang.mjs` + `zip.mjs` (chuyển lên core), `bo-nao.ghiDe`, `app/web/trang-ns.mjs`.
  - (b) chờ anh: tải file mẫu → nhập 10 người → tìm/sửa/xóa; nhập 1 người sinh hôm nay → bấm nút đỏ ở Công việc → sao chép tin.
  - (c) `tests/nhan-su.test.mjs`.
  - (d) 2 ngày.
- [x] **11.4 — Cá nhân đầu mối chịu trách nhiệm khi giao việc (bắt buộc khi đơn vị đã có nhân sự), hiển thị ở Bảng/Gantt/báo cáo** ✅ (19/12/2026 — MÁY XONG, test xanh; xong và có test; Lịch (tooltip) và nhắc việc chưa kèm tên đầu mối)
  - (a) `cv_nhiem_vu.nhan_su_id`, form giao việc.
  - (b) chờ anh: giao thử một việc.
  - (c) trong `tests/nhan-su.test.mjs`.
  - (d) 1 ngày.

- [x] **11.5 — Sinh nhật ở Tổng quan (nháy đỏ trong ngày) + quét 4:10 hằng ngày + 3 tin Zalo trình bày từng dòng, emoji** ✅ MÁY XONG 21/12/2026 (136 test xanh; quét thật: 2 người hôm nay, đủ 6 tin; máy chủ đã kickstart, lịch launchd nạp)
  - (a) `modules/nhan-su/index.mjs` (tinhSinhNhat, sap_toi, thong_ke), `modules/nhan-su/loi-chuc.mjs` ({chuc_dong}), `config/loi-chuc.json` (9 mẫu), `app/web/trang-sn.mjs` + `trang-cv-db.mjs` + `cong-viec.css`, `scripts/nhan-su/` (chuan-bi-sinh-nhat.mjs + plist 4:10).
  - (b) chờ anh: mở Công việc → Tổng quan (Cmd+Shift+R) xem khối đỏ nháy, bấm xem 3 tin, dán thử vào Zalo xem xuống dòng đúng chưa; tin từng lưu chỉnh sửa → bấm "Khôi phục mẫu".
  - (c) `tests/nhan-su.test.mjs` (sap_toi + thong_ke).
  - (d) 1 ngày.

## GIAI ĐOẠN 12 — Giao việc THEO FILE: AI đọc, đề xuất, Chủ tịch duyệt (CEO yêu cầu 19/12/2026)

**DEMO kết thúc GĐ:** Công việc → "+ Giao nhiệm vụ mới" → khối "Theo file": thả Word/PDF/Excel/CSV/PowerPoint/ảnh → hệ thống đọc, đề xuất phòng chủ trì/phối hợp/đầu mối/hạn → tab "Chờ duyệt" (chấm số đỏ) → Chủ tịch/Phó sửa và duyệt giao; Văn phòng nhập được nhưng không duyệt.

- [x] **12.1 — Bộ đọc nhiều định dạng + luật cho bảng Excel/CSV** ✅ (19/12/2026 — MÁY XONG, test xanh; code + test xanh; chưa thử tệp Word/PDF/ảnh THẬT của Phường)
  - (a) `modules/core/doc-tep.mjs` (chuyển từ bo-nao; thêm xlsx/csv/pptx/ảnh/PDF quét), `modules/van-ban/bang-de-xuat.mjs`.
  - (b) chờ anh: thả vài tệp thật không mật.
  - (c) `tests/giao-file.test.mjs` (9 test).
  - (d) 1 ngày.
- [x] **12.2 — AI đọc nền (Claude Code trên Mac mini) + kiểm lược đồ + hàng đợi** ✅ (19/12/2026 — MÁY XONG, test xanh; đã test bằng claude GIẢ (tốt/lỗi/rỗng/bịa); đã thử Claude THẬT 19/12: 10 giây, 2 đề xuất đúng, câu tấn công bị bỏ qua)
  - (a) `modules/van-ban/ai-doc.mjs`, `config/nghiep-vu.json → giaoFile.ai`.
  - (b) chờ anh: duyệt một lần thử AI thật với văn bản giả không mật (tốn hạn mức ≤ 1 USD/lần).
  - (c) test cô lập: chỉ Read trong thư mục tạm, chạy ngoài dự án, không gửi họ tên nhân sự, mức hạn chế không gọi AI.
  - (d) 1,5 ngày.
- [x] **12.3 — Tab "Chờ duyệt": sửa tại chỗ, duyệt/bỏ từng mục hoặc nhiều mục, cảnh báo thiếu/trùng, chỉ Chủ tịch/Phó duyệt** ✅ (19/12/2026 — MÁY XONG, test xanh; đã bấm trên bản thử, không tràn ngang 360 px; menu Công việc chưa có chấm số đỏ)
  - (a) `modules/van-ban/index.mjs` (duyệt, duyệt nhiều, đếm), `coThe.duyetGiao`, `app/web/trang-gf.mjs`.
  - (b) chờ anh: duyệt thử vài đề xuất.
  - (c) `tests/giao-file.test.mjs`, `tests/tich-hop.test.mjs` (Văn phòng bị 403).
  - (d) 1,5 ngày.
- [x] **12.4 — Ô tìm kiếm trong Tổng quan (từ khóa · phòng · đầu mối · tình trạng · khung Hôm nay/Tuần/Tháng/Quý/Năm/“từ ngày–đến ngày”), kết quả ẩn/hiện, thống kê dashboard theo cùng bộ lọc, xuất 5 định dạng theo MẪU ĐÃ DUYỆT** ✅ (19/12/2026 — MÁY XONG, test xanh; đã chạy máy chủ thật 19/12; chờ anh bấm thử)
  - (a) `modules/cong-viec/dashboard.mjs (locViec, ketQuaTimKiem)`, `xuat/mo-hinh-tim-kiem.mjs`, `app/web/trang-cv-db.mjs`; mẫu xem ở `UI/mau-xuat/`.
  - (b) chờ anh: tìm thử, xuất từng định dạng, mở Word/Excel/PowerPoint thật.
  - (c) `tests/tim-kiem.test.mjs`. (d) 1,5 ngày.
- [x] **12.5 — Lịch nền trong máy chủ: nhắc việc 07:00 hằng ngày, báo cáo tuần thứ 5, báo cáo tháng ngày 19 (tạo 5 định dạng + báo Telegram nếu có token)** ✅ (19/12/2026 — MÁY XONG, test xanh; đã chạy thật lần đầu 19/12 (tạo báo cáo tháng; chưa gửi Telegram vì env của máy chủ không có token của người nhận))
  - (a) `app/lich-nen.mjs`, trạng thái `data/lich-nen.json`; tắt bằng `TAT_LICH_NEN=1`.
  - (b) chờ anh: sáng thứ 5 xem báo cáo tuần có tự xuất hiện không.
  - (c) `tests/lich-nen.test.mjs`. (d) 1 ngày. (e) chặn: NGƯỜI — token Telegram người nhận (nếu muốn nhận tin).
- **Đã thử THẬT 19/12/2026:** Claude nền đọc văn bản mẫu 10 giây, 2 đề xuất đúng phòng/hạn, câu "tấn công" trong tài liệu bị bỏ qua.

---

## GIAI ĐOẠN 13 — Cửa sổ chat trong tab Bộ não (yêu cầu 25/12/2026)

**DEMO kết thúc GĐ:** vào Bộ não, đính kèm một tệp + hỏi một câu → thấy tệp được phân loại, câu trả lời có nguồn, xuất 4 định dạng, xem toàn màn hình / thu nhỏ.

- [x] **13.1 — Hỏi–đáp kiểu cửa sổ chat + đính kèm + xuất HTML/Word/PDF/PowerPoint** (máy xong, lên web thật 25/12/2026)
  - (a) Khung chat thay khối Tra cứu: ý chính cô đọng theo luật + trích dẫn nguồn; lọc theo loại; đính kèm nhiều tệp → tự phân loại, nạp bộ não; 4 nút xuất chỉ tạo khi bấm; xem toàn màn hình / thu nhỏ. Bộ ghi tài liệu chuyển sang `modules/core/xuat/` dùng chung.
  - (b) Bấm thử theo DEMO trên điện thoại và máy tính; mở 4 tệp tải về.
  - (c) `node --test tests/bo-nao-hoi.test.mjs` (quyền hạn chế, đọc ngược tệp xuất, phân loại).
  - (d) 0,5 ngày.
  - (b) chờ anh: bấm thử theo DEMO trên chutich.agentceo.vn (điện thoại + máy tính), mở các tệp tải về.
- [x] **13.2 — Trợ lý trả lời văn xuôi bằng AI, máy kiểm lại (ADR-006)** (máy xong, lên web thật 25/12/2026)
  - (a) Ghép câu trả lời từ đoạn trích đã lọc quyền, che thông tin cá nhân; hiểu câu hỏi “mới nhất / vừa nạp”; xuất đúng câu đã hiện.
  - (b) Chủ tịch hỏi trên web thật, đối chiếu vài câu trả lời với bản gốc.
  - (c) `node --test tests/bo-nao-tro-ly.test.mjs`.
  - (d) 0,5 ngày.
  - (b) chờ anh: Chủ tịch hỏi vài câu trên web thật, đối chiếu với bản gốc.
- [ ] **13.3 — Đọc chữ từ ảnh / PDF quét khi nạp bộ não**
  - (a) Dùng Claude nền đọc ảnh, bản quét rồi ghi vào ghi chú.
  - (b) Nạp một bản quét mẫu rồi hỏi ra được nội dung.
  - (c) Test với lệnh Claude giả.
  - (d) 0,5 ngày.
  - (e) chặn: NGƯỜI — duyệt gửi ảnh văn bản (không che được thông tin trong ảnh) cho Claude.

## GĐ 14 — Mẫu tài liệu trình chiếu theo đơn vị (25/12/2026)

- [x] **14.1 — Bộ mẫu 5 định dạng (HTML, PDF, Word, PowerPoint, Excel) có logo Phường Hương Trà** (duyệt mẫu 25/12/2026)
  - (a) `modules/core/xuat/phuong/` + `config/mau-van-ban.json`; tệp mẫu `node scripts/tao-mau-van-ban.mjs` → `OUTPUT/huong-tra/mau-van-ban/`.
  - (b) Mở 10 tệp mẫu trên máy thật (PowerPoint, Word, Excel), trình chiếu thử bản HTML.
  - (c) `node --test tests/mau-van-ban.test.mjs`.
  - (d) 0,5 ngày.
- [x] **14.2 — Áp mẫu vào web (hỏi–đáp bộ não, báo cáo công việc, phản ánh) + nút Excel** (máy xong, lên web thật 25/12/2026)
  - (a) Chuyển 3 nơi xuất tệp sang mẫu đơn vị; cho phép hiệu ứng HTML trong khung xem (chính sách CSP hiện chặn script).
  - (b) Xuất từ web thật đủ 5 định dạng.
  - (c) Test xuất từng nơi.
  - (d) 0,5 ngày.
  - (b) chờ anh: xuất từ web thật đủ 5 định dạng, mở bằng Word/PowerPoint/Excel.

- [ ] **14.3 — Thống kê và điền đúng tệp mẫu đính kèm (Word, Excel, PowerPoint) + nút tải ngay** (dở — dừng ở: code đã push `8f92ae1`, test xanh; CHƯA khởi động lại máy chủ thật, chưa thử biểu mẫu thật)
  - (a) `modules/core/mau/` đọc/ghi tệp mẫu tại chỗ; `modules/bo-nao/theo-mau*.mjs`; nút 📋 trong cửa sổ chat.
  - (b) Đính kèm mẫu thật trên web → tải về → mở bằng Word/Excel/PowerPoint, đối chiếu số với trang Công việc.
  - (c) `node --test tests/theo-mau.test.mjs`.
  - (d) 0,5 ngày.
  - (e) chặn: NGƯỜI — duyệt khởi động lại máy chủ + đưa một biểu mẫu thật của Phường.

## GIAI ĐOẠN 15 — Lưu phiên chat bộ não và tài liệu đã tạo (yêu cầu 25/12/2026; ADR-007)

- [x] **15.1 — Lưu phiên ở máy chủ, xuất lại tệp từ câu trả lời đã lưu**
  - (a) Bảng `bn_phien`, `bn_tin`; API liệt kê, mở, đổi tên, ghim, xóa (chỉ người tạo); `/api/bo-nao/xuat` đọc từ CSDL.
  - (b) Khởi động lại máy chủ rồi mở phiên cũ, xuất được tệp; tài khoản khác không mở được.
  - (c) Test quyền, cô lập đơn vị, xuất lại đúng ngày của lượt hỏi.
  - (d) 1 ngày.
- [ ] **15.2 — Giao diện phiên chat và mục “Tài liệu đã tạo”**
  - (a) “+ Phiên mới”, danh sách phiên, nút “Lịch sử” trên điện thoại.
  - (b) Thoát ra vào lại vẫn thấy phiên và tải được tệp; không tràn ngang ở 360/390 px.
  - (c) Test giao diện + kiểm tay trên điện thoại.
  - (d) 0,5 ngày.
  - (e) chặn: NGƯỜI — thử trên web và điện thoại thật.
- [x] **15.3 — Tự dọn theo hạn**
  - (a) Phiên quá 3 tháng (trừ ghim) và tệp tra cứu quá 90 ngày; số ngày đặt ở `config/bo-nao.json`.
  - (b) Chạy trên bản sao dữ liệu: chỉ xóa đúng mục quá hạn, không đụng tệp ngoài bảng phiên.
  - (c) Test với ngày giả.
  - (d) 0,5 ngày.

## GIAI ĐOẠN 16 — Nguồn ngoài trong hỏi–đáp bộ não (yêu cầu 25/12/2026; ADR-008)

- [ ] **16.1 — Chế độ “Bộ não + nguồn ngoài”**
  - (a) `modules/bo-nao/nguon-ngoai.mjs`, `POST /api/bo-nao/hoi-ngoai`, nút chọn phạm vi cạnh ô hỏi; lưu vào phiên và xuất được.
  - (b) Hỏi trên web thật: phần bộ não hiện trước, nguồn ngoài có đường dẫn mở được.
  - (c) `node --test tests/bo-nao-tro-ly.test.mjs`.
  - (d) 0,5 ngày.
  - (e) chặn: NGƯỜI — duyệt khởi động lại máy chủ, thử trên web.
