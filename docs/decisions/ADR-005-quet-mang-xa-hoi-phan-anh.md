# ADR-005 — Cách "lắng nghe" mạng xã hội để phát hiện phản ánh tiêu cực về Phường (ĐỀ XUẤT — chờ CEO chọn)

Ngày: 19/12/2026 · Bối cảnh: mục "Thông tin tiêu cực cần xem xét" (GĐ 9). CEO: thông tin tiêu cực thường lên mạng xã hội trước báo; không quét được mạng xã hội thì mục này kém hiệu quả.

## Đã đo thật (19/12/2026)
| Thử | Kết quả |
| --- | --- |
| Công cụ tìm kiếm web của hệ thống | Chỉ thấy báo/cổng; **không lập chỉ mục Facebook/TikTok** nên không thấy bài đăng. |
| Cổng góp ý – phản ánh của Đà Nẵng (`gopy.danang.gov.vn`, kênh chính thức dân dùng) | Trang chạy bằng JavaScript; mở bằng trình duyệt tự động bị **tường lửa chặn** ("Web Page Blocked"). Không quét tự động được. |
| Trang Facebook/TikTok/YouTube mở bằng lệnh thường | Trả mã 200 nhưng chỉ là khung đăng nhập/JS, không có nội dung bài. |
| Meta Content Library (API Facebook/Instagram chính thức) | Chỉ cấp cho nhà nghiên cứu học thuật/phi lợi nhuận được duyệt — không dùng được cho việc này. |
| TikTok Research API | Chỉ cho nhà nghiên cứu (Mỹ/EU) — không dùng được. |

Kết luận: **không có cách miễn phí, hợp lệ nào phủ đủ Facebook nhóm/TikTok**. Phải chọn một trong các phương án dưới (có thể kết hợp).

## Phương án (xếp theo đề xuất)
**A. Dùng nguồn dữ liệu đã có sẵn của chính quyền (rẻ nhất, hợp pháp nhất) — ĐỀ XUẤT LÀM TRƯỚC**
1. *Hộp thư của chính Phường trên cổng góp ý/1022*: phường là bên nhận phản ánh nên có tài khoản xử lý; Văn phòng xuất danh sách (Excel/CSV) mỗi sáng → nạp bằng "Nạp tệp" của trang Bộ não → đưa vào mục tiêu cực (cần thêm bộ nhập tệp, MÁY làm được).
2. *Trang Facebook/Zalo OA chính thức của Phường*: dân hay bình luận/nhắn ở đây nhất. Nếu Phường cấp quyền quản trị trang cho ứng dụng (Graph API của Meta cho phép đọc bình luận + tin nhắn của trang MÌNH quản lý) → đọc đầy đủ, hợp pháp.
3. *Hệ thống giám sát mạng xã hội của Thành phố/Sở TT&TT*: nhiều tỉnh, thành đã có (VnSocial của VNPT đã triển khai 39+ tỉnh/thành; SocialBeat của TP.HCM). Đề nghị Thành phố chia sẻ bản tin/cảnh báo riêng cho Hương Trà → nạp vào mục này.

**B. Mua dịch vụ lắng nghe mạng xã hội (phủ rộng nhất, tốn phí)**
- Nền tảng trong nước: VnSocial (VNPT), Reputa, Buzzmetrics, QTSC Social Listening, V9… Nguồn thường gồm báo, Facebook, YouTube, diễn đàn (TikTok tùy nhà cung cấp); bán theo gói hợp đồng (chưa có giá công khai — cần xin báo giá).
- Dịch vụ thu thập dữ liệu công khai theo yêu cầu (loại Apify): trang/nhóm CÔNG KHAI của Facebook, TikTok, YouTube; trả phí theo lượng, khoảng vài chục USD/tháng cho quy mô một phường (ước lượng, cần thử). Ứng dụng nhận kết quả qua API, tự lọc từ khóa "Hương Trà…", chấm mức độ bằng luật, nạp vào mục này. Rủi ro: nền tảng có thể đổi/chặn; chỉ lấy được nội dung công khai.

**C. Nguồn miễn phí bổ trợ (độ phủ thấp nhưng làm ngay)**
- *Google Alerts → RSS*: Văn phòng tạo cảnh báo cho "phường Hương Trà" + từ khóa (phản ánh, bức xúc, khiếu nại…); Google gửi bài công khai mới (cả bài Facebook/YouTube/diễn đàn mà Google lập chỉ mục, thường chậm). Ứng dụng đọc RSS hằng ngày.
- *YouTube Data API* (khóa miễn phí): tìm video/bình luận nhắc Hương Trà.
- *Kênh Telegram công khai* của địa phương (đọc bản xem trước công khai).

**D. KHÔNG khuyến nghị**
- Đăng nhập Facebook bằng tài khoản cá nhân/GPM rồi cuộn nhóm tự động: vi phạm điều khoản nền tảng, dễ bị khóa tài khoản và dính CAPTCHA (luật dự án: gặp CAPTCHA phải dừng); vào **nhóm kín** là xâm phạm riêng tư (Luật 91/2025/QH15, NĐ 356/2025).
- Zalo cá nhân/nhóm: không có API công khai.

## Đề xuất lộ trình
1. Tuần này (MÁY): bộ nhập tệp Excel/CSV cho mục tiêu cực + đọc Google Alerts RSS + (nếu có khóa) YouTube. Chuẩn "bộ chuyển nguồn" để gắn thêm nguồn sau (mỗi nguồn = 1 tệp chuyển về khuôn tin chung).
2. Song song (NGƯỜI): CEO/Văn phòng (a) tạo Google Alerts, (b) hỏi Thành phố về hệ thống giám sát dùng chung + hộp thư 1022 của phường, (c) xin báo giá VnSocial/Reputa và/hoặc thử Apify 1 tháng.
3. Sau khi có tài khoản trang Facebook của Phường (NGOÀI): nối Graph API đọc bình luận trang.

## Cần CEO quyết
1. Ngân sách: có chi trả dịch vụ B không (và mức tối đa/tháng)?
2. Phường có quản trị trang Facebook/Zalo OA chính thức không, và đồng ý cấp quyền đọc cho ứng dụng?
3. Văn phòng có xuất được danh sách phản ánh từ cổng góp ý/1022 mỗi ngày không?
4. Đồng ý nguyên tắc: chỉ nội dung CÔNG KHAI, không vào nhóm kín, không dùng tài khoản cá nhân để cuộn tự động?

---
## BỔ SUNG 19/12/2026 — Nghiên cứu phương án MIỄN PHÍ và KHÔNG RỦI RO KHÓA NICK (CEO yêu cầu)

**Nguyên tắc cứng:** hệ thống KHÔNG BAO GIỜ đăng nhập Facebook/Zalo/TikTok bằng bất kỳ tài khoản nào (cá nhân, GPM, steg.owner…) để cuộn/đọc tự động. Khóa nick xảy ra khi tài khoản bị nền tảng phát hiện hành vi tự động — không đăng nhập thì không có nick để khóa.

### Đã thử thật (không đăng nhập)
| Nguồn miễn phí | Kết quả | Dùng được? |
| --- | --- | --- |
| **Google News RSS** (`news.google.com/rss/search`) | 50 bài trong 90 ngày cho "phường Hương Trà" từ ~19 báo/cổng (Báo Đà Nẵng, Nhân Dân, Lao Động, HueNgayNay, Vietnam.vn…). **Tìm ra cả bài mà công cụ tìm web trước đó bỏ sót** (vd "Cử tri phường Hương Trà kiến nghị các vấn đề về hạ tầng dân sinh", 12/11/2026). Không cần tài khoản/khóa. | ✅ ĐÃ NỐI: `scripts/chinh-sach/ung-vien-tin.mjs` |
| Kênh Telegram công khai (`t.me/s/<kênh>`) | Đọc được tin công khai (thử 20 tin), không đăng nhập. Cần CEO/Văn phòng cho **tên kênh** địa phương. | ✅ ĐÃ NỐI (danh sách kênh đang trống: `config/phan-anh.json → nguonMienPhi.telegram.kenh`) |
| Facebook Page Plugin (khung nhúng trang công khai) | Trả khung trống/đòi đăng nhập | ❌ |
| DuckDuckGo / Bing tìm `site:facebook.com` | DuckDuckGo chặn máy tự động (mã 202); Bing trả kết quả rác | ❌ |
| YouTube | Có RSS theo từng kênh (cần mã kênh); tìm kiếm theo từ khóa cần khóa API miễn phí (Google Cloud) | ⏳ cần khóa — CEO/Văn phòng tạo |
| Google Alerts (RSS) | Cần 1 tài khoản Google (không phải Facebook, không rủi ro khóa nick Facebook); gửi bài công khai mới gồm cả bài Facebook/YouTube/diễn đàn mà Google đã lập chỉ mục (không đầy đủ, chậm) | ⏳ Văn phòng tạo 3 cảnh báo → gửi URL RSS |

### Con đường duy nhất phủ được Facebook/Zalo/TikTok/nhóm kín mà vẫn miễn phí và an toàn: **NGƯỜI trong Văn phòng chuyển vào**
Cán bộ vốn đã là thành viên các nhóm địa phương, thấy phản ánh thì **dán link + nội dung** vào ô "＋ Thêm phản ánh từ Facebook / Zalo / TikTok…" (đã làm xong: chỉ Chủ tịch/Phó/Văn phòng thêm được; Văn phòng thêm được nhưng KHÔNG xem được mục; tự chấm mức độ, khử trùng, có nhật ký). Hệ thống không đụng tài khoản nào nên không có gì để khóa. Bước tiếp (làm nhanh): chuyển tiếp tin nhắn cho bot Telegram của Chủ tịch/Văn phòng → tự thêm.

### Giới hạn phải nói thẳng
Miễn phí + an toàn thì **không thể tự động phủ Facebook/TikTok**. Phủ tự động chỉ có khi (a) phường cấp quyền quản trị trang Facebook chính thức của phường (Graph API đọc bình luận trang mình — không phải cào, không đụng nick cá nhân), hoặc (b) dùng hệ thống giám sát của Thành phố, hoặc (c) mua dịch vụ (phương án B ở trên).
