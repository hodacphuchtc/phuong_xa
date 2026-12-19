// Báo cáo công việc theo KỲ (tuần / tháng) — hàm thuần, số liệu do code tính (không AI). Mốc tuần/tháng đọc từ config/nghiep-vu.json → baoCaoKy.
import { congNgay, dinhDangVN } from "../core/gio.mjs";
import cfg from "../core/cau-hinh.mjs";

const thuCua = (s) => new Date(`${s}T00:00:00Z`).getUTCDay(); // 0 = Chủ nhật
const p2 = (n) => String(n).padStart(2, "0");
export const cuoiThang = (y, m) => new Date(Date.UTC(y, m, 0)).getUTCDate(); // m: 1..12
const ngayTrongThang = (y, m, d) => `${y}-${p2(m)}-${p2(Math.min(d, cuoiThang(y, m)))}`;
const thangSau = (y, m) => (m === 12 ? [y + 1, 1] : [y, m + 1]);
const thangTruoc = (y, m) => (m === 1 ? [y - 1, 12] : [y, m - 1]);

// Mốc báo cáo gần nhất không muộn hơn `hom`.
export function mocTuan(hom, c = cfg.baoCaoKy.tuan) {
  const lui = (thuCua(hom) - c.thuBatDau + 7) % 7; // số ngày kể từ thứ-5 gần nhất
  const neo = congNgay(hom, -lui);                  // ngày thứ 5 gần nhất (kể cả hôm nay)
  return { tu: congNgay(neo, -7), den: congNgay(neo, -1), kh_tu: neo, kh_den: congNgay(neo, 6), neo };
}
export function mocThang(hom, c = cfg.baoCaoKy.thang) {
  let [y, m, d] = hom.split("-").map(Number);
  if (d < c.ngayMoc) [y, m] = thangTruoc(y, m);
  const [y2, m2] = thangSau(y, m);
  return { thang: `${y}-${p2(m)}`, tu: `${y}-${p2(m)}-01`, den: ngayTrongThang(y, m, c.ngayMoc), moc: ngayTrongThang(y, m, c.ngayMoc),
    cuoi: `${y}-${p2(m)}-${p2(cuoiThang(y, m))}`, kh_tu: `${y2}-${p2(m2)}-01`, kh_den: `${y2}-${p2(m2)}-${p2(cuoiThang(y2, m2))}`, thang_sau: `${y2}-${p2(m2)}` };
}

const CAN_GAP = ["ton-dong", "qua-han", "sap-han", "cho-xac-nhan"];
const trongKhoang = (d, tu, den) => d && d >= tu && d <= den;
// Việc giao thoa với khoảng [tu, den] (đang chạy hoặc có hạn trong khoảng); việc "thường xuyên" (không hạn) coi như luôn chạy.
export const giaoKhoang = (r, tu, den) => (r.ngay_bat_dau ?? r.ngay_tao ?? tu) <= den && (r.han ?? "9999-12-31") >= tu;

const dong = (r) => [String(r.id), r.tieu_de, r.nhan_su_ten ?? "—", r.chu_tri_ten ?? "—", r.han ? dinhDangVN(r.han) : "Thường xuyên", `${r.tien_do ?? 0}%`,
  r.nhan_chu + (r.so_ngay_tre ? ` (${r.so_ngay_tre} ngày)` : "")];
export const COT = ["STT", "Nhiệm vụ", "Đầu mối", "Chủ trì", "Hạn", "Tiến độ", "Tình trạng"];
const muc = (tieu_de, ghi_chu, ds) => ({ tieu_de, ghi_chu, cot: COT, hang: ds.map(dong), so: ds.length });
const theoHan = (a, b) => (a.han ?? "9999").localeCompare(b.han ?? "9999") || a.id - b.id;

/** ds: nhiệm vụ đã qua `danhSach` (có nhan, nhan_chu, dang_mo…). Trả mô hình tài liệu dùng chung cho mọi định dạng xuất. */
export function lapBaoCaoKy(loai, ds, hom, tenDonVi = "") {
  if (!["tuan", "thang"].includes(loai)) throw Object.assign(new Error("Loại báo cáo phải là tuần hoặc tháng."), { status: 400 });
  const mo = ds.filter((r) => r.dang_mo);
  if (loai === "tuan") {
    const k = mocTuan(hom);
    const xong = ds.filter((r) => trongKhoang(r.ngay_hoan_thanh, k.tu, k.den)).sort(theoHan);
    const gap = mo.filter((r) => CAN_GAP.includes(r.nhan)).sort(theoHan);
    const dangLam = mo.filter((r) => !CAN_GAP.includes(r.nhan) && giaoKhoang(r, k.tu, k.den)).sort(theoHan);
    const keHoach = mo.filter((r) => giaoKhoang(r, k.kh_tu, k.kh_den) && !(r.han && r.han < k.kh_tu)).sort(theoHan);
    return { loai, tieu_de: `BÁO CÁO CÔNG VIỆC TUẦN`, don_vi: tenDonVi, phu_de: `Kỳ báo cáo: ${dinhDangVN(k.tu)} – ${dinhDangVN(k.den)} · Kế hoạch tuần tới: ${dinhDangVN(k.kh_tu)} – ${dinhDangVN(k.kh_den)}`,
      ngay_lap: hom, ky: k, ten_tep: `cong-viec-tuan-${k.den}`,
      tom_tat: [["Hoàn thành trong kỳ", xong.length], ["Đang thực hiện", dangLam.length], ["Cần xử lý gấp", gap.length], ["Kế hoạch tuần tới", keHoach.length]],
      muc: [muc("I. Việc cần xử lý gấp (tồn đọng, quá hạn, sắp đến hạn, chờ xác nhận)", "Đề nghị lãnh đạo chỉ đạo ngay trong tuần.", gap),
        muc("II. Công việc đã hoàn thành trong kỳ", `Từ ${dinhDangVN(k.tu)} đến ${dinhDangVN(k.den)}.`, xong),
        muc("III. Công việc đang thực hiện", "Chưa đến mức cần xử lý gấp.", dangLam),
        muc("IV. Kế hoạch công tác tuần tới", `Từ ${dinhDangVN(k.kh_tu)} đến ${dinhDangVN(k.kh_den)} (thứ 5 → thứ 4).`, keHoach)] };
  }
  const k = mocThang(hom);
  const ra = ds.filter((r) => giaoKhoang(r, k.tu, k.den) || trongKhoang(r.ngay_hoan_thanh, k.tu, k.den)).sort(theoHan);
  const xong = ds.filter((r) => trongKhoang(r.ngay_hoan_thanh, k.tu, k.den)).sort(theoHan);
  const tonCuoi = mo.filter((r) => CAN_GAP.includes(r.nhan) || (r.han && r.han >= k.moc && r.han <= k.cuoi)).sort(theoHan);
  const keHoach = mo.filter((r) => giaoKhoang(r, k.kh_tu, k.kh_den) && !(r.han && r.han < k.kh_tu)).sort(theoHan);
  return { loai, tieu_de: `BÁO CÁO CÔNG VIỆC THÁNG ${k.thang.slice(5)}/${k.thang.slice(0, 4)}`, don_vi: tenDonVi,
    phu_de: `Rà soát: ${dinhDangVN(k.tu)} – ${dinhDangVN(k.den)} · Kế hoạch tháng ${k.thang_sau.slice(5)}/${k.thang_sau.slice(0, 4)}: ${dinhDangVN(k.kh_tu)} – ${dinhDangVN(k.kh_den)}`,
    ngay_lap: hom, ky: k, ten_tep: `cong-viec-thang-${k.thang}`,
    tom_tat: [["Việc liên quan 1→" + k.moc.slice(8), ra.length], ["Hoàn thành", xong.length], [`Tồn/đến hạn ${k.moc.slice(8)}→cuối tháng`, tonCuoi.length], ["Kế hoạch tháng sau", keHoach.length]],
    muc: [muc(`I. Công việc đã rà soát từ ngày 01 đến ngày ${k.moc.slice(8)}`, "Gồm việc đã hoàn thành và đang thực hiện trong khoảng này.", ra),
      muc(`II. Việc tồn đọng / đến hạn từ ngày ${k.moc.slice(8)} đến cuối tháng — cần xử lý gấp`, `Đến ${dinhDangVN(k.cuoi)}.`, tonCuoi),
      muc(`III. Kế hoạch công tác tháng ${k.thang_sau.slice(5)}/${k.thang_sau.slice(0, 4)}`, `Từ ${dinhDangVN(k.kh_tu)} đến ${dinhDangVN(k.kh_den)}.`, keHoach)] };
}

// Bảng tổng quan: 4 ô số + số việc theo tuần (8 tuần tới, tính theo hạn) + việc gấp.
export function tongQuan(ds, hom, soTuan = 8) {
  const mo = ds.filter((r) => r.dang_mo);
  const dem = (f) => mo.filter(f).length;
  const tuan = [];
  const dau = congNgay(hom, -((thuCua(hom) + 6) % 7)); // thứ 2 của tuần này
  for (let i = 0; i < soTuan; i++) { const t = congNgay(dau, i * 7), d = congNgay(t, 6);
    tuan.push({ tu: t, den: d, nhan: `${dinhDangVN(t).slice(0, 5)}`, so: mo.filter((r) => r.han && r.han >= t && r.han <= d).length, qua_han: i === 0 ? dem((r) => r.han && r.han < t) : 0 }); }
  return { dang_lam: dem((r) => ["dang-thuc-hien", "chua-thuc-hien", "thuong-xuyen"].includes(r.nhan)), sap_han: dem((r) => r.nhan === "sap-han"),
    qua_han: dem((r) => ["qua-han", "ton-dong"].includes(r.nhan)), cho_xac_nhan: dem((r) => r.nhan === "cho-xac-nhan"), tong_mo: mo.length, theo_tuan: tuan,
    viec_gap: mo.filter((r) => CAN_GAP.includes(r.nhan)).sort(theoHan).slice(0, 10).map((r) => ({ id: r.id, tieu_de: r.tieu_de, chu_tri_ten: r.chu_tri_ten, han_vn: r.han_vn, nhan: r.nhan, nhan_chu: r.nhan_chu, so_ngay_tre: r.so_ngay_tre })), hom };
}
