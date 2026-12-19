// Đề xuất giao việc từ BẢNG (Excel/CSV): mỗi dòng một việc; nhận cột theo tên tiêu đề. Hàm thuần, có test.
const boDau = (s) => String(s ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "d").replace(/Đ/g, "D").toLowerCase().replace(/\s+/g, " ").trim();
const COT = {
  tieu_de: ["noi dung", "nhiem vu", "cong viec", "noi dung cong viec", "noi dung nhiem vu", "ten cong viec", "ten nhiem vu", "viec"],
  chu_tri: ["chu tri", "phong chu tri", "don vi chu tri", "phong ban", "phong", "don vi"],
  phoi_hop: ["phoi hop", "phong phoi hop", "don vi phoi hop"],
  nguoi: ["nguoi phu trach", "dau moi", "ca nhan dau moi", "can bo phu trach", "nguoi thuc hien", "phu trach"],
  han: ["han", "han hoan thanh", "thoi han", "han xu ly", "ngay hoan thanh", "hoan thanh truoc"],
  bat_dau: ["bat dau", "ngay bat dau", "tu ngay"],
};
export function docNgay(v, namMacDinh) {
  const s = String(v ?? "").trim(); if (!s) return null;
  let y, m, d, k;
  if (/^\d{5}(\.0+)?$/.test(s) && Number(s) > 30000 && Number(s) < 80000) { const t = new Date(Date.UTC(1899, 11, 30) + Math.floor(Number(s)) * 864e5); [y, m, d] = [t.getUTCFullYear(), t.getUTCMonth() + 1, t.getUTCDate()]; }
  else if ((k = /^(\d{1,2})[/.\-](\d{1,2})(?:[/.\-](\d{2,4}))?$/.exec(s))) { [d, m] = [+k[1], +k[2]]; y = k[3] ? +k[3] : namMacDinh; if (y < 100) y += 2000; }
  else if ((k = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(s))) [y, m, d] = [+k[1], +k[2], +k[3]];
  else return null;
  const t = new Date(Date.UTC(y, m - 1, d));
  return t.getUTCFullYear() === y && t.getUTCMonth() === m - 1 && t.getUTCDate() === d && y >= 2000 && y <= 2100 ? `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}` : null;
}
/** tên → {id,ten}: khớp CHÍNH XÁC (bỏ dấu/hoa thường) với tên hoặc tên ngắn; không khớp → null */
export function khopPhong(ten, phongs) {
  const k = boDau(ten); if (!k) return null;
  return phongs.find((p) => [p.ten, ...(p.ten_ngan ?? [])].some((t) => boDau(t) === k)) ?? null;
}
export const tachDanhSach = (s) => String(s ?? "").split(/[,;\/\n]+|\s+và\s+/i).map((x) => x.trim()).filter(Boolean);
export function khopNguoi(ten, nhanSu) {
  const k = boDau(ten).replace(/^(ong|ba|anh|chi|d\/c|dong chi)\s+/, ""); if (!k) return null;
  const c = nhanSu.filter((n) => boDau(n.ho_ten) === k || boDau(n.ma_nv) === k);
  return c.length === 1 ? c[0] : null; // trùng tên → không đoán
}

/** bang: chuỗi[][] (hàng đầu là tiêu đề). Trả { co_bang: bool, de_xuat: [] }; co_bang=false nếu không nhận ra cột nội dung. */
export function deXuatTuBang(bang, { phongs = [], nhanSu = [], ngayVanBan }) {
  if (!bang?.length) return { co_bang: false, de_xuat: [] };
  const tieuDe = bang[0].map(boDau), idx = {};
  for (const [k, ds] of Object.entries(COT)) idx[k] = tieuDe.findIndex((t) => ds.includes(t));
  if (idx.tieu_de < 0) return { co_bang: false, de_xuat: [] };
  const nam = Number(String(ngayVanBan).slice(0, 4)), ra = [];
  bang.slice(1).forEach((r, i) => {
    const o = (k) => (idx[k] >= 0 ? String(r[idx[k]] ?? "").replace(/\s+/g, " ").trim() : "");
    const td = o("tieu_de"); if (td.length < 8) return;
    const cb = [];
    const ct = o("chu_tri") ? khopPhong(o("chu_tri"), phongs) : null; if (o("chu_tri") && !ct) cb.push(`Phòng chủ trì “${o("chu_tri")}” không có trong danh mục đơn vị.`);
    const ph = [];
    for (const t of tachDanhSach(o("phoi_hop"))) { const p = khopPhong(t, phongs); if (p) { if (!ph.some((x) => x.id === p.id) && p.id !== ct?.id) ph.push(p); } else cb.push(`Phòng phối hợp “${t}” không có trong danh mục.`); }
    const han = docNgay(r[idx.han], nam), bd = docNgay(r[idx.bat_dau], nam), thuongXuyen = /thuong xuyen|hang ngay|hang tuan/.test(boDau(o("han")));
    if (o("han") && !han && !thuongXuyen) cb.push(`Hạn “${o("han")}” không đọc được.`);
    const ng = o("nguoi") ? khopNguoi(o("nguoi"), nhanSu) : null; if (o("nguoi") && !ng) cb.push(`Người “${o("nguoi")}” không khớp duy nhất một nhân sự.`);
    ra.push({ tieu_de: td.slice(0, 300), chu_tri_phong_id: ct?.id ?? null, phoi_hop_ids: ph.map((p) => p.id), han: thuongXuyen ? null : han, ngay_bat_dau: bd, nhan_su_id: ng?.id ?? null,
      do_tin_cay: ct && (han || thuongXuyen) ? "cao" : "trung-binh", doan_goc: `Dòng ${i + 2} của bảng: ${r.filter(Boolean).join(" | ")}`.slice(0, 600), ly_do: "Đọc từ một dòng của bảng", canh_bao: cb });
  });
  return { co_bang: true, de_xuat: ra };
}
