import { congNgay } from "./gio.mjs";

// Bộ trích xuất nhiệm vụ từ văn bản chỉ đạo / kết luận họp — dựa trên LUẬT (xác định, kiểm thử được, không cần mạng).
// Mẫu câu chuẩn: "Giao <phòng> chủ trì, <phòng>… phối hợp, hoàn thành trước ngày dd/mm/yyyy".
// Có thể thay bằng AI sau (đã có an-danh + cổng độ mật); kết quả luôn qua bước duyệt của con người.
const chuan = (s) => String(s ?? "").normalize("NFC").toLowerCase();
const CUE = /(chủ trì|phối hợp|giao\s|trước ngày|chậm nhất|hoàn thành|triển khai|báo cáo|thực hiện|rà soát|kiểm tra|tổ chức|chỉ đạo|đề nghị)/i;
const KHONG_PHAI_VIEC = /^(căn cứ|kính gửi|nơi nhận|trân trọng|ubnd|cộng hòa|độc lập)/i;

function parseHan(seg, ngayVb) {
  let m = seg.match(/(?:trước|chậm nhất|hoàn thành trước|đến hết|hạn)\s*(?:là\s*)?(?:ngày\s*)?(\d{1,2})\s*[\/.\-]\s*(\d{1,2})(?:\s*[\/.\-]\s*(\d{2,4}))?/i)
    || seg.match(/(?:trước|chậm nhất|đến hết)\s*ngày\s*(\d{1,2})\s*tháng\s*(\d{1,2})(?:\s*năm\s*(\d{4}))?/i);
  if (m) {
    const d = +m[1], mo = +m[2];
    let y = m[3] ? +m[3] : Number(ngayVb.slice(0, 4));
    if (y < 100) y += 2000;
    let s = `${y}-${String(mo).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
    if (!m[3] && s < ngayVb) s = `${y + 1}-${String(mo).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
    if (mo >= 1 && mo <= 12 && d >= 1 && d <= 31) return { han: s, loai: "ngay" };
  }
  m = seg.match(/trong\s+(?:thời\s+hạn\s+)?(\d{1,3})\s+ngày/i);
  if (m) return { han: congNgay(ngayVb, +m[1]), loai: "tuong-doi" };
  if (/thường xuyên|hằng ngày|hàng ngày/i.test(seg)) return { han: null, loai: "thuong-xuyen" };
  return { han: null, loai: null };
}

function timPhong(seg, phongs) {
  const t = chuan(seg);
  const thay = [];
  for (const p of phongs) {
    const ten = [p.ten, ...(p.ten_ngan || [])].map(chuan);
    let vt = -1;
    for (const n of ten) { const i = t.indexOf(n); if (i >= 0 && (vt < 0 || i < vt)) vt = i; }
    if (vt >= 0) thay.push({ id: p.id, ten: p.ten, vt });
  }
  // loại phòng nằm trọn trong phòng dài hơn đã khớp (vd "Văn phòng" trong "Văn phòng HĐND-UBND")
  return thay.sort((a, b) => a.vt - b.vt);
}

/** Văn bản PDF/Word bị ngắt dòng theo khổ giấy: nối các dòng cùng một câu (dòng trước chưa kết thúc bằng . ; : ? ! và dòng sau không phải mục đánh số/gạch đầu dòng). */
export function ghepDongNgat(text) {
  const dong = String(text ?? "").replace(/\r/g, "").split("\n"), ra = [], MUC = /^\s*(?:\d+[.)]|[a-zđ][.)]|[-–•*]|[IVX]+\.)\s/i;
  for (const l of dong) { const t = l.trim(); if (!t) { ra.push(""); continue; } const cuoi = ra.length ? ra[ra.length - 1] : ""; if (cuoi && !/[.;:?!]$/.test(cuoi.trim()) && !MUC.test(t)) ra[ra.length - 1] = `${cuoi.trim()} ${t}`; else ra.push(t); }
  return ra.join("\n");
}

export function trichXuatNhiemVu(text, { ngayVanBan, phongs = [] }) {
  const ra = [];
  const doan = ghepDongNgat(text).replace(/\r/g, "").split(/\n+|(?<=[.;])\s+(?=[A-ZÀ-Ỹ0-9\-–])/);
  for (let seg of doan) {
    seg = seg.trim().replace(/^(?:[-–•*]|\d+[.)]|[a-zđ][.)])\s*/i, "");
    if (seg.length < 12 || KHONG_PHAI_VIEC.test(seg) || !CUE.test(seg)) continue;
    const ph = timPhong(seg, phongs);
    const { han, loai } = parseHan(seg, ngayVanBan);
    if (!ph.length && !loai) continue;
    const t = chuan(seg);
    const iCT = t.indexOf("chủ trì"), iPH = t.indexOf("phối hợp");
    let chuTri = null; const phoiHop = [];
    for (const p of ph) {
      if (iPH >= 0 && p.vt > iPH) phoiHop.push(p);
      else if (!chuTri) chuTri = p;
      else if (iCT >= 0 || iPH >= 0) phoiHop.push(p);
    }
    if (!chuTri && phoiHop.length && iPH < 0) chuTri = phoiHop.shift();
    const dau = ph.length && loai ? "cao" : "trung-binh";
    ra.push({
      tieu_de: seg.replace(/\s+/g, " ").slice(0, 220),
      chu_tri_phong_id: chuTri?.id ?? null, chu_tri_ten: chuTri?.ten ?? null,
      phoi_hop_ids: phoiHop.map((p) => p.id), phoi_hop_ten: phoiHop.map((p) => p.ten),
      han, loai_han: loai, do_tin_cay: dau, doan_goc: seg,
    });
  }
  return ra;
}
