# ADR-004 — Cây phạm vi 3 cấp (cả nước → thành phố → phường/xã) + quyền đọc của quản trị

- **Ngày:** 18/12/2026
- **Trạng thái:** Đã chốt (CEO 18/12/2026, qua plan đã duyệt)
- **Thay thế một phần:** ADR-002 mục 1–2 (2 tầng → theo cây) và mục 7 (admin đọc nội dung).

## Quyết định

1. **Cây phạm vi trong CSDL:** `dv_don_vi` thêm `cap` (`quoc-gia | tinh-tp | phuong-xa`; `he-thong` cho nút quản trị) và `ma_cha`.
   Ràng buộc: phường/xã thuộc tỉnh/TP; tỉnh/TP thuộc quốc gia; quốc gia không có cha. Chuỗi cấp trên tính từ DB
   (`chuoiPhamVi`) theo đơn vị của **phiên đã xác thực**. Chuỗi mặc định: Hương Trà → Đà Nẵng → Cả nước (CEO xác nhận).
2. **Mọi nội dung có `ma_so_huu` + `pham_vi`:** `lan-xuong` (nút sở hữu + mọi con cháu thấy) · `rieng-don-vi` (đúng nút đó) ·
   `han-che` (Chủ tịch/Phó được ủy quyền của nút đó). Một quy tắc duy nhất: `modules/core/pham-vi.mjs` (`dkPhamVi` cho SQL,
   `nhinThay` cho một bản ghi; test đối chiếu hai hàm khớp nhau). Cấp trên KHÔNG thấy tin `lan-xuong` của cấp dưới.
3. **Bộ não theo cây:** `BO_NAO/chung/quoc-gia/` · `BO_NAO/chung/tinh-tp/<ma>/` · `BO_NAO/don-vi/<ma>/`; vault cấp trên không chứa dữ liệu
   cấp dưới; đơn vị → cấp trên một chiều bằng chữ (`can_cu`). Thêm phường/tỉnh mới = thêm một dòng cây + vault từ khuôn, kế thừa
   nội dung chung bằng THAM CHIẾU, không sao chép. (Thi công ở Gói 2.)
4. **Quyền quản trị (thay ADR-002 mục 7):** quản trị **đọc thẳng** nội dung RIÊNG của đơn vị, không cần "mở khóa khẩn cấp".
   Giữ lại duy nhất lớp **nhật ký**: mỗi lần đọc ghi `quan-tri.doc-rieng` (mã đơn vị + người + mã đối tượng, không ghi nội dung),
   Chủ tịch đơn vị xem được qua `GET /api/nhat-ky-truy-cap`. Các module cũ (công việc, văn bản, chỉ tiêu…) CHƯA đổi — vẫn từ chối quản trị
   (`xemNoiDung`); chỉ module nội dung mới dùng `xemNoiDungRieng`. Muốn mở rộng sang module cũ phải có quyết định riêng.
5. **Không đổi:** mật nhà nước bị chặn ở cổng nạp; lãnh đạo cấm đọc chéo phường↔phường; nội dung chung chỉ chảy xuống.

## Di trú & rollback

`khoiTaoCore` tự thêm cột (`ALTER TABLE … ADD COLUMN`, mặc định `cap='phuong-xa'`, `ma_cha=NULL`) — KHÔNG ghi dòng dữ liệu nào vào CSDL cũ.
Gán `ma_cha` cho đơn vị thật (vd `huong-tra` → `da-nang`) là thao tác dữ liệu riêng, cần duyệt.
Rollback: `ALTER TABLE dv_don_vi DROP COLUMN ma_cha; ALTER TABLE dv_don_vi DROP COLUMN cap;`.

## Rủi ro

Admin đọc thẳng hạ một lớp bảo vệ; bù bằng nhật ký + Chủ tịch xem được. Nếu sau này có nhiều admin ngoài → xem xét "admin theo phường".
