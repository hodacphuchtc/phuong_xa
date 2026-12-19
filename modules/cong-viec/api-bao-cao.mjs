// API báo cáo công việc theo kỳ + tệp xuất. Tệp lưu ở OUTPUT/<mã-đơn-vị>/bao-cao-cong-viec/ (gitignore), gắn đuôi -u<id người tạo> để người khác
// (kể cả cùng vai trò) không tải được nội dung hạn chế của người tạo.
import { mkdirSync, writeFileSync, readFileSync, readdirSync, statSync, existsSync } from "node:fs";
import { join } from "node:path";
import { homNay } from "../core/gio.mjs";
import { yeuCau, coThe } from "../core/quyen.mjs";
import * as nhatKy from "../core/nhat-ky.mjs";
import cfg, { GOC_DU_AN } from "../core/cau-hinh.mjs";
import { lapBaoCaoKy, tongQuan } from "./bao-cao-ky.mjs";
import { ketQuaTimKiem } from "./dashboard.mjs";
import { moHinhTimKiem } from "./xuat/mo-hinh-tim-kiem.mjs";
import { goi, coDichVu, dangKy } from "../core/dich-vu.mjs";
import { DINH_DANG } from "./xuat/chung.mjs";
import { htmlBaoCao } from "./xuat/html.mjs";
import { docxBaoCao } from "./xuat/docx.mjs";
import { xlsxBaoCao } from "./xuat/xlsx.mjs";
import { pptxBaoCao } from "./xuat/pptx.mjs";
import { pdfTuHtml } from "./xuat/pdf.mjs";

const loi = (m, status = 400) => Object.assign(new Error(m), { status });
const thuMuc = (ma) => join(process.env.THU_MUC_XUAT_BAO_CAO || join(GOC_DU_AN, "OUTPUT"), ma, "bao-cao-cong-viec");
const TEN_HOP_LE = /^[a-z0-9-]+-u\d+\.(html|docx|xlsx|pptx|pdf)$/;

export function dangKyBaoCao({ db, route, danhSach }) {
  const tenDv = (ma) => db.prepare("SELECT ten FROM dv_don_vi WHERE ma = ?").get(ma)?.ten ?? ma;
  const toanBo = (n) => danhSach(n, {});

  function tao(n, { loai, dinh_dang }) {
    yeuCau(coThe.xemToanDonVi(n), "Chỉ lãnh đạo/Văn phòng xuất báo cáo công việc.");
    if (!DINH_DANG[dinh_dang]) throw loi("Định dạng phải là html, docx, xlsx, pptx hoặc pdf.");
    return ghiTep(n, lapBaoCaoKy(loai, toanBo(n), homNay(), tenDv(n.ma_don_vi)), dinh_dang, loai);
  }
  // Ghi tài liệu ra OUTPUT/<đơn vị>/bao-cao-cong-viec/ ở định dạng chọn; luôn kèm bản HTML để "xem" (PDF xem trực tiếp).
  async function ghiTep(n, mo, dinh_dang, loai) {
    const goc = `${mo.ten_tep}-u${n.id}`, dir = thuMuc(n.ma_don_vi); mkdirSync(dir, { recursive: true });
    const html = htmlBaoCao(mo);
    writeFileSync(join(dir, `${goc}.html`), html);
    let ten = `${goc}.html`;
    if (dinh_dang === "docx") writeFileSync(join(dir, ten = `${goc}.docx`), docxBaoCao(mo));
    else if (dinh_dang === "xlsx") writeFileSync(join(dir, ten = `${goc}.xlsx`), xlsxBaoCao(mo));
    else if (dinh_dang === "pptx") writeFileSync(join(dir, ten = `${goc}.pptx`), pptxBaoCao(mo));
    else if (dinh_dang === "pdf") writeFileSync(join(dir, ten = `${goc}.pdf`), await pdfTuHtml(html));
    nhatKy.ghi(db, { maDonVi: n.ma_don_vi, nguoiId: n.id, loai: "cong-viec.xuat-bao-cao", doiTuong: `${loai}.${dinh_dang}` });
    const xem = dinh_dang === "pdf" ? ten : `${goc}.html`;
    return { ten, kich_thuoc: statSync(join(dir, ten)).size, dinh_dang, loai, tieu_de: mo.tieu_de, phu_de: mo.phu_de, tom_tat: mo.tom_tat,
      xem_url: `/api/cong-viec/bao-cao/tep?ten=${xem}`, tai_url: `/api/cong-viec/bao-cao/tep?ten=${ten}&tai=1` };
  }
  // Tham số lọc/tìm kiếm dùng chung cho dashboard, danh sách kết quả và xuất tài liệu.
  const thamSo = (q) => ({ kieu: q.kieu || "thang", moc: q.moc || homNay(), tu: q.tu, den: q.den, q: String(q.q ?? "").slice(0, 120), phong_id: q.phong_id, nhan_su_id: q.nhan_su_id, tinh_trang: q.tinh_trang, tien_do_tu: q.tien_do_tu, tien_do_den: q.tien_do_den });
  const tenCac = (n) => ({ tenPhong: Object.fromEntries(db.prepare("SELECT id, ten FROM dv_phong WHERE ma_don_vi = ?").all(n.ma_don_vi).map((p) => [p.id, p.ten])),
    tenNhanSu: coDichVu("nhan-su.tenTheoId") ? goi("nhan-su.tenTheoId", n.ma_don_vi) : {} });
  const timKiem = (n, q) => ketQuaTimKiem(toanBo(n), homNay(), thamSo(q), tenCac(n));
  async function xuatTimKiem(n, b) {
    yeuCau(coThe.xemToanDonVi(n), "Chỉ lãnh đạo/Văn phòng xuất tài liệu.");
    if (!DINH_DANG[b.dinh_dang]) throw loi("Định dạng phải là html, docx, xlsx, pptx hoặc pdf.");
    return ghiTep(n, moHinhTimKiem(timKiem(n, b), tenDv(n.ma_don_vi), homNay()), b.dinh_dang, "tim-kiem");
  }
  dangKy("cong-viec.taoBaoCaoKy", (n, loai, dinhDang) => tao(n, { loai, dinh_dang: dinhDang })); // cho bộ lập lịch nền (07:00 thứ 5 / ngày 19)
  function tep(n, ten) {
    yeuCau(coThe.xemToanDonVi(n), "Không có quyền.");
    if (!TEN_HOP_LE.test(ten ?? "") || !ten.endsWith(`-u${n.id}.${ten.split(".").pop()}`)) throw loi("Không tìm thấy tệp (hoặc không phải của bạn).", 404);
    const p = join(thuMuc(n.ma_don_vi), ten);
    if (!existsSync(p)) throw loi("Tệp không còn — hãy tạo lại.", 404);
    return { _bin: readFileSync(p), _loai: DINH_DANG[ten.split(".").pop()].loai, _ten: ten };
  }
  route("GET", "/api/cong-viec/tong-quan", ({ nguoi }) => ({ ...tongQuan(toanBo(nguoi), homNay()), sap_co: cfg.tinhNangSapCo ?? [] }));
  route("GET", "/api/cong-viec/dashboard", ({ nguoi, query }) => { const r = timKiem(nguoi, query); return { ...r.thong_ke, bo_loc: r.bo_loc, sap_co: cfg.tinhNangSapCo ?? [] }; });
  route("GET", "/api/cong-viec/tim-kiem", ({ nguoi, query }) => { const r = timKiem(nguoi, query); return { ky: r.thong_ke.ky, bo_loc: r.bo_loc, tong: r.ds.length, thong_ke: r.thong_ke.so, ket_qua: r.ds.slice(0, 1000).map((x) => ({ id: x.id, tieu_de: x.tieu_de, nhan_su_ten: x.nhan_su_ten, chu_tri_ten: x.chu_tri_ten, phoi_hop_ten: x.phoi_hop_ten, ngay_bat_dau: x.ngay_bat_dau, han: x.han, han_vn: x.han_vn, tien_do: x.tien_do, nhan: x.nhan, nhan_chu: x.nhan_chu, so_ngay_tre: x.so_ngay_tre, danh_gia: x.danh_gia, dang_mo: x.dang_mo })) }; });
  route("POST", "/api/cong-viec/tim-kiem/xuat", ({ nguoi, body }) => xuatTimKiem(nguoi, body));
  route("GET", "/api/cong-viec/bao-cao/xem-truoc", ({ nguoi, query }) => { yeuCau(coThe.xemToanDonVi(nguoi), "Không có quyền."); return lapBaoCaoKy(query.loai || "tuan", toanBo(nguoi), homNay(), tenDv(nguoi.ma_don_vi)); });
  route("POST", "/api/cong-viec/bao-cao/tao", ({ nguoi, body }) => tao(nguoi, body));
  route("GET", "/api/cong-viec/bao-cao/tep", ({ nguoi, query }) => tep(nguoi, query.ten));
  route("GET", "/api/cong-viec/bao-cao/danh-sach", ({ nguoi }) => {
    yeuCau(coThe.xemToanDonVi(nguoi), "Không có quyền.");
    const dir = thuMuc(nguoi.ma_don_vi); if (!existsSync(dir)) return [];
    return readdirSync(dir).filter((t) => TEN_HOP_LE.test(t) && t.includes(`-u${nguoi.id}.`) && !t.endsWith(".html")).map((t) => ({ ten: t, kich_thuoc: statSync(join(dir, t)).size, luc: statSync(join(dir, t)).mtime.toISOString(),
      tai_url: `/api/cong-viec/bao-cao/tep?ten=${t}&tai=1`, xem_url: `/api/cong-viec/bao-cao/tep?ten=${t.endsWith(".pdf") ? t : t.replace(/\.\w+$/, ".html")}` })).sort((a, b) => b.luc.localeCompare(a.luc)).slice(0, 20);
  });
}
