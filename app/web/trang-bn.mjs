import { h, get, post, thongBao, loiHien, dangKyTrang } from "/ui.mjs";

// ---------- Nạp vào bộ não (chat · giọng nói · tệp · link) + Google Drive + tra cứu ----------
const NHAN_LOAI = { "van-ban": "Văn bản", "bao-cao": "Báo cáo", lich: "Lịch", "cong-viec": "Công việc", "mau-bieu": "Biểu mẫu", "ghi-chep": "Ghi chép" };
const VN = (s) => (s ? s.split("-").reverse().join("/") : "");
const luc = (iso) => { if (!iso) return "—"; const d = new Date(iso); return Number.isNaN(d.getTime()) ? iso : d.toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" }) + " " + VN(iso.slice(0, 10)); };
const docTep = (f) => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(String(r.result).split(",")[1] ?? ""); r.onerror = no; r.readAsDataURL(f); });
const LA_LINK = /^\s*(https?:\/\/\S+)\s*$/i;

// Dùng chung cho cửa sổ chat: "nạp: …", "ghi nhớ …" hoặc chỉ một đường link → nạp thẳng vào bộ não. Trả null nếu KHÔNG phải lệnh nạp.
export async function napTuChat(cau) {
  const m = /^\s*(?:nạp|nap|ghi nhớ|ghi nho|nhớ|lưu bộ não)\s*[:：]\s*([\s\S]+)$/i.exec(cau), l = LA_LINK.exec(cau);
  if (!m && !l) return null;
  const body = l ? { link: l[1] } : /^https?:\/\/\S+$/i.test(m[1].trim()) ? { link: m[1].trim() } : { noi_dung: m[1].trim() };
  const r = await post("/api/bo-nao/nap", body);
  return r.trung ? `Nội dung này đã có trong bộ não: ${r.duong_dan}` : `Đã nạp vào bộ não → ${r.duong_dan}${r.chu_de.length ? ` (chủ đề: ${r.chu_de.join(", ")})` : ""}.`;
}

dangKyTrang("bo-nao", async (toi) => {
  const duocNap = toi.quyen.nhapLieu, laChuTich = toi.vai_tro === "chu_tich";
  const vung = h("div", { class: "bn" });
  const ket = h("div", { class: "bn-ket" });
  const them = (ok, noi) => ket.prepend(h("div", { class: "bn-dong " + (ok ? "ok" : "loi") }, h("b", {}, ok ? "✔ " : "✖ "), noi));

  // ----- Nạp: MỘT ô theo cách người dùng chọn (Gõ/Nói · Link · Tệp) + 2 mức: Chung / Chỉ Chủ tịch -----
  let cheDo = "chu", mat = laChuTich ? "han-che" : "noi-bo"; // mặc định: chỉ Chủ tịch xem
  const o = h("textarea", { rows: 5, placeholder: "Gõ, hoặc bấm micro 🎙 trên bàn phím điện thoại để nói: ý kiến chỉ đạo, ghi chép cuộc họp, điều cần nhớ…" });
  const lk = h("input", { type: "url", inputmode: "url", placeholder: "Dán link bài báo / văn bản (https://…)" });
  const tep = h("input", { type: "file", multiple: true, accept: ".txt,.md,.csv,.docx,.doc,.rtf,.odt,.pdf,.html,.htm,.jpg,.jpeg,.png,.xlsx" });
  // Nhận giọng nói ngay trong trang chỉ chạy ổn trên máy tính/Android Chrome; iPhone/iPad (Safari, Chrome iOS) KHÔNG dùng được → dùng micro trên bàn phím điện thoại.
  const SR = /iPhone|iPad|iPod/i.test(navigator.userAgent) ? null : (window.SpeechRecognition ?? window.webkitSpeechRecognition);
  const GOI_Y_MIC = "Trang web chưa dùng được micro trên máy này. Hãy bấm biểu tượng micro 🎙 trên bàn phím điện thoại để nói.";
  let nhan = null;
  const mic = SR ? h("button", { class: "btn ph bn-mic", type: "button", "aria-pressed": "false", on: { click: () => {
    if (nhan) { nhan.stop(); return; }
    nhan = new SR(); nhan.lang = "vi-VN"; nhan.interimResults = false; nhan.continuous = true;
    nhan.onresult = (e) => { for (let i = e.resultIndex; i < e.results.length; i++) if (e.results[i].isFinal) o.value = (o.value ? o.value + " " : "") + e.results[i][0].transcript.trim(); };
    nhan.onend = () => { nhan = null; mic.setAttribute("aria-pressed", "false"); mic.classList.remove("dang"); mic.textContent = "🎤 Bấm để nói"; };
    nhan.onerror = () => thongBao(GOI_Y_MIC, "loi");
    nhan.start(); mic.setAttribute("aria-pressed", "true"); mic.classList.add("dang"); mic.textContent = "⏹ Dừng nói";
  } } }, "🎤 Bấm để nói") : null;
  const khung = { chu: h("div", { class: "bn-khung" }, o, mic), link: h("div", { class: "bn-khung" }, lk), tep: h("div", { class: "bn-khung" }, tep, h("p", { class: "nho" }, "Word, PDF, văn bản… (tối đa 20 MB mỗi tệp)")) };
  const tomTat = h("div", { class: "bn-tom" });
  const TEN_CHE = { chu: "gõ / nói", link: "link", tep: "tệp" }, TEN_MAT = { "han-che": "CHỈ CHỦ TỊCH xem", "noi-bo": "CHUNG (cả đơn vị xem)" };
  function capTomTat() { const dong = (nhan, gt) => h("div", { class: "bn-tom-d" }, h("small", {}, nhan), h("b", {}, gt)); tomTat.replaceChildren(dong("Cách nạp", TEN_CHE[cheDo]), dong("Ai được xem", TEN_MAT[mat])); }
  const nutChe = {};
  const chonChe = (k) => { cheDo = k; for (const [kk, n] of Object.entries(nutChe)) n.classList.toggle("on", kk === k); for (const [kk, f] of Object.entries(khung)) f.hidden = kk !== k; capTomTat(); };
  const theChon = (bieu, ten, mota, lop) => [h("span", { class: "bn-bieu " + lop }, bieu), h("b", {}, ten), h("small", {}, mota)];
  const tabs = h("div", { class: "bn-chon c3", role: "tablist" }, [["chu", "✍️", "Gõ / Nói", "Viết hoặc nói", "xanh"], ["link", "🔗", "Link", "Dán đường dẫn", "ngoc"], ["tep", "📎", "Tệp", "Word, PDF…", "vang"]].map(([k, ic, t, mt, lop]) => (nutChe[k] = h("button", { type: "button", role: "tab", on: { click: () => chonChe(k) } }, ...theChon(ic, t, mt, lop)))));
  const nutMat = {};
  const chonMat = (k) => { mat = k; for (const [kk, n] of Object.entries(nutMat)) n.classList.toggle("on", kk === k); capTomTat(); };
  const matChon = h("div", { class: "bn-chon doc", role: "group", "aria-label": "Ai xem được" }, [["han-che", "🔒", "Chỉ Chủ tịch", "Mặc định · riêng tư", "do"], ["noi-bo", "👥", "Chung", "Cả đơn vị cùng xem", "ngoc"]].filter(([k]) => laChuTich || k === "noi-bo").map(([k, ic, t, mt, lop]) => (nutMat[k] = h("button", { type: "button", on: { click: () => chonMat(k) } }, ...theChon(ic, t, mt, lop)))));
  const nutNap = h("button", { class: "btn lon", on: { click: nap } }, "⚡ Nạp ngay");
  async function nap() {
    const files = [...tep.files];
    const coChu = cheDo === "chu" && o.value.trim(), coLink = cheDo === "link" && lk.value.trim(), coTep = cheDo === "tep" && files.length;
    if (!coChu && !coLink && !coTep) { thongBao(cheDo === "chu" ? "Hãy gõ hoặc nói nội dung." : cheDo === "link" ? "Hãy dán link." : "Hãy chọn tệp.", "loi"); return; }
    nutNap.disabled = true; nutNap.textContent = "Đang nạp…";
    const gui = async (ten, body) => { try { const r = await post("/api/bo-nao/nap", { do_mat: mat, ...body }); them(true, r.trung ? ten + ": đã có trong bộ não" : ten + " → " + r.duong_dan); return true; } catch (e) { them(false, ten + ": " + e.message); return false; } };
    if (coChu && await gui("Ghi chú", { noi_dung: o.value })) o.value = "";
    if (coLink && await gui("Link", { link: lk.value.trim() })) lk.value = "";
    if (coTep) { let hong = 0; for (const f of files) if (!(await gui(f.name, { ten_tep: f.name, tep_base64: await docTep(f) }))) hong++; if (!hong) tep.value = ""; }
    nutNap.disabled = false; nutNap.textContent = "⚡ Nạp ngay";
    capNhatGanDay();
  }
  chonChe("chu"); chonMat(mat);
  const buoc = (so, ten, mota) => h("div", { class: "bn-buoc" }, h("span", { class: "bn-so" }, so), h("div", {}, h("h3", {}, ten), h("small", {}, mota)));
  const oNap = duocNap ? h("section", { class: "card bn-the bn-nap" }, h("h2", {}, "🧠 Nạp vào bộ não — 3 bước"),
    h("div", { class: "bn-3b" }, h("div", { class: "bn-b" }, buoc("1", "Nhập thông tin", "Chọn cách đưa vào, rồi nhập"), tabs, khung.chu, khung.link, khung.tep),
    h("div", { class: "bn-b" }, buoc("2", "Ai được xem?", laChuTich ? "Mặc định riêng tư, chọn Chung nếu cả đơn vị xem" : "Thông tin nạp dùng chung trong đơn vị"), matChon),
    h("div", { class: "bn-b" }, buoc("3", "Xác nhận & nạp", "Kiểm tra lại rồi bấm nạp"), tomTat, nutNap)), ket) : h("div", { class: "card rong" }, "Tài khoản này chỉ được tra cứu bộ não.");

  // ----- Google Drive: dán link thư mục → nạp ngay (và tự nạp 4:00 sáng) -----
  const oLink = h("input", { type: "url", inputmode: "url", placeholder: "Dán link thư mục Google Drive (drive.google.com/drive/folders/…)" });
  const boDrive = h("div", {}), nutDrive = h("button", { class: "btn ngoc lon", on: { click: dongBo } }, "⚡ Nạp ngay từ Drive");
  const nutLuu = h("button", { class: "btn ph", type: "button", on: { click: luuLienKet } }, "Lưu liên kết");
  async function luuLienKet() {
    try { const r = await post("/api/bo-nao/drive-lien-ket", { url: oLink.value.trim() }); thongBao(r.lien_ket ? "Đã lưu liên kết Drive." : "Đã gỡ liên kết Drive."); } catch (e) { loiHien(e); }
    await taiTrangThai();
  }
  async function taiTrangThai() {
    let t; try { t = await get("/api/bo-nao/trang-thai"); } catch { boDrive.replaceChildren(h("p", { class: "nho" }, "Không xem được trạng thái.")); return; }
    const l = t.lan_cuoi, lk = t.drive.lien_ket, ketNoi = t.drive.tren_may || t.drive.cong_khai?.ok || !!lk;
    if (document.activeElement !== oLink) oLink.value = lk?.url ?? "";
    boDrive.replaceChildren(
      ketNoi ? h("p", { class: "bn-trang" }, h("span", { class: "chip" }, "● Đã kết nối"), " ", h("b", {}, String(t.drive.cho)), " tệp đang chờ nạp")
        : h("p", { class: "bn-trang" }, h("span", { class: "nhan cao" }, t.drive.da_cau_hinh ? "Chưa đọc được thư mục Drive" : "Chưa kết nối — hãy dán link thư mục Drive")),
      h("p", { class: "nho" }, "Chia sẻ thư mục ở chế độ «Bất kỳ ai có liên kết» → «Người chỉnh sửa». Hệ thống tự đọc lúc 4:00 sáng mỗi ngày, hoặc bấm Nạp ngay. Tệp đã nạp được ghi nhớ nên không nạp lại."),
      l ? h("p", { class: "nho" }, "Lần gần nhất " + luc(l.ket_thuc ?? l.bat_dau) + " (" + (l.nguon === "cron" ? "tự động" : "bấm nút") + "): nạp " + l.da_nap + ", trùng " + l.trung + ", lỗi " + l.loi + "." + (l.ghi_chu ? " " + l.ghi_chu : "")) : h("p", { class: "nho" }, "Chưa chạy lần nào."));
    nutDrive.disabled = !ketNoi;
  }
  async function dongBo() {
    nutDrive.disabled = true; nutDrive.textContent = "Đang nạp…";
    try {
      const r = await post("/api/bo-nao/dong-bo");
      if (!r.da_cau_hinh) them(false, r.ghi_chu ?? "Chưa kết nối Drive.");
      else { them(r.loi === 0, "Drive: " + r.so_tep + " tệp mới — nạp " + r.da_nap + ", trùng " + r.trung + ", bỏ qua " + r.bo_qua + ", lỗi " + r.loi + "."); for (const c of r.chi_tiet.filter((x) => x.kieu === "loi" || x.kieu === "bo-qua")) them(false, c.tep + ": " + c.ly_do); }
    } catch (e) { loiHien(e); }
    nutDrive.textContent = "⚡ Nạp ngay từ Drive"; await taiTrangThai(); capNhatGanDay();
  }
  const oDrive = duocNap || toi.quyen.quanTri ? h("section", { class: "card bn-the" }, h("h2", {}, "☁️ Nạp từ Google Drive"),
    duocNap ? h("div", { class: "bn-lk" }, oLink, nutLuu) : null, boDrive, nutDrive) : null;

  // ----- Lịch sử nạp: 10 lần gần nhất · 1 / 2 / 3 tháng (tối đa 3 tháng; bộ não vẫn lưu mãi) -----
  const ganDay = h("div", {});
  let kGan = "10";
  const tabGan = {};
  const tabsGan = h("div", { class: "bn-ls-tab", role: "tablist" }, [["10", "10 lần gần nhất"], ["1", "1 tháng"], ["2", "2 tháng"], ["3", "3 tháng"]].map(([k, t]) => (tabGan[k] = h("button", { type: "button", role: "tab", class: k === kGan ? "on" : "", on: { click: () => { kGan = k; capNhatGanDay(); } } }, t))));
  async function capNhatGanDay() {
    if (!duocNap) return;
    for (const [k, b] of Object.entries(tabGan)) b.classList.toggle("on", k === kGan);
    try {
      const ds = await get("/api/bo-nao/gan-day?k=" + kGan);
      ganDay.replaceChildren(...(ds.length ? ds.map((r) => h("div", { class: "row" }, h("div", { class: "t" }, h("b", {}, r.tieu_de), h("br"), h("small", {}, luc(r.nap_luc) + " · " + (NHAN_LOAI[r.loai] ?? r.loai) + " · " + r.duong_dan)), r.do_mat === "han-che" ? h("span", { class: "nhan cao" }, "🔒 Chỉ Chủ tịch") : null)) : [h("div", { class: "rong" }, "Chưa có lần nạp nào trong khoảng này.")]));
    } catch (e) { ganDay.replaceChildren(h("div", { class: "loi" }, e.message)); }
  }

  // ----- Tra cứu (gõ hoặc nói) — ĐẶT ĐẦU TRANG -----
  // Nói = dùng micro TRÊN BÀN PHÍM điện thoại (chạy mọi trình duyệt, không cần cấp quyền cho trang web); chữ hiện ra thì tự tìm sau khi ngừng gõ/nói.
  let hen = null;
  const q = h("input", { type: "search", enterkeyhint: "search", autocomplete: "off", autocapitalize: "none", spellcheck: "false", placeholder: "Bấm vào đây rồi gõ hoặc nói…",
    on: { keydown: (e) => { if (e.key === "Enter") { clearTimeout(hen); q.blur(); tim(); } }, input: () => { clearTimeout(hen); if (q.value.trim().length >= 3) hen = setTimeout(tim, 1400); } } });
  const kq = h("div", {});
  let dangTim = 0;
  async function tim() {
    const cau = q.value.trim(); if (!cau) return;
    const luot = ++dangTim; kq.replaceChildren(h("div", { class: "rong" }, "Đang tìm…"));
    try { const r = await get("/api/tra-cuu?q=" + encodeURIComponent(cau)); if (luot !== dangTim) return; kq.replaceChildren(...(r.length ? r.map((k) => h("div", { class: "card", style: "margin-top:10px" }, h("span", { class: "nguon" }, "Nguồn: " + k.nguon), h("p", { style: "white-space:pre-wrap" }, "…" + k.trich + "…"))) : [h("div", { class: "rong" }, "Không tìm thấy. Hãy nạp thêm hoặc đổi từ khóa.")])); } catch (e) { kq.replaceChildren(h("div", { class: "loi" }, e.message)); }
  }

  vung.replaceChildren(h("h1", {}, "🧠 Bộ não"), h("p", { class: "sub" }, toi.don_vi + " · chỉ xem được bộ não đơn vị mình và kho văn bản chung"),
    h("section", { class: "card bn-the bn-tc" }, h("h2", {}, "🔎 Tra cứu trong bộ não"), h("div", { class: "bn-tim" }, q, h("button", { class: "btn", type: "button", on: { click: () => { clearTimeout(hen); tim(); } } }, "🔎 Tìm")), h("p", { class: "bn-goiy" }, "🎙 Muốn nói: bấm vào ô rồi chạm biểu tượng micro trên bàn phím điện thoại. Hệ thống tự tìm khi bạn ngừng nói."), kq),
    oNap, oDrive,
    duocNap ? h("section", { class: "card bn-the" }, h("h2", {}, "🕘 Lịch sử nạp"), tabsGan, ganDay) : null);
  await Promise.all([taiTrangThai(), capNhatGanDay()]);
  return vung;
});
