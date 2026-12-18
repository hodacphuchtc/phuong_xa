# Điều khiển GPM để vẽ ảnh (ChatGPT) và tạo video (Flow) — ĐÃ DUYỆT (CEO 17/12/2026)

> Khuôn theo AGENT_CEO (`AGENT_ADMIN/.claude/rules/`: `ai-web-chi-qua-gpm-steg-owner`, `gpm-mot-ho-so-nhieu-the-moi-tac-vu-mot-the`,
> `gpm-tool-tao-video-flow`, `ve-anh-mac-dinh-gpt`). Cấu hình: `config/gpm.json`. Công cụ: `scripts/gpm/`.
> Khi trái nhau, luật an toàn của AGENT_CEO (dừng khi CAPTCHA/xác minh) thắng.

1. **Chỗ duy nhất:** hồ sơ GPM "gpm tool" trên Mac mini, API `127.0.0.1:9495` (CEO duyệt dùng chung hồ sơ này, 17/12/2026).
   Cấm ChatGPT/Gemini desktop, Chrome thường, Claude in Chrome cho các việc dự án này điều khiển. CEO tự đăng nhập; máy không nhập/lưu mật khẩu.
2. **Tài khoản được duyệt:** ChatGPT = `SataRobocs2` (Business); Flow/Gemini/NotebookLM = `steg.owner@gmail.com`.
   Công cụ kiểm trước khi làm; tài khoản khác → DỪNG, báo, không tự đổi.
3a. **Ảnh minh họa cho TIN chính sách (CEO 18/12/2026) = ChatGPT trong GPM steg.owner, ĐÚNG CÁCH AGENT_CEO** (`AGENT_ADMIN/scripts/nhuong-quyen/ve-anh-gpt.mjs`, luật `ve-anh-mac-dinh-gpt.md`, `anh-tin-khong-cat-dau.md`): chạy `node scripts/chinh-sach/ve-anh-tin.mjs --ve`. Kiểu "ảnh chụp như thật", AI KHÔNG vẽ chữ, không vẽ người thật; ảnh được đặt vào khung 16:9 (lệch ít → cắt nhẹ, lệch nhiều → đặt TRỌN trên nền mờ, KHÔNG cắt đầu/không méo); ảnh AI luôn có nhãn "Ảnh minh họa do AI tạo" và phải được soát bằng mắt. Tin có ảnh THẬT trong bài gốc thì dùng ảnh thật (`lay-anh-that.mjs`), ghi nguồn + link. Sai tài khoản → dừng, CEO tự đăng nhập.
3. **Vẽ ảnh mặc định (việc khác) = ChatGPT:** `node scripts/gpm/ve-anh-chatgpt.mjs ve --prompt "<MỘT DÒNG>" --ra UI/<tệp>.png`.
   Soạn prompt → vẽ → tải về → soát chữ tiếng Việt (dấu, chính tả) → ảnh lưu `UI/` (nhận diện, mockup) hoặc `OUTPUT/<mã-đơn-vị>/` (sản phẩm cho một đơn vị).
4. **Dữ liệu cấm đưa vào prompt gửi ChatGPT/Flow:** mọi thông tin thật của phường/xã, lãnh đạo, văn bản mật, token/khóa; chỉ dùng
   mô tả + dữ liệu mẫu ghi rõ "Dữ liệu mẫu". Lưu ý hội thoại nằm trong lịch sử workspace Business.
5. **Một hồ sơ, nhiều thẻ; mỗi tác vụ một thẻ riêng; xong chỉ đóng thẻ của mình.** Xong lô, nếu không còn thẻ thật của việc khác thì
   đóng hồ sơ: `node scripts/gpm/dong-ho-so-neu-trong.mjs`. Chỉ dừng/đóng thứ mình đã khởi động.
6. **Cổng trước khi mở:** `node ../AGENT_ADMIN/ung-dung/lib/kiem-bo-nho.mjs` phải "ĐỦ BỘ NHỚ" (đĩa < 20 GB hoặc áp lực nguy cấp → dừng, báo CEO);
   không chạy cùng tsc/next build/vitest toàn bộ; swap > 8 GB → dừng việc nặng (luật RAM Mac mini).
7. **Như người thật + dừng đúng lúc:** chờ ngẫu nhiên giữa thao tác, một việc một lúc; CAPTCHA, xác minh, "đăng nhập lại", cảnh báo bất
   thường, hết hạn mức/tín dụng → dừng, đóng thẻ, báo CEO, KHÔNG thử lại. Mỗi bước chỉ thử MỘT lần có kiểm kết quả.
8. **Video (Flow):** khi cần, làm trong hồ sơ này theo `gpm-tool-tao-video-flow` của AGENT_CEO (công cụ ở
   `AGENT_ADMIN/scripts/xay-kenh/flow-video/`). Trước MỖI lượt: kiểm khóa ưu tiên dây chuyền
   (`node ../AGENT_ADMIN/scripts/xay-kenh/flow-video/kiem-uu-tien.mjs`, từ 22:00 Flow thuộc dây chuyền đêm → không chen) và kiểm tín dụng
   (tín dụng Flow dùng CHUNG với AGENT_CEO). Chưa có công cụ Flow riêng cho dự án này — hạng mục riêng trong PLAN khi thật sự cần video.
9. **Kết quả AI chưa phải sản phẩm cuối:** ảnh có chữ phải soát dấu; logo/mascot thật chuyển thành SVG chuẩn; không dùng ảnh AI làm
   chứng cứ hay văn bản chính thức.
