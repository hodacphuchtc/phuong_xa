// Mẫu Excel: mỗi trang tính là một bảng (hàng i = dòng i+1). Ô giữ nguyên kiểu dáng; ô công thức và ô gộp phụ không bị ghi đè.
import { doc, ghi, nut, chuNut, tim, conTen, conDau, chep, chuTrong, layThuoc, datThuoc } from "./xml.mjs";

export const cotSo = (c) => [...c].reduce((s, x) => s * 26 + x.charCodeAt(0) - 64, 0) - 1;
export const cotChu = (i) => { let s = ""; for (i++; i > 0; i = Math.floor((i - 1) / 26)) s = String.fromCharCode(65 + ((i - 1) % 26)) + s; return s; };
const tach = (ref) => { const m = /^([A-Z]+)(\d+)$/.exec(ref); return m && { c: cotSo(m[1]), r: +m[2] }; };

// Tham chiếu ô trong công thức (không đụng chuỗi "…", tên trang tính khác hay tên hàm).
const THAM_CHIEU = /("(?:[^"]|"")*")|((?:'[^']*'|[\p{L}_][\p{L}\p{N}_.]*)!)?(?<![\p{L}\p{N}_])(\$?)([A-Z]{1,3})(\$?)(\d+)(?::(\$?)([A-Z]{1,3})(\$?)(\d+))?(?![\p{L}\p{N}_(])/gu;
const doiCongThuc = (f, doi) => f.replace(THAM_CHIEU, (nguyen, chuoi, trang, d1, c1, d2, r1, d3, c2, d4, r2) => {
  if (chuoi || trang) return nguyen;
  const a = doi({ c: c1, r: +r1, coDinhC: !!d1, coDinhR: !!d2 }), b = c2 ? doi({ c: c2, r: +r2, coDinhC: !!d3, coDinhR: !!d4, dauR: +r1 }) : null;
  return `${d1}${a.c}${d2}${a.r}${b ? `:${d3}${b.c}${d4}${b.r}` : ""}`;
});
const chepCongThuc = (f, dr, dc) => doiCongThuc(f, (p) => ({ c: p.coDinhC ? p.c : cotChu(cotSo(p.c) + dc), r: p.coDinhR ? p.r : p.r + dr }));

function tachDungChung(goc) {
  const o = tim(goc, "c"), chu = new Map();
  for (const c of o) { const f = conDau(c, "f"); if (f && layThuoc(f, "t") === "shared" && layThuoc(f, "ref")) chu.set(layThuoc(f, "si"), { f: chuTrong(f), o: tach(layThuoc(c, "r")) }); }
  for (const c of o) {
    const f = conDau(c, "f"); if (!f || layThuoc(f, "t") !== "shared") continue;
    const g = chu.get(layThuoc(f, "si")), p = tach(layThuoc(c, "r"));
    if (!g) continue;
    f.con = [chuNut(chepCongThuc(g.f, p.r - g.o.r, p.c - g.o.c))]; f.thuoc = "";
  }
}

export function mauXlsx(tep) {
  const WB = "xl/workbook.xml";
  if (!tep.has(WB)) throw new Error("mau-hong");
  const wb = doc(tep.get(WB).toString("utf8")), rels = doc(tep.get("xl/_rels/workbook.xml.rels").toString("utf8"));
  const dich = new Map(tim(rels, "Relationship").map((r) => [layThuoc(r, "Id"), layThuoc(r, "Target")]));
  const chung = tep.has("xl/sharedStrings.xml") ? tim(doc(tep.get("xl/sharedStrings.xml").toString("utf8")), "si").map((si) => tim(si, "t").map(chuTrong).join("")) : [];
  const trang = tim(wb, "sheet").filter((s) => layThuoc(s, "state") !== "hidden").map((s) => {
    const t = dich.get(layThuoc(s, "r:id")) ?? "", k = t.startsWith("/") ? t.slice(1) : `xl/${t}`;
    return tep.has(k) ? { ten: layThuoc(s, "name"), k, goc: doc(tep.get(k).toString("utf8")) } : null;
  }).filter(Boolean);
  const coCongThuc = trang.some((x) => tim(x.goc, "f").length);
  let daChen = false, doiTen = false;
  // Công thức trang khác trỏ sang trang đang chèn thì không dời được an toàn.
  const biTroToi = (ten) => trang.some((y) => y.ten !== ten && tim(y.goc, "f").some((f) => chuTrong(f).includes(`${ten}!`) || chuTrong(f).includes(`${ten}'!`)));

  const bang = trang.map((x, so) => {
    const data = tim(x.goc, "sheetData")[0];
    if (!data) throw new Error("mau-hong");
    let chiMuc = null, gopNho = null, hangNho = null, cotNho = null;
    const xoaNho = () => { chiMuc = gopNho = hangNho = cotNho = null; };
    const lapChiMuc = () => (chiMuc ??= new Map(conTen(data, "row").map((h) => [+layThuoc(h, "r"), { h, o: new Map(conTen(h, "c").map((c) => [layThuoc(c, "r"), c])) }])));
    const hangNut = (r) => lapChiMuc().get(r)?.h;
    const oNut = (r, ref) => lapChiMuc().get(r)?.o.get(ref);
    const coNoiDung = (c) => c.con.some((y) => y.ten === "v" || y.ten === "is" || y.ten === "f");
    const gopPhu = () => {
      if (gopNho) return gopNho;
      const s = new Set();
      for (const m of tim(x.goc, "mergeCell")) {
        const [a, b] = layThuoc(m, "ref").split(":").map(tach); if (!a || !b) continue;
        for (let r = a.r; r <= b.r && r < a.r + 2000; r++) for (let c = a.c; c <= b.c && c < a.c + 200; c++) if (r !== a.r || c !== a.c) s.add(`${cotChu(c)}${r}`);
      }
      return (gopNho = s);
    };
    const soHang = () => (hangNho ??= [...lapChiMuc()].reduce((max, [r, x2]) => (r > max && [...x2.o.values()].some(coNoiDung) ? r : max), 0));
    const soCot = () => (cotNho ??= Math.min(60, tim(data, "c").reduce((max, c) => (coNoiDung(c) ? Math.max(max, (tach(layThuoc(c, "r") ?? "")?.c ?? -1) + 1) : max), 0)));
    if (soHang() > 3000 || soHang() * soCot() > 60000) throw new Error("mau-qua-lon");
    const oTai = (r, c, gop) => {
      const ref = `${cotChu(c)}${r}`;
      if (gop.has(ref)) return null;
      const lay = () => oNut(r, ref);
      return {
        ref,
        khoa: lay,
        congThuc: () => !!conDau(lay() ?? {}, "f"),
        chu() {
          const n = lay(); if (!n) return "";
          const t = layThuoc(n, "t"), v = conDau(n, "v");
          if (t === "s") return (chung[+chuTrong(v ?? nut("v"))] ?? "").trim();
          if (t === "inlineStr") return tim(n, "t").map(chuTrong).join("").trim();
          return v ? chuTrong(v).trim() : "";
        },
        dat(gt) {
          let n = lay();
          if (n && conDau(n, "f")) return false;
          const rong = gt === "" || gt === null || gt === undefined;
          if (!n && rong) return true;
          if (!n) {
            let h = hangNut(r);
            if (!h) { h = nut("row", ` r="${r}"`); const sau = data.con.findIndex((y) => y.ten === "row" && +layThuoc(y, "r") > r); data.con.splice(sau < 0 ? data.con.length : sau, 0, h); lapChiMuc().set(r, { h, o: new Map() }); }
            const tren = oNut(r - 1, `${cotChu(c)}${r - 1}`); // chép kiểu dáng ô phía trên
            n = nut("c", ` r="${ref}"${tren && layThuoc(tren, "s") ? ` s="${layThuoc(tren, "s")}"` : ""}`);
            const sau = h.con.findIndex((y) => y.ten === "c" && tach(layThuoc(y, "r")).c > c);
            h.con.splice(sau < 0 ? h.con.length : sau, 0, n);
            lapChiMuc().get(r).o.set(ref, n);
          }
          datThuoc(n, "t", null);
          if (!rong) { if (hangNho !== null && r > hangNho) hangNho = r; if (cotNho !== null && c >= cotNho) cotNho = Math.min(60, c + 1); } // không quét lại cả trang sau mỗi ô
          if (rong) n.con = [];
          else if (typeof gt === "number" && Number.isFinite(gt)) n.con = [nut("v", "", [chuNut(gt)])];
          else { datThuoc(n, "t", "inlineStr"); n.con = [nut("is", "", [nut("t", ' xml:space="preserve"', [chuNut(gt)])])]; }
          return true;
        },
      };
    };
    return {
      id: `S${so + 1}`, ten: x.ten, excel: true,
      soHang,
      hang(i) { const gop = gopPhu(), n = soCot(); return Array.from({ length: n }, (_, c) => oTai(i + 1, c, gop)); },
      /** Chèn n dòng sau dòng i (chép dòng `mauHang`); công thức được dời theo, vùng tính kết thúc ở dòng i được nới ra. */
      themHang(i, n, mauHang = i) {
        if (n <= 0 || biTroToi(x.ten)) return 0;
        const goc = i + 1, mau = hangNut(mauHang + 1);
        tachDungChung(x.goc);
        for (const f of tim(x.goc, "f")) {
          if (!f.con.length) continue;
          // “SUM(C4)” của vùng chỉ có một dòng mẫu cũng phải nới ra khi chèn thêm dòng.
          const ct = chuTrong(f).replace(new RegExp(`\\b(SUM|COUNT|COUNTA|AVERAGE|MAX|MIN)\\(([A-Z]{1,3})${goc}\\)`, "g"), `$1($2${goc}:$2${goc})`);
          f.con = [chuNut(doiCongThuc(ct, (p) => ({ c: p.c, r: p.r > goc || (p.dauR !== undefined && p.r === goc && p.dauR <= goc) ? p.r + n : p.r })))];
        }
        daChen = true;
        for (const dn of tim(wb, "definedName")) { // vùng in, vùng đặt tên của trang này
          const cu = chuTrong(dn); if (!cu.includes(x.ten)) continue;
          dn.con = [chuNut(cu.replace(/(:?)(\$?[A-Z]{1,3}\$?)(\d+)/g, (m0, hai, c0, r0) => (+r0 > goc || (hai && +r0 === goc) ? `${hai}${c0}${+r0 + n}` : m0)))];
          doiTen = true;
        }
        const doi = (ref) => { const p = tach(ref); return p && p.r > goc ? `${cotChu(p.c)}${p.r + n}` : ref; };
        for (const h of conTen(data, "row")) { const r = +layThuoc(h, "r"); if (r <= goc) continue; datThuoc(h, "r", r + n); for (const c of conTen(h, "c")) datThuoc(c, "r", `${layThuoc(c, "r").replace(/\d+$/, "")}${r + n}`); }
        for (const m of tim(x.goc, "mergeCell")) datThuoc(m, "ref", layThuoc(m, "ref").split(":").map(doi).join(":"));
        for (const d of tim(x.goc, "dimension")) datThuoc(d, "ref", layThuoc(d, "ref").split(":").map(doi).join(":"));
        let sau = mau ? data.con.indexOf(mau) : data.con.length - 1;
        for (let k = 1; k <= n; k++) {
          const moi = mau ? chep(mau) : nut("row");
          datThuoc(moi, "r", goc + k);
          for (const c of conTen(moi, "c")) {
            const f = conDau(c, "f"), ct = f ? chepCongThuc(chuTrong(f), goc + k - (mauHang + 1), 0) : null;
            datThuoc(c, "r", `${layThuoc(c, "r").replace(/\d+$/, "")}${goc + k}`); datThuoc(c, "t", null);
            c.con = ct ? [nut("f", "", [chuNut(ct)])] : [];
          }
          data.con.splice(++sau, 0, moi);
        }
        xoaNho();
        return n;
      },
    };
  });
  return {
    duoi: "xlsx", bang, doan: [], coCongThuc,
    xuat() {
      for (const x of trang) for (const c of tim(x.goc, "c")) if (conDau(c, "f")) { c.con = c.con.filter((y) => y.ten !== "v"); datThuoc(c, "t", null); }
      if (daChen && tep.has("xl/calcChain.xml")) { // chuỗi tính cũ lệch sau khi chèn dòng — Excel tự dựng lại
        tep.delete("xl/calcChain.xml");
        for (const k of ["[Content_Types].xml", "xl/_rels/workbook.xml.rels"]) tep.set(k, Buffer.from(tep.get(k).toString("utf8").replace(/<(Override|Relationship)\b[^>]*calcChain[^>]*\/>/g, "")));
      }
      for (const x of trang) tep.set(x.k, Buffer.from(ghi(x.goc)));
      if (coCongThuc) { // buộc Excel tính lại công thức khi mở
        const goc = tim(wb, "workbook")[0]; let c = tim(wb, "calcPr")[0];
        if (!c) { c = nut("calcPr"); const s = goc.con.findIndex((y) => ["sheets", "definedNames"].includes(y.ten)); const cuoi = goc.con.findLastIndex((y) => ["sheets", "definedNames"].includes(y.ten)); goc.con.splice((cuoi < 0 ? s : cuoi) + 1, 0, c); }
        datThuoc(c, "fullCalcOnLoad", "1");
      }
      if (coCongThuc || doiTen) tep.set(WB, Buffer.from(ghi(wb)));
      return tep;
    },
  };
}
