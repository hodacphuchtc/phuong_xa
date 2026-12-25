import { existsSync, lstatSync, readdirSync, readFileSync, realpathSync } from "node:fs";
import { join, sep } from "node:path";
import { xepHang } from "./xep-hang.mjs";

// Đọc vault Obsidian bị KHÓA vào đúng một gốc (ADR-002 mục 5): realpath + startsWith, cấm symlink.
export function goc(root) {
  const r = realpathSync(root);
  return { r, vaoDuoc: (p) => { try { const rp = realpathSync(p); return rp === r || rp.startsWith(r + sep); } catch { return false; } } };
}

export function* duyetMd(root, { boQua = [] } = {}) {
  const g = goc(root);
  function* di(dir) {
    for (const e of readdirSync(dir, { withFileTypes: true })) {
      if (e.name.startsWith(".")) continue;
      const p = join(dir, e.name);
      const st = lstatSync(p);
      if (st.isSymbolicLink()) continue; // cấm symlink
      if (st.isDirectory()) { if (!boQua.includes(e.name)) yield* di(p); }
      else if (e.name.endsWith(".md") && g.vaoDuoc(p)) yield p;
    }
  }
  yield* di(g.r);
}

function frontmatter(txt) {
  const m = txt.match(/^---\n([\s\S]*?)\n---\n?/);
  const fm = {};
  if (m) for (const l of m[1].split("\n")) { const k = l.match(/^([\w_]+):\s*(.*)$/); if (k) fm[k[1]] = k[2].trim(); }
  return { fm, body: m ? txt.slice(m[0].length) : txt };
}

// Chọn các câu/dòng khớp từ khóa nhất của một nội dung (giữ thứ tự xuất hiện). Bỏ tiêu đề, mục "Liên kết", bảng kẻ.
// PDF/bản in ngắt dòng giữa câu: nối lại khi dòng trên chưa hết câu và dòng dưới là phần viết tiếp.
export function noiDong(text) {
  const ra = [];
  let daiTruoc = 0;
  for (const d of String(text).split("\n")) {
    const s = d.trim(), truoc = ra.at(-1) ?? "";
    const tiep = s && truoc && !/[.;:!?]$/.test(truoc) && !/^([-*+•#>|]|\d+[.)]\s|[a-zđ][.)]\s)/.test(s) && !/^#/.test(truoc) && (/^\p{Ll}/u.test(s) || (daiTruoc >= 60 && /[\p{Ll},]$/u.test(truoc)));
    if (tiep) ra[ra.length - 1] = truoc + " " + s; else ra.push(s);
    daiTruoc = s.length;
  }
  return ra.join("\n");
}

export function doanKhop(noiDung, kws, toiDa = 3, daiToiDa = 360) {
  const cau = noiDong(String(noiDung ?? "").normalize("NFC").split(/\n## Liên kết/)[0]).split(/\n+|(?<=[.!?;])\s+(?=[\p{Lu}\d-])/u)
    .map((c) => c.replace(/\[\[[^\]]*\]\]/g, "").replace(/^\s*(>|[-*•]|#+.*$)\s*/, "").replace(/\*\*|_\(|\)_/g, "").replace(/\s+/g, " ").trim())
    .filter((c) => c.length >= 15);
  const diem = cau.map((c, i) => ({ c, i, d: kws.filter((w) => c.toLowerCase().includes(w)).length }));
  const thay = new Set();
  const khop = diem.filter((x) => x.d > 0).sort((a, b) => b.d - a.d || a.i - b.i);
  const chon = (kws.length ? khop : diem).filter((x) => !thay.has(x.c) && thay.add(x.c)).slice(0, toiDa).sort((a, b) => a.i - b.i);
  return chon.map((x) => ({ noi: x.c.length <= daiToiDa ? x.c : x.c.slice(0, daiToiDa).replace(/\s+\S*$/, "") + "…", diem: x.d }));
}

// Đọc mọi ghi chú được phép xem trong một vault. Có lọc độ mật theo quyền người hỏi.
// Frontmatter: `chi_cho: chu_tich, quan_tri` = chỉ các vai trò liệt kê mới thấy (vaiTro = vai THẬT của người hỏi) và KHÔNG BAO GIỜ gửi ra trợ lý AI;
// `hien_toan_van: co` = trả cả nội dung ghi chú (tối đa 2000 ký tự) thay vì đoạn trích.
export function docVault(root, { xemHanChe = false, vaiTro = null, nguon = "Vault", loai = null } = {}) {
  if (!root || !existsSync(root)) return [];
  const kq = [];
  for (const p of duyetMd(root, { boQua: ["08_MAU_BIEU", "99_LUU_TRU"] })) {
    const { fm, body } = frontmatter(readFileSync(p, "utf8"));
    if (fm.do_mat === "mat" && !xemHanChe) continue; // trong vault `mat` = mức hạn chế
    if (fm.chi_cho && !fm.chi_cho.split(",").map((x) => x.trim()).includes(vaiTro)) continue;
    if (loai && fm.loai !== loai) continue;
    if (fm.loai === "chi-muc" || fm.loai === "quy-tac" || fm.loai === "trang-chu") continue;
    kq.push({ nguon, tieu_de: fm.tieu_de?.replace(/^"|"$/g, "") || /^# (.+)$/m.exec(body)?.[1] || null, loai_ghi_chu: fm.loai ?? null, ngay: fm.ngay ?? null, do_mat: fm.do_mat ?? null,
      chi_cho: !!fm.chi_cho, tep: p.slice(goc(root).r.length + 1), _chu: body.replace(/^> .*$/m, ""), _toanVan: fm.hien_toan_van === "co" });
  }
  return kq;
}

/** Gắn đoạn trích cho một kết quả đã xếp hạng (bỏ nội dung thô). */
export function kemDoanTrich({ _chu, _toanVan, ...x }, kws, soDoan = 3) {
  const t = _chu.normalize("NFC").toLowerCase(), i = Math.max(0, t.indexOf(kws.find((w) => t.includes(w))));
  return { ...x, doan: doanKhop(_chu, kws, soDoan), trich: _toanVan ? _chu.trim().slice(0, 2000) : _chu.slice(Math.max(0, i - 40), i + 200).replace(/\s+/g, " ").trim() };
}

export const tachTuTim = (cau) => String(cau ?? "").normalize("NFC").toLowerCase().split(/\s+/).filter((w) => w.length > 1);

export function timTrongVault(root, tuKhoa, { toiDa = 5, soDoan = 3, ...quyen } = {}) {
  const kws = tachTuTim(tuKhoa);
  return xepHang(docVault(root, quyen), kws).slice(0, toiDa).map((x) => kemDoanTrich(x, kws, soDoan));
}
