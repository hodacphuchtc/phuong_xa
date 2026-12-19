// Dashboard công việc theo KỲ (tuần T2→CN · tháng · quý · năm). Hàm thuần — số liệu do code tính, không AI.
import { congNgay, dinhDangVN, soNgay } from "../core/gio.mjs";
import { giaoKhoang, cuoiThang } from "./bao-cao-ky.mjs";

const p2 = (n) => String(n).padStart(2, "0");
const thuCua = (s) => new Date(`${s}T00:00:00Z`).getUTCDay();
const ngay = (y, m, d) => `${y}-${p2(m)}-${p2(d)}`;
export const KIEU = ["ngay", "tuan", "thang", "quy", "nam", "tuy"];
const ngayHopLe = (s) => /^\d{4}-\d{2}-\d{2}$/.test(s ?? "") && !Number.isNaN(Date.parse(`${s}T00:00:00Z`));

/** Kỳ chứa ngày `moc`; trả {tu, den, nhan, truoc, sau} (truoc/sau = ngày mốc của kỳ liền kề). */
/** Kỳ TÙY CHỌN từ ngày … đến ngày …; kỳ liền kề = cùng độ dài trước/sau. */
export function kyTuyChon(tu, den) {
  if (!ngayHopLe(tu) || !ngayHopLe(den)) throw Object.assign(new Error("Hãy chọn đủ “từ ngày” và “đến ngày” đúng dạng ngày."), { status: 400 });
  if (tu > den) throw Object.assign(new Error("“Từ ngày” phải trước hoặc bằng “đến ngày”."), { status: 400 });
  const dai = soNgay(den, tu) + 1; if (dai > 3660) throw Object.assign(new Error("Khoảng thời gian tối đa 10 năm."), { status: 400 });
  return { kieu: "tuy", tu, den, nhan: `Từ ${dinhDangVN(tu)} đến ${dinhDangVN(den)}`, truoc: congNgay(tu, -dai), sau: congNgay(den, 1), dai };
}
export function kyTheo(kieu, moc) {
  if (!KIEU.includes(kieu) || kieu === "tuy") throw Object.assign(new Error("Kỳ phải là ngày, tuần, tháng, quý hoặc năm."), { status: 400 });
  if (!/^\d{4}-\d{2}-\d{2}$/.test(moc ?? "")) throw Object.assign(new Error("Mốc phải dạng YYYY-MM-DD."), { status: 400 });
  const [y, m] = moc.split("-").map(Number);
  if (kieu === "ngay") return { kieu, tu: moc, den: moc, nhan: `Ngày ${dinhDangVN(moc)}`, truoc: congNgay(moc, -1), sau: congNgay(moc, 1) };
  if (kieu === "tuan") {
    const tu = congNgay(moc, -((thuCua(moc) + 6) % 7)), den = congNgay(tu, 6);
    return { kieu, tu, den, nhan: `Tuần ${dinhDangVN(tu).slice(0, 5)} – ${dinhDangVN(den)}`, truoc: congNgay(tu, -7), sau: congNgay(tu, 7) };
  }
  if (kieu === "thang") {
    const [yt, mt] = m === 1 ? [y - 1, 12] : [y, m - 1], [ys, ms] = m === 12 ? [y + 1, 1] : [y, m + 1];
    return { kieu, tu: ngay(y, m, 1), den: ngay(y, m, cuoiThang(y, m)), nhan: `Tháng ${p2(m)}/${y}`, truoc: ngay(yt, mt, 1), sau: ngay(ys, ms, 1) };
  }
  if (kieu === "quy") {
    const q = Math.floor((m - 1) / 3), m1 = q * 3 + 1, m3 = m1 + 2;
    return { kieu, tu: ngay(y, m1, 1), den: ngay(y, m3, cuoiThang(y, m3)), nhan: `Quý ${q + 1}/${y}`, truoc: congNgay(ngay(y, m1, 1), -1), sau: congNgay(ngay(y, m3, cuoiThang(y, m3)), 1) };
  }
  return { kieu, tu: ngay(y, 1, 1), den: ngay(y, 12, 31), nhan: `Năm ${y}`, truoc: ngay(y - 1, 6, 1), sau: ngay(y + 1, 6, 1) };
}

// Các cột của biểu đồ xu hướng: tuần → 7 ngày; tháng → các tuần (cắt trong tháng); quý → 3 tháng; năm → 12 tháng.
function cot(k) {
  const out = [];
  if (k.kieu === "ngay") out.push({ nhan: dinhDangVN(k.tu).slice(0, 5), tu: k.tu, den: k.den });
  else if (k.kieu === "tuan") for (let i = 0; i < 7; i++) { const d = congNgay(k.tu, i); out.push({ nhan: ["T2", "T3", "T4", "T5", "T6", "T7", "CN"][i], tu: d, den: d }); }
  else if (k.kieu === "thang") { let t = k.tu; while (t <= k.den) { const cuoiTuan = congNgay(t, 6 - ((thuCua(t) + 6) % 7)), d = cuoiTuan > k.den ? k.den : cuoiTuan; out.push({ nhan: `${dinhDangVN(t).slice(0, 5)}`, tu: t, den: d }); t = congNgay(d, 1); } }
  else if (k.kieu === "tuy") { const buoc = Math.max(1, Math.ceil(k.dai / 12)); for (let t = k.tu; t <= k.den; t = congNgay(t, buoc)) { const d = congNgay(t, buoc - 1) > k.den ? k.den : congNgay(t, buoc - 1); out.push({ nhan: dinhDangVN(t).slice(0, 5), tu: t, den: d }); } }
  else { const [y, m0] = k.tu.split("-").map(Number); const n = k.kieu === "quy" ? 3 : 12; for (let i = 0; i < n; i++) { const m = m0 + i; out.push({ nhan: `T${m}`, tu: ngay(y, m, 1), den: ngay(y, m, cuoiThang(y, m)) }); } }
  return out;
}

const trong = (d, tu, den) => !!d && d >= tu && d <= den;
const tb = (a) => (a.length ? Math.round(a.reduce((s, x) => s + x, 0) / a.length) : 0);

/** "Thuộc kỳ": đang chạy/có hạn trong kỳ (trừ việc đã xong TRƯỚC kỳ) + việc hoàn thành trong kỳ + việc tồn từ kỳ trước chưa xong. */
export function thuocKy(ds, k, hom) {
  return ds.filter((r) => (giaoKhoang(r, k.tu, k.den) && !(r.ngay_hoan_thanh && r.ngay_hoan_thanh < k.tu)) || trong(r.ngay_hoan_thanh, k.tu, k.den)
    || (k.tu <= hom && r.dang_mo && r.han && r.han < k.tu && r.han < hom)); // quá hạn từ KỲ TRƯỚC mà tới nay chưa xử lý vẫn là tồn đọng của kỳ này
}

const chuanTim = (t) => String(t ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "d").replace(/Đ/g, "D").toLowerCase();
export const TINH_TRANG = { "dang-mo": "Đang mở", "ton-dong": "Tồn đọng / quá hạn", "sap-han": "Sắp đến hạn", "cho-xac-nhan": "Chờ xác nhận", "hoan-thanh": "Đã hoàn thành" };
/** Lọc theo từ khóa (mọi từ phải khớp: tên việc, phòng, đầu mối, phối hợp, tình trạng, căn cứ), phòng, đầu mối, tình trạng, khoảng tiến độ. Hàm thuần. */
export function locViec(ds, p = {}, hom) {
  const tu = chuanTim(p.q).split(/\s+/).filter(Boolean), pct = (v) => (v === "" || v == null || Number.isNaN(+v) ? null : Math.max(0, Math.min(100, +v)));
  const a = pct(p.tien_do_tu), z = pct(p.tien_do_den);
  return ds.filter((r) => {
    if (p.phong_id && r.chu_tri_phong_id !== +p.phong_id && !(r.phoi_hop ?? []).includes(+p.phong_id)) return false;
    if (p.nhan_su_id && r.nhan_su_id !== +p.nhan_su_id) return false;
    if (a != null && (r.tien_do ?? 0) < a) return false; if (z != null && (r.tien_do ?? 0) > z) return false;
    const tt = p.tinh_trang;
    if (tt === "dang-mo" && !r.dang_mo) return false; if (tt === "ton-dong" && !(r.dang_mo && r.han && r.han < hom)) return false;
    if (tt === "sap-han" && r.nhan !== "sap-han") return false; if (tt === "cho-xac-nhan" && r.nhan !== "cho-xac-nhan") return false; if (tt === "hoan-thanh" && r.dang_mo) return false;
    if (tu.length) { const kho = chuanTim([r.tieu_de, r.chu_tri_ten, (r.phoi_hop_ten ?? []).join(" "), r.nhan_su_ten, r.nhan_chu, r.doan_goc, r.nguon_ref, `${r.tien_do}%`].join(" ")); if (!tu.every((w) => kho.includes(w))) return false; }
    return true;
  });
}

/** Kết quả tìm kiếm (danh sách thuộc kỳ, sắp theo hạn) + bộ lọc dạng chữ để in ở đầu tài liệu. */
export function ketQuaTimKiem(ds, hom, p, { tenPhong = {}, tenNhanSu = {} } = {}) {
  const loc = locViec(ds, p, hom), kq = thongKeKy(loc, hom, p.kieu || "thang", p.moc || hom, p.kieu === "tuy" ? { tu: p.tu, den: p.den } : null);
  const ids = new Set(thuocKy(loc, kq.ky, hom).map((r) => r.id));
  const ds2 = loc.filter((r) => ids.has(r.id)).sort((x, y) => (x.han ?? "9999").localeCompare(y.han ?? "9999") || x.id - y.id);
  const boLoc = [["Khoảng thời gian", kq.ky.nhan], ["Từ khóa", p.q?.trim() || "Không"], ["Phòng, ban", p.phong_id ? (tenPhong[p.phong_id] ?? "—") : "Tất cả"], ["Cá nhân đầu mối", p.nhan_su_id ? (tenNhanSu[p.nhan_su_id] ?? "—") : "Tất cả"], ["Tình trạng", TINH_TRANG[p.tinh_trang] ?? "Tất cả"]];
  if (p.tien_do_tu || p.tien_do_den) boLoc.push(["Tiến độ", `${p.tien_do_tu || 0}% – ${p.tien_do_den || 100}%`]);
  return { thong_ke: kq, ds: ds2, bo_loc: boLoc };
}

/** ds: nhiệm vụ đã qua danhSach (đủ quyền/độ mật). hom: hôm nay. */
export function thongKeKy(ds, hom, kieu = "thang", moc = hom, tuyChon = null) {
  const k = kieu === "tuy" ? kyTuyChon(tuyChon?.tu, tuyChon?.den) : kyTheo(kieu, moc);
  const xongTrongKy = ds.filter((r) => trong(r.ngay_hoan_thanh, k.tu, k.den));
  const xongTatCa = (r) => r.trang_thai === "hoan-thanh";
  // "Thuộc kỳ": đang chạy/có hạn trong kỳ (trừ việc đã xong TRƯỚC kỳ) + việc hoàn thành trong kỳ + việc tồn từ kỳ trước chưa xong.
  const thuoc = thuocKy(ds, k, hom);
  const giao = ds.filter((r) => trong(r.ngay_tao, k.tu, k.den));
  const tonDong = thuoc.filter((r) => r.dang_mo && r.han && r.han <= k.den && r.han < hom)
    .map((r) => ({ id: r.id, tieu_de: r.tieu_de, chu_tri_ten: r.chu_tri_ten ?? null, nhan_su_ten: r.nhan_su_ten ?? null, han: r.han, han_vn: dinhDangVN(r.han), tien_do: r.tien_do, so_ngay_tre: soNgay(hom, r.han), nhom: r.han >= k.tu ? "trong-ky" : "ky-truoc" }))
    .sort((a, b) => b.so_ngay_tre - a.so_ngay_tre);
  const idTon = new Set(tonDong.map((r) => r.id));
  const dungHan = xongTrongKy.filter((r) => r.nhan === "hoan-thanh-dung-han").length;
  const vong = { hoan_thanh: 0, dang_lam: 0, ton_dong: 0, chua_bat_dau: 0 };
  for (const r of thuoc) { if (xongTatCa(r)) vong.hoan_thanh++; else if (idTon.has(r.id)) vong.ton_dong++; else if ((r.tien_do ?? 0) === 0) vong.chua_bat_dau++; else vong.dang_lam++; }
  const nhom = (khoa, ten) => { const m = new Map(); for (const r of thuoc) { const id = r[khoa] ?? 0; const g = m.get(id) ?? { id, ten: id ? (ten(r) ?? "—") : "Chưa chỉ định", tong: 0, xong: 0, ton_dong: 0, pct: [] }; g.tong++; if (xongTatCa(r)) g.xong++; if (idTon.has(r.id)) g.ton_dong++; g.pct.push(xongTatCa(r) ? 100 : r.tien_do ?? 0); m.set(id, g); }
    return [...m.values()].map(({ pct, ...g }) => ({ ...g, tien_do_tb: tb(pct) })).sort((a, b) => b.ton_dong - a.ton_dong || b.tong - a.tong); };
  const cacCot = cot(k).map((c) => ({ ...c, giao: ds.filter((r) => trong(r.ngay_tao, c.tu, c.den)).length, xong: ds.filter((r) => trong(r.ngay_hoan_thanh, c.tu, c.den)).length }));
  return { ky: { ...k }, hom, so: { da_giao: giao.length, thuoc_ky: thuoc.length, hoan_thanh: xongTrongKy.length, dung_han: dungHan, tre_han: xongTrongKy.length - dungHan,
      dang_lam: vong.dang_lam + vong.chua_bat_dau, ton_dong: tonDong.length, ty_le_hoan_thanh: thuoc.length ? Math.round((vong.hoan_thanh / thuoc.length) * 100) : null,
      ty_le_dung_han: xongTrongKy.length ? Math.round((dungHan / xongTrongKy.length) * 100) : null, tien_do_tb: tb(thuoc.map((r) => (xongTatCa(r) ? 100 : r.tien_do ?? 0))) },
    vong, xu_huong: cacCot, ton_dong: tonDong, theo_phong: nhom("chu_tri_phong_id", (r) => r.chu_tri_ten), theo_nhan_su: nhom("nhan_su_id", (r) => r.nhan_su_ten) };
}
