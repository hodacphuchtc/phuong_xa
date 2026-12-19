// Giao việc THEO FILE: nhận tệp → đọc chữ → đề xuất (luật tức thì + AI nền tùy chọn) → xếp vào "Chờ duyệt". Duyệt/bỏ nằm ở index.mjs.
import { homNay } from "../core/gio.mjs";
import { goi, coDichVu } from "../core/dich-vu.mjs";
import { coThe, yeuCau, xemHanChe } from "../core/quyen.mjs";
import * as nhatKy from "../core/nhat-ky.mjs";
import { kiemTraNap } from "../core/cong-do-mat.mjs";
import { anDanh } from "../core/an-danh.mjs";
import { trichXuatNhiemVu } from "../core/trich-xuat.mjs";
import { docChuTuTep, duoiTep, DUOI_ANH } from "../core/doc-tep.mjs";
import { join } from "node:path";
import { deXuatTuBang } from "./bang-de-xuat.mjs";
import { docBangClaude, xepHang } from "./ai-doc.mjs";
import { taoBangMau } from "./mau-bang.mjs";
import { congNgay, dinhDangVN } from "../core/gio.mjs";

const loi = (m, status = 400) => Object.assign(new Error(m), { status });
const jp = (s) => { try { return JSON.parse(s || "[]"); } catch { return []; } };

/** Ngày ban hành văn bản đọc từ chính nội dung: "…, ngày 17 tháng 12 năm 2026" hoặc "ngày 17/12/2026" ở phần đầu; không thấy thì dùng hôm nay. Hàm thuần. */
export function docNgayVanBan(text, homNayStr) {
  const dau = String(text ?? "").slice(0, 2500);
  const k = /ngày\s+(\d{1,2})\s+tháng\s+(\d{1,2})\s+năm\s+(\d{4})/i.exec(dau) || /ngày\s+(\d{1,2})[\/.\-](\d{1,2})[\/.\-](\d{4})/i.exec(dau);
  if (k) { const d = +k[1], m = +k[2], y = +k[3], t = new Date(Date.UTC(y, m - 1, d)); if (t.getUTCFullYear() === y && t.getUTCMonth() === m - 1 && t.getUTCDate() === d && y >= 2000 && y <= 2100) return `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`; }
  return homNayStr;
}

export function dangKyGiaoFile({ db, route, goc, phongs, layVb, nhanSuDs, cfg }) {
  const G = cfg.giaoFile;
  const datTrangThai = (id, tt, ghiChu = null) => db.prepare("UPDATE vb_van_ban SET trang_thai_doc = ?, loi_doc = ? WHERE id = ?").run(tt, ghiChu, id);
  function chen(n, vbId, items, nguon) {
    const ins = db.prepare(`INSERT INTO vb_de_xuat (ma_don_vi, van_ban_id, tieu_de, chu_tri_phong_id, phoi_hop, han, do_tin_cay, doan_goc, ngay_bat_dau, nhan_su_id, nguon_de_xuat, ly_do, canh_bao) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)`);
    for (const i of items) ins.run(n.ma_don_vi, vbId, i.tieu_de, i.chu_tri_phong_id ?? null, JSON.stringify(i.phoi_hop_ids ?? []), i.han ?? null, i.do_tin_cay ?? "trung-binh", i.doan_goc, i.ngay_bat_dau ?? null, i.nhan_su_id ?? null, nguon, i.ly_do ?? null, JSON.stringify(i.canh_bao ?? []));
    return items.length;
  }
  function luat(n, vbId, doc, ngay) {
    const ctx = { phongs: phongs(n.ma_don_vi), nhanSu: nhanSuDs(n), ngayVanBan: ngay };
    if (doc.bang) { const r = deXuatTuBang(doc.bang, ctx); if (r.co_bang) return { items: r.de_xuat.slice(0, G.toiDaDeXuatMoiTep), coBang: true }; }
    return { items: trichXuatNhiemVu(anDanh(doc.text), { ngayVanBan: ngay, phongs: ctx.phongs }).map((i) => ({ ...i, ly_do: "Nhận theo mẫu câu giao việc", canh_bao: [] })), coBang: false };
  }

  async function xuLyTep(n, t, o) {
    const ten = String(t.ten ?? "").replace(/[\\/]/g, "_").slice(0, 160), duoi = duoiTep(ten);
    if (!ten || !G.dinhDang.includes(duoi)) throw loi(`Định dạng .${duoi} chưa hỗ trợ (nhận: ${G.dinhDang.join(", ")}).`);
    const buf = Buffer.from(String(t.tep_base64 ?? ""), "base64");
    if (!buf.length) throw loi("Tệp rỗng."); if (buf.length > G.toiDaByte) throw loi("Tệp quá lớn (tối đa 20 MB).", 413);
    const doc = docChuTuTep(ten, buf, join(goc, "data", "tmp"));
    const coAnh = !!(doc.anh || doc.quet);
    if (!doc.doc && !coAnh) throw loi(doc.ly_do ?? "Không đọc được nội dung tệp.", 422);
    const ngayVb = o.ngay || docNgayVanBan(doc.text, homNay()); // hệ thống tự đọc ngày ban hành từ nội dung
    const dungAiYeuCau = G.ai.bat && o.dung_ai !== false && o.do_mat !== "han-che";
    if (coAnh && !dungAiYeuCau) throw loi(o.do_mat === "han-che" ? "Ảnh/bản quét mức hạn chế không được gửi AI — hãy gõ lại nội dung dạng văn bản." : "Ảnh/bản quét cần bật AI để đọc (hoặc gõ lại nội dung).", 422);
    const cong = kiemTraNap({ do_mat: o.do_mat, noi_dung: doc.text ?? "", ten_tep: ten });
    if (!cong.ok) { nhatKy.ghi(db, { maDonVi: n.ma_don_vi, nguoiId: n.id, loai: "giao-file.tu-choi-do-mat" }); throw loi(cong.ly_do, 422); }
    const r = db.prepare(`INSERT INTO vb_van_ban (ma_don_vi, so_hieu, trich_yeu, ngay, co_quan, do_mat, noi_dung, ten_tep, ngay_nap, nguoi_nap, trang_thai_doc, nguon_nhap) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)`)
      .run(n.ma_don_vi, null, ten.replace(/\.[^.]+$/, "").slice(0, 200), ngayVb, null, o.do_mat, doc.text?.trim() || "(Ảnh/bản quét — chờ AI đọc)", ten, homNay(), n.id, "xong", "file");
    const vbId = Number(r.lastInsertRowid);
    const kqLuat = coAnh && !doc.text?.trim() ? { items: [], coBang: false } : luat(n, vbId, doc, ngayVb);
    const soLuat = chen(n, vbId, kqLuat.items, "luat");
    const dungAi = dungAiYeuCau && !kqLuat.coBang; // bảng đúng mẫu đã đọc chắc chắn bằng luật — không cần AI
    nhatKy.ghi(db, { maDonVi: n.ma_don_vi, nguoiId: n.id, loai: "giao-file.nhap", doiTuong: vbId });
    if (!coAnh && o.do_mat !== "han-che" && coDichVu("bo-nao.nap") && process.env.KHONG_GHI_BO_NAO !== "1") Promise.resolve().then(() => goi("bo-nao.nap", n, { tieu_de: ten.replace(/\.[^.]+$/, ""), tep_base64: t.tep_base64, ten_tep: ten, do_mat: o.do_mat, loai: "van-ban", ngay_van_ban: ngayVb })).catch(() => {}); // lưu bản gốc vào bộ não (không chặn)
    if (dungAi) {
      datTrangThai(vbId, "dang-doc");
      const ctx = { ten, text: anDanh(doc.text ?? ""), tepGoc: coAnh ? buf : null, duoi, goiY: o.goi_y, ngayVb, phongs: phongs(n.ma_don_vi), nhanSu: nhanSuDs(n), cfg: G };
      xepHang(async () => {
        try {
          const kq = await docBangClaude(ctx);
          if (kq.items.length) db.prepare("DELETE FROM vb_de_xuat WHERE van_ban_id = ? AND trang_thai = 'cho-duyet' AND nguon_de_xuat = 'luat'").run(vbId); // AI không ra gì thì GIỮ kết quả luật
          const k = chen(n, vbId, kq.items, "ai");
          datTrangThai(vbId, "xong", !kq.items.length && soLuat ? "AI không thêm được đề xuất nào — giữ kết quả theo luật." : kq.bo.length ? `AI bỏ ${kq.bo.length} mục không đạt kiểm tra: ${kq.bo.slice(0, 3).join(" ")}` : null);
          if (!k && coAnh) datTrangThai(vbId, "loi", "AI không tìm thấy công việc nào trong ảnh/bản quét.");
        } catch (e) { datTrangThai(vbId, coAnh && !soLuat ? "loi" : "xong", `${coAnh && !soLuat ? "" : "Chỉ theo luật — "}AI không dùng được: ${String(e.message).slice(0, 160)}`); }
        nhatKy.ghi(db, { maDonVi: n.ma_don_vi, nguoiId: n.id, loai: "giao-file.ai", doiTuong: vbId });
      });
    }
    return { van_ban_id: vbId, ten, trang_thai: dungAi ? "dang-doc" : "xong", so_de_xuat: soLuat };
  }

  async function giaoFile(n, b) {
    yeuCau(coThe.nhapLieu(n), "Chỉ Chủ tịch/Phó Chủ tịch/Văn phòng được nhập file giao việc.");
    const tep = Array.isArray(b.tep) ? b.tep : []; if (!tep.length) throw loi("Chưa chọn tệp."); if (tep.length > G.toiDaTep) throw loi(`Tối đa ${G.toiDaTep} tệp mỗi lần.`);
    const doMat = b.do_mat === "han-che" ? "han-che" : "noi-bo"; if (doMat === "han-che") yeuCau(xemHanChe(n), "Chỉ Chủ tịch nhập tệp mức hạn chế.");
    const ngay = /^\d{4}-\d{2}-\d{2}$/.test(b.ngay ?? "") ? b.ngay : null; // không bắt chọn: tự đọc từ văn bản
    const o = { do_mat: doMat, ngay, goi_y: String(b.goi_y ?? "").slice(0, 400), dung_ai: b.dung_ai !== false }, kq = [];
    for (const t of tep) { try { kq.push(await xuLyTep(n, t, o)); } catch (e) { kq.push({ ten: String(t.ten ?? "?").slice(0, 160), loi: e.message }); } }
    return kq;
  }
  route("GET", "/api/giao-file/mau", ({ nguoi }) => { yeuCau(coThe.nhapLieu(nguoi), "Không có quyền."); const hom = homNay(); return { _bin: taoBangMau(phongs(nguoi.ma_don_vi).map((p) => p.ten), (k) => dinhDangVN(congNgay(hom, k))), _loai: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", _ten: "mau-bang-phan-cong.xlsx" }; });
  route("POST", "/api/giao-file", ({ nguoi, body }) => giaoFile(nguoi, body));
  route("GET", "/api/giao-file/trang-thai", ({ nguoi, query }) => {
    yeuCau(coThe.nhapLieu(nguoi), "Không có quyền.");
    return String(query.ids ?? "").split(",").map(Number).filter(Boolean).slice(0, 20).flatMap((id) => {
      let v; try { v = layVb(nguoi, id); } catch { return []; }
      return [{ id, ten_tep: v.ten_tep, trang_thai: v.trang_thai_doc, ghi_chu: v.loi_doc, so_de_xuat: db.prepare("SELECT COUNT(*) c FROM vb_de_xuat WHERE van_ban_id = ? AND trang_thai = 'cho-duyet'").get(id).c }];
    });
  });
}
