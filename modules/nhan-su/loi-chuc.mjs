// Sinh nhật nhân sự + lời chúc Zalo (3 tin/người, theo luật, không gọi AI) — HÀM THUẦN, có test.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { GOC_DU_AN } from "../core/cau-hinh.mjs";
import { gonTen } from "./chuan.mjs";

export const CAU_HINH = JSON.parse(readFileSync(join(GOC_DU_AN, "config", "loi-chuc.json"), "utf8"));
const namNhuan = (y) => (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;

// Hôm nay có phải sinh nhật không (29/02 → mừng ngày 28/02 ở năm không nhuận).
export function laSinhNhat(ngaySinh, hom) {
  const md = String(ngaySinh).slice(5), h = hom.slice(5);
  return md === h || (md === "02-29" && h === "02-28" && !namNhuan(+hom.slice(0, 4)));
}
const bam = (s) => { let x = 7; for (const c of String(s)) x = (x * 31 + c.charCodeAt(0)) >>> 0; return x; };
const tenGoi = (hoTen) => gonTen(hoTen).split(" ").pop();
export const xungHo = (gt) => (gt === "Nam" ? "Anh" : gt === "Nữ" ? "Chị" : "Bạn");

/** 3 tin mặc định cho một người: [{so, ma, ten, noi_dung}] */
export function taoLoiChuc({ id, ho_ten, gioi_tinh, phong }, donVi, nam) {
  const goi = `${xungHo(gioi_tinh)} ${tenGoi(ho_ten)}`, wishes = CAU_HINH.loiChuc[gioi_tinh] ?? CAU_HINH.loiChuc.Khác;
  return CAU_HINH.kieu.map((k, i) => {
    const h = bam(`${id}|${nam}|${i}`), mau = k.mau[h % k.mau.length];
    const dong = wishes[(h >>> 3) % wishes.length].split(",").map((x) => x.trim()).filter(Boolean).map((x, j) => `${k.bieuTuong[(h + j) % k.bieuTuong.length]} ${x[0].toUpperCase()}${x.slice(1)}`).join("\n");
    const nd = mau.replaceAll("{chuc_dong}", dong).replaceAll("{goi}", goi).replaceAll("{phong}", phong || "cơ quan").replaceAll("{don_vi}", donVi).replaceAll("{loi_chuc}", wishes[(h >>> 3) % wishes.length]);
    return { so: i + 1, ma: k.ma, ten: k.ten, noi_dung: nd };
  });
}
