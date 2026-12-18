import { dangKy, goi } from "../core/dich-vu.mjs";
import { coThe, yeuCau } from "../core/quyen.mjs";
import { kyBaoCao } from "../core/gio.mjs";
import * as nhatKy from "../core/nhat-ky.mjs";

const NHAN = "Gợi ý của hệ thống — Chủ tịch quyết định";
const MUC_CT = { "nguy-co": "có nguy cơ không đạt", cham: "đang chậm" };

export function khoiTao({ db, route }) {
  // Đề xuất "cần Chủ tịch xem xét, quyết định": luật xác định trên dữ liệu có nguồn; mỗi mục có căn cứ + lựa chọn.
  function deXuat(n) {
    yeuCau(coThe.xemToanDonVi(n), "Chỉ lãnh đạo/Văn phòng xem đề xuất phân tích.");
    const ds = [];
    for (const v of goi("cong-viec.vanDe", n)) {
      const ton = v.loai === "ton-dong";
      ds.push({ uu_tien: ton ? 1 : 3, tieu_de: `${ton ? "Nhiệm vụ tồn đọng kéo dài" : "Nhiệm vụ quá hạn"}: ${v.tieu_de.slice(0, 90)}`,
        can_cu: `Nhiệm vụ #${v.nhiem_vu_id}, chủ trì ${v.chu_tri_ten ?? "chưa xác định"}, hạn ${v.han_vn}, trễ ${v.so_ngay_tre} ngày.`,
        lua_chon: [`Họp riêng với ${v.chu_tri_ten ?? "đơn vị chủ trì"} để gỡ vướng mắc`, "Điều chỉnh hạn có lý do, ghi nhận vào sổ", "Giao Phó Chủ tịch trực tiếp theo dõi"],
        nguon: [{ loai: "nhiem-vu", id: v.nhiem_vu_id }], nhan: NHAN });
    }
    for (const c of goi("chi-tieu.vanDe", n)) {
      ds.push({ uu_tien: c.loai === "cham" ? 2 : 4, tieu_de: `Chỉ tiêu "${c.ten}" ${MUC_CT[c.loai]}`,
        can_cu: `Đạt ${Math.round(c.ty_le * 100)}% so với kỳ vọng tại kỳ này${c.du_bao ? `; dự báo cuối năm: ${c.du_bao === "co-the-dat" ? "có thể đạt" : "khó đạt"}` : ""}. Nguồn: ${c.nguon ?? "—"}.`,
        lua_chon: [`Yêu cầu ${c.phong ?? "đơn vị phụ trách"} báo cáo nguyên nhân và biện pháp`, "Điều chỉnh nguồn lực/biện pháp", "Đưa vào nội dung giao ban gần nhất"],
        nguon: [{ loai: "chi-tieu", id: c.chi_tieu_id }], nhan: NHAN });
    }
    for (const c of goi("bao-cao.vanDe", n, kyBaoCao())) {
      ds.push({ uu_tien: 5, tieu_de: `${c.nhan}`, can_cu: c.mo_ta, lua_chon: ["Giao Văn phòng yêu cầu phòng liên quan rà soát, nộp lại", "Tạm chưa đưa số liệu này vào báo cáo cấp trên"],
        nguon: c.nguon, nhan: NHAN });
    }
    return ds.sort((a, b) => a.uu_tien - b.uu_tien);
  }

  // Hỏi–đáp ngôn ngữ tự nhiên: định tuyến theo ý định → trả lời bằng MẪU câu từ dữ liệu thật + nguồn. Không có căn cứ → nói rõ, không bịa.
  // Bỏ dấu từng ký tự (giữ NGUYÊN độ dài chuỗi) để dò tên phường trong câu hỏi của quản trị.
  const bo = (t) => [...t].map((c) => c.normalize("NFD").replace(/\p{M}/gu, "").replace(/đ/g, "d")).join("");
  // Quản trị hỏi: phải NÊU TÊN phường/xã (hoặc mã) trong câu; hệ thống hỏi trong phạm vi đúng phường đó (ADR-004).
  // Đơn vị lấy từ cây đơn vị trong CSDL, chỉ khớp phường/xã có thật; mọi lần đọc ghi nhật ký để Chủ tịch phường xem được.
  function hoiQuanTri(n, cau) {
    const goc = String(cau ?? "").normalize("NFC");
    const q = bo(goc.toLowerCase());
    const dvs = db.prepare("SELECT ma, ten FROM dv_don_vi WHERE cap = 'phuong-xa'").all();
    let tot = null;
    for (const d of dvs) {
      const ten = bo(d.ten.toLowerCase());
      for (const t of [ten, ten.replace(/^(phuong|xa|thi tran)\s+/, ""), d.ma]) {
        const i = t.length >= 3 ? q.indexOf(t) : -1;
        if (i >= 0 && (!tot || t.length > tot.dai)) tot = { d, i, dai: t.length };
      }
    }
    if (!tot) return { tra_loi: dvs.length ? `Anh/chị là quản trị: hãy nêu rõ tên phường/xã trong câu hỏi. Hiện có: ${dvs.map((d) => d.ten).join("; ")}.` : "Chưa có phường/xã nào trong hệ thống.", nguon: [] };
    const sach = (goc.slice(0, tot.i) + " " + goc.slice(tot.i + tot.dai)).replace(/\s+/g, " ").trim();
    nhatKy.ghiDocRieng(db, n, tot.d.ma, "hoi-dap");
    const nguoiXem = { ...n, ma_don_vi: tot.d.ma, vai_tro: "van_phong", vai_that: "quan_tri", phong_id: null, uy_quyen_den: null }; // đọc như Văn phòng đơn vị đó, không mở nội dung hạn chế
    const kq = hoiTrongDonVi(nguoiXem, sach, false);
    return { ...kq, tra_loi: `[${tot.d.ten}]\n${kq.tra_loi}` };
  }

  function hoi(n, cau) {
    if (n.vai_tro === "quan_tri") return hoiQuanTri(n, cau);
    return hoiTrongDonVi(n, cau);
  }
  function hoiTrongDonVi(n, cau, ghiThuong = true) {
    const q = String(cau ?? "").normalize("NFC").toLowerCase();
    if (!q.trim()) throw Object.assign(new Error("Hãy nhập câu hỏi."), { status: 400 });
    if (ghiThuong) nhatKy.ghi(db, { maDonVi: n.ma_don_vi, nguoiId: n.id, loai: "hoi-dap" }); // không ghi nội dung câu hỏi
    const lietKe = (rows) => rows.slice(0, 8).map((r) => `• #${r.id} ${r.tieu_de.slice(0, 80)} — ${r.chu_tri_ten ?? "chưa giao phòng"}, hạn ${r.han_vn}${r.so_ngay_tre ? `, trễ ${r.so_ngay_tre} ngày` : ""}`).join("\n");
    const nvNguon = (rows) => rows.slice(0, 8).map((r) => ({ loai: "nhiem-vu", ref: r.id, nhan: `Sổ nhiệm vụ · #${r.id}` }));
    if (/đăng nhập|tài khoản|mật khẩu/.test(q)) { // thông tin đăng nhập nằm trong bộ não (ghi chú chỉ Chủ tịch + quản trị thấy)
      const kq = goi("van-ban.tim", n, "tài khoản đăng nhập mật khẩu").filter((k) => k.loai === "vault");
      return kq.length ? { tra_loi: kq[0].trich, nguon: [{ loai: "vault", ref: kq[0].ref, nhan: kq[0].nguon }] } : { tra_loi: "Bạn không có quyền xem thông tin đăng nhập, hoặc đơn vị chưa có ghi chú này. Chỉ Chủ tịch và quản trị xem được.", nguon: [] };
    }
    const loc = (nhan) => goi("cong-viec.danhSach", n, { nhan });
    if (/tồn đọng/.test(q)) { const r = loc("ton-dong"); return { tra_loi: r.length ? `Có ${r.length} nhiệm vụ tồn đọng kéo dài:\n${lietKe(r)}` : "Hiện không có nhiệm vụ tồn đọng kéo dài.", nguon: nvNguon(r) }; }
    if (/quá hạn|trễ hạn|chậm/.test(q) && !/chỉ tiêu/.test(q)) { const r = loc("qua-han"); return { tra_loi: r.length ? `Có ${r.length} nhiệm vụ quá hạn:\n${lietKe(r)}` : "Hiện không có nhiệm vụ quá hạn (ngoài nhóm tồn đọng).", nguon: nvNguon(r) }; }
    if (/sắp (đến )?hạn|đến hạn/.test(q)) { const r = loc("sap-han"); return { tra_loi: r.length ? `Có ${r.length} nhiệm vụ sắp đến hạn:\n${lietKe(r)}` : "Không có nhiệm vụ sắp đến hạn.", nguon: nvNguon(r) }; }
    if (/đối chiếu|sai lệch|không thống nhất|thiếu số liệu/.test(q)) {
      const dc = goi("bao-cao.doiChieu", n, kyBaoCao());
      return { tra_loi: dc.length ? `Phát hiện ${dc.length} điểm cần làm rõ:\n${dc.slice(0, 8).map((c) => `• [${c.nhan}] ${c.mo_ta}`).join("\n")}` : "Không phát hiện sai lệch số liệu kỳ này.", nguon: dc.slice(0, 8).map((c) => ({ loai: "bao-cao", ref: c.chi_tieu_ma ?? c.loai, nhan: (c.nguon?.[0]?.nguon ?? c.nguon?.[0]?.bao_cao ?? "Đối chiếu báo cáo") })) };
    }
    if (/phòng|đơn vị|đánh giá|xếp hạng/.test(q) && !/chỉ tiêu/.test(q)) {
      const p = goi("bao-cao.danhGiaPhong", n, kyBaoCao());
      return { tra_loi: `Các phòng cần chú ý nhất (theo điểm, công thức công khai):\n${p.slice(0, 5).map((x) => `• ${x.ten}: điểm ${x.diem_can_chu_y} (quá hạn ${x.qua_han}, tồn đọng ${x.ton_dong})`).join("\n")}`, nguon: p.slice(0, 5).map((x) => ({ loai: "phong", ref: x.phong_id, nhan: `Đánh giá phòng · ${x.ten}` })) };
    }
    if (/chỉ tiêu|dự báo|tỉ lệ|tỷ lệ|kinh tế|thu ngân sách|thực hiện/.test(q)) {
      const ct = goi("chi-tieu.danhSach", n, kyBaoCao()).filter((c) => c.danh_gia.co_so_lieu);
      const trung = ct.filter((c) => q.includes(c.ten.toLowerCase().slice(0, 12)) || q.includes(c.linh_vuc.toLowerCase()));
      const dung = trung.length ? trung : ct.filter((c) => ["nguy-co", "cham"].includes(c.danh_gia.muc));
      if (!dung.length) return { tra_loi: ct.length ? "Các chỉ tiêu có số liệu đều đạt hoặc theo kế hoạch." : "Chưa có số liệu chỉ tiêu.", nguon: [] };
      return { tra_loi: dung.slice(0, 6).map((c) => `• ${c.ten}: thực hiện ${c.danh_gia.thuc_hien} / kỳ vọng ${Math.round(c.danh_gia.ky_vong * 100) / 100} (${Math.round(c.danh_gia.ty_le_so_voi_ky_vong * 100)}%), xu hướng ${c.xu_huong.nhan}${c.du_bao.co_du_bao ? `, dự báo cuối năm ${c.du_bao.du_bao_cuoi_nam} (${c.du_bao.kha_nang_dat === "co-the-dat" ? "có thể đạt" : "khó đạt"}, tin cậy ${c.du_bao.tin_cay})` : ""}`).join("\n"),
        nguon: dung.slice(0, 6).map((c) => ({ loai: "chi-tieu", ref: c.id, nhan: c.nguon_moi_nhat ?? `Chỉ tiêu · ${c.ma}` })) };
    }
    if (/cần quyết|đề xuất|xem xét|ưu tiên/.test(q)) {
      const d = deXuat(n);
      return { tra_loi: d.length ? `${NHAN}:\n${d.slice(0, 5).map((x, i) => `${i + 1}. ${x.tieu_de}`).join("\n")}` : "Hiện chưa có vấn đề nào cần Chủ tịch quyết định.", nguon: d.slice(0, 5).flatMap((x) => x.nguon.map((s) => ({ loai: s.loai, ref: s.id ?? s.ref, nhan: x.can_cu.slice(0, 60) }))) };
    }
    const kq = goi("van-ban.tim", n, cau);
    if (!kq.length) return { tra_loi: "Tôi chưa tìm thấy căn cứ trong văn bản, bộ não đơn vị hoặc kho văn bản chung để trả lời câu này. Hãy nạp thêm tài liệu hoặc hỏi cụ thể hơn.", nguon: [] };
    return { tra_loi: kq.slice(0, 3).map((k) => `• (${k.nguon}) …${k.trich}…`).join("\n"), nguon: kq.slice(0, 3).map((k) => ({ loai: k.loai, ref: k.ref, nhan: k.nguon })) };
  }

  dangKy("phan-tich.deXuat", deXuat);
  dangKy("phan-tich.hoi", hoi);
  route("GET", "/api/phan-tich/de-xuat", ({ nguoi }) => deXuat(nguoi));
  route("POST", "/api/hoi", ({ nguoi, body }) => hoi(nguoi, body.cau));
  return { deXuat, hoi };
}
