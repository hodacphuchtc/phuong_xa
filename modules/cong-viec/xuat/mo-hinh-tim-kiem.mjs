// Mô hình tài liệu "Kết quả tìm kiếm và thống kê công việc" từ kết quả của ketQuaTimKiem (dùng chung cho cả 5 định dạng xuất).
import { dinhDangVN } from "../../core/gio.mjs";
const COT = ["STT", "Nhiệm vụ", "Đầu mối", "Phòng chủ trì", "Bắt đầu", "Hạn", "Tiến độ", "Tình trạng"], RONG = [0.04, 0.31, 0.13, 0.15, 0.07, 0.07, 0.08, 0.15];
const dong = (r, i) => [String(i + 1), r.tieu_de, r.nhan_su_ten ?? "—", r.chu_tri_ten ?? "—", r.ngay_bat_dau ? dinhDangVN(r.ngay_bat_dau) : "—", r.han ? dinhDangVN(r.han) : "Thường xuyên", `${r.tien_do ?? 0}%`, r.nhan_chu + (r.so_ngay_tre ? ` (${r.so_ngay_tre} ngày)` : "")];
const nhom = (tieu, ghi, nhan, ds) => ({ tieu_de: tieu, ghi_chu: ghi, cot: ["STT", nhan, "Thuộc kỳ", "Đã xong", "Tồn đọng", "Tiến độ TB"], rong: [0.05, 0.43, 0.13, 0.13, 0.13, 0.13],
  hang: ds.map((g, i) => [String(i + 1), g.ten, String(g.tong), String(g.xong), String(g.ton_dong), `${g.tien_do_tb}%`]), so: ds.length });
export function moHinhTimKiem({ thong_ke: t, ds, bo_loc }, tenDonVi, hom) {
  const so = t.so, tonId = new Set(t.ton_dong.map((r) => r.id)), ton = ds.filter((r) => tonId.has(r.id));
  const tuKhoa = bo_loc.find(([k]) => k === "Từ khóa")?.[1];
  return { ngang: true, tieu_de: "KẾT QUẢ TÌM KIẾM VÀ THỐNG KÊ CÔNG VIỆC", don_vi: tenDonVi, phu_de: `${t.ky.nhan}${tuKhoa && tuKhoa !== "Không" ? ` · Từ khóa: “${tuKhoa}”` : ""} · ${ds.length} kết quả`, ngay_lap: hom, ten_tep: `tim-kiem-${t.ky.tu}-${t.ky.den}`, bo_loc,
    tom_tat: [["Đã giao trong kỳ", so.da_giao], ["Hoàn thành trong kỳ", so.hoan_thanh], ["Đang thực hiện", so.dang_lam], ["Tồn đọng đến nay", so.ton_dong], ["Hoàn thành đúng hạn", so.ty_le_dung_han == null ? "—" : `${so.ty_le_dung_han}%`], ["Tiến độ trung bình", `${so.tien_do_tb}%`]],
    bieu_do: { tieu_de: "Giao và hoàn thành theo thời gian", cot: t.xu_huong.map((c) => ({ nhan: c.nhan, giao: c.giao, xong: c.xong })) },
    muc: [{ tieu_de: "I. Việc tồn đọng, cần xử lý gấp", ghi_chu: "Có hạn đến hết kỳ đang xem nhưng đến hôm nay chưa hoàn thành — trễ nhiều nhất xếp trước.", cot: COT, rong: RONG, hang: ton.map(dong), so: ton.length },
      { tieu_de: "II. Kết quả tìm kiếm — danh sách đầy đủ", ghi_chu: "Toàn văn nhiệm vụ, không cắt chữ. Sắp theo hạn hoàn thành.", cot: COT, rong: RONG, hang: ds.map(dong), so: ds.length },
      nhom("III. Thống kê theo phòng, ban", "Số việc thuộc kỳ, đã xong, tồn đọng và tiến độ trung bình.", "Phòng, ban", t.theo_phong),
      nhom("IV. Thống kê theo cá nhân đầu mối", "Người chịu trách nhiệm xử lý và báo cáo.", "Cá nhân đầu mối", t.theo_nhan_su)] };
}
