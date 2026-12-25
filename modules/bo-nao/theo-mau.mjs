// Thống kê rồi điền ĐÚNG vào tệp mẫu người dùng đính kèm (Word/Excel/PowerPoint) → tải về ngay. Mọi số đếm do máy tính theo quyền người hỏi.
// Tệp mẫu KHÔNG được nạp vào bộ não (biểu trống/số cũ không được thành “căn cứ”).
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { createHash } from "node:crypto";
import { goi } from "../core/dich-vu.mjs";
import { yeuCau, xemHanChe } from "../core/quyen.mjs";
import { homNay, dinhDangVN } from "../core/gio.mjs";
import { kiemTraNap } from "../core/cong-do-mat.mjs";
import { moMau, DUOI_MAU } from "../core/mau/index.mjs";
import * as nhatKy from "../core/nhat-ky.mjs";
import cfg from "./cau-hinh.mjs";
import { slug } from "./ghi-nho.mjs";
import { dienBang, gonTen, laDongSo, hetTieuDe } from "./theo-mau-bang.mjs";
import { SO, MA_O, TINH_TRANG, truongCua, kyTrongCau, keHoachLuat, hoiKeHoach, traSoLieu } from "./theo-mau-ke-hoach.mjs";

const CHAM = /\.{3,}(?:\s*\/\s*\.{3,})?|…+/;
const CHI_SO = /^[\d.,%\s\/-]*$/;
/** Đưa giá trị tra được vào đúng chỗ, không làm mất chữ của mẫu; null nếu không biết đặt vào đâu. */
export function ghepGiaTri(cu, gia) {
  if (CHI_SO.test(cu) && !CHAM.test(cu)) return gia;
  const cham = CHAM.exec(cu);
  if (cham) { const sau = cu.slice(cham.index + cham[0].length), dv = /^\s*(\p{L}+)/u.exec(sau)?.[1]; return cu.slice(0, cham.index) + (dv && gia.toLowerCase().endsWith(` ${dv.toLowerCase()}`) ? gia.slice(0, -dv.length - 1) : gia) + sau; }
  const so = cu.match(/\d+(?:[.,]\d+)*/g);
  return so?.length === 1 ? cu.replace(so[0], () => (/^[\d.,]+/.exec(gia)?.[0] ?? gia)) : null;
}
const loi = (m, status = 400) => Object.assign(new Error(m), { status });
const NHOM = ["theo_phong", "theo_nhan_su"];
const TU_KY = new Set(["tháng", "quý", "năm", "ngày", "kỳ", "tuần"]); // chữ được phép thay bằng {ky}, {thang}…
const chuSo = (s) => String(s).match(/\d+/g) ?? [];
const tuCua = (s) => String(s).normalize("NFC").toLowerCase().match(/\p{L}+/gu) ?? [];
export function dangKyTheoMau({ db, route, goc, kho }) {
  const T = cfg.theoMau, H = cfg.hoiDap;

  async function dien(n, b = {}) {
    yeuCau(n.vai_tro !== "quan_tri", "Quản trị hệ thống không tra cứu nội dung.");
    const tenTep = String(b.ten_tep ?? "").slice(0, 200), duoi = tenTep.toLowerCase().split(".").pop();
    if (!DUOI_MAU.includes(duoi)) throw loi(`Chỉ điền được vào mẫu Word (.docx), Excel (.xlsx) hoặc PowerPoint (.pptx). Tệp .${duoi} hãy mở và “Lưu thành” một trong ba loại này rồi đính kèm lại.`, 415);
    const buf = Buffer.from(String(b.tep_base64 ?? ""), "base64");
    if (!buf.length || buf.length > T.toiDaByte) throw loi(`Tệp mẫu trống hoặc quá lớn (tối đa ${Math.round(T.toiDaByte / 1048576)} MB).`, 413);
    let mau;
    try { mau = moMau(duoi, buf); } catch (e) { throw loi(e.message === "mau-qua-lon" ? "Mẫu quá lớn (tối đa 3.000 dòng) — hãy xóa các dòng, cột thừa rồi đính kèm lại." : "Không đọc được tệp mẫu — tệp hỏng hoặc có mật khẩu.", 422); }
    const cau = String(b.cau ?? "").trim().slice(0, 500), hom = homNay();
    const vanBan = [...mau.bang.flatMap((x) => Array.from({ length: x.soHang() }, (_, i) => x.hang(i).map((o) => o?.chu() ?? "").join(" | "))), ...mau.doan.map((d) => d.chu())].join("\n");
    const cong = kiemTraNap({ do_mat: "noi-bo", noi_dung: vanBan, ten_tep: tenTep });
    if (!cong.ok) throw loi(cong.ly_do, 422);

    const luat = keHoachLuat(mau, cau, T.cot), canhBao = [];
    const nen = goi("cong-viec.thongKeKy", n, {});
    const lenh = process.env.HOI_DAP_CLAUDE || H.ai.lenh;
    let ai = null;
    if (H.ai.bat && lenh !== "tat") {
      nhatKy.ghi(db, { maDonVi: n.ma_don_vi, nguoiId: n.id, loai: "bo-nao.mau-ai", doiTuong: `biểu mẫu ${duoi}` }); // ghi TRƯỚC khi gửi; không ghi nội dung
      try { ai = await hoiKeHoach({ mau, cau, hom, phong: nen.phong.map((p) => p.ten), cfg: H.ai, lenh, toiDaKyTu: T.toiDaKyTuMau }); }
      catch { canhBao.push("Trợ lý AI chưa đọc được mẫu lần này — chỉ điền theo tiêu đề cột và chỗ đánh dấu."); }
      if (ai?.cat) canhBao.push("Mẫu quá dài: trợ lý AI chỉ đọc phần đầu, hãy soát kỹ phần cuối.");
    }
    const danhSach = [...(ai?.danh_sach ?? []), ...luat.danh_sach.filter((d) => !ai?.danh_sach.some((x) => x.bang === d.bang))];
    const oDien = new Map([...luat.dien, ...(ai?.dien ?? [])].map((d) => [d.id, d]));

    // Kỳ: câu hỏi nói rõ thì theo câu hỏi; không thì theo mẫu (AI đọc); không có nữa thì tháng này.
    let ky = kyTrongCau(cau, hom) ?? ai?.ky ?? { kieu: "thang", moc: hom };
    const phongId = (ten) => (ten ? nen.phong.find((p) => gonTen(p.ten) === gonTen(ten))?.id : undefined);
    const phongHoi = nen.phong.find((p) => gonTen(p.ten).length > 4 && gonTen(cau).includes(gonTen(p.ten)));
    const nho = new Map();
    const thongKe = (loc = {}) => {
      const p = { kieu: ky.kieu, moc: ky.moc, tu: ky.tu, den: ky.den, chu_tri_id: loc.phong_id ?? phongHoi?.id, tinh_trang: loc.tinh_trang || undefined }, k = JSON.stringify(p);
      if (!nho.has(k)) nho.set(k, goi("cong-viec.thongKeKy", n, p));
      return nho.get(k);
    };
    try { thongKe(); } catch { ky = { kieu: "thang", moc: hom }; canhBao.push("Khoảng thời gian trong yêu cầu không hợp lệ — đã lấy tháng này."); }
    const tk = thongKe(), kyNhan = tk.thong_ke.ky.nhan;
    const tenDv = db.prepare("SELECT ten FROM dv_don_vi WHERE ma = ?").get(n.ma_don_vi)?.ten ?? n.ma_don_vi;
    const chu = { ky: kyNhan, don_vi: tenDv, ngay: hom.slice(8), thang: hom.slice(5, 7), nam: hom.slice(0, 4), ngay_lap: dinhDangVN(hom) };

    const daDien = [], trong = [], daCham = new Set(), bo = [];
    // Số có sẵn trong mẫu TRƯỚC khi điền (theo nút XML, không lệch khi chèn dòng): ô nào không được thay thì báo lại.
    const soCu = [], daThay = new Set();
    for (const x of mau.bang) for (let i = 0; i < x.soHang(); i++) { if (laDongSo(x, i)) continue; for (const o of x.hang(i)) { const v = o?.chu(); if (v && /\d/.test(v)) soCu.push({ nut: o.khoa(), v }); } }
    for (const d2 of mau.doan) if (/\d/.test(d2.chu())) soCu.push({ nut: d2.khoa(), v: d2.chu() });
    const ghi = (o, v, kieu) => { const ok = o.dat(v, kieu); if (ok !== false) daThay.add(o.khoa()); return ok !== false; };
    const bangTheoId = (id) => mau.bang.find((x) => x.id === id);
    const oTheoId = (id) => {
      const m = /^([A-Z0-9.]+?)\.H(\d+)\.C(\d+)$/.exec(id);
      if (!m) { const d = mau.doan.find((x) => x.id === id); return d && { chu: d.chu, khoa: d.khoa, dat: (v) => (d.dat(v), true), nhan: d.chu().slice(0, 60) || "đoạn chữ" }; }
      const x = bangTheoId(m[1]), h = +m[2] - 1, c = +m[3] - 1, o = x?.hang(h)[c];
      if (!o) return null;
      const dau = x.hang(h).find((y) => y?.chu())?.chu() ?? "", cot = Array.from({ length: h }, (_, i) => x.hang(h - 1 - i)[c]?.chu()).find((s) => s && !/^[\d.,% ]+$/.test(s)) ?? "";
      return { chu: o.chu, khoa: o.khoa, dat: o.dat, nhan: [dau !== o.chu() ? dau : "", cot].filter(Boolean).join(" · ").slice(0, 80) || (o.ref ?? id) };
    };

    // 1) Ô và đoạn lẻ (làm trước khi chèn hàng để mã ô còn đúng).
    for (const d of oDien.values()) {
      const o = oTheoId(d.id); if (!o) continue;
      const cu = o.chu(), ngoai = d.mau.replace(MA_O, " ");
      if (d.ai) { // chữ AI viết lại không được mang số mới, câu mới, hay làm mất chữ của mẫu
        const coSo = new Set(chuSo(cu)), tuCu = tuCua(cu), tuMoi = new Set(tuCua(ngoai));
        const mat = !CHI_SO.test(cu) && tuCu.some((w) => !tuMoi.has(w) && !TU_KY.has(w));
        if (mat || chuSo(ngoai).some((x) => !coSo.has(x)) || [...tuMoi].filter((w) => !tuCu.includes(w)).length > 8) { bo.push(o.nhan); continue; }
      }
      let thieu = false;
      const nguon = [];
      let moi = d.mau.replace(MA_O, (nguyen, ten, loc) => {
        if (ten in chu) return chu[ten];
        if (!SO[ten]) { thieu = true; return "......"; }
        const cap = String(loc ?? "").split("|").filter((x) => x.trim()).map((x) => x.split("=").map((y) => y.trim()));
        const p = Object.fromEntries(cap);
        // Điều kiện lọc lạ hoặc sai → KHÔNG được in con số chưa lọc.
        if (cap.some(([k, v]) => !["phong", "tinh_trang"].includes(k) || !v) || (p.phong && !phongId(p.phong)) || (p.tinh_trang && !TINH_TRANG.includes(p.tinh_trang))) { thieu = true; return "......"; }
        const v = thongKe({ phong_id: phongId(p.phong), tinh_trang: p.tinh_trang }).thong_ke.so[ten];
        nguon.push(`${SO[ten]}${p.phong ? ` · ${p.phong}` : ""} (sổ công việc)`);
        return v === null || v === undefined ? "—" : ten.startsWith("ty_le") || ten === "tien_do_tb" ? `${v}%` : String(v);
      });
      if (thieu) { trong.push(o.nhan); if (CHI_SO.test(cu)) moi = ""; }
      daCham.add(d.id);
      if (moi === cu) continue;
      const so = mau.duoi === "xlsx" && /^\d+$/.test(moi) ? +moi : moi;
      if (!ghi(o, so)) continue;
      if (/\d/.test(ngoai)) trong.push(`${o.nhan}: còn số cũ của mẫu nằm cạnh số mới`);
      if (moi === "" && cu) { if (!thieu) trong.push(`${o.nhan} (đã xóa số cũ “${cu.slice(0, 30)}”)`); }
      else if (!thieu) daDien.push({ o: o.nhan, gia_tri: moi.slice(0, 120), nguon: nguon.join("; ") || "Thông tin kỳ báo cáo" });
    }

    // 2) Số liệu phải tra trong văn bản đã nạp (đúng quyền xem; “chỉ Chủ tịch” chỉ gửi khi Chủ tịch hỏi).
    const muc = (ai?.tra_cuu ?? []).slice(0, T.toiDaTraCuu).flatMap((t) => {
      const o = oTheoId(t.id); if (!o || daCham.has(t.id)) return [];
      const tim = goi("van-ban.tim", n, t.hoi, { soDoan: 6 }).filter((k) => !k.chi_cho && (!["mat", "han-che"].includes(k.do_mat) || (n.vai_that ?? n.vai_tro) === "chu_tich")).slice(0, 4);
      return [{ id: t.id, hoi: t.hoi, o, nguon: tim.map((k, i) => ({ so: i + 1, tieu_de: k.tieu_de || k.tep, trich: (k.doan ?? []).map((d) => d.noi) })).filter((x) => x.trich.length) }];
    });
    if (muc.length) {
      let kq = [];
      if (muc.some((m) => m.nguon.length)) nhatKy.ghi(db, { maDonVi: n.ma_don_vi, nguoiId: n.id, loai: "bo-nao.mau-ai", doiTuong: `tra số liệu ${muc.length} mục trong văn bản` });
      if (muc.some((m) => m.nguon.length)) try { kq = await traSoLieu({ muc: muc.filter((m) => m.nguon.length), cfg: H.ai, lenh }); } catch { canhBao.push("Chưa tra được số liệu trong văn bản lần này."); }
      for (const m of muc) {
        const k = kq.find((x) => x.id === m.id);
        const cu = m.o.chu(), moi = k ? ghepGiaTri(cu, k.gia_tri) : null;
        if (moi !== null && ghi(m.o, moi)) daDien.push({ o: m.o.nhan, gia_tri: k.gia_tri, nguon: `Văn bản “${k.nguon}”: “${k.trich.slice(0, 160)}”`, can_soat: true });
        else { // không có số: chỉ xóa ô toàn số (số cũ), giữ nguyên chữ của mẫu
          const xoa = cu && CHI_SO.test(cu); if (xoa) ghi(m.o, "");
          trong.push(`${m.o.nhan}${k ? ` — tra được “${k.gia_tri}”, hãy tự điền` : " (không thấy trong văn bản đã nạp)"}${!xoa && /\d/.test(cu) ? " — chỗ này còn số cũ của mẫu" : ""}`);
        }
        daCham.add(m.id);
      }
    }

    // 3) Bảng danh sách — bảng nằm dưới điền trước để chèn dòng không làm lệch bảng nằm trên.
    const matTrongTep = new Set(); // việc mức “chỉ Chủ tịch” được liệt kê trong tệp
    for (const d of [...danhSach].sort((p, q) => q.tieuDe - p.tieuDe)) {
      const x = bangTheoId(d.bang); if (!x) continue;
      const loc = { phong_id: phongId(d.loc.phong), tinh_trang: d.loc.tinh_trang || undefined };
      if ((d.loc.phong && !loc.phong_id) || (loc.tinh_trang && !TINH_TRANG.includes(loc.tinh_trang))) { canhBao.push(`Bảng ${x.ten ?? x.id}: không hiểu điều kiện lọc “${d.loc.phong || d.loc.tinh_trang}” — để nguyên, hãy tự điền.`); continue; }
      const kq = thongKe(loc), nhom = NHOM.includes(d.nguon);
      const ds = d.nguon === "viec" ? kq.ds : d.nguon === "ton_dong" ? kq.thong_ke.ton_dong.map((t) => ({ ...kq.ds.find((r) => r.id === t.id), ...t })) : kq.thong_ke[d.nguon];
      if (!nhom) for (const r of ds) if (r.do_mat === "han-che") matTrongTep.add(r.id);
      dienBang({ mau, x, d: { ...d, tieuDe: hetTieuDe(x, d.tieuDe, (v) => truongCua(v, T.cot)) }, ds, so: kq.thong_ke.so, nhom, phong: nen.phong, canhBao, ghi });
      daDien.push({ o: `Bảng ${x.ten ?? x.id}`, gia_tri: `${ds.length} ${nhom ? (d.nguon === "theo_phong" ? "phòng, ban" : "người") : "nhiệm vụ"}`, nguon: "Sổ công việc", bang: true });
    }

    if (!daDien.length) throw loi("Không nhận ra chỗ cần điền trong mẫu. Mẫu cần có dòng tiêu đề cột (ví dụ STT, Nội dung công việc, Phòng chủ trì, Hạn) hoặc đánh dấu chỗ điền như {da_giao}, {hoan_thanh}, {ton_dong}, {ky}.", 422);

    // 4) Số có sẵn trong mẫu mà máy không thay — người dùng phải tự soát.
    const conLai = [...new Set(soCu.filter((x) => !daThay.has(x.nut)).map((x) => x.v.slice(0, 60)))];
    const giuNguyen = conLai.length > 40 ? [...conLai.slice(0, 40), `… và ${conLai.length - 40} chỗ khác`] : conLai;
    const cham = [...mau.doan.filter((x) => !daCham.has(x.id)).map((x) => x.chu())].filter((x) => /\.{4,}|…{2,}/.test(x));
    for (const x of cham.slice(0, 8)) trong.push(`Chỗ chấm chưa điền: “${x.slice(0, 60)}”`);
    if (mau.coBieuDo) canhBao.push("Biểu đồ có sẵn trong mẫu CHƯA được cập nhật — hãy sửa tay.");
    if (matTrongTep.size) canhBao.unshift(`Tệp có ${matTrongTep.size} nhiệm vụ mức “chỉ Chủ tịch” — cân nhắc trước khi gửi hoặc trình chiếu.`);
    if (bo.length) canhBao.push(`Bỏ qua ${bo.length} chỗ trợ lý AI đề xuất không đúng quy tắc.`);

    const ra = mau.ket();
    const ten = `theo-mau-${slug(tenTep.replace(/\.[a-z]+$/i, ""), 30)}-${hom}-${createHash("sha256").update(ra).digest("hex").slice(0, 8)}-u${n.id}.${duoi}`;
    const dir = join(goc, "OUTPUT", n.ma_don_vi, "bo-nao-tra-cuu");
    mkdirSync(dir, { recursive: true });
    writeFileSync(join(dir, ten), ra);
    nhatKy.ghi(db, { maDonVi: n.ma_don_vi, nguoiId: n.id, loai: "bo-nao.theo-mau", doiTuong: duoi });
    return { ten, kich_thuoc: ra.length, dinh_dang: duoi, tai_url: `/api/bo-nao/tep?ten=${ten}&tai=1`, ky: kyNhan, phong: phongHoi?.ten ?? null, han_che: xemHanChe(n),
      da_dien: daDien.slice(0, 80), de_trong: [...new Set(trong)].slice(0, 30), giu_nguyen: giuNguyen, canh_bao: canhBao };
  }

  // Từ cửa sổ chat (có `phien`): lưu lượt điền và tệp kết quả vào phiên.
  async function dienVaLuu(n, b = {}) {
    const r = await dien(n, b);
    if (b.phien === undefined) return r;
    const moi = kho.ghiTin(n, { phien: b.phien, cau: b.hien ?? b.cau, loai: "mau", duLieu: r, hanChe: r.han_che });
    const the = kho.ghiTep(moi.tin, { loai: "mau", ten: r.ten, dinh_dang: r.dinh_dang, kich_thuoc: r.kich_thuoc });
    db.prepare("UPDATE bn_tin SET du_lieu = ? WHERE id = ?").run(JSON.stringify({ ...r, tai_url: the.tai_url }), moi.tin);
    return { ...r, tai_url: the.tai_url, ...moi };
  }
  route("POST", "/api/bo-nao/theo-mau", ({ nguoi, body }) => dienVaLuu(nguoi, body));
}

