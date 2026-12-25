// Chuẩn hóa mô hình báo cáo (cùng mô hình với bộ ghi cũ) thành “tài liệu trình chiếu” cho 5 bộ ghi theo mẫu của đơn vị.
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
const CAU_HINH = fileURLToPath(new URL("../../../../config/mau-van-ban.json", import.meta.url));

export function mauDonVi(goc, ma) {
  const c = JSON.parse(readFileSync(CAU_HINH, "utf8"));
  const d = { ...c.macDinh, ...(c[ma] ?? {}) }, p = d.logo && join(goc, d.logo);
  return { ...d, logo: p && existsSync(p) ? readFileSync(p) : null };
}

export const tenGon = (s) => String(s ?? "").replace(/(\.signed)+/gi, "").replace(/\.(pdf|docx?|xlsx?|md|txt)$/i, "").replace(/_+/g, " ").trim();
const ngayDai = (iso) => { const [n, t, d] = String(iso).split("-"); return `ngày ${d} tháng ${t} năm ${n}`; };

export function chuanHoa(m, phong) {
  const phan = [];
  let nguon = [], coThe = false;
  if (m.bo_loc?.length) phan.push({ kieu: "bang", tieu_de: "Bộ lọc đã áp dụng", cot: ["Bộ lọc", "Giá trị"], hang: m.bo_loc.map(([k, v]) => [String(k), String(v)]), rong: [0.25, 0.75] });
  for (const s of m.muc ?? []) {
    const cot = s.cot.join("|");
    if (cot === "STT|Nội dung|Nguồn") { coThe = true; phan.push({ kieu: "the", tieu_de: s.tieu_de.replace(/^[IVX]+\.\s*/, ""), the: s.hang.map((r, i) => ({ so: i + 1, noi: r[1], nguon: (String(r[2]).match(/\d+/g) ?? []).map(Number) })) }); }
    else if (cot === "Số|Tài liệu|Thuộc kho|Ngày") nguon = s.hang.map((r) => ({ so: Number(String(r[0]).replace(/\D/g, "")), ten: tenGon(r[1]), kho: r[2], ngay: r[3] }));
    else phan.push({ kieu: "bang", tieu_de: s.tieu_de.replace(/^[IVX]+\.\s*/, ""), ghi_chu: s.ghi_chu, cot: s.cot, hang: s.hang.map((r) => r.map(String)), rong: s.rong });
  }
  const dan = new Set(phan.flatMap((p) => (p.the ?? []).flatMap((t) => t.nguon))); // chỉ liệt kê nguồn thật sự được dẫn
  if (dan.size) nguon = nguon.filter((x) => dan.has(x.so));
  const rieng = !!m.rieng || /CHỈ CHỦ TỊCH/i.test(m.phu_de ?? "");
  return { phong, tieu_de: m.tieu_de, phu_de: String(m.phu_de ?? "").replace(/\s*·\s*CÓ NỘI DUNG CHỈ CHỦ TỊCH XEM/i, ""), don_vi: m.don_vi,
    ngay: ngayDai(m.ngay_lap), ngay_vn: m.ngay_lap.split("-").reverse().join("/"), mau: !!m.mau, rieng, chan: m.chan ?? "Số liệu do hệ thống tính từ sổ nhiệm vụ",
    ngang: phan.some((p) => (p.cot?.length ?? 0) >= 6), so: coThe ? [] : (m.tom_tat ?? []).map(([t, s]) => ({ nhan: t, so: String(s) })), bieu_do: m.bieu_do?.cot?.length ? m.bieu_do : null, phan, nguon,
    nhan: [rieng ? "CHỈ CHỦ TỊCH XEM" : "", m.mau ? "DỮ LIỆU MẪU" : ""].filter(Boolean) };
}

/** Số dòng ước tính của một ô rộng `rong` px với cỡ chữ `co` px. */
export const soDong = (t, rong, co) => Math.max(1, Math.ceil(String(t).length / Math.max(3, Math.floor((rong - 30) / (co * 0.52)))));
/** Chia biểu đồ nhiều mốc thành các đoạn ≤ 12 mốc, giữ cùng thang đo. */
export const chiaBieuDo = (b) => (b ? Array.from({ length: Math.ceil(b.cot.length / 12) }, (_, i, ) => b.cot.slice(i * 12, i * 12 + 12)) : []);

/** Chia mảng thành các trang theo “sức chứa” (số ký tự + số mục), không cắt giữa một mục. */
export function chia(ds, doDai, sucChua, toiDa) {
  const kq = [[]]; let t = 0;
  for (const x of ds) { const l = doDai(x), cur = kq[kq.length - 1]; if (cur.length && (cur.length >= toiDa || t + l > sucChua)) { kq.push([x]); t = l; } else { cur.push(x); t += l; } }
  return kq;
}
