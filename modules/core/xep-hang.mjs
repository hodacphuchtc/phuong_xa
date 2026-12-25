// Xếp hạng tìm kiếm (BM25 gọn cho tiếng Việt): khớp TRỌN âm tiết, âm tiết hiếm nặng hơn, văn bản dài không được lợi,
// cộng điểm khi hai từ khóa liền nhau đúng thành cụm và khi trúng tiêu đề. Thay cách đếm chuỗi con từng khiến văn bản dài trúng mọi câu hỏi.
const K1 = 1.2, B = 0.75;
const tach = (s) => String(s ?? "").normalize("NFC").toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(Boolean);

/** `ds`: [{ _chu, tieu_de }] = TOÀN BỘ tài liệu được phép xem (để tính độ hiếm). Trả các mục trúng ≥ nửa số từ khóa, điểm cao trước. */
export function xepHang(ds, kws) {
  if (!kws.length || !ds.length) return [];
  const tu = kws.map((w) => tach(w).join(" ")).filter(Boolean);
  const muc = ds.map((x) => {
    const chu = tach(`${x.tieu_de ?? ""} ${x._chu}`), chuoi = ` ${chu.join(" ")} `;
    const tf = tu.map((w) => (w.includes(" ") ? chuoi.split(` ${w} `).length - 1 : 0));
    const viTri = new Map(tu.map((w, i) => [w, i]));
    for (const c of chu) { const i = viTri.get(c); if (i !== undefined) tf[i]++; }
    return { x, tf, dai: chu.length, chuoi, tieuDe: ` ${tach(x.tieu_de).join(" ")} ` };
  });
  const tb = muc.reduce((s, m) => s + m.dai, 0) / muc.length || 1;
  const idf = tu.map((_, i) => { const df = muc.filter((m) => m.tf[i]).length; return Math.log(1 + (muc.length - df + 0.5) / (df + 0.5)); });
  const can = Math.max(1, Math.ceil(tu.length / 2));
  return muc.filter((m) => m.tf.filter(Boolean).length >= can).map((m) => {
    let diem = m.tf.reduce((s, f, i) => s + (f ? (idf[i] * f * (K1 + 1)) / (f + K1 * (1 - B + (B * m.dai) / tb)) : 0), 0);
    for (let i = 0; i + 1 < tu.length; i++) if (m.chuoi.includes(` ${tu[i]} ${tu[i + 1]} `)) diem += (idf[i] + idf[i + 1]) / 2;
    tu.forEach((w, i) => { if (m.tieuDe.includes(` ${w} `)) diem += idf[i]; });
    return { ...m.x, diem };
  }).sort((a, b) => b.diem - a.diem);
}
