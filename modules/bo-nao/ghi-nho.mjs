import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, realpathSync, writeFileSync, appendFileSync } from "node:fs";
import { join, sep, dirname } from "node:path";
import { kiemTraNap } from "../core/cong-do-mat.mjs";
import { duongVaultCuaNut } from "../core/duong-nao.mjs";
import { homNay } from "../core/gio.mjs";
import cfgNao from "./cau-hinh.mjs";

// GHI MỘT ghi chú vào bộ não (vault Obsidian) theo quy hoạch: đúng thư mục theo LOẠI + NĂM, có liên kết Obsidian
// (chỉ mục thư mục, hub chủ đề, ghi chú liên quan, tệp đính kèm) và bản ghi chỉ mục nhanh (bn_ghi_chu).
export const SCHEMA = `
CREATE TABLE IF NOT EXISTS bn_ghi_chu (id INTEGER PRIMARY KEY AUTOINCREMENT, ma_don_vi TEXT NOT NULL, duong_dan TEXT NOT NULL, ten TEXT NOT NULL,
  tieu_de TEXT NOT NULL, loai TEXT NOT NULL, chu_de TEXT NOT NULL DEFAULT '[]', so_hieu TEXT NOT NULL DEFAULT '[]', do_mat TEXT NOT NULL,
  nguon TEXT NOT NULL, nguon_ref TEXT, hash TEXT NOT NULL, ngay_nap TEXT NOT NULL, nap_luc TEXT NOT NULL, nguoi_id INTEGER, UNIQUE (ma_don_vi, hash));
CREATE INDEX IF NOT EXISTS bn_idx_gc ON bn_ghi_chu(ma_don_vi, nap_luc);
CREATE TABLE IF NOT EXISTS bn_drive_lien_ket (ma_don_vi TEXT PRIMARY KEY, id_thu_muc TEXT NOT NULL, cap_nhat TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS bn_da_nap (hash TEXT PRIMARY KEY, ten_tep TEXT, ma_don_vi TEXT, ngay TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS bn_drive_id (file_id TEXT PRIMARY KEY, ten TEXT, hash TEXT, ngay TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS bn_dong_bo (id INTEGER PRIMARY KEY AUTOINCREMENT, bat_dau TEXT NOT NULL, ket_thuc TEXT, nguon TEXT NOT NULL, so_tep INTEGER NOT NULL DEFAULT 0,
  da_nap INTEGER NOT NULL DEFAULT 0, trung INTEGER NOT NULL DEFAULT 0, loi INTEGER NOT NULL DEFAULT 0, chi_tiet TEXT, ghi_chu TEXT);
`;
const loi = (m, status = 400) => Object.assign(new Error(m), { status });
export const DO_MAT_HOP_LE = ["thuong", "noi-bo", "han-che"];
const bo = (s) => String(s ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "d").replace(/Đ/g, "D");
export const slug = (s, toiDa = 60) => bo(s).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, toiDa).replace(/-+$/g, "") || "ghi-chu";
const yaml = (s) => JSON.stringify(String(s ?? ""));
const gon = (t, n) => { const x = t.replace(/\s+/g, " ").trim(); return x.length <= n ? x : x.slice(0, n - 1).replace(/\s+\S*$/, "") + "…"; };

export function doanLoai(tieuDe, noiDung) {
  const van = `${tieuDe} ${noiDung.slice(0, 800)}`.normalize("NFC").toLowerCase();
  let tot = cfgNao.loaiMacDinh, diem = 0;
  for (const [loai, c] of Object.entries(cfgNao.thuMucLoai)) { const d = c.tuKhoa.filter((k) => van.includes(k)).length; if (d > diem) { diem = d; tot = loai; } }
  return tot;
}
export const doanChuDe = (van) => cfgNao.chuDe.filter((k) => van.normalize("NFC").toLowerCase().includes(k)).slice(0, 4);
export function trichSoHieu(van) {
  const kq = new Set();
  for (const m of van.matchAll(/\b\d{1,4}\/(?:\d{4}\/)?[A-ZĐ]{2,}(?:[-–][A-ZĐ0-9]+)*\b/g)) kq.add(m[0]);
  return [...kq].slice(0, 5);
}

export function ghiVaoBoNao({ db, goc, maDonVi, nguoiId = null, tieuDe, noiDung = "", nguon, doMat, loai, ngayVanBan, tepGoc }) {
  const nhanMat = doMat ?? cfgNao.doMatMacDinh;
  if (!DO_MAT_HOP_LE.includes(nhanMat)) throw loi(`Độ mật không hợp lệ (${DO_MAT_HOP_LE.join(" · ")}).`);
  const cong = kiemTraNap({ do_mat: nhanMat, noi_dung: `${tieuDe}\n${noiDung}`, ten_tep: tepGoc?.ten ?? "" });
  if (!cong.ok) throw loi(cong.ly_do, 422);
  const vault = duongVaultCuaNut(db, goc, maDonVi);
  if (!vault) throw loi(`Chưa có bộ não (vault) cho đơn vị "${maDonVi}".`, 404);
  const goc_ = realpathSync(vault);
  const text = String(noiDung).replace(/\r/g, "").trim();
  const tieu = gon(tieuDe || text.split("\n").find((l) => l.trim()) || "Ghi chú", 140);
  if (!text && !tepGoc) throw loi("Không có nội dung để nạp.");
  const hash = createHash("sha256").update(`${text}|${tepGoc ? tepGoc.buf.length + createHash("sha256").update(tepGoc.buf).digest("hex") : ""}`).digest("hex").slice(0, 24);
  const trung = db.prepare("SELECT duong_dan, ten FROM bn_ghi_chu WHERE ma_don_vi = ? AND hash = ?").get(maDonVi, hash);
  if (trung) return { trung: true, duong_dan: trung.duong_dan, ten: trung.ten };

  const loaiGc = cfgNao.thuMucLoai[loai] ? loai : doanLoai(tieu, text);
  const thuMucLoai = cfgNao.thuMucLoai[loaiGc].thuMuc, nhanLoai = cfgNao.thuMucLoai[loaiGc].nhan;
  const ngay = /^\d{4}-\d{2}-\d{2}$/.test(ngayVanBan ?? "") ? ngayVanBan : homNay(), nam = ngay.slice(0, 4);
  const chuDe = doanChuDe(`${tieu} ${text}`), soHieu = trichSoHieu(`${tieu}\n${text}`);
  let ten = `${ngay}-${slug(tieu)}`, n = 1;
  while (db.prepare("SELECT 1 FROM bn_ghi_chu WHERE ma_don_vi = ? AND ten = ?").get(maDonVi, ten)) ten = `${ngay}-${slug(tieu)}-${++n}`;
  const rel = `${thuMucLoai}/${nam}/${ten}.md`;
  const ghi = (relPath, noi, noiThem = false) => {
    const p = join(goc_, relPath), cha = dirname(p);
    mkdirSync(cha, { recursive: true });
    if (!realpathSync(cha).startsWith(goc_ + sep) && realpathSync(cha) !== goc_) throw loi("Đường dẫn ra ngoài bộ não — từ chối.", 403);
    if (noiThem) appendFileSync(p, noi); else writeFileSync(p, noi);
  };

  // Tệp gốc → 09_DINH_KEM/<năm>/ (bản gốc còn nguyên kể cả khi xóa khỏi Drive)
  let lienKetTep = "";
  if (tepGoc) {
    const dinh = `${cfgNao.thuMucDinhKem}/${nam}/${ten}.${(tepGoc.ten.split(".").pop() || "bin").toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 8)}`;
    mkdirSync(dirname(join(goc_, dinh)), { recursive: true });
    writeFileSync(join(goc_, dinh), tepGoc.buf);
    lienKetTep = `- Tệp gốc: [[${dinh}]]\n`;
  }
  // Liên quan: cùng đơn vị, chung chủ đề hoặc số hiệu
  const dsLq = db.prepare("SELECT ten, tieu_de, chu_de, so_hieu FROM bn_ghi_chu WHERE ma_don_vi = ? ORDER BY id DESC LIMIT 300").all(maDonVi)
    .filter((r) => JSON.parse(r.chu_de).some((c) => chuDe.includes(c)) || JSON.parse(r.so_hieu).some((s) => soHieu.includes(s))).slice(0, 3);
  const tomTat = gon(text || "(tệp đính kèm — chưa đọc được chữ)", 280);
  const cat = text.length > cfgNao.toiDaKyTuNoiDung;
  const fm = ["---", `loai: ${loaiGc}`, `tieu_de: ${yaml(tieu)}`, `do_mat: ${nhanMat === "han-che" ? "mat" : nhanMat}`, `ngay: ${ngay}`, `ngay_nap: ${homNay()}`,
    `nguon: ${nguon.loai}`, `nguon_ref: ${yaml(nguon.ref ?? "")}`, `so_hieu: [${soHieu.map(yaml).join(", ")}]`, `chu_de: [${chuDe.map(yaml).join(", ")}]`,
    `lien_quan: [${dsLq.map((r) => yaml(`[[${r.ten}]]`)).join(", ")}]`, `hash: ${hash}`, ...(text ? [] : ["can_doc_thu_cong: true"]), "---"].join("\n");
  const lienKet = [`- Chuyên mục: [[${thuMucLoai}/_CHI_MUC|${nhanLoai}]]`,
    ...chuDe.map((c) => `- Chủ đề: [[${cfgNao.thuMucChuDe}/${slug(c)}|${c}]]`), ...dsLq.map((r) => `- Liên quan: [[${r.ten}]] — ${r.tieu_de}`),
    ...(/^https:\/\//.test(nguon.ref ?? "") ? [`- Nguồn: [Mở bài gốc](${nguon.ref})`] : nguon.ref ? [`- Nguồn: ${nguon.ref}`] : []), lienKetTep.trimEnd()].filter(Boolean).join("\n");
  const thanh = `${fm}\n# ${tieu}\n\n> ${tomTat}\n\n${text ? `## Nội dung\n\n${text.slice(0, cfgNao.toiDaKyTuNoiDung)}${cat ? "\n\n_(đã cắt bớt phần dài — xem tệp gốc ở mục Liên kết)_" : ""}\n\n` : ""}## Liên kết\n\n${lienKet}\n`;
  ghi(rel, thanh);

  // Chỉ mục thư mục (MOC) + hub chủ đề: cập nhật bằng cách thêm dòng
  const moc = `${thuMucLoai}/_CHI_MUC.md`;
  if (!existsSync(join(goc_, moc))) ghi(moc, `---\nloai: chi-muc\n---\n# ${nhanLoai}\n\nDanh mục ghi chú (mới nhất ở cuối). Quay lại [[00_HOME]].\n\n`);
  ghi(moc, `- [[${ten}]] — ${tieu} (${ngay})\n`, true);
  for (const c of chuDe) {
    const hub = `${cfgNao.thuMucChuDe}/${slug(c)}.md`;
    if (!existsSync(join(goc_, hub))) ghi(hub, `---\nloai: chu-de\nchu_de: ${yaml(c)}\n---\n# Chủ đề: ${c}\n\nCác ghi chú thuộc chủ đề này. Quay lại [[00_HOME]].\n\n`);
    ghi(hub, `- [[${ten}]] — ${tieu} (${ngay})\n`, true);
  }
  db.prepare("INSERT INTO bn_ghi_chu (ma_don_vi, duong_dan, ten, tieu_de, loai, chu_de, so_hieu, do_mat, nguon, nguon_ref, hash, ngay_nap, nap_luc, nguoi_id) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)")
    .run(maDonVi, rel, ten, tieu, loaiGc, JSON.stringify(chuDe), JSON.stringify(soHieu), nhanMat, nguon.loai, nguon.ref ?? null, hash, homNay(), new Date().toISOString(), nguoiId);
  return { trung: false, duong_dan: rel, ten, loai: loaiGc, chu_de: chuDe, so_hieu: soHieu, lien_quan: dsLq.map((r) => r.ten), do_mat: nhanMat };
}

// GHI ĐÈ một ghi chú CỐ ĐỊNH (cùng đường dẫn, nội dung thay mới mỗi lần) — dùng cho danh sách do hệ thống sinh (vd danh sách nhân sự).
// Chỉ nhận thư mục/tên tệp an toàn; vẫn qua cổng độ mật; có bản ghi chỉ mục để tra cứu thấy.
export function ghiDeGhiChuCoDinh({ db, goc, maDonVi, nguoiId = null, thuMuc = "01_DON_VI", tenTep, tieuDe, noiDung, doMat = "noi-bo", nguonRef = "" }) {
  if (!/^[0-9A-Z_]+$/.test(thuMuc) || !/^[a-z0-9-]+$/.test(tenTep ?? "")) throw loi("Tên ghi chú cố định không hợp lệ.");
  if (!DO_MAT_HOP_LE.includes(doMat)) throw loi("Độ mật không hợp lệ.");
  const cong = kiemTraNap({ do_mat: doMat, noi_dung: `${tieuDe}\n${noiDung}`, ten_tep: "" });
  if (!cong.ok) throw loi(cong.ly_do, 422);
  const vault = duongVaultCuaNut(db, goc, maDonVi);
  if (!vault) throw loi(`Chưa có bộ não (vault) cho đơn vị "${maDonVi}".`, 404);
  const g = realpathSync(vault), rel = `${thuMuc}/${tenTep}.md`, dir = join(g, thuMuc);
  mkdirSync(dir, { recursive: true });
  if (realpathSync(dir) !== join(g, thuMuc)) throw loi("Đường dẫn ra ngoài bộ não — từ chối.", 403);
  const text = String(noiDung).replace(/\r/g, "").trim(), hash = createHash("sha256").update(`${rel}|${text}`).digest("hex").slice(0, 24);
  const fm = ["---", "loai: ghi-chep", `tieu_de: ${yaml(tieuDe)}`, `do_mat: ${doMat === "han-che" ? "mat" : doMat}`, `ngay: ${homNay()}`, `ngay_nap: ${homNay()}`, "nguon: he-thong", `nguon_ref: ${yaml(nguonRef)}`, "so_hieu: []", "chu_de: []", "lien_quan: []", `hash: ${hash}`, "---"].join("\n");
  writeFileSync(join(g, rel), `${fm}\n# ${tieuDe}\n\n${text}\n`);
  const cu = db.prepare("SELECT id FROM bn_ghi_chu WHERE ma_don_vi = ? AND duong_dan = ?").get(maDonVi, rel);
  if (cu) db.prepare("UPDATE bn_ghi_chu SET tieu_de=?, do_mat=?, hash=?, ngay_nap=?, nap_luc=?, nguoi_id=? WHERE id=?").run(tieuDe, doMat, hash, homNay(), new Date().toISOString(), nguoiId, cu.id);
  else db.prepare("INSERT INTO bn_ghi_chu (ma_don_vi, duong_dan, ten, tieu_de, loai, do_mat, nguon, nguon_ref, hash, ngay_nap, nap_luc, nguoi_id) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)")
    .run(maDonVi, rel, tenTep, tieuDe, "ghi-chep", doMat, "he-thong", nguonRef, hash, homNay(), new Date().toISOString(), nguoiId);
  return { duong_dan: rel, do_mat: doMat };
}
