// Hỏi–đáp trong tab Bộ não (PLAN 13): tìm theo quyền → trợ lý AI ghép câu trả lời (ADR-006, máy kiểm lại; hỏng thì trả bản trích) → xuất 4 định dạng.
// Đơn vị + quyền luôn lấy từ phiên. Xuất tài liệu KHÔNG nhận nội dung từ trình duyệt: máy chủ tìm lại theo quyền rồi mới dựng tệp.
import { existsSync, lstatSync, mkdirSync, readFileSync, realpathSync, statSync, writeFileSync } from "node:fs";
import { join, sep } from "node:path";
import { createHash, randomUUID } from "node:crypto";
import { tongHop } from "./tong-hop.mjs";
import { timNgoai } from "./nguon-ngoai.mjs";
import { kiemTraNap } from "../core/cong-do-mat.mjs";
import { goi } from "../core/dich-vu.mjs";
import { yeuCau, xemHanChe } from "../core/quyen.mjs";
import { duongVaultCuaNut } from "../core/duong-nao.mjs";
import { doanKhop } from "../core/vault.mjs";
import { homNay, dinhDangVN } from "../core/gio.mjs";
import * as nhatKy from "../core/nhat-ky.mjs";
import { DINH_DANG } from "../core/xuat/chung.mjs";
import { xuatTheoMau } from "../core/xuat/phuong/index.mjs";
import cfgNao from "./cau-hinh.mjs";
import { slug } from "./ghi-nho.mjs";
import { dangKyPhien } from "./phien.mjs";

const loi = (m, status = 400) => Object.assign(new Error(m), { status });
const DD_CHO_PHEP = ["html", "docx", "pdf", "pptx", "xlsx"];
const TEN_HOP_LE = /^[a-z0-9-]+-u\d+\.(html|docx|pptx|pdf|xlsx)$/;

export function tachTuKhoa(cau) {
  const bo = new Set(cfgNao.hoiDap.tuBo);
  let s = ` ${String(cau ?? "").normalize("NFC").toLowerCase().replace(/[^\p{L}\p{N}/-]+/gu, " ")} `;
  for (const cum of cfgNao.hoiDap.cumBo) s = s.replaceAll(` ${cum} `, " ");
  return [...new Set(s.split(/[^\p{L}\p{N}/-]+/u).filter((w) => w.length > 1 && !bo.has(w)))];
}

/** Câu hỏi kiểu “văn bản mới nhất / vừa nạp”: trả về từ khóa chủ đề còn lại, hoặc null nếu không phải kiểu đó. */
export function hoiMoiNhat(cau) {
  const M = cfgNao.hoiDap.moiNhat, s = String(cau ?? "").normalize("NFC").toLowerCase();
  if (!M.cum.some((c) => s.includes(c))) return null;
  const bo = new Set(M.tuBo);
  return { kws: tachTuKhoa(s).filter((w) => !bo.has(w)), vanBan: s.includes("văn bản") };
}

const LY_DO = { "qua-gio": "trợ lý AI trả lời quá lâu", "dang-ban": "trợ lý AI đang bận", "khong-co-lenh": "máy chủ chưa gọi được trợ lý AI", "sai-dang": "trợ lý AI trả lời sai dạng" };

export function dangKyHoiDap({ db, route, goc }) {
  const H = cfgNao.hoiDap;

  // Ghi chú người dùng vừa đính kèm: chỉ của đơn vị mình, đúng mức được xem, tệp nằm trong vault.
  function ghiChuDinhKem(n, tens, kws, moi, soDoan) {
    const vault = duongVaultCuaNut(db, goc, n.ma_don_vi);
    if (!vault) return [];
    const g = realpathSync(vault), loc = xemHanChe(n) ? "" : " AND do_mat <> 'han-che'";
    const tim = db.prepare(`SELECT tieu_de, loai, duong_dan, do_mat, ngay_nap FROM bn_ghi_chu WHERE ma_don_vi = ? AND ten = ?${loc}`);
    return tens.slice(0, soDoan.toiDaTep ?? H.soTepDinhKem).flatMap((ten) => {
      const r = tim.get(n.ma_don_vi, String(ten)); if (!r) return [];
      const p = join(g, r.duong_dan);
      if (!existsSync(p) || lstatSync(p).isSymbolicLink() || !realpathSync(p).startsWith(g + sep)) return [];
      const body = readFileSync(p, "utf8").replace(/^---\n[\s\S]*?\n---\n/, "").replace(/^> .*$/m, "");
      let doan = kws.length ? doanKhop(body, kws, soDoan.moiNguon) : [];
      if (!kws.length || (moi && !doan.length)) { const da = new Set(doan.map((d) => d.noi)); doan = [...doan, ...doanKhop(body, [], soDoan.moiNguon).filter((d) => !da.has(d.noi))]; }
      if (!doan.length) return [];
      return [{ nguon: "Tệp/ghi chú vừa đính kèm", tieu_de: r.tieu_de, tep: r.duong_dan, loai_ghi_chu: r.loai, ngay: r.ngay_nap, do_mat: r.do_mat, doan }];
    });
  }

  // Câu hỏi “mới nhất / vừa nạp”: lấy theo sổ nạp của đơn vị (mới → cũ), đúng quyền.
  function moiNapGanDay(n, q, loai, soDoan) {
    const loc = xemHanChe(n) ? "" : " AND do_mat <> 'han-che'";
    const ds = db.prepare(`SELECT ten, loai FROM bn_ghi_chu WHERE ma_don_vi = ?${loc} ORDER BY id DESC LIMIT 200`).all(n.ma_don_vi);
    const loaiLoc = loai || (q.vanBan && ds.some((r) => r.loai === "van-ban") ? "van-ban" : null);
    const ten = ds.filter((r) => !loaiLoc || r.loai === loaiLoc).map((r) => r.ten);
    const kq = [];
    for (let k = 0; k < ten.length && kq.length < H.moiNhat.so; k++) {
      const [x] = ghiChuDinhKem(n, [ten[k]], q.kws, false, soDoan);
      const can = q.kws.length === 2 ? 2 : Math.ceil(q.kws.length / 2); // có chủ đề: một câu phải trúng ít nhất nửa số từ khóa
      if (x && (!can || x.doan.some((d) => d.diem >= can))) kq.push({ ...x, nguon: "Mới nạp vào bộ não" });
    }
    return kq;
  }

  // Tìm theo quyền → { c, ds, moiNhat }. `soDoan`: số câu lấy mỗi nguồn (bản trích cần ít, trợ lý cần nhiều hơn).
  function timNguon(n, { cau, ghi_chu, loai, moi, truoc } = {}) {
    yeuCau(n.vai_tro !== "quan_tri", "Quản trị hệ thống không tra cứu nội dung.");
    const c = String(cau ?? "").trim().slice(0, 300);
    if (!c) throw loi("Hãy nhập câu hỏi.");
    const soDoan = { moiNguon: cfgNao.hoiDap.ai.soDoanMoiNguon }, ten = Array.isArray(ghi_chu) ? ghi_chu : [];
    const q = hoiMoiNhat(c);
    let kws = q ? q.kws : tachTuKhoa(c);
    const moiNap = q && !ten.length ? moiNapGanDay(n, q, loai || null, soDoan) : [];
    if (q && !ten.length && !q.kws.length) return { c, ds: moiNap, moiNhat: true };
    if (!kws.length && !ten.length && truoc) kws = tachTuKhoa(truoc); // câu hỏi nối tiếp kiểu “nói rõ hơn”
    const dinhKem = moiNap.length ? moiNap : ghiChuDinhKem(n, ten, kws, moi === true, soDoan); // có chủ đề: mới nạp đứng trước, vẫn tìm cả kho chung
    const tim = kws.length ? goi("van-ban.tim", n, kws.join(" "), { loai: loai || null, soDoan: soDoan.moiNguon }) : [];
    const daCo = new Set(dinhKem.map((x) => x.tep));
    let gop = [...dinhKem, ...tim.filter((k) => !daCo.has(k.tep))].filter((k) => (!loai || k.loai_ghi_chu === loai) && (k.doan?.length || k.trich));
    const manh = (d) => d.diem >= 2; // hỏi đúng 2 âm tiết (một từ ghép như “giao thông”): câu chỉ trúng một nửa bị loại
    if (kws.length === 2 && gop.some((k) => k.doan?.some(manh))) gop = gop.map((k) => ({ ...k, doan: (k.doan ?? []).filter((d) => manh(d) || (moi === true && dinhKem.includes(k))) })).filter((k) => k.doan.length);
    return { c, ds: gop.slice(0, H.soNguon), moiNhat: moiNap.length > 0 };
  }

  // Bản trích theo luật (không AI): mỗi nguồn vài câu nguyên văn khớp nhất.
  function banTrich({ c, ds, moiNhat }) {
    const gon = ds.map((k) => ({ ...k, doan: moiNhat ? (k.doan ?? []).slice(0, 2) : [...(k.doan ?? [])].map((d, i) => ({ ...d, i })).sort((a, b) => b.diem - a.diem || a.i - b.i).slice(0, 3).sort((a, b) => a.i - b.i) }));
    const nguon = gon.map((k, i) => ({ so: i + 1, thuoc: k.nguon, tieu_de: k.tieu_de || k.tep || k.nguon, loai: k.loai_ghi_chu, ngay: k.ngay, han_che: !!k.chi_cho || ["mat", "han-che"].includes(k.do_mat), khong_gui: !!k.chi_cho,
      doan: k.doan.length ? k.doan.map((d) => d.noi) : [ds[i].trich] }));
    const thay = new Set();
    const yChinh = gon.flatMap((k, i) => k.doan.map((d) => ({ noi: d.noi, diem: d.diem, so: i + 1, thu: i })))
      .sort((a, b) => (moiNhat ? a.thu - b.thu : b.diem - a.diem || a.thu - b.thu))
      .filter((y) => { const k = y.noi.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim(); return !thay.has(k) && thay.add(k); })
      .slice(0, H.soYChinh).map(({ noi, so }) => ({ noi, so }));
    return { cau: c, y_chinh: yChinh, nguon };
  }

  // Trợ lý ghép câu trả lời. Đoạn “chỉ Chủ tịch” chỉ gửi khi CHÍNH Chủ tịch hỏi (phê duyệt 25/12/2026, ADR-006).
  async function traLoi(n, { ds, moiNhat }, r) {
    const cfg = H.ai, lenh = process.env.HOI_DAP_CLAUDE || cfg.lenh;
    if (!cfg.bat || lenh === "tat" || !r.nguon.length) return {};
    const duocGui = r.nguon.map((x, i) => ({ x, k: ds[i] })).filter(({ x }) => !x.khong_gui && (!x.han_che || (n.vai_that ?? n.vai_tro) === "chu_tich"));
    const bo = r.nguon.length - duocGui.length, ghiChuBo = bo ? `${bo} nguồn “chỉ Chủ tịch” không gửi cho trợ lý AI, xem ở phần trích dẫn.` : "";
    if (!duocGui.length) return { ghi_chu_ai: ghiChuBo };
    const nguon = duocGui.map(({ x, k }) => ({ so: x.so, tieu_de: x.tieu_de, loai: x.loai, ngay_nap: /^\d{4}-\d{2}-\d{2}/.test(x.ngay ?? "") ? dinhDangVN(x.ngay.slice(0, 10)) : undefined,
      trich: k.doan?.length ? k.doan.map((d) => d.noi) : x.doan }));
    nhatKy.ghi(db, { maDonVi: n.ma_don_vi, nguoiId: n.id, loai: "bo-nao.hoi-ai", doiTuong: `${nguon.length} nguồn${duocGui.some(({ x }) => x.han_che) ? ", có nội dung chỉ Chủ tịch" : ""}` }); // ghi TRƯỚC khi gửi, kể cả khi AI lỗi; không ghi nội dung
    try {
      const kq = await tongHop({ cau: r.cau, ghiChu: moiNhat ? "Các nguồn là tài liệu được nạp vào kho gần nhất, xếp từ mới đến cũ; ngay_nap là ngày nạp." : "", nguon, cfg, lenh });
      // Trợ lý đọc đủ nguồn mà không thấy câu trả lời → nói thẳng là không có, không bày đoạn trích lạc đề.
      if (!kq.doan.length && !kq.bo && !bo && !moiNhat) return { khong_co: true, y_chinh: [], nguon: [] };
      if (!kq.doan.length) return { ghi_chu_ai: `Trợ lý AI chưa viết được câu trả lời đủ căn cứ — dưới đây là trích nguyên văn. ${ghiChuBo}`.trim() };
      return { tra_loi: kq.doan, ghi_chu_ai: [kq.bo ? `Máy đã bỏ ${kq.bo} ý không đối chiếu được với nguồn.` : "", ghiChuBo].filter(Boolean).join(" ") };
    } catch (e) {
      return { ghi_chu_ai: `Lần này ${LY_DO[e.message] ?? "trợ lý AI không trả lời được"} — dưới đây là trích nguyên văn.` };
    }
  }

  const nho = new Map(); // mã lượt hỏi → kết quả đã hiện trên màn hình (để tệp xuất đúng y câu chữ); mất khi khởi động lại
  async function hoi(n, b = {}) {
    const t = timNguon(n, b), r = banTrich(t);
    Object.assign(r, await traLoi(n, t, r));
    r.moi_nhat = t.moiNhat;
    r.ma = randomUUID();
    nho.set(r.ma, { ai: n.id, vaiTro: n.vai_tro, xem: xemHanChe(n), luc: Date.now(), r });
    while (nho.size > 50) nho.delete(nho.keys().next().value);
    if (b.phien === undefined) return r; // chỉ cửa sổ chat mới lưu phiên
    return { ...r, ...kho.ghiTin(n, { phien: b.phien, cau: b.hien ?? b.cau, loai: "dap", duLieu: r, hanChe: r.nguon.some((x) => x.han_che) }) };
  }

  function moHinh(n, r, hom = homNay()) {
    const tenDv = db.prepare("SELECT ten FROM dv_don_vi WHERE ma = ?").get(n.ma_don_vi)?.ten ?? n.ma_don_vi;
    const ngay = (d) => (/^\d{4}-\d{2}-\d{2}/.test(d ?? "") ? dinhDangVN(d.slice(0, 10)) : "—");
    const rieng = r.nguon.some((x) => x.han_che), ai = !!r.tra_loi?.length, ngoai = r.ngoai?.tra_loi?.length ? r.ngoai : null;
    const y = ai ? r.tra_loi.map((d) => [d.cau, d.nguon.map((s) => `[${s}]`).join("")]) : r.y_chinh.map((d) => [d.noi, `[${d.so}]`]);
    const dong = y.map((d, i) => [String(i + 1), ...d]);
    return { tieu_de: "TỔNG HỢP TRA CỨU BỘ NÃO", don_vi: tenDv, ngay_lap: hom, ten_tep: `tra-cuu-${hom}-${slug(r.cau, 30)}`,
      phu_de: `Nội dung hỏi: “${r.cau}”${rieng ? " · CÓ NỘI DUNG CHỈ CHỦ TỊCH XEM" : ""}`,
      tom_tat: [["Ý chính", y.length], ["Tài liệu nguồn", r.nguon.length]], tieu_de_so: "Tổng quan", khong_nhan: true, chu_bang: 1400, dem_don_vi: "mục",
      chan: ngoai ? "Gồm phần từ bộ não và phần lấy từ Internet (chưa xác thực); ưu tiên bộ não, hãy đối chiếu bản gốc trước khi dùng"
        : ai ? "Trợ lý AI tổng hợp từ bộ não, có nguồn; hãy đối chiếu bản gốc trước khi dùng" : "Trích và cô đọng từ bộ não, có nguồn; hãy đối chiếu bản gốc trước khi dùng",
      muc: [
        { tieu_de: ai ? "I. Nội dung trả lời" : "I. Ý chính (cô đọng)", ghi_chu: "Số trong ngoặc vuông là nguồn ở mục II.", cot: ["STT", "Nội dung", "Nguồn"], rong: [0.07, 0.83, 0.1], hang: dong.length ? dong : [["—", "Không có thông tin trong bộ não về câu hỏi này.", ""]], so: y.length },
        { tieu_de: "II. Nguồn trích dẫn", ghi_chu: "Văn bản, ghi chú đã dùng.", cot: ["Số", "Tài liệu", "Thuộc kho", "Ngày"], rong: [0.07, 0.56, 0.24, 0.13], hang: r.nguon.map((x) => [`[${x.so}]`, x.tieu_de, x.thuoc, ngay(x.ngay)]), so: r.nguon.length },
        ...(ngoai ? [
          { tieu_de: "III. Nguồn ngoài (Internet) — chưa xác thực", ghi_chu: "Lấy từ Internet; nếu khác bộ não thì ưu tiên bộ não.", cot: ["STT", "Nội dung", "Nguồn"], rong: [0.07, 0.83, 0.1], hang: ngoai.tra_loi.map((d, i) => [String(i + 1), d.cau, d.nguon.map((s) => `[N${s}]`).join("")]), so: ngoai.tra_loi.length },
          { tieu_de: "IV. Đường dẫn nguồn ngoài", ghi_chu: "Mở đường dẫn để đối chiếu.", cot: ["Số", "Trang", "Đường dẫn"], rong: [0.07, 0.38, 0.55], hang: ngoai.nguon.map((x) => [`[N${x.so}]`, x.tieu_de, x.url]), so: ngoai.nguon.length },
        ] : []),
      ].filter((m) => m.hang.length) };
  }

  const thuMuc = (ma) => join(goc, "OUTPUT", ma, "bo-nao-tra-cuu");
  const ghiTepDia = (ma, ten, noi) => { mkdirSync(thuMuc(ma), { recursive: true }); writeFileSync(join(thuMuc(ma), ten), noi); };
  const dungTep = (n, r, ngay, dd) => xuatTheoMau(goc, n.ma_don_vi, moHinh(n, r, ngay), dd);
  const lenhAi = () => process.env.HOI_DAP_CLAUDE || H.ai.lenh;
  const coNgoai = () => !!H.ngoai?.bat && lenhAi() !== "tat";
  const kho = dangKyPhien({ db, route, goc, dungTep, ghiTepDia, coNgoai });
  const tenGoc = (n, mo) => `${mo.ten_tep}-${createHash("sha256").update(JSON.stringify(mo)).digest("hex").slice(0, 8)}-u${n.id}`;

  // Xuất từ lượt đã lưu: dùng đúng ngày của lượt hỏi; bản xem HTML chỉ dựng khi bấm xem.
  async function xuatTuPhien(n, b) {
    const t = kho.tinCua(n, b.tin), r = JSON.parse(t.du_lieu), dd = b.dinh_dang;
    if (t.loai !== "dap" || !(r.y_chinh.length || r.ngoai?.tra_loi.length)) throw loi("Không có nội dung để xuất.", 422);
    const mo = moHinh(n, r, t.ngay), ten = `${tenGoc(n, mo)}.${dd}`;
    ghiTepDia(n.ma_don_vi, ten, await dungTep(n, r, t.ngay, dd));
    nhatKy.ghi(db, { maDonVi: n.ma_don_vi, nguoiId: n.id, loai: "bo-nao.xuat", doiTuong: dd });
    return kho.ghiTep(t.id, { loai: "xuat", ten, dinh_dang: dd, kich_thuoc: statSync(join(thuMuc(n.ma_don_vi), ten)).size, tieu_de: mo.tieu_de });
  }
  async function xuat(n, b = {}) {
    if (!DD_CHO_PHEP.includes(b.dinh_dang)) throw loi("Định dạng phải là html, docx, pdf, pptx hoặc xlsx.");
    yeuCau(n.vai_tro !== "quan_tri", "Quản trị hệ thống không tra cứu nội dung.");
    if (b.tin) return xuatTuPhien(n, b);
    let r;
    if (b.ma) { // chỉ chủ lượt hỏi, và quyền xem chưa đổi
      const c = nho.get(String(b.ma));
      if (!c || c.ai !== n.id || c.vaiTro !== n.vai_tro || c.xem !== xemHanChe(n) || Date.now() - c.luc > 3600000) throw loi("Câu trả lời này đã cũ — hãy hỏi lại rồi xuất.", 410);
      r = c.r;
    } else r = banTrich(timNguon(n, b));
    if (!r.y_chinh.length) throw loi("Không có nội dung tìm được để xuất.", 422);
    const mo = moHinh(n, r), goc_ = tenGoc(n, mo), dir = thuMuc(n.ma_don_vi), dd = b.dinh_dang;
    mkdirSync(dir, { recursive: true });
    const ten = `${goc_}.${dd}`, lap = (d) => xuatTheoMau(goc, n.ma_don_vi, mo, d);
    writeFileSync(join(dir, `${goc_}.html`), await lap("html")); // bản HTML luôn có để xem trên màn hình
    if (dd !== "html") writeFileSync(join(dir, ten), await lap(dd));
    nhatKy.ghi(db, { maDonVi: n.ma_don_vi, nguoiId: n.id, loai: "bo-nao.xuat", doiTuong: dd }); // không ghi nội dung câu hỏi
    const url = (t) => `/api/bo-nao/tep?ten=${t}`;
    return { ten, kich_thuoc: statSync(join(dir, ten)).size, dinh_dang: dd, tieu_de: mo.tieu_de, xem_url: url(dd === "pdf" ? ten : `${goc_}.html`), tai_url: `${url(ten)}&tai=1` };
  }

  // Nguồn ngoài cho MỘT lượt đã lưu: câu hỏi lấy từ máy chủ, không nhận chữ từ trình duyệt. Lỗi thì không lưu, hỏi lại được.
  const dangTim = new Map(); // lượt đang tìm → lời hứa, bấm hai lần không gọi hai lần
  async function hoiNgoai(n, b = {}) {
    yeuCau(n.vai_tro !== "quan_tri", "Quản trị hệ thống không tra cứu nội dung.");
    if (!coNgoai()) throw loi("Nguồn ngoài đang tắt.", 409);
    const t = kho.tinCua(n, b.tin);
    if (t.loai !== "dap") throw loi("Lượt này không hỏi được nguồn ngoài.", 422);
    const r = JSON.parse(t.du_lieu);
    if (r.ngoai) return r.ngoai;
    const cong = kiemTraNap({ do_mat: "noi-bo", noi_dung: r.cau });
    if (!cong.ok) throw loi("Câu hỏi có dấu hiệu nội dung mật — không gửi ra Internet.", 422);
    if (!dangTim.has(t.id)) dangTim.set(t.id, (async () => {
      nhatKy.ghi(db, { maDonVi: n.ma_don_vi, nguoiId: n.id, loai: "bo-nao.hoi-ngoai" }); // ghi TRƯỚC khi gửi; không ghi nội dung
      try {
        const kq = await timNgoai({ cau: r.cau, hom: dinhDangVN(homNay()), cfg: H.ngoai, lenh: lenhAi() });
        kho.capNhatTin(t.id, { ...JSON.parse(kho.tinCua(n, t.id).du_lieu), ngoai: kq });
        return kq;
      } catch (e) {
        throw loi(`Chưa lấy được nguồn ngoài (${LY_DO[e.message] ?? "trợ lý AI không trả lời được"}). Phần bộ não ở trên vẫn dùng được.`, 422);
      } finally { dangTim.delete(t.id); }
    })());
    return dangTim.get(t.id);
  }

  function tep(n, ten) {
    yeuCau(n.vai_tro !== "quan_tri", "Không có quyền.");
    if (!TEN_HOP_LE.test(ten ?? "") || !ten.endsWith(`-u${n.id}.${ten.split(".").pop()}`)) throw loi("Không tìm thấy tệp (hoặc không phải của bạn).", 404);
    const p = join(thuMuc(n.ma_don_vi), ten);
    if (!existsSync(p)) throw loi("Tệp không còn — hãy tạo lại.", 404);
    return { _bin: readFileSync(p), _loai: DINH_DANG[ten.split(".").pop()].loai, _ten: ten };
  }

  route("POST", "/api/bo-nao/hoi", ({ nguoi, body }) => hoi(nguoi, body));
  route("POST", "/api/bo-nao/hoi-ngoai", ({ nguoi, body }) => hoiNgoai(nguoi, body));
  route("POST", "/api/bo-nao/xuat", ({ nguoi, body }) => xuat(nguoi, body));
  route("GET", "/api/bo-nao/tep", ({ nguoi, query }) => tep(nguoi, query.ten));
  return kho;
}
