import { soNgay } from "../core/gio.mjs";

const hasDau = (t, k) => t.includes(k.normalize("NFC").toLowerCase());
// Điểm "nóng" 0..1 — CODE tính từ 5 thành phần, trọng số/từ khóa ở config/chinh-sach.json. Hàm thuần.
export function diemNong(tin, { hom, cfg, tinCay = 1, tuKhoaRieng = [] }) {
  const tieuDe = `${tin.tieu_de}`.normalize("NFC").toLowerCase();
  const van = `${tin.tieu_de} ${tin.tom_tat}`.normalize("NFC").toLowerCase();
  const tuoi = tin.ngay_ban_hanh ? Math.max(0, soNgay(hom, tin.ngay_ban_hanh)) : cfg.tuoiToiDaNgay;
  const dTuoi = Math.max(0, 1 - tuoi / cfg.tuoiToiDaNgay);
  const dCap = Math.max(0, ...Object.entries(cfg.capVanBan).map(([k, v]) => (hasDau(tieuDe, k) ? v : 0)));
  const dChuDe = Math.min(1, cfg.chuDeUuTien.filter((k) => hasDau(van, k)).length / 2);
  const dDiaPhuong = Math.min(1, [...cfg.tuKhoaDiaPhuong, ...tuKhoaRieng].filter((k) => hasDau(van, k)).length / 2);
  const w = cfg.trongSo;
  const duThao = (cfg.dauHieuDuThao ?? []).some((k) => van.includes(k)) ? (cfg.heSoDuThao ?? 1) : 1; // dự thảo chưa có hiệu lực: giảm điểm
  const diem = duThao * (w.tuoi * dTuoi + w.capVanBan * dCap + w.chuDe * dChuDe + w.diaPhuong * dDiaPhuong + w.tinCay * Math.min(1, tinCay));
  return { diem: Math.round(diem * 1000) / 1000, tuoi, thanh_phan: { tuoi: dTuoi, cap_van_ban: dCap, chu_de: dChuDe, dia_phuong: dDiaPhuong, tin_cay: tinCay } };
}

// Chọn N tin nóng nhất của một khối; bỏ tin quá tuổi trừ tin ghim; hòa điểm → mới hơn trước.
export function chonTop(tins, { hom, cfg, tinCayCua = () => 1, tuKhoaRieng = [], soTin }) {
  const toiDa = soTin ?? (typeof cfg.soTinMoiKhoi === "number" ? cfg.soTinMoiKhoi : 5);
  return tins
    .map((t) => ({ ...t, ...diemNong(t, { hom, cfg, tinCay: tinCayCua(t), tuKhoaRieng }) }))
    .filter((t) => t.ghim || t.tuoi <= cfg.tuoiToiDaNgay)
    .sort((a, b) => (b.ghim - a.ghim) || b.diem - a.diem || String(b.ngay_ban_hanh).localeCompare(String(a.ngay_ban_hanh)) || b.id - a.id)
    .slice(0, toiDa);
}
