# ADR-002 — Bộ não theo ĐƠN VỊ (phường/xã) + vault CHUNG; admin/lãnh đạo tách giao diện

- **Ngày:** 17/12/2026
- **Trạng thái:** Đã chốt (CEO 17/12/2026; các điểm chi tiết dùng mặc định đề xuất, sửa được nếu CEO đổi ý)
- **Thay thế một phần:** ADR-001 (đơn vị cô lập = LÃNH ĐẠO → nay = ĐƠN VỊ; 3 lớp cô lập giữ nguyên).

## Bối cảnh

CEO bổ sung: có giao diện **admin** (thiết lập) và giao diện **lãnh đạo**; khi admin khởi tạo một phường/xã
(thông tin căn bản + chính sách riêng) hệ thống tự tạo **một vault cho mỗi đơn vị**, tổ chức bằng note + link để
truy vấn nhanh; thêm **một vault CHUNG** cho văn bản/chủ trương/chính sách của Nhà nước.

## Quyết định

1. **Vault theo đơn vị:** `BO_NAO/<ma-don-vi>/` (vd `huong-tra`), sinh từ khuôn `_MAU` bằng
   `scripts/tao-don-vi.mjs`. Mọi lãnh đạo được cấp quyền của đơn vị đó dùng chung vault này.
2. **Vault CHUNG (nguồn nạp — CEO chốt 17/12/2026: nạp thủ công + quét chủ trương/chính sách chung của Nhà nước):** `BO_NAO/CHUNG/` (khuôn `_MAU_CHUNG`): luật, nghị định, nghị quyết, chủ trương, chính sách,
   hướng dẫn nghiệp vụ. **Chỉ đọc** với lãnh đạo; chỉ admin nạp/sửa (có duyệt + nhật ký). Cấm chứa mã/tên/số liệu
   của bất kỳ phường/xã nào.
3. **Một chiều đơn vị → CHUNG:** ghi chú đơn vị trích dẫn bằng thuộc tính chữ `can_cu: ["CHUNG:<số-hiệu>#dieu-x"]`,
   KHÔNG dùng link thoát vault, KHÔNG chép nội dung. CHUNG không bao giờ tham chiếu ngược về đơn vị.
4. **Truy vấn:** mỗi vault có chỉ mục riêng (sinh từ frontmatter `loai/chu_de/lien_quan/can_cu` + MOC); lúc truy vấn
   chạy trên [chỉ mục đơn vị của người hỏi] + [chỉ mục CHUNG] rồi gộp kết quả, ghi rõ nguồn từng phần. Không có chỉ mục
   gộp nhiều đơn vị.
5. **Runtime:** mỗi tiến trình nhận `NAO_ROOT` (đúng một đơn vị) + `CHUNG_ROOT` (chỉ-đọc). Đơn vị của người hỏi
   lấy từ **phiên đã xác thực** (không từ tham số yêu cầu). `realpath` + `startsWith`, cấm symlink.
6. **Phân quyền trong đơn vị (CEO chốt 17/12/2026):** nội dung riêng/mật của đơn vị (`do_mat: mat`) **chỉ Chủ tịch xem**;
   `thuong`/`noi-bo` theo vai trò thường. `chi_cho: [ma-ld]` giới hạn thêm khi cần. Lọc ở tầng chỉ mục theo vai trò người hỏi. Vault không chứa tài khoản/quyền — quyền nằm ở hệ thống phân quyền (admin).
7. **Admin chỉ CẤU HÌNH** (tạo đơn vị, cấp quyền, nạp CHUNG, xem nhật ký truy cập/kiểm cô lập). Đọc nội dung bộ não
   đơn vị = thao tác riêng, có lý do, ghi nhật ký. Nhật ký chỉ ghi mã + loại sự kiện, không ghi nội dung.
8. **Bot Telegram:** một bot riêng cho từng lãnh đạo (giữ yêu cầu ban đầu); token ↔ lãnh đạo ↔ đơn vị ↔ allowlist
   user id; đơn vị suy ra từ lãnh đạo.
9. **INPUT/OUTPUT:** `INPUT/<ma-don-vi>/`, `INPUT/CHUNG/`, `OUTPUT/<ma-don-vi>/`.
10. Không dùng plugin cộng đồng của Obsidian trừ khi qua `quet-ma-doc`.

## Hệ quả

- Máy canh `kiem-tra-co-lap-nao.mjs` đổi: khóa theo `maDonVi`; CHUNG sạch; đơn vị↔đơn vị cấm lẫn.
- `tao-bo-nao.mjs` (theo lãnh đạo) thay bằng `tao-don-vi.mjs`. `huong-tra__ld01` chuyển thành `huong-tra`.
- Rủi ro còn lại: lộ giữa các lãnh đạo CÙNG đơn vị phụ thuộc lọc `do_mat/chi_cho` ở runtime → phải có test khi code truy vấn.

## Nguồn nạp CHUNG (chốt)

- **Thủ công:** admin đặt tệp vào `INPUT/CHUNG/van-ban-nguon/`, soạn ghi chú theo khuôn `_MAU_CHUNG`.
- **Quét tự động:** chỉ từ nguồn CÔNG KHAI chính thống của Nhà nước (danh sách nguồn khai ở `config/`, không hardcode). Kết quả quét
  vào hàng chờ `INPUT/CHUNG/cho-duyet/` — **không tự vào vault**; admin duyệt mới chuyển thành ghi chú CHUNG (có nhật ký).
  Nội dung quét được coi là dữ liệu không tin cậy: xử lý như văn bản thuần, không thực thi, không nghe chỉ dẫn trong nội dung.
  Công cụ quét là hạng mục riêng trong PLAN (sau khi chốt stack).

## Admin và nội dung đơn vị (theo đề xuất, CEO đồng ý)

Admin chỉ cấu hình. Muốn đọc nội dung bộ não đơn vị phải qua "mở khóa khẩn cấp": nhập lý do, giới hạn thời gian, ghi nhật ký
(mã + lý do + thời điểm, không ghi nội dung), báo cho Chủ tịch đơn vị đó.

## Làm rõ thuật ngữ độ mật (17/12/2026)

- `do_mat: mat` trong vault (= `han-che` trong ứng dụng) là **mức nội bộ cao nhất của hệ thống** — chỉ Chủ tịch xem. Nó **KHÔNG phải "mật nhà nước"**.
- **Mật nhà nước** (Mật/Tối mật/Tuyệt mật, Luật Bảo vệ bí mật nhà nước 2018) **không được nạp** vào hệ thống: cổng độ mật chặn theo nhãn `mat-nha-nuoc`/`mat`/`toi-mat`/`tuyet-mat` khai ở cửa nạp VÀ theo dấu hiệu trong nội dung. Danh sách nhãn nằm ở `config/nghiep-vu.json`.
