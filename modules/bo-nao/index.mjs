import { dangKy } from "../core/dich-vu.mjs";
import { coThe, yeuCau, xemHanChe } from "../core/quyen.mjs";
import * as nhatKy from "../core/nhat-ky.mjs";
import { join } from "node:path";
import cfgNao from "./cau-hinh.mjs";
import { SCHEMA, ghiVaoBoNao, ghiDeGhiChuCoDinh, DO_MAT_HOP_LE } from "./ghi-nho.mjs";
import { docChuTuTep, duoiTep } from "../core/doc-tep.mjs";
import { docLink } from "./doc-link.mjs";
import { dongBoDrive, lietKeTepCho, thuMucDrive, idCongKhai } from "./drive.mjs";
import { lietKe, idHopLe } from "./drive-cong-khai.mjs";
import { existsSync } from "node:fs";
import { dangKyHoiDap } from "./hoi-dap.mjs";
import { dangKyTheoMau } from "./theo-mau.mjs";

const loi = (m, status = 400) => Object.assign(new Error(m), { status });

export function khoiTao({ db, route, goc }) {
  db.exec(SCHEMA);
  const thuMucTam = join(goc, "data", "tmp");

  // Nạp NGAY một mục vào bộ não của đơn vị của người đăng nhập (đơn vị lấy từ phiên, không từ yêu cầu).
  // Nhận: chữ (chat/giọng nói dán vào), link, tệp đính kèm (base64) — tùy cái nào có.
  async function nap(nguoi, b) {
    yeuCau(coThe.nhapLieu(nguoi), "Chỉ Chủ tịch, Phó Chủ tịch, Văn phòng được nạp vào bộ não.");
    const doMat = b.do_mat ?? cfgNao.doMatMacDinh;
    if (!DO_MAT_HOP_LE.includes(doMat)) throw loi("Độ mật không hợp lệ.");
    let tieuDe = String(b.tieu_de ?? "").trim(), noiDung = String(b.noi_dung ?? "").trim(), nguon = { loai: "chat", ref: "" }, tepGoc, ngay = b.ngay_van_ban, docDuoc;
    if (b.tep_base64) {
      if (!b.ten_tep) throw loi("Thiếu tên tệp.");
      const buf = Buffer.from(String(b.tep_base64), "base64");
      if (!buf.length || buf.length > cfgNao.toiDaByteTep) throw loi("Tệp rỗng hoặc quá lớn (tối đa 20 MB).", 413);
      const d = docChuTuTep(String(b.ten_tep), buf, thuMucTam);
      docDuoc = { doc_duoc: d.doc, ly_do: d.doc ? null : d.ly_do };
      tepGoc = { ten: String(b.ten_tep).replace(/[\\/]/g, "_"), buf };
      noiDung = [noiDung, d.text].filter(Boolean).join("\n\n");
      tieuDe ||= tepGoc.ten.replace(/\.[^.]+$/, "").replace(/[_-]+/g, " ");
      nguon = { loai: "tep", ref: tepGoc.ten };
    }
    if (b.link) {
      let r;
      try { r = await docLink(String(b.link).trim(), { thuMucTam, toiDaByte: cfgNao.toiDaByteLink }); }
      catch (e) { throw loi(`Không đọc được link: ${e.message} Hãy dán nội dung vào ô chữ.`, 422); }
      if (r.text.length < 200 && !noiDung) throw loi("Trang này gần như không có chữ (có thể cần đăng nhập hoặc chạy bằng JavaScript). Hãy dán nội dung vào ô chữ.", 422);
      noiDung = [noiDung, r.text].filter(Boolean).join("\n\n");
      tieuDe ||= r.tieuDe; ngay ||= r.ngay;
      nguon = { loai: "link", ref: r.urlCuoi };
    }
    const kq = ghiVaoBoNao({ db, goc, maDonVi: nguoi.ma_don_vi, nguoiId: nguoi.id, tieuDe, noiDung, nguon, doMat, loai: b.loai, ngayVanBan: ngay, tepGoc });
    nhatKy.ghi(db, { maDonVi: nguoi.ma_don_vi, nguoiId: nguoi.id, loai: "bo-nao.nap", doiTuong: kq.ten }); // không ghi nội dung
    return { ...kq, ...docDuoc };
  }
  dangKy("bo-nao.nap", nap);
  const kho = dangKyHoiDap({ db, route, goc });
  dangKyTheoMau({ db, route, goc, kho });
  // Dịch vụ cho module khác: ghi đè ghi chú cố định trong vault ĐƠN VỊ của người gọi (đơn vị lấy từ phiên, không từ tham số).
  dangKy("bo-nao.ghiDe", (nguoi, o) => ghiDeGhiChuCoDinh({ db, goc, maDonVi: nguoi.ma_don_vi, nguoiId: nguoi.id, ...o }));
  route("POST", "/api/bo-nao/nap", async ({ nguoi, body }) => {
    const kq = await nap(nguoi, body);
    if (body.phien === undefined) return kq; // chỉ cửa sổ chat mới lưu phiên; lưu tên và nơi cất, không chép nội dung
    const cau = body.hien || (body.ten_tep ? `📎 ${body.ten_tep}` : body.link || `nạp: ${String(body.noi_dung ?? "").slice(0, 200)}`);
    return { ...kq, ...kho.ghiTin(nguoi, { phien: body.phien, cau, loai: "nap", duLieu: { ...kq, ten_hien: body.ten_tep ?? (body.link ? "link" : "ghi chú") }, hanChe: (body.do_mat ?? cfgNao.doMatMacDinh) === "han-che" }) };
  });

  // Lịch sử nạp: k=10 → 10 lần gần nhất; k=1|2|3 → trong 1/2/3 tháng (tối đa 3 tháng, tối đa 200 dòng). Dữ liệu bộ não vẫn lưu mãi; đây chỉ là cửa sổ xem.
  route("GET", "/api/bo-nao/gan-day", ({ nguoi, query }) => {
    yeuCau(coThe.nhapLieu(nguoi) || nguoi.vai_tro === "truong_phong", "Không có quyền.");
    const loc = xemHanChe(nguoi) ? "" : " AND do_mat <> 'han-che'";
    const thang = [1, 2, 3].includes(+query?.k) ? +query.k : 0;
    const tu = new Date(Date.now() - (thang || 3) * 31 * 86400000).toISOString();
    return db.prepare(`SELECT tieu_de, loai, chu_de, do_mat, nguon, duong_dan, nap_luc FROM bn_ghi_chu WHERE ma_don_vi = ? AND nap_luc >= ?${loc} ORDER BY id DESC LIMIT ${thang ? 200 : 10}`).all(nguoi.ma_don_vi, tu)
      .map((r) => ({ ...r, chu_de: JSON.parse(r.chu_de) }));
  });

  let boNho = { luc: 0, so: 0 };
  async function trangThai(nguoi) {
    const dir = thuMucDrive(), co = !!dir && existsSync(dir);
    let cho = co ? lietKeTepCho(dir).length : 0;
    const id = idCongKhai(); let congKhai = null;
    if (id) { // số tệp CHƯA nạp trong thư mục Drive công khai (nhớ 60 giây để trang mở nhanh)
      if (Date.now() - boNho.luc > 60000) { try { const ds = await lietKe(id); boNho = { luc: Date.now(), so: ds.filter((m) => !db.prepare("SELECT 1 FROM bn_drive_id WHERE file_id = ?").get(m.id)).length, ok: true }; } catch { boNho = { luc: Date.now(), so: 0, ok: false }; } }
      congKhai = { ok: boNho.ok, cho: boNho.so }; cho += boNho.ok ? boNho.so : 0;
    }
    const lan = db.prepare("SELECT bat_dau, ket_thuc, nguon, so_tep, da_nap, trung, loi, ghi_chu FROM bn_dong_bo ORDER BY id DESC LIMIT 1").get() ?? null;
    const lk = db.prepare("SELECT id_thu_muc FROM bn_drive_lien_ket WHERE ma_don_vi = ?").get(nguoi.ma_don_vi)?.id_thu_muc ?? null;
    return { drive: { da_cau_hinh: !!dir || !!id || !!lk, tren_may: co, cong_khai: congKhai, cho, lien_ket: lk ? { id: lk, url: `https://drive.google.com/drive/folders/${lk}` } : null }, lan_cuoi: lan };
  }
  route("GET", "/api/bo-nao/trang-thai", async ({ nguoi }) => { yeuCau(coThe.nhapLieu(nguoi) || coThe.quanTri(nguoi), "Không có quyền."); return await trangThai(nguoi); });
  // Dán liên kết thư mục Google Drive của đơn vị mình (chỉ Chủ tịch/Phó/Văn phòng). Kiểm đọc được rồi mới lưu; tệp từ liên kết này CHỈ vào đơn vị của người dán.
  route("POST", "/api/bo-nao/drive-lien-ket", async ({ nguoi, body }) => {
    yeuCau(coThe.nhapLieu(nguoi), "Không có quyền.");
    const t = String(body?.url ?? "").trim();
    if (!t) { db.prepare("DELETE FROM bn_drive_lien_ket WHERE ma_don_vi = ?").run(nguoi.ma_don_vi); boNho.luc = 0; return { lien_ket: null }; }
    const id = /\/folders\/([A-Za-z0-9_-]+)/.exec(t)?.[1] ?? /[?&]id=([A-Za-z0-9_-]+)/.exec(t)?.[1] ?? (idHopLe(t) ? t : null);
    if (!id || !idHopLe(id)) throw loi("Không nhận ra liên kết thư mục Google Drive (dạng drive.google.com/drive/folders/…).", 422);
    try { await lietKe(id); } catch (e) { throw loi("Không đọc được thư mục: " + e.message + ". Hãy chia sẻ thư mục ở chế độ Bất kỳ ai có liên kết.", 422); }
    db.prepare("INSERT INTO bn_drive_lien_ket (ma_don_vi, id_thu_muc, cap_nhat) VALUES (?, ?, ?) ON CONFLICT(ma_don_vi) DO UPDATE SET id_thu_muc = excluded.id_thu_muc, cap_nhat = excluded.cap_nhat").run(nguoi.ma_don_vi, id, new Date().toISOString());
    nhatKy.ghi(db, { maDonVi: nguoi.ma_don_vi, nguoiId: nguoi.id, loai: "bo-nao.drive-lien-ket" });
    boNho.luc = 0;
    return { lien_ket: { id, url: `https://drive.google.com/drive/folders/${id}` } };
  });
  // Nút "Nạp vào bộ não ngay": chạy đúng quy trình của lịch 4h sáng (tải → nạp → xóa tệp đã nạp)
  route("POST", "/api/bo-nao/dong-bo", async ({ nguoi }) => {
    yeuCau(coThe.nhapLieu(nguoi) || coThe.quanTri(nguoi), "Không có quyền.");
    const kq = await dongBoDrive({ db, goc, nguon: "nut" });
    boNho.luc = 0;
    nhatKy.ghi(db, { maDonVi: nguoi.ma_don_vi, nguoiId: nguoi.id, loai: "bo-nao.dong-bo", doiTuong: `${kq.da_nap}/${kq.so_tep}` });
    return kq;
  });
  dangKy("bo-nao.dongBo", (opts) => dongBoDrive({ db, goc, ...opts }));
}
