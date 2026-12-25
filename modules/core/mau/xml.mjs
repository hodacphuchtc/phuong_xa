// Đọc/ghi XML tối giản, giữ NGUYÊN VĂN mọi thứ không đụng tới (dùng để điền vào tệp mẫu Office của người dùng).
export const thoat = (s) => String(s).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
export const giai = (s) => String(s).replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&apos;/g, "'")
  .replace(/&#(x?)([0-9a-fA-F]+);/g, (_, x, n) => String.fromCodePoint(parseInt(n, x ? 16 : 10))).replace(/&amp;/g, "&");

export const nut = (ten, thuoc = "", con = []) => ({ ten, thuoc, con });
export const chuNut = (s) => ({ chu: thoat(s) });

export function doc(xml) {
  const goc = nut("", "", []), chong = [goc];
  const re = /<!--[\s\S]*?-->|<!\[CDATA\[[\s\S]*?\]\]>|<\?[\s\S]*?\?>|<\/([^\s>]+)\s*>|<([^\s/>!?]+)((?:\s+[^\s=/>]+\s*=\s*(?:"[^"]*"|'[^']*'))*)\s*(\/?)>|[^<]+|</g;
  for (const m of xml.matchAll(re)) {
    const cha = chong[chong.length - 1];
    if (m[1]) { if (chong.length > 1) chong.pop(); }
    else if (m[2]) { const n = nut(m[2], m[3], []); cha.con.push(n); if (!m[4]) chong.push(n); }
    else cha.con.push({ chu: m[0] });
  }
  return goc;
}
export function ghi(n) {
  if (n.chu !== undefined) return n.chu;
  const con = n.con.map(ghi).join("");
  if (!n.ten) return con;
  return con ? `<${n.ten}${n.thuoc}>${con}</${n.ten}>` : `<${n.ten}${n.thuoc}/>`;
}
export const conTen = (n, ten) => (n.con ?? []).filter((c) => c.ten === ten);
export const conDau = (n, ten) => (n?.con ?? []).find((c) => c.ten === ten);
/** Mọi hậu duệ mang tên `ten` (không đi tiếp vào bên trong nút đã khớp). */
export function tim(n, ten, kq = []) {
  for (const c of n.con ?? []) { if (c.ten === ten) kq.push(c); else tim(c, ten, kq); }
  return kq;
}
export const layThuoc = (n, k) => { const m = new RegExp(`(?:^|\\s)${k}\\s*=\\s*"([^"]*)"`).exec(n.thuoc ?? ""); return m ? giai(m[1]) : undefined; };
export function datThuoc(n, k, v) {
  n.thuoc = n.thuoc.replace(new RegExp(`\\s+${k}\\s*=\\s*"[^"]*"`), "") + (v === null ? "" : ` ${k}="${thoat(v)}"`);
}
export const chep = (n) => (n.chu !== undefined ? { chu: n.chu } : nut(n.ten, n.thuoc, n.con.map(chep)));
export const chuTrong = (n) => (n.chu !== undefined ? giai(n.chu) : n.con.map(chuTrong).join(""));
