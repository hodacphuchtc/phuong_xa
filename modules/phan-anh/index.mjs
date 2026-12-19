import { homNay, soNgay, congNgay } from "../core/gio.mjs";
import { dangKy, goi } from "../core/dich-vu.mjs";
import { xemHanChe, coThe, LoiQuyen, yeuCau } from "../core/quyen.mjs";
import * as nhatKy from "../core/nhat-ky.mjs";
import { kiemTraNap } from "../core/cong-do-mat.mjs";
import { anDanh } from "../core/an-danh.mjs";
import { cfg, loaiTruTheoDonVi } from "./cau-hinh.mjs";
import { lamSach, rutGon, chuanKhoa, maBam, tenMien, mucDo } from "./chuan-hoa.mjs";
import { taoBaoCao } from "./xuat/bao-cao.mjs";
import { DINH_DANG, render } from "./xuat/index.mjs";
import { ngayVN } from "./xuat/bao-cao.mjs";

// pa_tin: phản ánh / thông tin tiêu cực về một đơn vị. KHÔNG duyệt trước; CHỈ Chủ tịch (và người được ủy quyền xem hạn chế) đọc.
export const SCHEMA = `
CREATE TABLE IF NOT EXISTS pa_tin (id INTEGER PRIMARY KEY AUTOINCREMENT,
  ma_don_vi TEXT NOT NULL REFERENCES dv_don_vi(ma),
  tieu_de TEXT NOT NULL, tom_tat TEXT NOT NULL, anh_huong TEXT, goi_y TEXT, chu_de TEXT,
  kenh TEXT NOT NULL, nguon_ten TEXT NOT NULL, link_nguon TEXT NOT NULL, ngay_dang TEXT, muc_do TEXT NOT NULL,
  nguoi_phan_anh TEXT, lien_he TEXT, ma_bam TEXT NOT NULL UNIQUE, khoa_tieu_de TEXT, ngay_nap TEXT NOT NULL, nap_luc TEXT NOT NULL);
CREATE INDEX IF NOT EXISTS pa_idx_tin ON pa_tin(ma_don_vi, ngay_dang);
`;
const loi = (msg, status = 400) => Object.assign(new Error(msg), { status });
const NGAY = /^\d{4}-\d{2}-\d{2}$/;
const THU_TU_MUC = { cao: 0, "trung-binh": 1, thap: 2 };

export function khoiTao({ db, route }) {
  db.exec(SCHEMA);

  // ---- Nạp: không duyệt trước; qua cổng độ mật; khử trùng theo link và tiêu đề; chặn nguồn là cổng của chính đơn vị; hạn mức/ngày ----
  function napTin(muc, opts = {}) {
    const kq = { them: 0, trung: 0, loi: 0, bi_chan: 0, loai_nguon: 0, thieu_link: 0, vuot_han_muc: 0, qua_cu: 0 };
    const ins = db.prepare(`INSERT INTO pa_tin (ma_don_vi, tieu_de, tom_tat, anh_huong, goi_y, chu_de, kenh, nguon_ten, link_nguon, ngay_dang, muc_do, nguoi_phan_anh, lien_he, ma_bam, khoa_tieu_de, ngay_nap, nap_luc)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`);
    const hom = homNay();
    const dem = {};
    const daNap = db.prepare("SELECT COUNT(*) n FROM pa_tin WHERE ma_don_vi = ? AND ngay_nap = ?");
    const sapXep = [...muc].sort((a, b) => String(b.ngay ?? "").localeCompare(String(a.ngay ?? "")));
    for (const m of sapXep) {
      const ma = m.ma_don_vi;
      if (!db.prepare("SELECT 1 FROM dv_don_vi WHERE ma = ?").get(ma)) { kq.loi++; continue; }
      const host = tenMien(m.link);
      if (!host) { kq.thieu_link++; continue; } // bắt buộc trích nguồn: link https hợp lệ
      if ((loaiTruTheoDonVi[ma] ?? []).some((d) => host === d || host.endsWith("." + d))) { kq.loai_nguon++; continue; }
      if (NGAY.test(m.ngay ?? "") && soNgay(hom, m.ngay) > cfg.cuaSoQuetNgay) { kq.qua_cu++; continue; } // quá cửa sổ quét (config)
      const tieu = lamSach(m.tieu_de).slice(0, 300), tomTat = rutGon(m.tom_tat, cfg.tomTatToiDa);
      if (!tieu || !tomTat || !(m.kenh in cfg.kenh)) { kq.loi++; continue; }
      if (!kiemTraNap({ do_mat: "thuong", noi_dung: `${tieu}\n${tomTat}` }).ok) { kq.bi_chan++; continue; }
      const khoa = chuanKhoa(tieu), han = congNgay(hom, -cfg.giuTinNgay);
      if (db.prepare("SELECT 1 FROM pa_tin WHERE ma_bam = ? OR (ma_don_vi = ? AND khoa_tieu_de = ? AND ngay_nap >= ?)").get(maBam(m.link), ma, khoa, han)) { kq.trung++; continue; }
      if (opts.hanMuc !== false) {
        dem[ma] ??= daNap.get(ma, hom).n;
        if (dem[ma] >= cfg.hanMucMoiNgay) { kq.vuot_han_muc++; continue; }
        dem[ma]++;
      }
      const anhHuong = m.anh_huong ? anDanh(rutGon(m.anh_huong, 300)) : null, goiY = m.goi_y ? anDanh(rutGon(m.goi_y, 300)) : null;
      ins.run(ma, anDanh(tieu), anDanh(tomTat), anhHuong, goiY, m.chu_de ? lamSach(m.chu_de).slice(0, 60) : null, m.kenh, lamSach(m.nguon_ten ?? host).slice(0, 80), String(m.link).trim(),
        NGAY.test(m.ngay ?? "") && m.ngay <= hom ? m.ngay : null, mucDo(`${tieu} ${tomTat} ${m.anh_huong ?? ""}`, cfg.mucDo),
        m.nguoi_phan_anh ? lamSach(m.nguoi_phan_anh).slice(0, 80) : null, m.lien_he ? lamSach(m.lien_he).slice(0, 120) : null, maBam(m.link), khoa, hom, new Date().toISOString());
      kq.them++;
    }
    return kq;
  }
  dangKy("phan-anh.napTin", napTin);

  function donTinCu({ hom = homNay(), giuNgay = cfg.giuTinNgay } = {}) {
    const r = db.prepare("DELETE FROM pa_tin WHERE COALESCE(ngay_dang, ngay_nap) < ?").run(congNgay(hom, -giuNgay));
    return { tin: Number(r.changes) };
  }
  dangKy("phan-anh.donTinCu", donTinCu);

  // ---- Quyền: CHỈ Chủ tịch đơn vị (và Phó được ủy quyền có thời hạn). Quản trị đọc như Chủ tịch đơn vị được chỉ rõ — luôn có nhật ký (ADR-004). ----
  function nguoiDoc(nguoi, maDonVi) {
    if (coThe.quanTri(nguoi)) {
      if (!db.prepare("SELECT 1 FROM dv_don_vi WHERE ma = ?").get(maDonVi)) throw loi("Quản trị cần chỉ rõ ma_don_vi hợp lệ.");
      return { ma: maDonVi, quanTri: true };
    }
    if (!xemHanChe(nguoi)) throw new LoiQuyen("Mục này chỉ dành cho Chủ tịch.");
    return { ma: nguoi.ma_don_vi, quanTri: false };
  }
  function khoangTin(ma, khoang, hom = homNay()) {
    const g = cfg.khoangNgay[khoang ?? "tuan"];
    if (g === undefined) throw loi("Mốc thời gian không hợp lệ (ngay | tuan | thang).");
    return db.prepare("SELECT * FROM pa_tin WHERE ma_don_vi = ? ORDER BY id DESC").all(ma)
      .filter((t) => { const n = t.ngay_dang ?? t.ngay_nap, d = soNgay(hom, n); return d >= 0 && d <= g; })
      .sort((a, b) => THU_TU_MUC[a.muc_do] - THU_TU_MUC[b.muc_do] || String(b.ngay_dang ?? b.ngay_nap).localeCompare(String(a.ngay_dang ?? a.ngay_nap)) || b.id - a.id);
  }
  const ghiXem = (nguoi, ngu, doiTuong) => (ngu.quanTri ? nhatKy.ghiDocRieng(db, nguoi, ngu.ma, doiTuong) : nhatKy.ghi(db, { maDonVi: ngu.ma, nguoiId: nguoi.id, loai: "phan-anh.xem", doiTuong }));
  const hienTin = (t, danhTinh) => ({ id: t.id, tieu_de: t.tieu_de, tom_tat: t.tom_tat, anh_huong: t.anh_huong, goi_y: t.goi_y, chu_de: t.chu_de, kenh: t.kenh, kenh_ten: cfg.kenh[t.kenh],
    nguon_ten: t.nguon_ten, link_nguon: t.link_nguon, ngay_dang: t.ngay_dang, muc_do: t.muc_do, muc_do_ten: cfg.nhanMucDo[t.muc_do],
    ...(danhTinh ? { nguoi_phan_anh: t.nguoi_phan_anh, lien_he: t.lien_he } : {}) });

  route("GET", "/api/phan-anh/tin", ({ nguoi, query }) => {
    const ngu = nguoiDoc(nguoi, query.ma_don_vi), khoang = query.khoang ?? "tuan";
    const rows = khoangTin(ngu.ma, khoang);
    const bc = taoBaoCao({ db, ma: ngu.ma, khoang, rows, cfg, hom: homNay(), danhTinh: true });
    const dem = Object.fromEntries(Object.keys(cfg.khoangNgay).map((k) => [k, khoangTin(ngu.ma, k).length]));
    ghiXem(nguoi, ngu, `pa:${khoang}`);
    const lanCuoi = db.prepare("SELECT MAX(nap_luc) m FROM pa_tin WHERE ma_don_vi = ?").get(ngu.ma).m;
    return { khoang, dem, tin: rows.map((t) => hienTin(t, true)), tong_hop: bc.tongHop, ten_don_vi: bc.donVi, cap_nhat_luc: lanCuoi, hom_nay: homNay() };
  });
  // Đếm nhanh cho nhãn tab (không ghi nhật ký). Người không có quyền → 403 (giao diện ẩn mục).
  route("GET", "/api/phan-anh/dem", ({ nguoi, query }) => {
    if (!coThe.quanTri(nguoi) && !xemHanChe(nguoi) && coThe.nhapLieu(nguoi)) return { xem: false, them: true }; // Văn phòng/Phó: được THÊM phản ánh nhưng không xem mục
    const ngu = nguoiDoc(nguoi, query.ma_don_vi);
    return { xem: true, them: !ngu.quanTri, tuan: khoangTin(ngu.ma, "tuan").length, cao: khoangTin(ngu.ma, "tuan").filter((t) => t.muc_do === "cao").length };
  });
  // THÊM TAY (CEO 19/12/2026): người trong Văn phòng đang theo dõi Facebook/Zalo/TikTok/nhóm của dân thì dán link + nội dung vào đây — an toàn, miễn phí, KHÔNG đăng nhập tự động nên không rủi ro khóa tài khoản.
  route("POST", "/api/phan-anh/them-tay", ({ nguoi, body }) => {
    yeuCau(coThe.nhapLieu(nguoi) && !coThe.quanTri(nguoi), "Chỉ Chủ tịch, Phó Chủ tịch, Văn phòng được thêm phản ánh.");
    const kq = napTin([{ ma_don_vi: nguoi.ma_don_vi, kenh: body.kenh, nguon_ten: body.nguon_ten, link: body.link, ngay: body.ngay || homNay(), tieu_de: body.tieu_de, tom_tat: body.tom_tat,
      anh_huong: body.anh_huong, goi_y: body.goi_y, chu_de: body.chu_de, nguoi_phan_anh: body.nguoi_phan_anh, lien_he: body.lien_he }], { hanMuc: false });
    nhatKy.ghi(db, { maDonVi: nguoi.ma_don_vi, nguoiId: nguoi.id, loai: "phan-anh.them-tay", doiTuong: kq.them ? "them" : "khong-them" });
    if (kq.them) return { ok: true, ...kq };
    const ly = kq.thieu_link ? "Cần link https của bài/bình luận gốc." : kq.trung ? "Phản ánh này đã có (trùng link hoặc tiêu đề)." : kq.qua_cu ? "Bài quá cũ so với cửa sổ " + cfg.cuaSoQuetNgay + " ngày." : kq.loai_nguon ? "Không nhận nguồn là cổng riêng của phường." : kq.bi_chan ? "Nội dung có dấu hiệu mật nhà nước — từ chối." : "Thiếu tiêu đề/tóm tắt hoặc kênh không hợp lệ.";
    throw loi(ly, 422);
  });

  // LƯU VÀO BỘ NÃO để truy vấn sau (CEO 19/12/2026): ghi chú độ mật "han-che" (chỉ Chủ tịch/người được ủy quyền tra được), qua dịch vụ bo-nao.nap.
  // Mặc định KHÔNG kèm tên/liên hệ người phản ánh. Nội dung trùng thì bộ não tự bỏ qua (khử trùng theo hash).
  function chuoiBoNao(bc) {
    const dong = (t, i) => [`## ${i + 1}. ${t.tieu_de}`, `- Mức độ: ${t.muc_do_ten} · Ngày đăng: ${ngayVN(t.ngay_dang)} · Kênh: ${t.kenh} · Nguồn: ${t.nguon_ten}`, t.chu_de ? `- Chủ đề: ${t.chu_de}` : null,
      `- Tóm tắt: ${t.tom_tat}`, t.anh_huong ? `- Vì sao ảnh hưởng điều hành: ${t.anh_huong}` : null, t.goi_y ? `- Gợi ý hướng xử lý (tham khảo): ${t.goi_y}` : null,
      bc.danhTinh && (t.nguoi_phan_anh || t.lien_he) ? `- Người phản ánh (công khai): ${t.nguoi_phan_anh ?? "chưa rõ"} · ${t.lien_he ?? "chưa có liên hệ công khai"}` : null, `- Nguồn: ${t.link_nguon}`].filter(Boolean).join("\n");
    return `Báo cáo thông tin tiêu cực / phản ánh của người dân về ${bc.donVi} — ${bc.nhanKhoang}, lập ngày ${ngayVN(bc.hom)}. ${bc.tongHop.tong} tin. Nội dung công khai, chưa kiểm chứng.\n\n` + bc.tin.map(dong).join("\n\n");
  }
  async function luuBoNao(nguoi, { ma, khoang, danhTinh, trongNgay }) {
    let rows = khoangTin(ma, trongNgay ? "quy" : khoang);
    if (trongNgay) rows = rows.filter((t) => t.ngay_nap === homNay());
    if (!rows.length) return { bo_qua: "khong-co-tin" };
    const bc = taoBaoCao({ db, ma, khoang, rows, cfg, hom: homNay(), danhTinh });
    return goi("bo-nao.nap", nguoi, { tieu_de: `Phản ánh tiêu cực ${bc.donVi} — ${ngayVN(bc.hom)} (${bc.nhanKhoang})`, noi_dung: chuoiBoNao(bc), do_mat: "han-che", loai: "bao-cao", ngay_van_ban: homNay() });
  }
  route("POST", "/api/phan-anh/luu-bo-nao", async ({ nguoi, body }) => {
    const ngu = nguoiDoc(nguoi, body.ma_don_vi);
    if (ngu.quanTri) throw loi("Chỉ Chủ tịch (hoặc người được ủy quyền) lưu vào bộ não của đơn vị.", 403);
    const kq = await luuBoNao(nguoi, { ma: ngu.ma, khoang: body.khoang ?? "tuan", danhTinh: body.danh_tinh === true });
    nhatKy.ghi(db, { maDonVi: ngu.ma, nguoiId: nguoi.id, loai: "phan-anh.luu-bo-nao", doiTuong: body.khoang ?? "tuan" });
    return kq;
  });
  // Quét hằng ngày xong → tự lưu các tin MỚI của hôm nay vào bộ não (người thực hiện = Chủ tịch đơn vị; không kèm danh tính)
  dangKy("phan-anh.luuBoNaoTuDong", async (ma) => {
    const ct = db.prepare("SELECT * FROM nd_nguoi_dung WHERE ma_don_vi = ? AND vai_tro = 'chu_tich' ORDER BY id LIMIT 1").get(ma);
    if (!ct) return { bo_qua: "khong-co-chu-tich" };
    return luuBoNao(ct, { ma, khoang: "tuan", danhTinh: false, trongNgay: true });
  });

  function baoCaoCho(nguoi, query) {
    const ngu = nguoiDoc(nguoi, query.ma_don_vi), khoang = query.khoang ?? "tuan";
    const danhTinh = query.danh_tinh === "1";
    return { ngu, khoang, danhTinh, bc: taoBaoCao({ db, ma: ngu.ma, khoang, rows: khoangTin(ngu.ma, khoang), cfg, hom: homNay(), danhTinh }) };
  }
  route("GET", "/api/phan-anh/xem", async ({ nguoi, query }) => { // bản HTML để xem toàn màn hình (cả cho Word/Excel/PowerPoint/PDF)
    const { ngu, khoang, bc } = baoCaoCho(nguoi, query);
    ghiXem(nguoi, ngu, `pa-xem:${khoang}`);
    return { _html: (await render("html", bc, { xemTruoc: true })).noiDung.toString("utf8"), _ten: "bao-cao-phan-anh.html" };
  });
  route("GET", "/api/phan-anh/xuat", async ({ nguoi, query }) => {
    if (!(query.dinh_dang in DINH_DANG)) throw loi("Định dạng không hợp lệ (html | docx | xlsx | pptx | pdf).");
    const { ngu, khoang, danhTinh, bc } = baoCaoCho(nguoi, query);
    const kq = await render(query.dinh_dang, bc, {});
    nhatKy.ghi(db, { maDonVi: ngu.ma, nguoiId: nguoi.id, loai: "phan-anh.xuat", doiTuong: `${query.dinh_dang}:${khoang}${danhTinh ? ":kem-danh-tinh" : ""}` });
    return { _bin: kq.noiDung, _loai: DINH_DANG[query.dinh_dang].loai, _ten: kq.ten, _khongDem: true };
  });
}
