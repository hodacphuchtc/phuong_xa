import { homNay, soNgay, congNgay } from "../core/gio.mjs";
import { unlinkSync } from "node:fs";
import { dangKy } from "../core/dich-vu.mjs";
import { coThe, yeuCau } from "../core/quyen.mjs";
import * as nhatKy from "../core/nhat-ky.mjs";
import { kiemTraNap } from "../core/cong-do-mat.mjs";
import { anDanh } from "../core/an-danh.mjs";
import { dkPhamVi, PHAM_VI } from "../core/pham-vi.mjs";
import { cfg, nguonTin } from "./cau-hinh.mjs";
import { chonTop } from "./xep-hang.mjs";
import { rutGon, lamSach } from "./tom-tat.mjs";
import { quetNguon, mienHopLe } from "./quet.mjs";
import { DUOI_ANH } from "./anh.mjs";
import { readFileSync, realpathSync, lstatSync, statSync } from "node:fs";
import { join, extname, sep } from "node:path";

// cs_tin: tin chủ trương–chính sách. Quyền xem theo CÂY phạm vi (core/pham-vi): ma_so_huu + pham_vi (ADR-004).
export const SCHEMA = `
CREATE TABLE IF NOT EXISTS cs_tin (id INTEGER PRIMARY KEY AUTOINCREMENT,
  ma_so_huu TEXT NOT NULL REFERENCES dv_don_vi(ma),
  pham_vi TEXT NOT NULL CHECK (pham_vi IN ('lan-xuong','rieng-don-vi','han-che')),
  tieu_de TEXT NOT NULL, tom_tat TEXT NOT NULL, chu_de TEXT, so_hieu_vb TEXT, ngay_ban_hanh TEXT, ngay_hieu_luc TEXT,
  link_nguon TEXT, nguon_ma TEXT, nguon_ten TEXT, diem_chinh TEXT, ma_bam_nguon TEXT UNIQUE, canh_bao TEXT,
  trang_thai TEXT NOT NULL DEFAULT 'cho-duyet' CHECK (trang_thai IN ('cho-duyet','da-duyet','thu-hoi')),
  nguoi_duyet INTEGER, ngay_duyet TEXT, ngay_nap TEXT NOT NULL, nap_luc TEXT, ghim INTEGER NOT NULL DEFAULT 0);
CREATE INDEX IF NOT EXISTS cs_idx_tin ON cs_tin(trang_thai, ma_so_huu, pham_vi);
CREATE TABLE IF NOT EXISTS cs_anh (id INTEGER PRIMARY KEY AUTOINCREMENT, tin_id INTEGER NOT NULL REFERENCES cs_tin(id),
  duong_dan TEXT NOT NULL, prompt_ve TEXT, da_soat INTEGER NOT NULL DEFAULT 0, tao_ngay TEXT NOT NULL,
  loai TEXT NOT NULL DEFAULT 'ai', ghi_nguon TEXT, link_goc TEXT);
`;
const loi = (msg, status = 400) => Object.assign(new Error(msg), { status });
const NGAY = /^\d{4}-\d{2}-\d{2}$/;

const KIEU_ANH = { ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".webp": "image/webp" };
const TOI_DA_ANH = 5 << 20;

export function khoiTao({ db, route, goc }) {
  db.exec(SCHEMA);
  const cotCs = db.prepare("PRAGMA table_info(cs_tin)").all().map((c) => c.name); // CSDL cũ: thêm cột nếu thiếu
  for (const [c, t] of [["nguon_ten", "TEXT"], ["diem_chinh", "TEXT"], ["nap_luc", "TEXT"]]) if (!cotCs.includes(c)) db.exec(`ALTER TABLE cs_tin ADD COLUMN ${c} ${t}`);
  const cotAnh = db.prepare("PRAGMA table_info(cs_anh)").all().map((c) => c.name);
  for (const [c, t] of [["loai", "TEXT NOT NULL DEFAULT 'ai'"], ["ghi_nguon", "TEXT"], ["link_goc", "TEXT"]]) if (!cotAnh.includes(c)) db.exec(`ALTER TABLE cs_anh ADD COLUMN ${c} ${t}`);

  // ---- Nạp vào hàng chờ (dùng chung cho quét tự động và nhập tay) ----
  // Qua cổng độ mật (mật nhà nước bị chặn), ẩn danh tóm tắt, khử trùng theo ma_bam_nguon. KHÔNG bao giờ tự duyệt.
  // opts.hanMuc: mỗi ngày mỗi khối chỉ nhận tối đa hanMucMoiNgay tin MỚI NHẤT (không lấp chỗ trống bằng tin cũ).
  // opts.tuDuyet: tin SẠCH (link https đúng tên miền cho phép, không cờ nghi chỉ dẫn lạ) được duyệt luôn; vẫn ghi nhật ký.
  const duocTuDuyet = (m) => !m.canh_bao && /^https:\/\//i.test(m.link_nguon ?? "") && mienHopLe(m.link_nguon, nguonTin.mienChoPhep ?? []);
  // QUY TẮC PHƯỜNG (CEO 18/12/2026): không lấy tin từ cổng điện tử của chính phường (config/nguon-tin.json → loaiTruTheoDonVi)
  const nguonBiLoai = (m) => { let host = ""; try { host = new URL(m.link_nguon ?? "").hostname.toLowerCase(); } catch { return false; } return (nguonTin.loaiTruTheoDonVi?.[m.ma_so_huu] ?? []).some((d) => host === d || host.endsWith("." + d)); };
  function napHangCho(muc, opts = {}) {
    const kq = { them: 0, tu_duyet: 0, trung: 0, bi_chan: 0, loi: 0, vuot_han_muc: 0 };
    const ins = db.prepare(`INSERT INTO cs_tin (ma_so_huu, pham_vi, tieu_de, tom_tat, chu_de, so_hieu_vb, ngay_ban_hanh, ngay_hieu_luc, link_nguon, nguon_ma, nguon_ten, diem_chinh, ma_bam_nguon, canh_bao, trang_thai, ngay_duyet, ngay_nap, nap_luc)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`);
    const capCua = db.prepare("SELECT cap FROM dv_don_vi WHERE ma = ?");
    const daNap = db.prepare("SELECT COUNT(*) n FROM cs_tin t JOIN dv_don_vi d ON d.ma = t.ma_so_huu WHERE d.cap = ? AND t.ngay_nap = ? AND t.nguon_ma IS NOT 'mau'");
    const dem = {};
    const sapXep = [...muc].sort((a, b) => String(b.ngay_ban_hanh ?? "").localeCompare(String(a.ngay_ban_hanh ?? ""))); // mới nhất trước
    for (const m of sapXep) {
      const dv = PHAM_VI.includes(m.pham_vi) ? capCua.get(m.ma_so_huu) : null;
      if (!dv) { kq.loi++; continue; }
      if (nguonBiLoai(m)) { kq.loai_nguon = (kq.loai_nguon ?? 0) + 1; continue; }
      if (!kiemTraNap({ do_mat: "thuong", noi_dung: `${m.tieu_de}\n${m.tom_tat}` }).ok) { kq.bi_chan++; continue; }
      if (m.ma_bam_nguon && db.prepare("SELECT 1 FROM cs_tin WHERE ma_bam_nguon = ?").get(m.ma_bam_nguon)) { kq.trung++; continue; }
      if (opts.hanMuc) {
        const tran = nguonTin.hanMucMoiNgay?.[dv.cap];
        dem[dv.cap] ??= daNap.get(dv.cap, homNay()).n;
        if (tran != null && dem[dv.cap] >= tran) { kq.vuot_han_muc++; continue; }
        dem[dv.cap]++;
      }
      const duyet = !!opts.tuDuyet && duocTuDuyet(m);
      ins.run(m.ma_so_huu, m.pham_vi, anDanh(m.tieu_de), anDanh(rutGon(m.tom_tat, cfg.tomTatToiDa)), m.chu_de ?? null, m.so_hieu_vb ?? null,
        NGAY.test(m.ngay_ban_hanh ?? "") ? m.ngay_ban_hanh : null, NGAY.test(m.ngay_hieu_luc ?? "") ? m.ngay_hieu_luc : null,
        /^https:\/\//i.test(m.link_nguon ?? "") ? m.link_nguon : null, m.nguon_ma ?? null, m.nguon_ten ? lamSach(m.nguon_ten).slice(0, 80) : null,
        Array.isArray(m.diem_chinh) && m.diem_chinh.length ? JSON.stringify(m.diem_chinh.slice(0, 4).map((x) => anDanh(lamSach(x)).slice(0, 160))) : null,
        m.ma_bam_nguon ?? null, m.canh_bao ?? null, duyet ? "da-duyet" : "cho-duyet", duyet ? homNay() : null, homNay(), new Date().toISOString());
      const id = Number(db.prepare("SELECT MAX(id) AS m FROM cs_tin").get().m);
      if (duyet) { nhatKy.ghi(db, { maDonVi: m.ma_so_huu, nguoiId: null, loai: "chinh-sach.tu-duyet", doiTuong: id }); kq.tu_duyet++; } else kq.them++;
    }
    return kq;
  }
  dangKy("chinh-sach.napHangCho", napHangCho);

  // Quét toàn bộ nguồn đang bật (script gọi; fetchFn tiêm được để test). Trả báo cáo từng nguồn.
  async function quetTatCa({ fetchFn } = {}) {
    const bao = [];
    for (const n of nguonTin.nguon) {
      const r = await quetNguon(n, { gioiHan: nguonTin.gioiHan, cfgCs: cfg, fetchFn });
      bao.push({ nguon: r.nguon, bo_qua: r.bo_qua, loi: r.loi, so_muc: r.muc.length, ...(r.muc.length ? napHangCho(r.muc) : {}) });
    }
    return bao;
  }
  dangKy("chinh-sach.quetTatCa", quetTatCa);

  // ---- Đọc tin: chỉ tin ĐÃ DUYỆT và NHÌN THẤY ĐƯỢC theo cây phạm vi ----
  const KHOI = { "ca-nuoc": "quoc-gia", "thanh-pho": "tinh-tp", phuong: "phuong-xa" };
  const nguonTen = Object.fromEntries(nguonTin.nguon.map((n) => [n.ma, n.ten]));
  const nguonTinCay = Object.fromEntries(nguonTin.nguon.map((n) => [n.ma, n.do_tin_cay]));
  function nguoiXem(nguoi, maDonViXem) { // quản trị xem "như Chủ tịch đơn vị X"
    if (!coThe.quanTri(nguoi)) return nguoi;
    if (!db.prepare("SELECT 1 FROM dv_don_vi WHERE ma = ?").get(maDonViXem)) throw loi("Quản trị cần chỉ rõ ma_don_vi hợp lệ.");
    return { ...nguoi, ma_don_vi: maDonViXem, vai_tro: "chu_tich" };
  }
  function hangDaDuyet(nguoi, maDonViXem) {
    const xem = nguoiXem(nguoi, maDonViXem);
    const { sql, params } = dkPhamVi(db, xem, { cotChu: "t.ma_so_huu", cotPv: "t.pham_vi" });
    return { xem, hang: db.prepare(`SELECT t.*, d.cap, d.ten AS ten_so_huu FROM cs_tin t JOIN dv_don_vi d ON d.ma = t.ma_so_huu WHERE t.trang_thai = 'da-duyet' AND ${sql} ORDER BY t.id`).all(...params) };
  }
  // Chỉ ảnh ĐÃ SOÁT; ảnh THẬT (có ghi nguồn) ưu tiên hơn ảnh AI minh họa.
  const anhCua = db.prepare("SELECT id, loai, ghi_nguon, link_goc FROM cs_anh WHERE tin_id = ? AND da_soat = 1 ORDER BY (loai = 'that') DESC, id DESC LIMIT 1");
  const docPhut = (t, dc) => Math.max(1, Math.ceil(`${t.tom_tat} ${dc.join(" ")}`.split(/\s+/).length / 180));
  function the(t) {
    const dc = t.diem_chinh ? JSON.parse(t.diem_chinh) : [];
    return { id: t.id, tieu_de: t.tieu_de, tom_tat: t.tom_tat, diem_chinh: dc, chu_de: t.chu_de, ngay_ban_hanh: t.ngay_ban_hanh, ngay_hieu_luc: t.ngay_hieu_luc, so_hieu_vb: t.so_hieu_vb,
      pham_vi: t.pham_vi, don_vi: t.ten_so_huu, diem: t.diem, doc_phut: docPhut(t, dc), ...(([a]) => ({ anh: a?.id ?? null, anh_loai: a?.loai ?? null, anh_ghi: a?.ghi_nguon ?? null }))([anhCua.get(t.id)]), ngay_kiem_chung: t.ngay_nap,
      nguon: t.link_nguon ? { ten: t.nguon_ten ?? nguonTen[t.nguon_ma] ?? "Nguồn", link: t.link_nguon } : null };
  }
  const ghiNeuQuanTri = (nguoi, rows) => { if (coThe.quanTri(nguoi)) for (const t of rows) if (t.pham_vi !== "lan-xuong") nhatKy.ghiDocRieng(db, nguoi, t.ma_so_huu, `cs:${t.id}`); };
  const chonNong = (rows, xem, cap) => chonTop(rows, { hom: homNay(), cfg, soTin: cfg.soTinMoiKhoi[cap], tinCayCua: (t) => nguonTinCay[t.nguon_ma] ?? 1, tuKhoaRieng: [db.prepare("SELECT ten FROM dv_don_vi WHERE ma = ?").get(xem.ma_don_vi)?.ten ?? ""].filter(Boolean).map((x) => x.toLowerCase()) });

  // Gọn cho trang Hôm nay + bản cũ: 5 tin nóng nhất mỗi khối
  function bangTin(nguoi, maDonViXem) {
    const { xem, hang } = hangDaDuyet(nguoi, maDonViXem);
    const top = (cap) => chonNong(hang.filter((t) => t.cap === cap), xem, cap);
    const kq = { ca_nuoc: top("quoc-gia").map(the), thanh_pho: top("tinh-tp").map(the), phuong: top("phuong-xa").map(the),
      ten_thanh_pho: hang.find((t) => t.cap === "tinh-tp")?.ten_so_huu ?? null, ten_phuong: db.prepare("SELECT ten FROM dv_don_vi WHERE ma = ?").get(xem.ma_don_vi)?.ten ?? null };
    ghiNeuQuanTri(nguoi, hang.filter((t) => [...kq.thanh_pho, ...kq.phuong].some((x) => x.id === t.id)));
    return kq;
  }
  dangKy("chinh-sach.bangTin", bangTin);
  route("GET", "/api/chinh-sach/bang-tin", ({ nguoi, query }) => bangTin(nguoi, query.ma_don_vi));

  // Trang tin: 3 tab (cả nước · thành phố · đơn vị) + lọc chuyên mục/ngày/từ khóa + phân trang; kèm 5 tin nóng nhất của tab
  const CHUAN = (x) => String(x ?? "").normalize("NFC").toLowerCase();
  route("GET", "/api/chinh-sach/tin", ({ nguoi, query }) => {
    const cap = KHOI[query.khoi];
    if (!cap) throw loi("Tab không hợp lệ (ca-nuoc | thanh-pho | phuong).");
    const { xem, hang } = hangDaDuyet(nguoi, query.ma_don_vi);
    const cung = hang.filter((t) => t.cap === cap);
    if (query.khoang) { // Trang tin gọn: nóng nhất HÔM NAY / 1 TUẦN / 1 THÁNG, tối đa soTinMoiMucThoiGian tin
      const gioiHan = cfg.khoangThoiGian[query.khoang];
      if (gioiHan === undefined) throw loi("Mốc thời gian không hợp lệ (ngay | tuan | thang).");
      const hom = homNay();
      const trong = cung.filter((t) => t.ngay_ban_hanh && soNgay(hom, t.ngay_ban_hanh) >= 0 && soNgay(hom, t.ngay_ban_hanh) <= gioiHan);
      const dem = Object.fromEntries(Object.entries(cfg.khoangThoiGian).map(([k, g]) => [k, cung.filter((t) => t.ngay_ban_hanh && soNgay(hom, t.ngay_ban_hanh) >= 0 && soNgay(hom, t.ngay_ban_hanh) <= g).length]));
      const top = chonTop(trong, { hom, cfg: { ...cfg, tuoiToiDaNgay: 3650 }, soTin: cfg.soTinMoiMucThoiGian, tinCayCua: (t) => nguonTinCay[t.nguon_ma] ?? 1 });
      ghiNeuQuanTri(nguoi, top);
      const lanCuoi = cung.reduce((m, t) => ((t.nap_luc ?? t.ngay_nap ?? "") > m ? (t.nap_luc ?? t.ngay_nap) : m), "");
      return { khoi: query.khoi, khoang: query.khoang, ten_khoi: cung[0]?.ten_so_huu ?? null, tin: top.map(the), dem, cap_nhat_luc: lanCuoi || null, hom_nay: hom };
    }
    const q = CHUAN(query.q).trim();
    const hopLe = (d) => /^\d{4}-\d{2}-\d{2}$/.test(d ?? "");
    const loc = cung.filter((t) => (!query.chu_de || t.chu_de === query.chu_de)
      && (!q || CHUAN(`${t.tieu_de} ${t.tom_tat}`).includes(q))
      && (!hopLe(query.tu) || (t.ngay_ban_hanh && t.ngay_ban_hanh >= query.tu)) && (!hopLe(query.den) || (t.ngay_ban_hanh && t.ngay_ban_hanh <= query.den)))
      .sort((a, b) => String(b.ngay_ban_hanh ?? "").localeCompare(String(a.ngay_ban_hanh ?? "")) || b.id - a.id);
    const dem = new Map(); for (const t of cung) if (t.chu_de) dem.set(t.chu_de, (dem.get(t.chu_de) ?? 0) + 1);
    const moiTrang = 12, soTrang = Math.max(1, Math.ceil(loc.length / moiTrang)), trang = Math.min(soTrang, Math.max(1, +query.trang || 1));
    const trangTin = loc.slice((trang - 1) * moiTrang, trang * moiTrang);
    const hot = chonNong(cung, xem, cap);
    ghiNeuQuanTri(nguoi, [...new Map([...trangTin, ...hot].map((t) => [t.id, t])).values()]);
    const lanCuoi = cung.reduce((m, t) => ((t.nap_luc ?? t.ngay_nap ?? "") > m ? (t.nap_luc ?? t.ngay_nap) : m), "");
    return { khoi: query.khoi, cap_nhat_luc: lanCuoi || null, hom_nay: homNay(), ten_khoi: cung[0]?.ten_so_huu ?? null, tong: loc.length, trang, so_trang: soTrang, tin: trangTin.map(the), hot: hot.map(the),
      chu_de: [...dem].map(([ten, so]) => ({ ten, so })).sort((a, b) => b.so - a.so || a.ten.localeCompare(b.ten)) };
  });
  // TÌM KIẾM CHỈ TRONG TIN CHÍNH SÁCH (CEO 19/12/2026): không đụng bộ não/vault. Mọi tab nhìn thấy được; điểm = số lần khớp (tiêu đề nặng hơn).
  route("GET", "/api/chinh-sach/tim", ({ nguoi, query }) => {
    const q = CHUAN(query.q).trim().replace(/\s+/g, " ");
    if (q.length < 2) throw loi("Gõ ít nhất 2 ký tự để tìm.");
    const tu = q.split(" ");
    const { hang } = hangDaDuyet(nguoi, query.ma_don_vi);
    const dem = (van, k) => { let n = 0, i = -1; while ((i = van.indexOf(k, i + 1)) !== -1) n++; return n; };
    const kq = hang.map((t) => {
      const dc = t.diem_chinh ? JSON.parse(t.diem_chinh).join(" ") : "";
      const tieu = CHUAN(t.tieu_de), than = CHUAN(`${t.tom_tat} ${dc} ${t.chu_de ?? ""} ${t.so_hieu_vb ?? ""} ${t.nguon_ten ?? ""}`);
      if (!tu.every((k) => tieu.includes(k) || than.includes(k))) return null;
      return { t, diem: tu.reduce((s, k) => s + 3 * dem(tieu, k) + dem(than, k), 0) + (tieu.includes(q) ? 5 : 0) };
    }).filter(Boolean).sort((a, b) => b.diem - a.diem || String(b.t.ngay_ban_hanh ?? "").localeCompare(String(a.t.ngay_ban_hanh ?? "")) || b.t.id - a.t.id);
    const ra = kq.slice(0, 20).map(({ t }) => ({ ...the(t), khoi: Object.keys(KHOI).find((k) => KHOI[k] === t.cap) }));
    ghiNeuQuanTri(nguoi, kq.slice(0, 20).map((x) => x.t));
    return { q: query.q, tong: kq.length, tin: ra };
  });
  route("GET", "/api/chinh-sach/tin/:id", ({ nguoi, params, query }) => {
    const { hang } = hangDaDuyet(nguoi, query.ma_don_vi);
    const t = hang.find((x) => x.id === +params.id);
    if (!t) throw loi("Không tìm thấy tin.", 404);
    const lq = hang.filter((x) => x.cap === t.cap && x.id !== t.id).sort((a, b) => ((b.chu_de === t.chu_de) - (a.chu_de === t.chu_de)) || String(b.ngay_ban_hanh ?? "").localeCompare(String(a.ngay_ban_hanh ?? ""))).slice(0, 3);
    ghiNeuQuanTri(nguoi, [t, ...lq]);
    const khoi = Object.keys(KHOI).find((k) => KHOI[k] === t.cap);
    return { ...the(t), khoi, lien_quan: lq.map(the) };
  });

  // ---- Quản trị: hàng chờ duyệt (quản trị đọc thẳng nội dung riêng — ADR-004 — nên mọi lần mở tin riêng đều ghi nhật ký) ----
  route("GET", "/api/chinh-sach/cho-duyet", ({ nguoi }) => {
    yeuCau(coThe.quanTri(nguoi));
    const ds = db.prepare(`SELECT t.id, t.ma_so_huu, t.pham_vi, t.tieu_de, t.tom_tat, t.ngay_ban_hanh, t.link_nguon, t.nguon_ma, t.nguon_ten, t.chu_de, t.canh_bao, t.ngay_nap, d.ten AS don_vi
      FROM cs_tin t JOIN dv_don_vi d ON d.ma = t.ma_so_huu WHERE t.trang_thai = 'cho-duyet' ORDER BY t.id DESC LIMIT 200`).all();
    for (const t of ds) if (t.pham_vi !== "lan-xuong") nhatKy.ghiDocRieng(db, nguoi, t.ma_so_huu, `cs:${t.id}`);
    return ds;
  });
  route("GET", "/api/chinh-sach/da-duyet", ({ nguoi }) => { // để quản trị gắn/soát ảnh
    yeuCau(coThe.quanTri(nguoi));
    const ds = db.prepare("SELECT id, ma_so_huu, pham_vi, tieu_de, ngay_ban_hanh FROM cs_tin WHERE trang_thai = 'da-duyet' ORDER BY id DESC LIMIT 60").all();
    const anhCua = db.prepare("SELECT id, da_soat FROM cs_anh WHERE tin_id = ? ORDER BY id DESC");
    for (const t of ds) { t.anh = anhCua.all(t.id); if (t.pham_vi !== "lan-xuong") nhatKy.ghiDocRieng(db, nguoi, t.ma_so_huu, `cs:${t.id}`); }
    return ds;
  });
  route("POST", "/api/chinh-sach/tin", ({ nguoi, body }) => { // nhập tay → vẫn vào HÀNG CHỜ
    yeuCau(coThe.quanTri(nguoi));
    if (!body.tieu_de?.trim() || !body.tom_tat?.trim()) throw loi("Cần tiêu đề và tóm tắt.");
    const kq = napHangCho([{ ...body, tieu_de: body.tieu_de.trim(), nguon_ma: "nhap-tay", ma_bam_nguon: null }]);
    if (kq.bi_chan) throw loi("Nội dung có dấu hiệu mật nhà nước — từ chối.", 422);
    if (kq.loi) throw loi("Đơn vị sở hữu hoặc phạm vi không hợp lệ.");
    nhatKy.ghi(db, { maDonVi: body.ma_so_huu, nguoiId: nguoi.id, loai: "chinh-sach.nhap-tay" });
    return { ok: true, ...kq, id: Number(db.prepare("SELECT MAX(id) AS m FROM cs_tin").get().m) };
  });
  const doiTrangThai = (id, tuDs, den, nguoi, sua = {}) => {
    const tu = [].concat(tuDs);
    const t = db.prepare("SELECT * FROM cs_tin WHERE id = ?").get(+id);
    if (!t) throw loi("Không tìm thấy tin.", 404);
    if (!tu.includes(t.trang_thai)) throw loi(`Tin đang ở trạng thái "${t.trang_thai}".`, 409);
    if (sua.pham_vi && !PHAM_VI.includes(sua.pham_vi)) throw loi("Phạm vi không hợp lệ.");
    db.prepare("UPDATE cs_tin SET trang_thai = ?, nguoi_duyet = ?, ngay_duyet = ?, pham_vi = ?, tom_tat = ?, ghim = ? WHERE id = ?")
      .run(den, nguoi.id, homNay(), sua.pham_vi ?? t.pham_vi, sua.tom_tat ? anDanh(rutGon(sua.tom_tat, cfg.tomTatToiDa)) : t.tom_tat, sua.ghim ? 1 : t.ghim, t.id);
    nhatKy.ghi(db, { maDonVi: t.ma_so_huu, nguoiId: nguoi.id, loai: `chinh-sach.${den}`, doiTuong: t.id });
    return { ok: true };
  };
  // ---- Ảnh minh họa (vẽ qua GPM, lưu ở OUTPUT/CHUNG/anh-chinh-sach hoặc OUTPUT/<ma>/anh) ----
  // Đường dẫn phải nằm đúng thư mục ảnh, không symlink, đúng đuôi ảnh, ≤ 5 MB. Ảnh CHƯA SOÁT chữ thì không hiện ở bảng tin.
  function thuMucAnhHopLe(ma, pv) { return pv === "lan-xuong" ? join(goc, "OUTPUT", "CHUNG", "anh-chinh-sach") : join(goc, "OUTPUT", ma, "anh"); }
  function anToan(tin, rel) {
    const duong = join(goc, String(rel));
    if (!DUOI_ANH.test(duong)) throw loi("Chỉ nhận ảnh png/jpg/webp.");
    let thuc, cha;
    try { if (lstatSync(duong).isSymbolicLink()) throw 0; thuc = realpathSync(duong); cha = realpathSync(thuMucAnhHopLe(tin.ma_so_huu, tin.pham_vi)); } catch { throw loi("Không thấy ảnh trong thư mục ảnh của tin.", 404); }
    if (!thuc.startsWith(cha + sep)) throw loi("Ảnh phải nằm trong thư mục ảnh của tin.");
    if (statSync(thuc).size > TOI_DA_ANH) throw loi("Ảnh quá lớn (tối đa 5 MB).", 413);
    return thuc;
  }
  // Gắn ảnh THẬT của bài gốc (script lay-anh-that gọi): đã cắt 16:9, ghi nguồn + link bài gốc; coi là đã soát (ảnh thật, không phải AI).
  dangKy("chinh-sach.ganAnhThat", (tinId, { duongDan, ghiNguon, linkGoc }) => {
    const t = db.prepare("SELECT * FROM cs_tin WHERE id = ?").get(+tinId);
    if (!t) throw loi("Không tìm thấy tin.", 404);
    anToan(t, duongDan);
    db.prepare("DELETE FROM cs_anh WHERE tin_id = ? AND loai = 'that'").run(t.id);
    return Number(db.prepare("INSERT INTO cs_anh (tin_id, duong_dan, da_soat, tao_ngay, loai, ghi_nguon, link_goc) VALUES (?,?,1,?,'that',?,?)").run(t.id, String(duongDan), homNay(), String(ghiNguon).slice(0, 120), String(linkGoc).slice(0, 500)).lastInsertRowid);
  });
  route("POST", "/api/chinh-sach/tin/:id/anh", ({ nguoi, params, body }) => {
    yeuCau(coThe.quanTri(nguoi));
    const t = db.prepare("SELECT * FROM cs_tin WHERE id = ?").get(+params.id);
    if (!t) throw loi("Không tìm thấy tin.", 404);
    anToan(t, body.duong_dan);
    const r = db.prepare("INSERT INTO cs_anh (tin_id, duong_dan, prompt_ve, da_soat, tao_ngay) VALUES (?,?,?,0,?)").run(t.id, String(body.duong_dan), String(body.prompt_ve ?? "").slice(0, 600), homNay());
    return { id: Number(r.lastInsertRowid) };
  });
  route("POST", "/api/chinh-sach/anh/:id/soat", ({ nguoi, params }) => { // người đã xem ảnh: không sai chữ/dấu, không lộ thông tin
    yeuCau(coThe.quanTri(nguoi));
    if (!db.prepare("UPDATE cs_anh SET da_soat = 1 WHERE id = ?").run(+params.id).changes) throw loi("Không tìm thấy ảnh.", 404);
    return { ok: true };
  });
  route("GET", "/api/chinh-sach/anh/:id", ({ nguoi, params }) => {
    const a = db.prepare("SELECT a.*, t.ma_so_huu, t.pham_vi, t.trang_thai FROM cs_anh a JOIN cs_tin t ON t.id = a.tin_id WHERE a.id = ?").get(+params.id);
    if (!a) throw loi("Không tìm thấy ảnh.", 404);
    if (coThe.quanTri(nguoi)) { if (a.pham_vi !== "lan-xuong") nhatKy.ghiDocRieng(db, nguoi, a.ma_so_huu, `cs-anh:${a.id}`); }
    else {
      const { sql, params: p } = dkPhamVi(db, nguoi, { cotChu: "t.ma_so_huu", cotPv: "t.pham_vi" });
      if (!a.da_soat || a.trang_thai !== "da-duyet" || !db.prepare(`SELECT 1 FROM cs_tin t WHERE t.id = ? AND ${sql}`).get(a.tin_id, ...p)) throw loi("Không tìm thấy ảnh.", 404);
    }
    const thuc = anToan({ ma_so_huu: a.ma_so_huu, pham_vi: a.pham_vi }, a.duong_dan);
    return { _bin: readFileSync(thuc), _loai: KIEU_ANH[extname(thuc).toLowerCase()] ?? "application/octet-stream" };
  });
  // DỌN TIN CŨ (CEO 18/12/2026): giữ tin trong giuTinNgay ngày (mặc định 30), xóa cũ hơn kể cả ảnh → đỡ tốn tài nguyên.
  const xoaTep = (rel) => { try { const p = join(goc, rel), g = realpathSync(join(goc, "OUTPUT")); if (realpathSync(p).startsWith(g + sep) && !lstatSync(p).isSymbolicLink()) { unlinkSync(p); return 1; } } catch { /* không có tệp */ } return 0; };
  function xoaTin(ids) {
    let anh = 0;
    for (const id of ids) {
      for (const a of db.prepare("SELECT duong_dan FROM cs_anh WHERE tin_id = ?").all(id)) anh += xoaTep(a.duong_dan);
      db.prepare("DELETE FROM cs_anh WHERE tin_id = ?").run(id);
      db.prepare("DELETE FROM cs_tin WHERE id = ?").run(id);
    }
    return { tin: ids.length, anh };
  }
  function donTinCu({ hom = homNay(), giuNgay = cfg.giuTinNgay } = {}) {
    const han = congNgay(hom, -giuNgay);
    return xoaTin(db.prepare("SELECT id FROM cs_tin WHERE COALESCE(ngay_ban_hanh, ngay_nap) < ?").all(han).map((r) => r.id));
  }
  function goNguon(host) { // xóa mọi tin có link thuộc tên miền (dùng khi đổi quy tắc nguồn của một phường)
    const h = String(host).toLowerCase();
    return xoaTin(db.prepare("SELECT id, link_nguon FROM cs_tin WHERE link_nguon IS NOT NULL").all().filter((r) => { try { const x = new URL(r.link_nguon).hostname.toLowerCase(); return x === h || x.endsWith("." + h); } catch { return false; } }).map((r) => r.id));
  }
  dangKy("chinh-sach.donTinCu", donTinCu); dangKy("chinh-sach.goNguon", goNguon);

  // Duyệt hàng loạt: chỉ tin CÓ link nguồn https và KHÔNG bị gắn cờ nghi chỉ dẫn lạ (tin gắn cờ phải đọc và duyệt từng cái)
  route("POST", "/api/chinh-sach/duyet-tat-ca", ({ nguoi, body }) => {
    yeuCau(coThe.quanTri(nguoi));
    const ids = Array.isArray(body.ids) ? body.ids.map(Number) : db.prepare("SELECT id FROM cs_tin WHERE trang_thai = 'cho-duyet' AND canh_bao IS NULL AND link_nguon IS NOT NULL").all().map((r) => r.id);
    let duyet = 0, bo_qua = 0;
    for (const id of ids) {
      const r = db.prepare("SELECT canh_bao, link_nguon FROM cs_tin WHERE id = ? AND trang_thai = 'cho-duyet'").get(id);
      if (!r || r.canh_bao || !r.link_nguon) { bo_qua++; continue; }
      doiTrangThai(id, "cho-duyet", "da-duyet", nguoi); duyet++;
    }
    return { da_duyet: duyet, bo_qua };
  });
  route("POST", "/api/chinh-sach/tin/:id/duyet", ({ nguoi, params, body }) => { yeuCau(coThe.quanTri(nguoi)); return doiTrangThai(params.id, "cho-duyet", "da-duyet", nguoi, body); });
  route("POST", "/api/chinh-sach/tin/:id/thu-hoi", ({ nguoi, params }) => { yeuCau(coThe.quanTri(nguoi)); return doiTrangThai(params.id, ["cho-duyet", "da-duyet"], "thu-hoi", nguoi); });
}
