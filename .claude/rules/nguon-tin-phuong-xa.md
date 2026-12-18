# Nguồn tin của PHƯỜNG/XÃ: KHÔNG lấy từ cổng điện tử của chính phường/xã đó (CEO chốt 18/12/2026)

> Vì sao: phường/xã đã tự cập nhật tin trên cổng riêng của mình (vd `huongtra.danang.gov.vn`), chép lại sang đây chỉ trùng lặp và tốn tài nguyên.
> Áp dụng cho MỌI phường/xã đang có và sẽ thêm sau (khởi tạo đơn vị mới thì làm đúng các bước dưới).

1. **Loại nguồn cổng riêng:** khai tên miền cổng của phường trong `config/nguon-tin.json → loaiTruTheoDonVi` (`"<mã-đơn-vị>": ["<tên-miền>"]`). Hệ thống từ chối tin có link thuộc tên miền đó ngay lúc nạp (`napHangCho`), cổng đó cũng KHÔNG có trong `mienChoPhep`. Phường mới: thêm một dòng ở đây NGAY khi tạo đơn vị.
2. **Lấy tin phường từ nguồn chính thống KHÁC** có nhắc đến phường (đọc từng bài, đúng ngày, nói riêng về phường): báo Đảng/Nhà nước và cổng thành phố — Báo Nhân Dân, Báo Đà Nẵng, Cổng TTĐT thành phố, Báo Tin tức/TTXVN (vnanet), VietnamPlus, VOV, Đài PT-TH, Công an thành phố…; phường sáp nhập từ đơn vị cũ thì tìm cả theo tên cũ (Hương Trà ← Tam Kỳ cũ: An Sơn, Hòa Hương, Tam Ngọc; báo Quảng Nam). Chỉ báo/cổng trong `mienChoPhep`; thêm tên miền mới vào đó sau khi xác minh thật sự là báo/cổng chính thống.
3. **Không trùng sự kiện:** cùng một sự kiện đã có từ báo khác thì bỏ (chỉ giữ một bài).
4. **Số lượng:** tối đa 6 tin mới mỗi ngày cho khối phường (`hanMucMoiNgay`); ít hơn nếu không đủ hoặc trùng — không lấp bằng tin cũ/không liên quan. Tin phường để `pham_vi: rieng-don-vi`.
5. **Tin cũ hơn 30 ngày tự xóa** (`giuTinNgay`, `scripts/chinh-sach/don-tin-cu.mjs`); đổi quy tắc nguồn thì xóa tin cũ của nguồn bị loại: `node scripts/chinh-sach/don-tin-cu.mjs --ghi --go-mien <tên-miền>`.
