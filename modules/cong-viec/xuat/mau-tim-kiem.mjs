// Mô hình MẪU (số liệu GIẢ) cho biểu mẫu "Kết quả tìm kiếm & thống kê công việc" — để duyệt trình bày trước khi áp dụng.
const PH = ["Văn phòng HĐND-UBND", "Phòng Kinh tế, Hạ tầng và Đô thị", "Phòng Văn hóa – Xã hội", "Công an phường", "Ban Chỉ huy Quân sự", "Trung tâm Phục vụ hành chính công"];
const NS = ["Nhân sự Mẫu 01 · HT.NV.001", "Nhân sự Mẫu 02 · HT.NV.002", "Nhân sự Mẫu 03 · HT.NV.003", "Nhân sự Mẫu 04 · HT.NV.004", "Nhân sự Mẫu 05 · HT.NV.005"];
const VIEC = [
  ["Hoàn thiện hồ sơ nghiệm thu đường nội bộ khu phố 2 và bàn giao cho đơn vị quản lý khai thác theo đúng quy định của thành phố", 1, 1, "01/10/2026", "02/11/2026", 70, "Tồn đọng kéo dài (47 ngày)"],
  ["Giải quyết đơn tố cáo tổ dân phố 5 liên quan đến việc lấn chiếm hành lang an toàn lưới điện", 0, 3, "20/10/2026", "13/11/2026", 25, "Tồn đọng kéo dài (36 ngày)"],
  ["Kiểm tra an toàn phòng cháy chữa cháy các cơ sở kinh doanh dịch vụ trên địa bàn", 2, 3, "01/11/2026", "05/12/2026", 50, "Quá hạn (14 ngày)"],
  ["Rà soát hộ nghèo, cận nghèo cuối năm và lập danh sách hỗ trợ dịp Tết Nguyên đán", 3, 2, "15/11/2026", "12/12/2026", 40, "Quá hạn (7 ngày)"],
  ["Hoàn thành báo cáo kết quả công tác quý IV gửi UBND thành phố", 0, 0, "01/12/2026", "18/12/2026", 60, "Quá hạn (1 ngày)"],
  ["Phê duyệt kế hoạch vệ sinh môi trường dịp Tết", 1, 1, "10/12/2026", "20/12/2026", 0, "Sắp đến hạn"],
  ["Cập nhật cơ sở dữ liệu dân cư", 2, 3, "01/12/2026", "22/12/2026", 100, "Chờ xác nhận hoàn thành"],
  ["Trả lời kiến nghị cử tri tổ dân phố 3 về điện chiếu sáng công cộng tại các ngõ hẻm", 0, 0, "05/12/2026", "27/12/2026", 30, "Đang thực hiện"],
  ["Tổ chức diễn tập phòng chống thiên tai", 4, 4, "10/12/2026", "08/01/2027", 0, "Chưa thực hiện"],
  ["Xây dựng kế hoạch tiếp công dân định kỳ quý I", 0, 5, "15/12/2026", "13/01/2027", 0, "Chưa thực hiện"],
  ["Báo cáo công tác tháng 11", 0, 0, "01/12/2026", "09/12/2026", 100, "Hoàn thành đúng hạn"],
  ["Tổng hợp số liệu kinh tế – xã hội 11 tháng đầu năm", 1, 1, "01/12/2026", "10/12/2026", 100, "Hoàn thành trễ"],
].map(([t, n, p, bd, han, pct, tt], i) => [String(i + 1), t, NS[n], PH[p], bd, han, `${pct}%`, tt]);
export function moHinhMau() {
  const ton = VIEC.filter((r) => /Tồn đọng|Quá hạn/.test(r[7]));
  const cot = ["STT", "Nhiệm vụ", "Đầu mối", "Phòng chủ trì", "Bắt đầu", "Hạn", "Tiến độ", "Tình trạng"], rong = [0.04, 0.31, 0.13, 0.15, 0.07, 0.07, 0.08, 0.15];
  const bangNhom = (tieu, ghi, nhan, ten) => ({ tieu_de: tieu, ghi_chu: ghi, cot: ["STT", nhan, "Thuộc kỳ", "Đã xong", "Tồn đọng", "Tiến độ TB"], rong: [0.05, 0.43, 0.13, 0.13, 0.13, 0.13],
    hang: ten.map((p, i) => [String(i + 1), p, String([4, 3, 2, 2, 1, 1][i]), String([1, 1, 0, 0, 0, 0][i]), String([2, 1, 1, 1, 0, 0][i]), `${[62, 48, 40, 50, 0, 0][i]}%`]), so: ten.length });
  return { mau: true, ngang: true, tieu_de: "KẾT QUẢ TÌM KIẾM VÀ THỐNG KÊ CÔNG VIỆC", don_vi: "Phường Hương Trà (số liệu mẫu)", phu_de: "Khoảng thời gian: 01/12/2026 – 19/12/2026 · Từ khóa: “hồ sơ, báo cáo, kiểm tra” · 12 kết quả", ngay_lap: "2026-12-19", ten_tep: "mau-tim-kiem",
    bo_loc: [["Khoảng thời gian", "01/12/2026 – 19/12/2026 (Tháng 12/2026)"], ["Từ khóa", "hồ sơ, báo cáo, kiểm tra"], ["Phòng, ban", "Tất cả"], ["Cá nhân đầu mối", "Tất cả"], ["Tình trạng", "Tất cả đang mở và đã hoàn thành"]],
    tom_tat: [["Đã giao trong kỳ", 5], ["Hoàn thành trong kỳ", 2], ["Đang thực hiện", 5], ["Tồn đọng đến nay", ton.length], ["Hoàn thành đúng hạn", "50%"], ["Tiến độ trung bình", "47%"]],
    bieu_do: { tieu_de: "Giao và hoàn thành theo tuần", cot: [{ nhan: "30/11", giao: 1, xong: 0 }, { nhan: "07/12", giao: 3, xong: 2 }, { nhan: "14/12", giao: 2, xong: 0 }, { nhan: "21/12", giao: 0, xong: 0 }] },
    muc: [
      { tieu_de: "I. Việc tồn đọng, cần xử lý gấp", ghi_chu: "Có hạn đến hết kỳ đang xem nhưng đến hôm nay chưa hoàn thành — trễ nhiều nhất xếp trước.", cot, rong, hang: ton, so: ton.length },
      { tieu_de: "II. Kết quả tìm kiếm — danh sách đầy đủ", ghi_chu: "Toàn văn nhiệm vụ, không cắt chữ. Sắp theo hạn hoàn thành.", cot, rong, hang: VIEC, so: VIEC.length },
      bangNhom("III. Thống kê theo phòng, ban", "Số việc thuộc kỳ, đã xong, tồn đọng và tiến độ trung bình.", "Phòng, ban", PH),
      bangNhom("IV. Thống kê theo cá nhân đầu mối", "Người chịu trách nhiệm xử lý và báo cáo.", "Cá nhân đầu mối", NS)],
  };
}
