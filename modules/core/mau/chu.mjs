// Mẫu Word / PowerPoint: coi mỗi tệp là các BẢNG (hàng → ô) và các ĐOẠN chữ rời; thay chữ tại chỗ, giữ định dạng của mẫu.
import { doc, ghi, nut, chuNut, tim, conTen, conDau, chep, chuTrong, layThuoc, datThuoc } from "./xml.mjs";

const chuDoan = (p, t) => { let s = ""; const di = (n) => { if (n.ten === `${t}:t`) s += chuTrong(n); else if (n.ten === `${t}:tab`) s += " "; else if (n.ten !== `${t}:pPr`) (n.con ?? []).forEach(di); }; di(p); return s; };

function datDoan(p, t, moi, kieu) {
  const chus = tim(p, `${t}:t`);
  if (chus.length) {
    if (kieu) { const r = tim(p, `${t}:r`).find((x) => tim(x, `${t}:t`).includes(chus[0])); if (r) r.con = [chep(kieu), ...r.con.filter((c) => c.ten !== `${t}:rPr`)]; }
    chus.forEach((x, i) => { x.con = i === 0 && moi ? [chuNut(moi)] : []; }); if (t === "w") datThuoc(chus[0], "xml:space", "preserve"); return; }
  if (!moi) return;
  const x = nut(`${t}:t`, t === "w" ? ' xml:space="preserve"' : "", [chuNut(moi)]);
  if (t === "w") { const rPr = kieu ?? conDau(conDau(p, "w:pPr") ?? p, "w:rPr"); p.con.push(nut("w:r", "", [...(rPr ? [chep(rPr)] : []), x])); return; }
  const cuoi = conDau(p, "a:endParaRPr"), rPr = kieu ? chep(kieu) : cuoi ? nut("a:rPr", cuoi.thuoc, cuoi.con.map(chep)) : null;
  p.con.splice(cuoi ? p.con.indexOf(cuoi) : p.con.length, 0, nut("a:r", "", [...(rPr ? [rPr] : []), x]));
}

// Đặt chữ (nhiều dòng → nhân đoạn) vào một danh sách đoạn nằm cùng cha.
function datNhieuDong(cha, ds, t, moi, kieu) {
  const dong = String(moi).split("\n"), dau = ds[0];
  ds.slice(1).forEach((p) => datDoan(p, t, ""));
  const mauDoan = chep(dau);
  datDoan(dau, t, dong[0], kieu);
  let sau = cha.con.indexOf(dau);
  for (const d of dong.slice(1)) { const p = chep(mauDoan); datDoan(p, t, d, kieu); cha.con.splice(++sau, 0, p); }
}

const chaCua = (goc, con) => { if ((goc.con ?? []).includes(con)) return goc; for (const c of goc.con ?? []) { const k = chaCua(c, con); if (k) return k; } return null; };

function bocO(tc, t) {
  const than = () => (t === "w" ? tc : conDau(tc, "a:txBody"));
  return {
    khoa: () => tc,
    chu: () => tim(than() ?? tc, `${t}:p`).map((p) => chuDoan(p, t)).join("\n").trim(),
    /** Kiểu chữ của đoạn chữ đầu tiên trong ô (null nếu ô trống). */
    kieu(boDam = false) {
      const r = tim(than() ?? tc, `${t}:r`)[0], k = (r && conDau(r, `${t}:rPr`)) ?? null;
      const co = t === "w" && k ? +(layThuoc(conDau(k, "w:sz") ?? {}, "w:val") ?? 99) : 99;
      if (co < 12) return null; // cỡ chữ dưới 6 pt là rác của ô trống, không chép sang
      if (!k || !boDam) return k;
      const x = chep(k); // mượn kiểu của ô tiêu đề thì bỏ đậm
      if (t === "w") x.con = x.con.filter((c) => c.ten !== "w:b" && c.ten !== "w:bCs"); else datThuoc(x, "b", "0");
      return x;
    },
    dat(v, kieu) { const b = than(); if (!b) return false; const ds = tim(b, `${t}:p`); if (!ds.length) return false; datNhieuDong(chaCua(b, ds[0]), ds, t, v ?? "", kieu); return true; },
  };
}

function bocBang(tbl, t, id, them = {}) {
  const hangNut = () => conTen(tbl, `${t}:tr`);
  const oCua = (tr) => {
    const kq = [];
    for (const tc of conTen(tr, `${t}:tc`)) {
      if (t === "a" && (layThuoc(tc, "hMerge") || layThuoc(tc, "vMerge"))) { kq.push(null); continue; }
      const o = bocO(tc, t), span = t === "w" ? +(layThuoc(conDau(conDau(tc, "w:tcPr") ?? tc, "w:gridSpan") ?? {}, "w:val") ?? 1) : 1;
      const gop = t === "w" && (() => { const v = conDau(conDau(tc, "w:tcPr") ?? tc, "w:vMerge"); return v && layThuoc(v, "w:val") !== "restart"; })();
      kq.push(gop ? null : o);
      for (let i = 1; i < span; i++) kq.push(null);
    }
    return kq;
  };
  return {
    id, ...them,
    soHang: () => hangNut().length,
    hang: (i) => (hangNut()[i] ? oCua(hangNut()[i]) : []),
    /** Thêm n hàng sau hàng i (chép định dạng hàng i). */
    themHang(i, n, mauHang = i) {
      const tr = hangNut()[mauHang]; let sau = tbl.con.indexOf(hangNut()[i]);
      for (let k = 0; k < n; k++) {
        const moi = chep(tr);
        const trPr = conDau(moi, "w:trPr"); if (trPr) trPr.con = trPr.con.filter((c) => c.ten !== "w:tblHeader");
        tbl.con.splice(++sau, 0, moi);
      }
      return n;
    },
    /** PowerPoint: ước chiều cao (EMU) của một hàng khi chứa các chữ `chus` theo độ rộng cột và cỡ chữ của mẫu. */
    caoHang(i, chus) {
      const rong = tim(tbl, "a:gridCol").map((g) => +layThuoc(g, "w")), tr = hangNut()[i];
      const sz = +(tim(tr ?? tbl, "a:rPr").map((r) => layThuoc(r, "sz")).find(Boolean) ?? tim(tbl, "a:rPr").map((r) => layThuoc(r, "sz")).find(Boolean) ?? 1800) / 100;
      const dong = Math.max(1, ...chus.map((s, c) => Math.ceil(String(s).length / Math.max(1, Math.floor((rong[c] - 182880) / (sz * 0.52 * 12700))))));
      return Math.max(+(layThuoc(tr ?? {}, "h") ?? 0), Math.round(dong * sz * 1.2 * 12700) + 91440);
    },
    xoaHang(i) { tbl.con.splice(tbl.con.indexOf(hangNut()[i]), 1); },
  };
}

const boDoan = (p, t, id, goiY = "") => ({ id, goiY, khoa: () => p, chu: () => chuDoan(p, t).trim(), dat(goc, v) { datNhieuDong(chaCua(goc, p), [p], t, v); } });

export function mauDocx(tep) {
  const ten = ["word/document.xml", ...[...tep.keys()].filter((k) => /^word\/(header|footer)\d+\.xml$/.test(k)).sort()];
  const phan = ten.filter((k) => tep.has(k)).map((k) => ({ k, goc: doc(tep.get(k).toString("utf8")) }));
  if (!phan.length) throw new Error("mau-hong");
  const bang = [], doan = [];
  for (const { goc } of phan) {
    for (const tbl of tim(goc, "w:tbl")) bang.push(bocBang(tbl, "w", `B${bang.length + 1}`));
    const di = (n) => { if (n.ten === "w:tbl") return; if (n.ten === "w:p") { const d = boDoan(n, "w", `D${doan.length + 1}`); const dat = d.dat; d.dat = (v) => dat(goc, v); doan.push(d); return; } (n.con ?? []).forEach(di); };
    di(goc);
  }
  return { duoi: "docx", bang, doan, xuat() { for (const p of phan) tep.set(p.k, Buffer.from(ghi(p.goc))); return tep; } };
}

export function mauPptx(tep) {
  const PRS = "ppt/presentation.xml", RELS = "ppt/_rels/presentation.xml.rels", CT = "[Content_Types].xml";
  if (!tep.has(PRS)) throw new Error("mau-hong");
  const prs = doc(tep.get(PRS).toString("utf8")), rels = doc(tep.get(RELS).toString("utf8")), ct = doc(tep.get(CT).toString("utf8"));
  const dich = new Map(tim(rels, "Relationship").map((r) => [layThuoc(r, "Id"), layThuoc(r, "Target").replace(/^\/ppt\/|^\.\//, "")]));
  const trang = tim(prs, "p:sldId").map((s) => ({ sld: s, k: `ppt/${dich.get(layThuoc(s, "r:id"))}` })).filter((x) => tep.has(x.k));
  trang.forEach((x) => { x.goc = doc(tep.get(x.k).toString("utf8")); });
  const caoTrang = +layThuoc(tim(prs, "p:sldSz")[0] ?? {}, "cy") || 6858000;
  const bang = [], doan = [];
  function boc(x, so) {
    const bs = [], ds = [];
    tim(x.goc, "a:tbl").forEach((tbl, i) => {
      const khung = tim(x.goc, "p:graphicFrame").find((g) => tim(g, "a:tbl")[0] === tbl), y = +(layThuoc(tim(khung ?? {}, "a:off")[0] ?? {}, "y") ?? 0);
      bs.push(bocBang(tbl, "a", `T${so}.B${i + 1}`, { trang: x, choCao: caoTrang - y - 228600 }));
    });
    let j = 0;
    for (const sp of tim(x.goc, "p:sp")) {
      const ph = tim(sp, "p:ph")[0], goiY = ph ? (layThuoc(ph, "type") ?? "body") : "chữ";
      if (["sldNum", "dt", "ftr"].includes(goiY)) continue;
      for (const p of tim(sp, "a:p")) { const d = boDoan(p, "a", `T${so}.D${++j}`, goiY); const dat = d.dat; d.dat = (v) => dat(x.goc, v); ds.push(d); }
    }
    return { bs, ds };
  }
  trang.forEach((x, i) => { const { bs, ds } = boc(x, i + 1); bang.push(...bs); doan.push(...ds); });
  let dem = 0;
  return {
    duoi: "pptx", bang, doan,
    /** Nhân bản trang chứa `b` (ngay sau nó) và trả bảng tương ứng trên trang mới — dùng khi danh sách dài hơn một trang. */
    nhanTrang(b) {
      const cu = b.trang, i = bang.filter((x) => x.trang === cu).indexOf(b);
      let n = 1; while (tep.has(`ppt/slides/slide${n}.xml`)) n++;
      const k = `ppt/slides/slide${n}.xml`, rCu = cu.k.replace("slides/", "slides/_rels/") + ".rels";
      const goc = chep(cu.goc);
      tep.set(k, Buffer.from(ghi(goc)));
      if (tep.has(rCu)) { const r = doc(tep.get(rCu).toString("utf8")), R = tim(r, "Relationships")[0]; R.con = R.con.filter((c) => !/notesSlide|comments/.test(c.thuoc ?? "")); tep.set(`ppt/slides/_rels/slide${n}.xml.rels`, Buffer.from(ghi(r))); }
      tim(ct, "Types")[0].con.push(nut("Override", ` PartName="/${k}" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slide+xml"`));
      const rid = `rIdM${++dem}${n}`;
      tim(rels, "Relationships")[0].con.push(nut("Relationship", ` Id="${rid}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slide" Target="slides/slide${n}.xml"`));
      const ds = tim(prs, "p:sldIdLst")[0], id = Math.max(255, ...tim(prs, "p:sldId").map((s) => +layThuoc(s, "id"))) + 1;
      const sld = nut("p:sldId", ` id="${id}" r:id="${rid}"`);
      ds.con.splice(ds.con.indexOf(cu.sld) + 1, 0, sld);
      const x = { sld, k, goc }; trang.push(x);
      const { bs } = boc(x, trang.length); bang.push(...bs);
      return bs[i];
    },
    xuat() { for (const x of trang) tep.set(x.k, Buffer.from(ghi(x.goc))); tep.set(PRS, Buffer.from(ghi(prs))); tep.set(RELS, Buffer.from(ghi(rels))); tep.set(CT, Buffer.from(ghi(ct))); return tep; },
  };
}
