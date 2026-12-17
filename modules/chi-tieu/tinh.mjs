import cfg from "../core/cau-hinh.mjs";

// Các hàm TÍNH — thuần, xác định, có test. AI không tính số liệu (BRD 5.2).
const thang = (ky) => Number(ky.slice(5, 7));
const nam = (ky) => ky.slice(0, 4);

export function hoiQuyTuyenTinh(diem) { // [[x,y],...] -> {a,b,r2}
  const n = diem.length;
  if (n < 2) return null;
  const sx = diem.reduce((s, d) => s + d[0], 0), sy = diem.reduce((s, d) => s + d[1], 0);
  const sxx = diem.reduce((s, d) => s + d[0] * d[0], 0), sxy = diem.reduce((s, d) => s + d[0] * d[1], 0);
  const mau = n * sxx - sx * sx;
  if (mau === 0) return null;
  const b = (n * sxy - sx * sy) / mau, a = (sy - b * sx) / n;
  const tb = sy / n;
  const sst = diem.reduce((s, d) => s + (d[1] - tb) ** 2, 0);
  const sse = diem.reduce((s, d) => s + (d[1] - (a + b * d[0])) ** 2, 0);
  return { a, b, r2: sst === 0 ? 1 : 1 - sse / sst };
}

export function mucDo(chieu, tyLe) {
  const c = chieu === "giam-tot" ? cfg.chiTieu.nguongGiamTot : cfg.chiTieu.nguongTangTot;
  if (chieu === "giam-tot") return tyLe <= c.dat ? "dat" : tyLe <= c.theoKeHoach ? "theo-ke-hoach" : tyLe <= c.nguyCo ? "nguy-co" : "cham";
  return tyLe >= c.dat ? "dat" : tyLe >= c.theoKeHoach ? "theo-ke-hoach" : tyLe >= c.nguyCo ? "nguy-co" : "cham";
}

// chuoi: [{ky:'YYYY-MM', gia_tri}] của MỘT chỉ tiêu (đã gộp nguồn). Trả đánh giá tại kỳ `kyHT`.
export function danhGia({ loai, chieu = "tang-tot", ke_hoach_nam: kh }, chuoi, kyHT) {
  const tuNam = chuoi.filter((c) => nam(c.ky) === nam(kyHT) && c.ky <= kyHT).sort((a, b) => a.ky.localeCompare(b.ky));
  if (!tuNam.length || !kh) return { co_so_lieu: false, ky: kyHT };
  const m = thang(tuNam[tuNam.length - 1].ky); // tính tại kỳ có số liệu mới nhất
  let thucHien, kyVong;
  if (loai === "luy-ke") { thucHien = tuNam.reduce((s, c) => s + c.gia_tri, 0); kyVong = (kh * m) / 12; }
  else { thucHien = tuNam[tuNam.length - 1].gia_tri; kyVong = kh; }
  const tyLe = kyVong === 0 ? 0 : thucHien / kyVong;
  return {
    co_so_lieu: true, ky: tuNam[tuNam.length - 1].ky, thuc_hien: thucHien, ky_vong: kyVong, ke_hoach_nam: kh,
    ty_le_hoan_thanh_nam: kh === 0 ? 0 : thucHien / kh, // so với kế hoạch cả năm
    ty_le_so_voi_ky_vong: tyLe, chenh_lech: thucHien - kyVong, muc: mucDo(chieu, tyLe),
  };
}

export function xuHuong(giaTri) {
  const g = giaTri.slice(-6);
  if (g.length < 3) return { nhan: "chua-du-du-lieu", phan_tram_moi_ky: null };
  const h = hoiQuyTuyenTinh(g.map((y, i) => [i + 1, y]));
  const tb = g.reduce((s, y) => s + y, 0) / g.length;
  if (!h || tb === 0) return { nhan: "on-dinh", phan_tram_moi_ky: 0 };
  const pt = (h.b / Math.abs(tb)) * 100;
  const nguong = cfg.chiTieu.nguongXuHuongPhanTram;
  return { nhan: pt >= nguong ? "tang" : pt <= -nguong ? "giam" : "on-dinh", phan_tram_moi_ky: Math.round(pt * 10) / 10 };
}

export function duBao({ loai, chieu = "tang-tot", ke_hoach_nam: kh }, chuoi, kyHT) {
  const tuNam = chuoi.filter((c) => nam(c.ky) === nam(kyHT) && c.ky <= kyHT).sort((a, b) => a.ky.localeCompare(b.ky));
  const n = tuNam.length, m = n ? thang(tuNam[n - 1].ky) : thang(kyHT);
  const tc = cfg.chiTieu.tinCayDuBao;
  const tinCay = n >= tc.cao ? "cao" : n >= tc.vua ? "vua" : "thap";
  if (!n || !kh) return { co_du_bao: false };
  const h = hoiQuyTuyenTinh(tuNam.map((c) => [thang(c.ky), c.gia_tri]));
  let cuoiNam;
  if (loai === "luy-ke") {
    const tong = tuNam.reduce((s, c) => s + c.gia_tri, 0);
    if (!h) cuoiNam = (tong / m) * 12; // ít điểm: ngoại suy theo tốc độ trung bình
    else { cuoiNam = tong; for (let x = m + 1; x <= 12; x++) cuoiNam += Math.max(0, h.a + h.b * x); }
  } else cuoiNam = h ? h.a + h.b * 12 : tuNam[n - 1].gia_tri;
  const tyLe = kh === 0 ? 0 : cuoiNam / kh;
  const dat = chieu === "giam-tot" ? tyLe <= 1 : tyLe >= 1;
  return { co_du_bao: true, du_bao_cuoi_nam: Math.round(cuoiNam * 100) / 100, so_voi_ke_hoach: tyLe, kha_nang_dat: dat ? "co-the-dat" : "kho-dat",
    tin_cay: tinCay, r2: h ? Math.round(h.r2 * 100) / 100 : null, so_diem: n,
    giai_thich: `Ngoại suy tuyến tính từ ${n} kỳ đã có số liệu (độ tin cậy ${tinCay === "cao" ? "cao" : tinCay === "vua" ? "vừa" : "thấp"}); chỉ mang tính tham khảo.` };
}
