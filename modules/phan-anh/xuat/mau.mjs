// Chuyển dữ liệu báo cáo phản ánh sang mô hình chung của mẫu tài liệu đơn vị (core/xuat/phuong).
import { GHI_CHU, dongTin } from "./chung.mjs";
import { ngayVN } from "./bao-cao.mjs";

const nhom = (tieu_de, cot, ds) => ({ tieu_de, cot: [cot, "Số tin"], rong: [0.8, 0.2], hang: ds.map((x) => [String(x.ten), String(x.so)]) });

export function moHinh(bc, dinhDang) {
  const th = bc.tongHop, dt = bc.danhTinh, muc = [];
  if (th.theoKenh.length) muc.push(nhom("Theo kênh", "Kênh", th.theoKenh));
  if (th.theoChuDe.length) muc.push(nhom("Theo chủ đề", "Chủ đề", th.theoChuDe));
  if (th.theoNguon.length) muc.push(nhom("Theo nguồn", "Nguồn", th.theoNguon));
  if (th.theoNgay.length) muc.push(nhom("Theo ngày", "Ngày", th.theoNgay.map((x) => ({ ten: ngayVN(x.ten), so: x.so }))));
  if (dt && th.nguoiPhanAnh.length) muc.push({ tieu_de: "Người phản ánh (thông tin công khai)", cot: ["Tên / tài khoản", "Liên hệ do chính họ đăng", "Kênh", "Số bài"], rong: [0.3, 0.42, 0.18, 0.1],
    hang: th.nguoiPhanAnh.map((n) => [n.ten, n.lien_he || "—", n.kenh, String(n.so_bai)]) });
  if (dinhDang === "xlsx" && bc.tin.length) { // bảng tính: một trang chi tiết để lọc/sắp xếp, mỗi tin một dòng
    const cot = ["STT", "Tiêu đề", "Mức độ", "Ngày đăng", "Kênh", "Nguồn", "Chủ đề", "Tóm tắt", "Vì sao ảnh hưởng điều hành", "Gợi ý hướng xử lý (tham khảo)", "Liên kết nguồn", ...(dt ? ["Người phản ánh", "Liên hệ"] : [])];
    const rong = [0.04, 0.3, 0.07, 0.08, 0.09, 0.14, 0.11, 0.42, 0.32, 0.32, 0.32, ...(dt ? [0.14, 0.18] : [])];
    muc.push({ tieu_de: "Chi tiết", cot, rong, hang: bc.tin.map((t, i) => [String(i + 1), t.tieu_de, t.muc_do_ten, ngayVN(t.ngay_dang), t.kenh, t.nguon_ten, t.chu_de ?? "", t.tom_tat, t.anh_huong ?? "", t.goi_y ?? "", t.link_nguon, ...(dt ? [t.nguoi_phan_anh ?? "", t.lien_he ?? ""] : [])]) });
  } else bc.tin.forEach((t, i) => muc.push({ tieu_de: `Tin ${i + 1}/${bc.tin.length} · Mức độ ${t.muc_do_ten}`, cot: ["Mục", "Nội dung"], rong: [0.22, 0.78],
    hang: [["Tiêu đề", t.tieu_de], ...dongTin(t, dt).filter(([k]) => k !== "Mức độ")].map(([k, v]) => [k, String(v)]) }));
  return { tieu_de: "Báo cáo thông tin tiêu cực cần xem xét", don_vi: bc.donVi, phu_de: `${bc.nhanKhoang} · ${th.tong} tin`, ngay_lap: bc.hom, rieng: true, chan: GHI_CHU,
    tom_tat: [["Tổng số tin", th.tong], ...th.theoMucDo.map((x) => [`Mức độ ${x.ten}`, x.so])], muc };
}
