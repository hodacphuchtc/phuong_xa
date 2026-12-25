// Điền một BẢNG trong mẫu: nhận ra phần tiêu đề (nhiều tầng, dòng đánh số cột), vùng dữ liệu, dòng tổng, tên phòng in sẵn.
import { dinhDangVN } from "../core/gio.mjs";
import cfg from "./cau-hinh.mjs";

const TONG = /^\s*(tổng|cộng)/i;
export const gonTen = (s) => String(s ?? "").normalize("NFC").toLowerCase().replace(/^\s*(\d+[.)]\s*)?(phòng\s+)?/, "").replace(/\s+/g, " ").trim();
const chuHang = (b, i) => b.hang(i).map((o) => o?.chu() ?? "");

/** Dòng đánh số cột: (1) (2) (3)… hoặc A B C… liên tiếp. */
function dongDanhSo(h) {
  const co = h.filter(Boolean).map((x) => x.replace(/\s|=.*$/g, "").replace(/^\((.*)\)$/, "$1"));
  if (co.length < 3) return false;
  const so = co.filter((x) => /^\d{1,2}$/.test(x)).map(Number);
  if (so.length >= co.length - 2 && so.length >= 2 && so.every((v, i) => i === 0 || v === so[i - 1] + 1) && so[0] <= 2 && co.every((x) => /^(\d{1,2}|[A-C])$/.test(x))) return true;
  return co.every((x, i) => x === "ABCDEFGHIJ"[i]);
}

/** Dòng cuối của phần tiêu đề bắt đầu ở dòng i. `nhanDien(chữ)` → tên trường hoặc null. */
export function hetTieuDe(b, i, nhanDien) {
  let cuoi = i;
  while (cuoi + 1 < b.soHang() && cuoi - i < 3) {
    const h = chuHang(b, cuoi + 1), co = h.filter(Boolean);
    const tangDuoi = co.length > 0 && !h[0] && co.every((x) => !/\d{2,}/.test(x)) && co.some((x) => nhanDien(x));
    if (!dongDanhSo(h) && !tangDuoi) break;
    cuoi++;
  }
  return cuoi;
}
export const laDongSo = (b, i) => dongDanhSo(chuHang(b, i));

export function giaTri(truong, r, i, excel) {
  if (truong === "stt") return i + 1;
  if (truong === "ghi_chu") return "";
  if (truong === "phoi_hop_ten") return (r.phoi_hop_ten ?? []).join(", ");
  if (truong === "han" || truong === "ngay_bat_dau") return r[truong] ? dinhDangVN(r[truong]) : "";
  if (truong === "tien_do" || truong === "tien_do_tb") return `${r[truong] ?? 0}%`;
  if (truong === "dang_lam") return Math.max(0, r.tong - r.xong - r.ton_dong);
  if (truong === "ty_le_hoan_thanh") return r.tong ? `${Math.round((r.xong / r.tong) * 100)}%` : "";
  const v = r[truong];
  if (truong === "so_ngay_tre") return v || "";
  return typeof v === "number" && excel ? v : v ?? "";
}

/**
 * x: bảng · d: {tieuDe, cot, nguon} (tieuDe = dòng CUỐI của tiêu đề) · ds: dữ liệu · ghi(o, v, kieu): ghi và đánh dấu ô đã thay.
 * phong: tên các phòng của đơn vị (để nhận ra bảng đã in sẵn tên phòng).
 */
export function dienBang({ mau, x, d, ds, so, nhom, phong, canhBao, ghi }) {
  const dau = d.tieuDe + 1, cotStt = Object.keys(d.cot).find((c) => d.cot[c] === "stt"), cotTen = Object.keys(d.cot).find((c) => d.cot[c] === "ten");

  // Mẫu in sẵn tên phòng: điền đúng dòng của phòng ấy, giữ thứ tự của mẫu, phòng không có việc ghi 0.
  if (d.nguon === "theo_phong" && cotTen !== undefined) {
    const dong = [];
    let i = dau;
    for (; i < x.soHang(); i++) {
      const h = chuHang(x, i), co = h.filter(Boolean);
      if (co.length && TONG.test(co[0])) break;
      const ten = gonTen(h[+cotTen]), p = ten && phong.find((q) => gonTen(q.ten) === ten);
      if (p) dong.push({ i, p });
    }
    if (dong.length >= 2) {
      const dsMau = dong.map(({ p }) => ds.find((r) => r.id === p.id) ?? { id: p.id, ten: p.ten, tong: 0, xong: 0, ton_dong: 0, tien_do_tb: 0 });
      dong.forEach(({ i: h }, k) => x.hang(h).forEach((o, c) => { const f = d.cot[c]; if (o && f && f !== "ten" && f !== "stt") ghi(o, giaTri(f, dsMau[k], k, mau.duoi === "xlsx")); }));
      const thieu = ds.filter((r) => r.tong && !dong.some((y) => y.p.id === r.id)).map((r) => `${r.ten} (${r.tong} việc)`);
      if (thieu.length) canhBao.push(`Mẫu không có dòng cho: ${thieu.join(", ")} — chưa tính vào bảng.`);
      if (i < x.soHang()) dongTong({ mau, x, d, ds: dsMau, so, nhom, hang: i, ghi });
      return;
    }
  }

  let cuoi = dau, coTrong = false;
  for (; cuoi < x.soHang(); cuoi++) {
    const h = chuHang(x, cuoi), co = h.filter(Boolean);
    if (!co.length) { coTrong = true; continue; }
    if (TONG.test(co[0]) || coTrong || (cotStt !== undefined && !/^\d+\.?$/.test(h[+cotStt])) || (co.length < 2 && !/^\d/.test(co[0]))) break;
  }
  const coTong = cuoi < x.soHang() && TONG.test(chuHang(x, cuoi).find(Boolean) ?? "");
  const sucChua = cuoi - dau, soCot = x.hang(d.tieuDe).length;
  const oMau = sucChua ? x.hang(dau) : [], oTieuDe = x.hang(d.tieuDe);
  const kieuCot = Array.from({ length: soCot }, (_, c) => oMau[c]?.kieu?.() ?? oTieuDe[c]?.kieu?.(true) ?? null), kieuChung = kieuCot.find(Boolean) ?? null;
  let trang = [x], moiTrang = Math.max(sucChua, ds.length);

  if (ds.length > sucChua) {
    const mauHang = sucChua ? dau : d.tieuDe;
    if (mau.duoi === "docx") x.themHang(sucChua ? cuoi - 1 : d.tieuDe, ds.length - sucChua, mauHang);
    else if (mau.duoi === "xlsx") {
      if (cuoi < x.soHang() && !x.themHang(cuoi - 1, ds.length - sucChua, mauHang)) { moiTrang = sucChua; canhBao.push(`Bảng ${x.ten}: mẫu chỉ có ${sucChua} dòng và trang khác đang tính theo bảng này nên không chèn thêm được — còn ${ds.length - sucChua} dòng CHƯA đưa vào.`); }
    } else {
      // Số dòng mỗi trang = số dòng vừa chiều cao còn lại của trang chiếu (theo dòng dài nhất).
      const chu = (r, k) => Array.from({ length: soCot }, (_, c) => (r && d.cot[c] ? giaTri(d.cot[c], r, k) : ""));
      const cao = Math.max(...ds.map((r, k) => x.caoHang(mauHang, chu(r, k))));
      moiTrang = Math.max(1, Math.min(cfg.theoMau.dongMoiTrang, Math.floor((x.choCao - x.caoHang(d.tieuDe, chuHang(x, d.tieuDe))) / cao)));
      const can = Math.min(moiTrang, ds.length);
      if (can > sucChua) x.themHang(sucChua ? cuoi - 1 : d.tieuDe, can - sucChua, mauHang);
      else for (let i = sucChua - 1; i >= can; i--) x.xoaHang(dau + i);
      let truoc = x;
      for (let k = moiTrang; k < ds.length; k += moiTrang) { truoc = mau.nhanTrang(truoc); trang.push(truoc); }
    }
  }
  const phanTrang = mau.duoi === "pptx" && (trang.length > 1 || ds.length > sucChua);
  const soDong = phanTrang ? Math.min(moiTrang, ds.length) : Math.max(sucChua, Math.min(ds.length, moiTrang));
  trang.forEach((b, t) => {
    for (let i = 0; i < soDong; i++) {
      const k = t * moiTrang + i, r = ds[k];
      b.hang(dau + i).forEach((o, c) => { if (o && c < soCot) ghi(o, r && d.cot[c] ? giaTri(d.cot[c], r, k, mau.duoi === "xlsx") : "", o.chu() ? undefined : kieuCot[c] ?? kieuChung ?? undefined); });
    }
  });
  if (!coTong) return;
  for (const b of trang.slice(0, -1)) b.xoaHang(dau + soDong); // dòng tổng chỉ để ở trang cuối
  dongTong({ mau, x: trang.at(-1), d, ds, so, nhom, hang: dau + soDong, ghi });
}

function dongTong({ mau, x, d, ds, so, nhom, hang, ghi }) {
  const cong = (k) => ds.reduce((s, r) => s + (r[k] ?? 0), 0), so_ = (v) => (mau.duoi === "xlsx" ? v : String(v));
  x.hang(hang).forEach((o, c) => {
    const f = d.cot[c]; if (!o || !nhom || !f || f === "stt" || TONG.test(o.chu()) || o.congThuc?.()) return;
    if (f === "tong" || f === "xong" || f === "ton_dong") ghi(o, so_(cong(f)));
    else if (f === "dang_lam") ghi(o, so_(Math.max(0, cong("tong") - cong("xong") - cong("ton_dong"))));
    else if (f === "ty_le_hoan_thanh") ghi(o, cong("tong") ? `${Math.round((cong("xong") / cong("tong")) * 100)}%` : "");
    else if (f === "tien_do_tb") ghi(o, `${so.tien_do_tb}%`);
  });
}
