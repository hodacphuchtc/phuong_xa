import { createHash } from "node:crypto";
import { existsSync, lstatSync, readFileSync, readdirSync, realpathSync, rmSync, writeFileSync, mkdirSync, unlinkSync } from "node:fs";
import { join, relative, sep, extname, basename } from "node:path";
import cfgNao from "./cau-hinh.mjs";
import { docChuTuTep } from "./doc-tep.mjs";
import { ghiVaoBoNao } from "./ghi-nho.mjs";
import { lietKe, taiTep } from "./drive-cong-khai.mjs";

// Đồng bộ Google Drive → bộ não, rồi tránh nạp lại. HAI nguồn (dùng được cả hai):
//  (1) thư mục Drive CHIA SẺ CÔNG KHAI (cfg.drive.thuMucCongKhaiId): đọc + tải, ghi sổ id đã nạp (chỉ có quyền đọc → không xóa được trên Drive);
//  (2) thư mục đã đồng bộ về máy bằng Google Drive cho máy tính (cfg.drive.duongDan / BO_NAO_DRIVE_DIR): nạp xong XÓA tệp.
// Thư mục con = MÃ ĐƠN VỊ (huong-tra, da-nang, vn); tệp nằm ngoài thư mục con → đơn vị mặc định.
export const thuMucDrive = () => process.env.BO_NAO_DRIVE_DIR || cfgNao.drive.duongDan || "";
export const idCongKhai = () => process.env.BO_NAO_DRIVE_ID ?? cfgNao.drive.thuMucCongKhaiId ?? "";

export function lietKeTepCho(thuMuc, { toiDa = cfgNao.drive.toiDaTepMoiLan } = {}) {
  const kq = [];
  const duyet = (dir, sau) => {
    if (sau > 3 || kq.length >= toiDa) return;
    for (const e of readdirSync(dir, { withFileTypes: true })) {
      if (e.name.startsWith(".") || e.name.startsWith("~$")) continue;
      const p = join(dir, e.name), st = lstatSync(p);
      if (st.isSymbolicLink()) continue;
      if (st.isDirectory()) duyet(p, sau + 1);
      else if (st.isFile() && kq.length < toiDa) kq.push({ abs: p, rel: relative(thuMuc, p), ten: e.name, size: st.size, mtimeMs: st.mtimeMs });
    }
  };
  duyet(thuMuc, 0);
  return kq;
}

function khoa(goc) {
  const f = join(goc, "data", "bo-nao.lock");
  mkdirSync(join(goc, "data"), { recursive: true });
  if (existsSync(f)) {
    try { const { pid, ts } = JSON.parse(readFileSync(f, "utf8")); let song = false; try { process.kill(pid, 0); song = true; } catch { /* đã tắt */ }
      if (song && Date.now() - ts < 30 * 60 * 1000) throw Object.assign(new Error("Đang có một lượt đồng bộ khác chạy — thử lại sau ít phút."), { status: 409 }); } catch (e) { if (e.status) throw e; }
  }
  writeFileSync(f, JSON.stringify({ pid: process.pid, ts: Date.now() }));
  return () => { try { unlinkSync(f); } catch { /* đã xóa */ } };
}

// Nạp MỘT tệp (đã có nội dung) vào đúng đơn vị. Trả { kieu: "da-nap"|"trung"|"bo-qua"|"loi", ly_do }.
function napMotTep({ db, goc, rel, ten, buf, maDonViCuaThuMuc, donVi, macDinh = cfgNao.drive.macDinhDonVi, khoaDonVi = false }) {
  if (cfgNao.drive.boQuaDuoi.some((d) => ten.toLowerCase().endsWith(d))) return { kieu: "bo-qua", ly_do: "Tệp Google Docs gốc/tạm không đọc được — tải về .docx hoặc .pdf rồi đưa lên lại." };
  if (buf.length > cfgNao.toiDaByte) return { kieu: "loi", ly_do: "Tệp quá lớn." };
  const hashTep = createHash("sha256").update(buf).digest("hex").slice(0, 32);
  if (db.prepare("SELECT 1 FROM bn_da_nap WHERE hash = ?").get(hashTep)) return { kieu: "trung", ly_do: "Đã nạp trước đó.", hashTep };
  // khoaDonVi: liên kết do NGƯỜI DÙNG dán → tệp CHỈ vào đơn vị của người đó, bất kể tên thư mục con (chống ghi chéo đơn vị).
  const maDonVi = !khoaDonVi && maDonViCuaThuMuc && donVi.has(maDonViCuaThuMuc) ? maDonViCuaThuMuc : macDinh;
  const doc = docChuTuTep(ten, buf, join(goc, "data", "tmp"));
  const r = ghiVaoBoNao({ db, goc, maDonVi, tieuDe: basename(ten, extname(ten)).replace(/[_-]+/g, " ").trim(), noiDung: doc.text, nguon: { loai: "drive", ref: `Drive/${rel}` }, tepGoc: { ten, buf } });
  db.prepare("INSERT OR IGNORE INTO bn_da_nap (hash, ten_tep, ma_don_vi, ngay) VALUES (?,?,?,?)").run(hashTep, ten, maDonVi, new Date().toISOString().slice(0, 10));
  return r.trung ? { kieu: "trung", ly_do: "Nội dung đã có trong bộ não.", hashTep } : { kieu: "da-nap", ly_do: `${maDonVi} → ${r.duong_dan}${doc.doc ? "" : " (chưa đọc được chữ)"}`, hashTep };
}

// ---- Nguồn 1: thư mục Drive công khai ----
// Các nguồn: thư mục trong cấu hình + liên kết Drive từng đơn vị tự dán (cfg_cai_dat khóa bo_nao_drive.<mã đơn vị>).
export const KHOA_LIEN_KET = "bo_nao_drive.";
export function cacNguonCongKhai(db) {
  const ds = [], thay = new Set();
  const them = (id, macDinh, khoaDonVi) => { if (id && !thay.has(id)) { thay.add(id); ds.push({ id, macDinh, khoaDonVi }); } };
  them(idCongKhai(), cfgNao.drive.macDinhDonVi, false);
  for (const r of db.prepare("SELECT khoa, gia_tri FROM cfg_cai_dat WHERE khoa LIKE ?").all(KHOA_LIEN_KET + "%")) them(r.gia_tri, r.khoa.slice(KHOA_LIEN_KET.length), true);
  return ds;
}
async function dongBoCongKhai({ db, goc, kq, fetchFn }) {
  for (const nguon of cacNguonCongKhai(db)) await dongBoMotNguon({ db, goc, kq, fetchFn, nguon });
}
async function dongBoMotNguon({ db, goc, kq, fetchFn, nguon }) {
  const id = nguon.id;
  const donVi = new Set(db.prepare("SELECT ma FROM dv_don_vi WHERE cap <> 'he-thong'").all().map((r) => r.ma));
  let ds;
  try { ds = await lietKe(id, { fetchFn }); } catch (e) { kq.loi++; kq.chi_tiet.push({ tep: "(thư mục Drive)", kieu: "loi", ly_do: `Không đọc được danh sách: ${e.message}` }); return; }
  kq.da_cau_hinh = true;
  for (const m of ds) {
    if (db.prepare("SELECT 1 FROM bn_drive_id WHERE file_id = ?").get(m.id)) continue; // đã nạp (kể cả khi đã đổi tên)
    kq.so_tep++;
    const rel = [...m.duong, m.ten].join("/"), nho = (kieu, ly_do) => kq.chi_tiet.push({ tep: rel, kieu, ly_do });
    try {
      const t = await taiTep(m, { fetchFn, toiDaByte: cfgNao.toiDaByte });
      const r = napMotTep({ db, goc, rel, ten: t.ten, buf: t.buf, maDonViCuaThuMuc: m.duong[0], donVi, macDinh: nguon.macDinh, khoaDonVi: nguon.khoaDonVi });
      if (r.kieu === "loi" || r.kieu === "bo-qua") { r.kieu === "loi" ? kq.loi++ : kq.bo_qua++; nho(r.kieu, r.ly_do); continue; }
      db.prepare("INSERT OR IGNORE INTO bn_drive_id (file_id, ten, hash, ngay) VALUES (?,?,?,?)").run(m.id, m.ten, r.hashTep ?? null, new Date().toISOString().slice(0, 10));
      if (r.kieu === "trung") { kq.trung++; nho("trung", r.ly_do); } else { kq.da_nap++; nho("da-nap", r.ly_do); }
    } catch (e) { kq.loi++; nho("loi", String(e.message).slice(0, 140)); } // lỗi: không ghi sổ id → ngày mai thử lại
  }
}

// ---- Nguồn 2: thư mục đã đồng bộ về máy (nạp xong thì XÓA tệp) ----
function dongBoThuMucMay({ db, goc, kq, bayGio }) {
  const dir = thuMucDrive();
  if (!dir || !existsSync(dir)) { if (dir) kq.ghi_chu = "Thư mục Drive trên máy chưa có (Google Drive cho máy tính chưa đồng bộ?)."; return; }
  kq.da_cau_hinh = true;
  const goc_ = realpathSync(dir);
  const donVi = new Set(db.prepare("SELECT ma FROM dv_don_vi WHERE cap <> 'he-thong'").all().map((r) => r.ma));
  for (const f of lietKeTepCho(dir)) {
    kq.so_tep++;
    const nho = (kieu, ly_do) => kq.chi_tiet.push({ tep: f.rel, kieu, ly_do });
    try {
      if (bayGio() - f.mtimeMs < cfgNao.drive.tuoiToiThieuGiay * 1000) { kq.bo_qua++; nho("bo-qua", "Tệp mới đưa lên, chờ vài phút cho chắc đã tải xong."); continue; }
      const dau = f.rel.split(sep)[0];
      const r = napMotTep({ db, goc, rel: f.rel, ten: f.ten, buf: readFileSync(f.abs), maDonViCuaThuMuc: f.rel.includes(sep) ? dau : null, donVi });
      if (r.kieu === "loi" || (r.kieu === "bo-qua")) { r.kieu === "loi" ? kq.loi++ : kq.bo_qua++; nho(r.kieu, r.ly_do); continue; }
      if (realpathSync(f.abs).startsWith(goc_ + sep) && !lstatSync(f.abs).isSymbolicLink()) rmSync(f.abs); // xóa SAU khi đã ghi vào bộ não + sổ chống nạp lại
      if (r.kieu === "trung") { kq.trung++; nho("trung", `${r.ly_do} Đã xóa bản trùng.`); } else { kq.da_nap++; nho("da-nap", r.ly_do); }
    } catch (e) { kq.loi++; nho("loi", String(e.message).slice(0, 140)); } // lỗi/mật: GIỮ NGUYÊN tệp
  }
}

export async function dongBoDrive({ db, goc, nguon = "nut", bayGio = () => Date.now(), fetchFn = fetch }) {
  const bd = new Date().toISOString();
  const ghiBang = (r) => db.prepare("INSERT INTO bn_dong_bo (bat_dau, ket_thuc, nguon, so_tep, da_nap, trung, loi, chi_tiet, ghi_chu) VALUES (?,?,?,?,?,?,?,?,?)")
    .run(bd, new Date().toISOString(), nguon, r.so_tep, r.da_nap, r.trung, r.loi, JSON.stringify(r.chi_tiet.slice(0, 60)), r.ghi_chu ?? null);
  const kq = { so_tep: 0, da_nap: 0, trung: 0, loi: 0, bo_qua: 0, chi_tiet: [], da_cau_hinh: false };
  if (!cacNguonCongKhai(db).length && !thuMucDrive()) { kq.ghi_chu = "Chưa cấu hình thư mục Google Drive."; ghiBang(kq); return kq; }
  const mo = khoa(goc);
  try {
    dongBoThuMucMay({ db, goc, kq, bayGio });
    await dongBoCongKhai({ db, goc, kq, fetchFn });
  } finally { mo(); }
  ghiBang(kq);
  return kq;
}
