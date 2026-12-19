// Giao việc THEO FILE: (1) khung nhập tệp trong hộp "Giao nhiệm vụ mới"; (2) tab "Chờ duyệt" để Chủ tịch/Phó xem, sửa, duyệt đề xuất.
import { h, get, post, thongBao, loiHien, nhan, moc, quayNut, dangXuLy } from "/ui.mjs";

const DUOI = ".docx,.doc,.rtf,.odt,.pdf,.txt,.md,.xlsx,.csv,.pptx,.jpg,.jpeg,.png";
const TOI_DA_BYTE = 20 * 1024 * 1024, TOI_DA_TEP = 10;
const kb = (n) => (n > 1048576 ? `${(n / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`);
const docTepTho = (f) => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(String(r.result).split(",")[1] ?? ""); r.onerror = () => no(new Error("Không đọc được tệp.")); r.readAsDataURL(f); });
const docTep = (f) => dangXuLy(() => docTepTho(f));
const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const TT = { "dang-doc": ["⏳ AI đang phân tích…", "w"], xong: ["✅ Xong", "g"], loi: ["⚠️ Lỗi", "r"] };

// ---------- (1) Cách giao: Từng việc | Theo file ----------
export function ganCachGiao(hop, { toi, lamMoi }) {
  const form = hop.querySelector(".form"); if (!form || !toi.quyen.nhapLieu) return;
  const tep = []; // File[]
  const danhSach = h("div", { class: "gf-ds" }), tienTrinh = h("div", { class: "gf-tt" });
  const input = h("input", { type: "file", multiple: "", accept: DUOI, class: "gf-input", "aria-label": "Chọn tệp" });
  const veDs = () => danhSach.replaceChildren(...tep.map((f, i) => h("div", { class: "gf-tep" }, h("span", { class: "i3d" }, "📄"), h("div", { class: "t" }, h("b", {}, f.name), h("small", {}, kb(f.size))), h("button", { class: "btn nho ph", type: "button", on: { click: () => { tep.splice(i, 1); veDs(); } } }, "✕"))));
  const them = (fs) => { for (const f of fs) { if (tep.length >= TOI_DA_TEP) { thongBao(`Tối đa ${TOI_DA_TEP} tệp mỗi lần.`, "loi"); break; } if (f.size > TOI_DA_BYTE) { thongBao(`“${f.name}” quá lớn (tối đa 20 MB).`, "loi"); continue; } tep.push(f); } veDs(); };
  input.addEventListener("change", () => { them([...input.files]); input.value = ""; });
  const vung = h("div", { class: "gf-tha", tabindex: "0", role: "button", "aria-label": "Thả tệp vào đây hoặc bấm để chọn", on: { click: () => input.click(), keydown: (e) => (e.key === "Enter" || e.key === " ") && input.click(),
    dragover: (e) => { e.preventDefault(); vung.classList.add("keo"); }, dragleave: () => vung.classList.remove("keo"), drop: (e) => { e.preventDefault(); vung.classList.remove("keo"); them([...e.dataTransfer.files]); } } },
    h("span", { class: "i3d lon" }, "📥"), h("b", {}, "Thả tệp vào đây hoặc bấm để chọn"), h("small", {}, "Word · PDF · Excel/CSV · PowerPoint · ảnh chụp/bản quét (tối đa 10 tệp, mỗi tệp 20 MB)"));
  const mat = h("select", {}, [["noi-bo", "Chung (cả đơn vị)"], ["han-che", "Chỉ Chủ tịch"]].map(([v, t]) => h("option", { value: v }, t)));
  const goiY = h("textarea", { class: "cv-ghichu", rows: 2, maxlength: 400, placeholder: "Gợi ý cho người đọc (không bắt buộc), ví dụ: ưu tiên giao Công an phường cho việc an ninh…" });
  const ai = h("input", { type: "checkbox", checked: "" });
  mat.addEventListener("change", () => { ai.disabled = mat.value === "han-che"; if (ai.disabled) ai.checked = false; else ai.checked = true; });
  const nutDoc = h("button", { class: "btn", type: "button", on: { click: () => quayNut(nutDoc, "Đang đọc và phân tích…", chay) } }, "📥 Đọc và đề xuất");
  const panel = h("div", { class: "gf-panel", hidden: "" }, h("p", { class: "nho" }, "Hệ thống đọc tệp, tổng hợp thành các công việc và ĐỀ XUẤT phòng chủ trì, phối hợp, đầu mối, thời hạn. Kết quả nằm ở tab “Chờ duyệt” — Chủ tịch/Phó Chủ tịch xem, sửa rồi duyệt mới thành nhiệm vụ."),
    h("div", { class: "ngan gf-mau" }, h("b", {}, "Chưa có file? Tải file mẫu:"), h("a", { class: "btn nho ph", href: "/api/giao-file/mau?tai=1", download: "" }, "⬇ Bảng phân công (Excel)"), h("a", { class: "btn nho ph", href: "/ui/mau-xuat/mau-van-ban-giao-nhiem-vu.pdf", download: "" }, "⬇ Văn bản giao việc (PDF)")),
    vung, input, danhSach,
    h("div", { class: "form" }, h("label", {}, "Mức hạn chế", mat), h("label", { class: "full" }, "Gợi ý cho người đọc", goiY),
      h("label", { class: "cv-chon full" }, ai, "Dùng AI hỗ trợ đọc (tự tắt với mức hạn chế; tài liệu được ẩn danh hóa trước khi đọc)")),
    h("div", { class: "ngan cach" }, nutDoc), tienTrinh);
  async function chay() {
    if (!tep.length) return thongBao("Chưa chọn tệp nào.", "loi");
    tienTrinh.replaceChildren(); const dong = new Map(); const ids = [];
    const ve = (k, t, lop = "", ghi = "") => { let e = dong.get(k); if (!e) { e = h("div", { class: "gf-dong" }); dong.set(k, e); tienTrinh.append(e); } e.className = `gf-dong ${lop}`; e.replaceChildren(...[h("b", {}, k), h("span", {}, lop === "w" ? [h("i", { class: "quay-vong" }), t] : t), ghi ? h("small", {}, ghi) : null].filter(Boolean)); };
    for (const f of tep) {
      ve(f.name, "Đang đọc chữ…", "w");
      try {
        const r = (await post("/api/giao-file", { tep: [{ ten: f.name, tep_base64: await docTep(f) }], do_mat: mat.value, goi_y: goiY.value, dung_ai: ai.checked }))[0] ?? {};
        if (r.loi) ve(f.name, `⚠️ ${r.loi}`, "r"); else { ids.push(r.van_ban_id); ve(f.name, r.trang_thai === "dang-doc" ? `Đã đề xuất theo luật: ${r.so_de_xuat} · AI đang phân tích…` : `✅ ${r.so_de_xuat} đề xuất`, r.trang_thai === "dang-doc" ? "w" : "g"); r._ten = f.name; dong.get(f.name).dataset.id = r.van_ban_id; }
      } catch (e) { ve(f.name, `⚠️ ${e.message}`, "r"); }
    }
    tep.length = 0; veDs();
    const cuoi = () => { const tong = tienTrinh.querySelectorAll(".gf-dong.g").length; tienTrinh.append(h("div", { class: "ngan cach" }, h("button", { class: "btn ngoc", type: "button", on: { click: () => { hop.remove(); moc.chuyenTabCv?.("cho-duyet"); } } }, "👀 Xem các đề xuất chờ duyệt"), h("span", { class: "nho" }, tong ? "Đóng cửa sổ này cũng không sao — việc đọc vẫn chạy nền." : ""))); lamMoi?.(); };
    if (!ids.length) return;
    for (let i = 0; i < 150 && document.body.contains(tienTrinh); i++) {
      const st = await get(`/api/giao-file/trang-thai?ids=${ids.join(",")}`).catch(() => []);
      for (const s of st) { const e = tienTrinh.querySelector(`[data-id="${s.id}"]`); if (!e) continue; const k = s.ten_tep; const [t, lop] = TT[s.trang_thai] ?? ["", ""]; ve(k, s.trang_thai === "dang-doc" ? `${t} (đã có ${s.so_de_xuat} đề xuất theo luật)` : `${t}: ${s.so_de_xuat} đề xuất chờ duyệt`, lop === "r" ? "r" : s.trang_thai === "dang-doc" ? "w" : "g", s.ghi_chu ?? ""); dong.get(k).dataset.id = s.id; }
      if (!st.some((s) => s.trang_thai === "dang-doc")) break;
      await new Promise((ok) => setTimeout(ok, 2000));
    }
    if (document.body.contains(tienTrinh)) cuoi();
  }
  const chon = h("div", { class: "cv-khoi gf-chon", role: "tablist" });
  const nut = (k, t) => h("button", { type: "button", role: "tab", class: k === "viec" ? "on" : "", on: { click: () => { for (const b of chon.children) b.classList.toggle("on", b === nut2[k]); form.hidden = k !== "viec"; panel.hidden = k !== "file"; } } }, t);
  const nut2 = { viec: nut("viec", "✍️ Từng việc"), file: nut("file", "📥 Theo file") }; chon.append(nut2.viec, nut2.file);
  form.before(chon); form.after(panel);
}

// ---------- (2) Tab "Chờ duyệt" ----------
export async function tabChoDuyet({ toi, phongs, nhanSu, lamMoi }) {
  const ds = await get("/api/de-xuat-nv");
  const duoc = !!toi.quyen.duyetGiao, chon = new Set(), sua = {}; // sua[id] = giá trị đang chỉnh
  const goc = h("div", {});
  if (!ds.length) return h("div", { class: "card cach rong" }, "Chưa có đề xuất nào chờ duyệt. Dùng “+ Giao nhiệm vụ mới” → “Theo file” để nhập văn bản, bảng phân công…");
  const thanhCT = h("div", { class: "gf-thanh" });
  const capNhatThanh = () => { thanhCT.replaceChildren(...[
    h("span", { class: "nho" }, duoc ? `${chon.size} mục đã chọn / ${ds.length}` : "Bạn xem được đề xuất; chỉ Chủ tịch/Phó Chủ tịch duyệt giao."),
    duoc ? h("button", { class: "btn nho ph", type: "button", on: { click: () => { if (chon.size === ds.length) chon.clear(); else ds.forEach((d) => chon.add(d.id)); document.querySelectorAll(".gf-the .gf-cb").forEach((c) => (c.checked = chon.has(+c.dataset.id))); capNhatThanh(); } } }, "Chọn tất cả / bỏ chọn") : null,
    duoc ? h("button", { class: "btn nho ngoc", type: "button", disabled: !chon.size, on: { click: (e) => quayNut(e.currentTarget, "Đang giao việc…", duyetNhieu) } }, `✔ Duyệt giao các mục đã chọn (${chon.size})`) : null,
    duoc ? h("button", { class: "btn nho do", type: "button", disabled: !chon.size, on: { click: (e) => quayNut(e.currentTarget, "Đang bỏ…", boNhieu) } }, "✕ Bỏ các mục đã chọn") : null].filter(Boolean)); };
  const layGiaTri = (d) => ({ tieu_de: sua[d.id]?.tieu_de ?? d.tieu_de, chu_tri_phong_id: sua[d.id]?.chu_tri_phong_id !== undefined ? sua[d.id].chu_tri_phong_id : d.chu_tri_phong_id, phoi_hop: sua[d.id]?.phoi_hop ?? d.phoi_hop,
    han: sua[d.id]?.han !== undefined ? sua[d.id].han : d.han, ngay_bat_dau: sua[d.id]?.ngay_bat_dau !== undefined ? sua[d.id].ngay_bat_dau : d.ngay_bat_dau, nhan_su_id: sua[d.id]?.nhan_su_id !== undefined ? sua[d.id].nhan_su_id : d.nhan_su_id, thuong_xuyen: !!sua[d.id]?.thuong_xuyen, do_mat: sua[d.id]?.do_mat });
  const thieu = (d) => { const v = layGiaTri(d), l = []; if (!v.chu_tri_phong_id) l.push("phòng chủ trì"); if (!v.han && !v.thuong_xuyen) l.push("hạn (hoặc thường xuyên)"); if (nhanSu.length && !v.nhan_su_id) l.push("cá nhân đầu mối"); return l; };
  const ket = (kq) => { if (kq.loi?.length) thongBao(`Đã duyệt ${kq.da_duyet.length}; ${kq.loi.length} mục chưa duyệt được: ${kq.loi.slice(0, 3).map((x) => x.ly_do).join(" · ")}`, kq.da_duyet.length ? "tot" : "loi"); else thongBao(`Đã duyệt giao ${kq.da_duyet.length} nhiệm vụ.`); lamMoi(); };
  async function duyetNhieu() { const ids = [...chon]; const map = {}; for (const id of ids) { const d = ds.find((x) => x.id === id); map[id] = layGiaTri(d); } try { ket(await post("/api/de-xuat-nv/duyet-nhieu", { ids, sua: map })); } catch (e) { loiHien(e); } }
  async function boNhieu() { if (!window.confirm(`Bỏ ${chon.size} đề xuất đã chọn?`)) return; try { const r = await post("/api/de-xuat-nv/bo-nhieu", { ids: [...chon] }); thongBao(`Đã bỏ ${r.da_bo} đề xuất.`); lamMoi(); } catch (e) { loiHien(e); } }
  const the = (d) => {
    const v = () => layGiaTri(d), s = (k, x) => { (sua[d.id] ??= {})[k] = x; };
    const tieu = h("textarea", { class: "cv-ghichu gf-tieu", rows: 2, on: { input: (e) => { s("tieu_de", e.target.value); e.target.style.height = "auto"; e.target.style.height = `${e.target.scrollHeight}px`; } } }, d.tieu_de); tieu.value = d.tieu_de; setTimeout(() => { tieu.style.height = "auto"; tieu.style.height = `${tieu.scrollHeight}px`; }, 0);
    const ct = h("select", { on: { change: (e) => s("chu_tri_phong_id", e.target.value ? +e.target.value : null) } }, h("option", { value: "" }, "— Chưa chọn phòng —"), phongs.map((p) => h("option", { value: p.id, ...(v().chu_tri_phong_id === p.id ? { selected: "" } : {}) }, p.ten)));
    const dm = h("select", { on: { change: (e) => { s("nhan_su_id", e.target.value ? +e.target.value : null); const n = nhanSu.find((x) => String(x.id) === e.target.value); if (n && !ct.value) { ct.value = String(n.phong_id); s("chu_tri_phong_id", n.phong_id); } } } },
      h("option", { value: "" }, nhanSu.length ? "— Chưa chọn đầu mối —" : "— Chưa có nhân sự —"), [...nhanSu].sort((a, b) => (b.phong_id === d.chu_tri_phong_id) - (a.phong_id === d.chu_tri_phong_id)).map((n) => h("option", { value: n.id, ...(v().nhan_su_id === n.id ? { selected: "" } : {}) }, `${n.ho_ten} · ${n.ma_nv} · ${n.phong}`)));
    const tx = h("input", { type: "checkbox", on: { change: (e) => { s("thuong_xuyen", e.target.checked); han.disabled = e.target.checked; if (e.target.checked) { han.value = ""; s("han", null); } } } });
    const han = h("input", { type: "date", value: v().han ?? "", on: { change: (e) => s("han", e.target.value || null) } });
    const bd = h("input", { type: "date", value: v().ngay_bat_dau ?? "", on: { change: (e) => s("ngay_bat_dau", e.target.value || null) } });
    const phoi = h("details", { class: "gf-phoi" }, h("summary", {}, `Phối hợp (${d.phoi_hop.length})`), h("div", { class: "cv-chon-luoi" }, phongs.map((p) => h("label", { class: "cv-chon" }, h("input", { type: "checkbox", ...(d.phoi_hop.includes(p.id) ? { checked: "" } : {}), on: { change: (e) => { const cur = new Set(v().phoi_hop); e.target.checked ? cur.add(p.id) : cur.delete(p.id); s("phoi_hop", [...cur]); } } }), p.ten))));
    const lopTC = { cao: "g", "trung-binh": "w", thap: "r" }[d.do_tin_cay] ?? "w", chuTC = { cao: "Tin cậy cao", "trung-binh": "Tin cậy vừa", thap: "Tin cậy thấp" }[d.do_tin_cay] ?? "";
    return h("div", { class: `gf-the${d.canh_bao.length ? " co-cb" : ""}` },
      h("div", { class: "gf-dau" }, duoc ? h("input", { type: "checkbox", class: "gf-cb", "data-id": d.id, "aria-label": "Chọn", on: { change: (e) => { e.target.checked ? chon.add(d.id) : chon.delete(d.id); capNhatThanh(); } } }) : null,
        h("span", { class: `nhan ${lopTC === "g" ? "hoan-thanh-dung-han" : lopTC === "r" ? "qua-han" : "sap-han"}` }, chuTC), h("span", { class: "nhan cho-xac-nhan" }, d.nguon_de_xuat === "ai" ? "🤖 AI đề xuất" : "📏 Theo luật/bảng"), d.do_mat === "han-che" ? h("span", { class: "nhan cao" }, "Chỉ Chủ tịch") : null),
      tieu,
      h("div", { class: "gf-luoi" }, h("label", {}, "Phòng chủ trì", ct), h("label", {}, "Cá nhân đầu mối", dm), h("label", {}, "Bắt đầu", bd), h("label", {}, "Hạn hoàn thành", han, h("span", { class: "cv-chon" }, tx, "Thường xuyên"))),
      phoi,
      d.ly_do ? h("p", { class: "nho" }, `Lý do đề xuất: ${d.ly_do}`) : null,
      h("details", {}, h("summary", {}, "Căn cứ trong tài liệu"), h("div", { class: "goc" }, d.doan_goc)),
      d.canh_bao.length ? h("ul", { class: "gf-cb-ds" }, d.canh_bao.map((c) => h("li", {}, c))) : null,
      duoc ? h("div", { class: "ngan" }, h("button", { class: "btn ngoc", type: "button", on: { click: async (e) => { const t = thieu(d); if (t.length) return thongBao(`Còn thiếu: ${t.join(", ")}.`, "loi"); await quayNut(e.currentTarget, "Đang giao việc…", async () => { try { const gt = v(); await post(`/api/de-xuat-nv/${d.id}/duyet`, gt); thongBao("Đã duyệt giao việc."); lamMoi(); } catch (er) { loiHien(er); } }); } } }, "✔ Duyệt giao"),
        h("button", { class: "btn do nho", type: "button", on: { click: async () => { try { await post(`/api/de-xuat-nv/${d.id}/bo`); thongBao("Đã bỏ đề xuất."); lamMoi(); } catch (e) { loiHien(e); } } } }, "✕ Bỏ")) : null);
  };
  const nhom = new Map(); for (const d of ds) { if (!nhom.has(d.van_ban_id)) nhom.set(d.van_ban_id, []); nhom.get(d.van_ban_id).push(d); }
  capNhatThanh();
  goc.append(h("div", { class: "card cach" }, h("h2", {}, `📥 Đề xuất chờ duyệt (${ds.length})`), h("p", { class: "nho" }, "Đề xuất do hệ thống đọc từ tệp — có thể sai. Hãy kiểm tra, sửa phòng, đầu mối, hạn rồi mới duyệt giao. Mục có nền vàng/viền đỏ cần chú ý."), thanhCT),
    ...[...nhom].map(([vb, mucs]) => h("section", { class: "cach" }, h("h3", { class: "gf-nguon" }, `📄 ${mucs[0].ten_tep ?? mucs[0].trich_yeu}`, h("small", {}, ` · ${mucs.length} đề xuất`)), mucs.map(the))));
  return goc;
}
