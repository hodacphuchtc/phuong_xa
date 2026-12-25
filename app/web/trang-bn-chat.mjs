// Cửa sổ chat của tab Bộ não: hỏi → ý chính có nguồn → xuất HTML/Word/PDF/PowerPoint; đính kèm tệp/link → tự phân loại, nạp bộ não.
import { h, get, post, thongBao, loiHien } from "/ui.mjs";
import { khungPhien } from "/bn-phien.mjs";
import { thanhXuat } from "/trang-cv-bc.mjs";
import { LA_MAU, HOI_THEO_MAU, theMau, theTep } from "/trang-bn-mau.mjs";
import { dinhDangYeuCau, chiXinTep, chuDe } from "/bn-yeu-cau.mjs";

const LOAI = { "van-ban": "Văn bản", "bao-cao": "Báo cáo", lich: "Lịch", "cong-viec": "Công việc", "mau-bieu": "Biểu mẫu", "ghi-chep": "Ghi chép" };
const TOI_DA_BYTE = 20 * 1048576, TOI_DA_TEP = 10;
const docTep = (f) => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(String(r.result).split(",")[1] ?? ""); r.onerror = no; r.readAsDataURL(f); });
const NAP = /^\s*(?:nạp|nap|ghi nhớ|ghi nho|nhớ|lưu bộ não)\s*[:：]\s*([\s\S]+)$/i, LINK = /^\s*(https?:\/\/\S+)\s*$/i;
let nho = { ai: null, khung: null }; // giữ hội thoại khi chuyển trang; đổi tài khoản thì xóa sạch

// Một nút 📎 cho mọi việc đính kèm. Hai việc khác nhau (nạp = lưu vào bộ não, mẫu = không lưu) nên người dùng chọn rõ, máy không đoán.
// Ai không có quyền nạp thì nút mở thẳng ô chọn biểu mẫu.
function nutKep(duocNap, napTep, chonMauTep) {
  const nhanNut = duocNap ? "Đính kèm tệp" : "Điền theo biểu mẫu";
  let bang = null;
  const dong = () => { bang?.remove(); bang = null; if (duocNap) nut.setAttribute("aria-expanded", "false"); document.removeEventListener("click", ngoai); document.removeEventListener("keydown", phim); };
  const ngoai = (e) => { if (!boc.contains(e.target)) dong(); };
  const phim = (e) => { if (e.key === "Escape") { dong(); nut.focus(); } };
  const muc = (bieuTuong, ten, giaiThich, lam) => h("button", { type: "button", class: "bnc-muc", on: { click: () => { dong(); lam(); } } },
    h("span", { "aria-hidden": "true" }, bieuTuong), h("span", {}, h("b", {}, ten), h("small", {}, giaiThich)));
  const mo = () => {
    if (!duocNap) return chonMauTep();
    if (bang) return dong();
    bang = h("div", { class: "bnc-bang", role: "group", "aria-label": nhanNut },
      muc("📄", "Nạp tài liệu vào bộ não", "Tự phân loại và lưu lại để hỏi đáp", napTep),
      muc("📋", "Điền theo biểu mẫu", "Tệp mẫu Word, Excel, PowerPoint — không lưu vào bộ não", chonMauTep));
    boc.append(bang); nut.setAttribute("aria-expanded", "true");
    document.addEventListener("click", ngoai); document.addEventListener("keydown", phim);
  };
  const nut = h("button", { class: "btn ph bnc-kep", type: "button", "aria-label": nhanNut, title: nhanNut, "aria-expanded": duocNap ? "false" : null, on: { click: mo } }, "📎");
  const boc = h("div", { class: "bnc-them" }, nut);
  return boc;
}

export function khungChat(toi, { sauKhiNap } = {}) {
  if (nho.ai === toi.id && nho.khung) { nho.sauKhiNap = sauKhiNap; return nho.khung; }
  nho = { ai: toi.id, khung: null, sauKhiNap };
  const duocNap = toi.quyen.nhapLieu, laChuTich = toi.vai_tro === "chu_tich";
  let phienId = 0, ds = null; // phiên đang mở (0 = phiên mới, máy chủ tạo khi gửi câu đầu)
  const chao = () => h("div", { class: "bong b" }, duocNap
    ? "Hỏi về văn bản, ghi chép trong bộ não — trả lời luôn kèm nguồn. Bấm 📎 để chọn việc: nạp tài liệu vào bộ não (kéo thả cũng được), hoặc điền theo biểu mẫu — chọn tệp Word, Excel, PowerPoint mẫu rồi nói yêu cầu (ví dụ “thống kê quý 4 theo mẫu”)."
    : "Hỏi về văn bản, ghi chép trong bộ não — trả lời luôn kèm nguồn.");
  const log = h("div", { class: "bnc-log", "aria-live": "polite" }, chao());
  const tep = [], dsTep = h("div", { class: "bnc-tep" });
  let mau = null; // biểu mẫu đang dùng để điền (không nạp vào bộ não)
  const dsMau = h("div", { class: "bnc-tep" });
  const veMau = () => dsMau.replaceChildren(...(mau ? [h("span", { class: "bnc-the" }, "📋 Mẫu đang dùng: " + mau.name, h("button", { type: "button", "aria-label": "Bỏ mẫu này", on: { click: () => { mau = null; veMau(); } } }, "✕"))] : []));
  const datMau = (f) => { if (!f) return; if (!LA_MAU.test(f.name)) return thongBao("Mẫu phải là tệp Word (.docx), Excel (.xlsx) hoặc PowerPoint (.pptx).", "loi"); if (f.size > 8 * 1048576) return thongBao("Tệp mẫu tối đa 8 MB.", "loi"); mau = f; mauMoi = true; veMau(); };
  let mauMoi = false; // vừa chọn mẫu, chưa điền lần nào
  const chonMau = h("input", { type: "file", accept: ".docx,.xlsx,.pptx", hidden: true, on: { change: () => { datMau(chonMau.files[0]); chonMau.value = ""; o.focus(); } } });
  let dangHoiTren = []; // ghi chú vừa đính kèm: các lượt hỏi sau vẫn hỏi trên đó tới khi bấm ✕
  const dsDang = h("div", { class: "bnc-tep" });
  const veDang = () => dsDang.replaceChildren(...(dangHoiTren.length ? [h("span", { class: "bnc-the" }, "Đang hỏi trên: " + dangHoiTren.map((x) => x.tep).join(", "), h("button", { type: "button", "aria-label": "Thôi hỏi trên tệp này", on: { click: () => { dangHoiTren = []; veDang(); } } }, "✕"))] : []));
  const loai = h("select", { "aria-label": "Tìm trong loại" }, h("option", { value: "" }, "Tìm trong: tất cả"), Object.entries(LOAI).map(([v, t]) => h("option", { value: v }, t)));
  const mat = h("select", { "aria-label": "Ai được xem nội dung nạp" }, laChuTich ? h("option", { value: "han-che" }, "🔒 Nạp: chỉ Chủ tịch") : null, h("option", { value: "noi-bo" }, "👥 Nạp: chung đơn vị"));
  const o = h("textarea", { rows: 1, maxlength: 20000, placeholder: "Hỏi bộ não…", title: "Enter để gửi, Shift+Enter xuống dòng", "aria-label": "Câu hỏi" });
  const veTep = () => dsTep.replaceChildren(...tep.map((f, i) => h("span", { class: "bnc-the" }, "📄 " + f.name, h("button", { type: "button", "aria-label": `Bỏ ${f.name}`, on: { click: () => { tep.splice(i, 1); veTep(); } } }, "✕"))));
  const them = (fs) => { for (const f of fs) { if (tep.length >= TOI_DA_TEP) { thongBao(`Tối đa ${TOI_DA_TEP} tệp mỗi lần.`, "loi"); break; } if (f.size > TOI_DA_BYTE) { thongBao(`“${f.name}” quá lớn (tối đa 20 MB).`, "loi"); continue; } tep.push(f); } veTep(); };
  const chon = h("input", { type: "file", multiple: true, hidden: true, on: { change: () => { them([...chon.files]); chon.value = ""; } } });
  const nutGui = h("button", { class: "btn", type: "button", on: { click: () => gui() } }, "Gửi");

  const day = (e) => { log.append(e); log.scrollTop = log.scrollHeight; return e; };
  const bot = (...con) => h("div", { class: "bong b" }, ...con);

  function theNap(ten, r) {
    if (r.trung) return bot(h("b", {}, "✔ " + ten), " — đã có trong bộ não.");
    return bot(h("b", {}, "✔ Đã nạp " + ten), h("div", { class: "bnc-luong" },
      h("span", { class: "nguon" }, "Loại: " + (LOAI[r.loai] ?? r.loai)), (r.chu_de ?? []).map((c) => h("span", { class: "nguon" }, "Chủ đề: " + c)),
      (r.so_hieu ?? []).map((c) => h("span", { class: "nguon" }, "Số hiệu: " + c))), h("small", { class: "nho" }, "Lưu tại: " + r.duong_dan),
      r.doc_duoc === false ? h("div", { class: "bnc-canh" }, "⚠ " + r.ly_do + " Chưa tra cứu được theo nội dung tệp này.") : null);
  }
  // Nguồn ngoài (ADR-008): chỉ hiện nút khi máy chủ báo có. Luôn đứng SAU phần bộ não.
  const che = h("select", { "aria-label": "Phạm vi hỏi", hidden: true, on: { change: () => { canhNgoai.hidden = che.value !== "ngoai"; } } },
    h("option", { value: "" }, "🧠 Chỉ bộ não"), h("option", { value: "ngoai" }, "🌐 Bộ não + nguồn ngoài"));
  const canhNgoai = h("div", { class: "bnc-canh", hidden: true }, "⚠ Câu hỏi sẽ được gửi ra Internet. Số điện thoại, giấy tờ, email được che; TÊN NGƯỜI viết trơ KHÔNG che được — đừng ghi tên người hay nội dung nội bộ.");
  const coNoiDung = (r) => !!(r.y_chinh.length || r.ngoai?.tra_loi.length);
  const so = (ds, dau = "") => h("sup", {}, ds.map((s) => `[${dau}${s}]`).join(""));
  const theNgoai = (k) => h("div", { class: "bnc-ngoai" }, h("b", {}, "🌐 Nguồn ngoài — chưa xác thực"),
    k.tra_loi.length ? [k.tra_loi.map((d) => h("p", { class: "bnc-dap" }, d.cau, " ", so(d.nguon, "N"))),
      k.nguon.map((x) => h("div", { class: "bnc-link" }, `[N${x.so}] `, h("a", { href: x.url, target: "_blank", rel: "noopener noreferrer" }, x.tieu_de), h("small", { class: "nho" }, " · " + new URL(x.url).hostname))),
      h("small", { class: "nho" }, "Lấy từ Internet. Nếu khác với bộ não thì ưu tiên bộ não; hãy đối chiếu văn bản gốc trước khi dùng.")]
      : h("p", { class: "bnc-dap" }, "Không tìm được nguồn ngoài đáng dẫn cho câu hỏi này."));
  function ganXuat(the, r) {
    if (!coNoiDung(r)) return;
    const dsTao = the.querySelector(".bnc-files");
    dsTao.before(thanhXuat((dd) => post("/api/bo-nao/xuat", nguonXuat(r, dd)), ["html", "docx", "xlsx", "pptx", "pdf"], (x) => dsTao.append(theTep(x))));
  }
  async function hoiNgoai(the, r) {
    const cho = h("div", { class: "bnc-ngoai" }, h("i", { class: "quay-vong" }), " Đang tìm nguồn ngoài trên Internet… (có thể tới 1 phút)");
    the.querySelector(".bnc-files").before(cho); log.scrollTop = log.scrollHeight;
    try { r.ngoai = await post("/api/bo-nao/hoi-ngoai", { tin: r.tin }); cho.replaceWith(theNgoai(r.ngoai)); }
    catch (e) { cho.replaceWith(h("div", { class: "bnc-canh" }, "⚠ " + e.message)); }
    log.scrollTop = log.scrollHeight;
  }
  function theDap(r) {
    const duoi = () => [r.ngoai ? theNgoai(r.ngoai) : null, h("div", { class: "bnc-files" })];
    if (!r.y_chinh.length) return bot(h("b", {}, "Không có thông tin trong bộ não về câu hỏi này."), h("br"), h("small", { class: "nho" }, "Hãy đổi cách hỏi, bỏ lọc loại, hoặc nạp thêm tài liệu."), duoi());
    const than = r.tra_loi?.length
      ? [r.tra_loi.map((d) => h("p", { class: d.gach ? "bnc-dap gach" : "bnc-dap" }, d.cau, " ", so(d.nguon))), h("small", { class: "nho" }, "Trợ lý AI tổng hợp từ các trích dẫn bên dưới — hãy đối chiếu bản gốc trước khi dùng.")]
      : [h("b", {}, r.moi_nhat ? "Tài liệu mới nạp gần đây" : "Đoạn trích tìm được (chưa chắc trả lời đúng câu hỏi)"), h("ol", { class: "bnc-y" }, r.y_chinh.map((y) => h("li", {}, y.noi, " ", so([y.so]))))];
    return bot(than, r.ghi_chu_ai ? h("div", { class: "bnc-canh" }, "⚠ " + r.ghi_chu_ai) : null,
      h("details", {}, h("summary", {}, `Trích dẫn từ ${r.nguon.length} nguồn`), r.nguon.map((x) => h("div", { class: "bnc-nguon" }, h("span", { class: "nguon" }, `[${x.so}] ${x.thuoc}`), x.han_che ? h("span", { class: "nhan cao" }, "🔒 Chỉ Chủ tịch") : null,
        h("b", {}, x.tieu_de), x.doan.map((d) => h("p", {}, "“" + d + "”"))))), duoi());
  }

  const nguonXuat = (r, dd) => ({ ...(r.tin ? { tin: r.tin } : { ma: r.ma }), dinh_dang: dd });
  const ghiPhien = (r) => { if (r.phien_id) { phienId = r.phien_id; ds.lamMoi(); } return r; };
  const xoaTrang = () => {
    tep.length = 0; mau = null; mauMoi = false; dangHoiTren = []; cauTruoc = ""; dapCuoi = null; o.value = ""; che.value = ""; canhNgoai.hidden = true;
    veTep(); veMau(); veDang(); log.replaceChildren(chao());
  };
  function phienMoi() {
    if (dangGui) return thongBao("Đang xử lý câu vừa gửi — đợi một chút.", "loi");
    phienId = 0; xoaTrang(); ds.lamMoi(); o.focus();
  }
  async function moPhien(id) {
    if (dangGui) return thongBao("Đang xử lý câu vừa gửi — đợi một chút.", "loi");
    dangGui = true; nutGui.disabled = true;
    try {
      const p = await get(`/api/bo-nao/phien-chi-tiet?id=${id}`);
      xoaTrang(); phienId = p.id;
      for (const t of p.tin) {
        if (t.an) { day(bot("🔒 Một lượt có nội dung “chỉ Chủ tịch” đã được ẩn.")); dapCuoi = null; continue; }
        const r = t.du_lieu;
        day(h("div", { class: "bong u" }, t.cau));
        if (t.loai === "mau") { day(theMau(r)); dapCuoi = null; continue; }
        if (t.loai === "nap") { day(theNap(r.ten_hien, r)); dapCuoi = null; continue; }
        const the = day(theDap(r));
        ganXuat(the, { ...r, tin: t.id });
        for (const x of t.tep) (the.querySelector(".bnc-files") ?? the).append(theTep(x));
        cauTruoc = r.cau; dapCuoi = coNoiDung(r) ? { ...r, tin: t.id } : null;
      }
    } catch (e) { loiHien(e); }
    dangGui = false; nutGui.disabled = false; ds.lamMoi();
  }

  let dangGui = false, cauTruoc = "", dapCuoi = null; // câu trả lời gần nhất có nội dung, để “xuất file Word” dùng lại
  async function gui() {
    const cau = o.value.trim(), files = tep.splice(0);
    if (dangGui || (!cau && !files.length && !mauMoi)) { tep.push(...files); return; }
    // Nói “theo mẫu” mà tệp đính kèm là Office → tệp đó là MẪU, không nạp vào bộ não.
    if (HOI_THEO_MAU.test(cau)) { const i = files.findIndex((f) => LA_MAU.test(f.name)); if (i >= 0) datMau(files.splice(i, 1)[0]); }
    const dien = mau && (mauMoi || HOI_THEO_MAU.test(cau)) && !NAP.test(cau) && !LINK.test(cau);
    dangGui = true; nutGui.disabled = true; o.value = ""; veTep();
    day(h("div", { class: "bong u" }, cau || (dien ? "Điền theo mẫu" : "Đính kèm tệp"), files.map((f) => h("div", {}, "📎 " + f.name)), dien ? h("div", {}, "📋 " + mau.name) : null));
    const cho = day(bot(h("i", { class: "quay-vong" }), files.length ? " Đang đọc và phân loại tệp…" : dien ? " Đang đọc mẫu, thống kê và điền số liệu…" : " Đang tìm và tổng hợp câu trả lời…"));
    try {
      const vuaGui = [], lenh = NAP.exec(cau), link = LINK.exec(cau);
      for (const f of files) {
        try { const r = await post("/api/bo-nao/nap", { phien: phienId, do_mat: mat.value, ten_tep: f.name, tep_base64: await docTep(f) }); ghiPhien(r); vuaGui.push({ ten: r.ten, tep: f.name }); log.insertBefore(theNap(f.name, r), cho); }
        catch (e) { log.insertBefore(h("div", { class: "loi" }, `${f.name}: ${e.message}`), cho); }
      }
      if (vuaGui.length) { dangHoiTren = vuaGui; veDang(); dapCuoi = null; }
      if (dien) {
        day(theMau(ghiPhien(await post("/api/bo-nao/theo-mau", { phien: phienId, cau, ten_tep: mau.name, tep_base64: await docTep(mau) }))));
        mauMoi = false; dapCuoi = null;
      } else if (duocNap && (lenh || link)) {
        const noi = lenh ? lenh[1].trim() : link[1];
        const r = ghiPhien(await post("/api/bo-nao/nap", { phien: phienId, hien: cau.slice(0, 300), do_mat: mat.value, ...(LINK.test(noi) ? { link: noi } : { noi_dung: noi }) }));
        day(theNap(LINK.test(noi) ? "link" : "ghi chú", r)); dapCuoi = null;
      } else if (!files.length && dinhDangYeuCau(cau) && chiXinTep(cau)) {
        day(dapCuoi ? bot("Đã tạo tệp từ câu trả lời ở trên:", theTep(await post("/api/bo-nao/xuat", nguonXuat(dapCuoi, dinhDangYeuCau(cau)))))
          : bot("Chưa có câu trả lời để xuất. Hãy hỏi nội dung trước, rồi gõ “xuất file Word”."));
      } else if (cau) {
        const yc = { cau: chuDe(cau).slice(0, 300), ghi_chu: dangHoiTren.map((x) => x.ten), moi: vuaGui.length > 0, loai: loai.value, truoc: cauTruoc };
        cauTruoc = yc.cau;
        const r = ghiPhien(await post("/api/bo-nao/hoi", { ...yc, phien: phienId, hien: cau })), the = day(theDap(r)), dd = dinhDangYeuCau(cau);
        if (che.value === "ngoai" && r.tin) await hoiNgoai(the, r);
        ganXuat(the, r);
        dapCuoi = coNoiDung(r) ? r : null;
        if (dd && coNoiDung(r)) { the.querySelector(".bnc-files").append(theTep(await post("/api/bo-nao/xuat", nguonXuat(r, dd)))); log.scrollTop = log.scrollHeight; }
      }
      if (files.length || lenh || link) nho.sauKhiNap?.();
    } catch (e) { day(h("div", { class: "loi" }, e.message)); if (!o.value) o.value = cau; }
    cho.remove(); dangGui = false; nutGui.disabled = false; log.scrollTop = log.scrollHeight;
  }
  o.addEventListener("keydown", (e) => { if (e.key === "Enter" && !e.shiftKey && !e.isComposing) { e.preventDefault(); gui(); } });

  ds = khungPhien({ moPhien, phienMoi, dangMo: () => phienId, khiTai: (r) => { che.hidden = !r.ngoai; if (che.hidden) { che.value = ""; canhNgoai.hidden = true; } } });
  const khung = h("section", { class: "card bnc", on: duocNap ? { dragover: (e) => { e.preventDefault(); khung.classList.add("keo"); }, dragleave: (e) => !khung.contains(e.relatedTarget) && khung.classList.remove("keo"),
    drop: (e) => { e.preventDefault(); khung.classList.remove("keo"); them([...e.dataTransfer.files]); } } : {} },
    h("h2", {}, "💬 Hỏi đáp với bộ não"), ds.thanh, h("div", { class: "bnc-than" }, ds.cot, h("div", { class: "bnc-chinh" }, log, dsDang, dsMau, dsTep,
    h("div", { class: "bnc-nhap" }, chon, chonMau, nutKep(duocNap, () => chon.click(), () => chonMau.click()), o, nutGui),
    h("div", { class: "bnc-loc" }, che, loai, duocNap ? mat : null), canhNgoai)));
  return (nho.khung = khung);
}
