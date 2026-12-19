// Trang Công việc (GĐ 10): Tổng quan · Bảng · Lịch · Gantt · Báo cáo. Dựng DOM bằng h() (không innerHTML với dữ liệu).
import { h, get, post, nhan, thongBao, loiHien, hopThoai, dangKyTrang, moc, quayNut, dangTai } from "/ui.mjs";
import { chiTiet } from "/trang-a.mjs";
import { tabBaoCao } from "/trang-cv-bc.mjs";
import { tabDashboard } from "/trang-cv-db.mjs";
import { ganCachGiao, tabChoDuyet } from "/trang-gf.mjs";
import { nutSinhNhat } from "/trang-sn.mjs";

const TABS = [["tong-quan", "📊", "Tổng quan"], ["bang", "📋", "Bảng"], ["lich", "🗓", "Lịch"], ["gantt", "📈", "Gantt"], ["bao-cao", "📑", "Báo cáo"], ["cho-duyet", "📥", "Chờ duyệt"]];
const LOC = [["", "Tất cả đang mở"], ["ton-dong", "Tồn đọng"], ["qua-han", "Quá hạn"], ["sap-han", "Sắp hạn"], ["cho-xac-nhan", "Chờ xác nhận"], ["hoan-thanh-dung-han", "Xong đúng hạn"], ["hoan-thanh-tre", "Xong trễ"]];
const MAU = { "ton-dong": "r", "qua-han": "r", "sap-han": "w", "cho-xac-nhan": "w", "hoan-thanh-dung-han": "g", "hoan-thanh-tre": "g", "dang-thuc-hien": "m", "chua-thuc-hien": "m", "thuong-xuyen": "m" };
const p2 = (n) => String(n).padStart(2, "0");
const iso = (d) => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
const tuIso = (s) => { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d); };
const cong = (s, n) => { const d = tuIso(s); d.setDate(d.getDate() + n); return iso(d); };
const vn = (s) => (s ? s.split("-").reverse().join("/") : "");
const thanh = (p) => h("div", { class: "thanh", title: `${p}%` }, h("i", { style: `width:${p}%` }));
export const the3d = (ic, lop = "") => h("span", { class: `i3d ${lop}`, "aria-hidden": "true" }, ic);

function khoangTheo(k, hom) {
  const d = tuIso(hom), y = d.getFullYear(), m = d.getMonth();
  const dauThang = (yy, mm) => iso(new Date(yy, mm, 1)), cuoiThang = (yy, mm) => iso(new Date(yy, mm + 1, 0));
  if (k === "hom-nay") return [hom, hom];
  if (k === "tuan") { const lui = (d.getDay() + 6) % 7; const t = cong(hom, -lui); return [t, cong(t, 6)]; }
  if (k === "thang-truoc") return [dauThang(y, m - 1), cuoiThang(y, m - 1)];
  if (k === "thang-nay") return [dauThang(y, m), cuoiThang(y, m)];
  if (k === "thang-sau") return [dauThang(y, m + 1), cuoiThang(y, m + 1)];
  return ["", ""];
}

dangKyTrang("cong-viec", async (toi) => {
  const phongs = await get("/api/phong");
  const layNhanSu = () => (toi.quyen.giaoViec ? get("/api/nhan-su/chon").catch(() => []) : Promise.resolve([]));
  const hom = iso(new Date());
  const lanhDao = toi.quyen.xemToanDonVi;
  const tabs = TABS.filter(([k]) => (k !== "bao-cao" || lanhDao) && (k !== "cho-duyet" || toi.quyen.duyetTrichXuat));
  const st = { dem: 0,  tab: "tong-quan", preset: "", tu: "", den: "", phong: "", q: "", nhan: "", thang: hom.slice(0, 7), kieuKy: "thang", mocKy: hom };
  const vung = h("div", { class: "cv-noi-dung" }), thanhCong = h("div", {});
  const qs = (them = {}) => { const p = new URLSearchParams(); const o = { tu: st.tu, den: st.den, phong_id: st.phong, q: st.q, ...them }; for (const [k, v] of Object.entries(o)) if (v) p.set(k, v); return p.toString(); };

  async function ve() {
    if (toi.quyen.duyetTrichXuat) st.dem = (await get("/api/de-xuat-nv/dem").catch(() => ({ cho_duyet: 0 }))).cho_duyet;
    const sn = toi.quyen.giaoViec ? await nutSinhNhat() : null; // cảnh báo đỏ: hôm nay có nhân sự sinh nhật
    thanhCong.replaceChildren(...[sn, thanhTren()].filter(Boolean));
    vung.replaceChildren(dangTai());
    try { vung.replaceChildren(...[await ({ "tong-quan": tabTongQuan, bang: tabBang, lich: tabLich, gantt: tabGantt, "bao-cao": () => tabBaoCao(toi), "cho-duyet": async () => tabChoDuyet({ toi, phongs, nhanSu: await layNhanSu(), lamMoi: ve }) })[st.tab]()]); } catch (e) { vung.replaceChildren(h("div", { class: "loi" }, e.message ?? "Không tải được.")); }
  }
  const nutGiao = () => h("button", { class: "btn nho cv-giao", type: "button", on: { click: async () => bieuMau(phongs, ve, null, await layNhanSu(), toi) } }, "+ Giao nhiệm vụ mới");
  function thanhTren() {
    const preset = (k, t) => h("button", { class: st.preset === k ? "on" : "", type: "button", on: { click: () => { st.preset = k; [st.tu, st.den] = k === "tuy" ? [st.tu, st.den] : khoangTheo(k, hom); ve(); } } }, t);
    const tu = h("input", { type: "date", value: st.tu, "aria-label": "Từ ngày" }), den = h("input", { type: "date", value: st.den, "aria-label": "Đến ngày" });
    const ph = h("select", { "aria-label": "Phòng" }, h("option", { value: "" }, "Tất cả phòng"), phongs.map((p) => h("option", { value: p.id, ...(String(p.id) === st.phong ? { selected: "" } : {}) }, p.ten)));
    const q = h("input", { type: "search", placeholder: "Tìm nhiệm vụ…", value: st.q });
    const ap = () => { st.preset = st.tu || st.den ? "tuy" : ""; st.tu = tu.value; st.den = den.value; st.phong = ph.value; st.q = q.value.trim(); ve(); };
    return h("div", {}, h("div", { class: "cv-tabs", role: "tablist" }, tabs.map(([k, ic, t]) => h("button", { class: "cv-tab" + (st.tab === k ? " on" : ""), role: "tab", type: "button", on: { click: () => { st.tab = k; ve(); } } }, the3d(ic), h("span", {}, t), k === "cho-duyet" && st.dem > 0 ? h("span", { class: "cv-dem", "aria-label": `${st.dem} đề xuất chờ duyệt` }, st.dem > 99 ? "99+" : String(st.dem)) : null))),
      st.tab === "bao-cao" || st.tab === "tong-quan" || st.tab === "cho-duyet" ? null : h("div", { class: "cv-loc" },
        h("div", { class: "cv-preset" }, preset("", "Tất cả"), preset("hom-nay", "Hôm nay"), preset("tuan", "Tuần này"), preset("thang-truoc", "Tháng trước"), preset("thang-nay", "Tháng này"), preset("thang-sau", "Tháng sau")),
        h("div", { class: "cv-khoang" }, h("label", {}, "Từ", tu), h("label", {}, "Đến", den), ph, q, h("button", { class: "btn nho", type: "button", on: { click: ap } }, "Lọc"))),
      toi.quyen.giaoViec && st.tab !== "tong-quan" ? nutGiao() : null);
  }

  // ---- Tổng quan (dashboard theo kỳ) ----
  const tabTongQuan = async () => tabDashboard({ toi, st, chiTiet, phongs, nhanSu: await layNhanSu(), nutGiao: toi.quyen.giaoViec ? nutGiao() : null, lamMoi: ve, moBang: (tu, den, nh) => { st.tab = "bang"; st.preset = "tuy"; st.tu = tu; st.den = den; st.nhan = nh; ve(); } });

  // ---- Bảng ----
  async function tabBang() {
    const loc = st.nhan ? `nhan=${st.nhan}` : st.tu || st.den ? "" : "dang_mo=1";
    const ds = await get(`/api/nhiem-vu?${[loc, qs()].filter(Boolean).join("&")}`);
    return h("div", {}, h("div", { class: "tabs" }, LOC.map(([k, t]) => h("button", { class: st.nhan === k ? "on" : "", type: "button", on: { click: () => { st.nhan = k; ve(); } } }, t))),
      h("div", { class: "card cach cuon-ngang" }, ds.length ? h("table", { class: "bang cv-bang" }, h("tr", {}, ["STT", "Nhiệm vụ", "Đầu mối", "Chủ trì", "Hạn", "Tiến độ", "Tình trạng"].map((t) => h("th", {}, t))),
        ds.map((r) => h("tr", { class: "bam", on: { click: () => chiTiet(r.id, toi, ve) } }, h("td", { class: "cv-ma" }, String(r.id)), h("td", { class: "cv-nd" }, r.tieu_de, r.do_mat === "han-che" ? h("span", { class: "nhan cao", style: "margin-left:6px" }, "Chỉ CT") : null), h("td", {}, r.nhan_su_ten ?? "—"), h("td", {}, r.chu_tri_ten ?? "—"),
          h("td", { class: "cv-han" }, r.han_vn || "Thường xuyên"), h("td", { class: "cv-td-pct" }, h("b", {}, `${r.tien_do}%`), thanh(r.tien_do)), h("td", {}, nhan(r.nhan, r.nhan_chu))))) : h("div", { class: "rong" }, "Không có nhiệm vụ nào trong nhóm này. Thử đổi bộ lọc hoặc bấm “Giao nhiệm vụ mới”.")));
  }

  // ---- Lịch tháng ----
  async function tabLich() {
    const [y, m] = st.thang.split("-").map(Number);
    const dau = iso(new Date(y, m - 1, 1)), cuoi = iso(new Date(y, m, 0));
    const ds = await get(`/api/nhiem-vu?${qs({ tu: dau, den: cuoi })}`);
    const theoNgay = {}; const them = (d, r, kieu) => { (theoNgay[d] ??= []).push({ r, kieu }); };
    for (const r of ds) { if (r.han && r.han >= dau && r.han <= cuoi) them(r.han, r, "han"); const bd = r.ngay_bat_dau; if (bd && bd >= dau && bd <= cuoi && bd !== r.han) them(bd, r, "bd"); }
    const lui = (new Date(y, m - 1, 1).getDay() + 6) % 7, soNgay = new Date(y, m, 0).getDate(), o = [];
    const keo = toi.quyen.giaoViec;
    for (let i = 0; i < lui; i++) o.push(h("div", { class: "cv-ngay trong" }));
    for (let d = 1; d <= soNgay; d++) {
      const ng = `${st.thang}-${p2(d)}`, vs = theoNgay[ng] ?? [];
      const chip = ({ r, kieu }) => h("div", { class: `cv-chip ${kieu === "bd" ? "bd" : MAU[r.nhan] ?? "m"}`, title: `${r.tieu_de}${r.nhan_su_ten ? ` — đầu mối: ${r.nhan_su_ten}` : ""}${kieu === "bd" ? " (bắt đầu)" : ""}`, ...(keo && kieu === "han" && r.dang_mo ? { draggable: "true" } : {}),
        on: { click: (e) => { e.stopPropagation(); chiTiet(r.id, toi, ve); }, dragstart: (e) => e.dataTransfer?.setData("text/plain", String(r.id)) } }, (kieu === "bd" ? "▶ " : "") + r.tieu_de);
      o.push(h("div", { class: "cv-ngay" + (ng === hom ? " hom-nay" : ""), on: { click: () => vs.length && hopThoai(`Ngày ${vn(ng)}`, h("div", {}, vs.map(({ r, kieu }) => h("div", { class: "row bam", on: { click: () => chiTiet(r.id, toi, ve) } }, h("span", { class: `dot ${MAU[r.nhan] === "r" ? "r" : ""}` }), h("div", { class: "t" }, r.tieu_de, h("br"), h("small", {}, `${kieu === "bd" ? "Bắt đầu" : "Hạn"} · ${r.chu_tri_ten ?? "—"}${r.nhan_su_ten ? ` · đầu mối ${r.nhan_su_ten}` : ""}`)), nhan(r.nhan, r.nhan_chu))))),
        ...(keo ? { dragover: (e) => e.preventDefault(), drop: async (e) => { e.preventDefault(); const id = e.dataTransfer?.getData("text/plain"); if (!id) return; try { await post(`/api/nhiem-vu/${id}/sua`, { han: ng }); thongBao(`Đã đổi hạn sang ${vn(ng)}.`); ve(); } catch (er) { loiHien(er); } } } : {}) } },
        h("span", { class: "so" }, d), vs.slice(0, 3).map(chip), vs.length > 3 ? h("small", { class: "them" }, `+${vs.length - 3} việc`) : null));
    }
    const doi = (n) => { const d = new Date(y, m - 1 + n, 1); st.thang = `${d.getFullYear()}-${p2(d.getMonth() + 1)}`; ve(); };
    return h("div", { class: "card cach" }, h("div", { class: "cv-lich-dau" }, h("button", { class: "btn nho", type: "button", on: { click: () => doi(-1) } }, "‹ Tháng trước"), h("h2", {}, `Tháng ${p2(m)}/${y}`), h("button", { class: "btn nho", type: "button", on: { click: () => doi(1) } }, "Tháng sau ›")),
      h("div", { class: "cuon-ngang" }, h("div", { class: "cv-lich" }, ["T2", "T3", "T4", "T5", "T6", "T7", "CN"].map((t) => h("div", { class: "cv-thu" }, t)), o)),
      h("p", { class: "nho" }, keo ? "Kéo một việc sang ngày khác để đổi hạn · bấm ngày để xem đủ việc." : "Bấm một ngày để xem đủ việc."));
  }

  // ---- Gantt ----
  async function tabGantt() {
    const tu = st.tu || iso(new Date(tuIso(hom).getFullYear(), tuIso(hom).getMonth(), 1)), den = st.den || cong(tu, 59);
    const ds = (await get(`/api/nhiem-vu?${qs({ tu, den })}`)).slice(0, 80);
    const soNgay = Math.min(200, Math.max(7, Math.round((tuIso(den) - tuIso(tu)) / 864e5) + 1)), W = 26;
    const vt = (d) => Math.round((tuIso(d) - tuIso(tu)) / 864e5);
    const truc = Array.from({ length: soNgay }, (_, i) => { const d = cong(tu, i), dd = tuIso(d); return h("div", { class: "cv-g-ngay" + (dd.getDay() === 0 || dd.getDay() === 6 ? " cuoi-tuan" : "") + (d === hom ? " hom-nay" : ""), style: `width:${W}px` }, dd.getDate() === 1 || i === 0 ? `${p2(dd.getDate())}/${p2(dd.getMonth() + 1)}` : p2(dd.getDate())); });
    const hang = ds.map((r) => {
      const bd = r.ngay_bat_dau ?? r.ngay_tao, ket = r.han ?? den;
      const truoc = vt(ket) < 0, sau = vt(bd) > soNgay - 1; // việc nằm hoàn toàn ngoài khoảng đang xem
      const a = Math.max(0, vt(bd)), c = Math.min(soNgay - 1, vt(ket)), rong = Math.max(1, c - a + 1);
      const meta = [r.nhan_su_ten ? `Đầu mối: ${r.nhan_su_ten}` : null, r.chu_tri_ten, r.han_vn ? `hạn ${r.han_vn}` : "thường xuyên", `${r.tien_do}%`].filter(Boolean).join(" · ");
      const thanh = truoc ? h("div", { class: `cv-g-thanh ngoai ${MAU[r.nhan] ?? "m"}`, style: `left:0;width:${W * 2}px`, title: `Đã đến hạn ${r.han_vn} (trước khoảng đang xem)` }, `◀ ${r.han_vn?.slice(0, 5)}`)
        : sau ? h("div", { class: "cv-g-thanh ngoai m", style: `right:0;width:${W * 2}px`, title: `Bắt đầu ${vn(bd)} (sau khoảng đang xem)` }, `${vn(bd).slice(0, 5)} ▶`)
        : h("div", { class: `cv-g-thanh ${MAU[r.nhan] ?? "m"}${r.han ? "" : " tx"}`, style: `left:${a * W}px;width:${rong * W}px`, title: `${vn(bd)} → ${r.han_vn || "thường xuyên"} · ${r.tien_do}%` }, h("i", { style: `width:${r.tien_do}%` }), rong >= 3 ? h("em", {}, `${r.tien_do}%`) : null);
      return h("div", { class: "cv-g-hang bam", on: { click: () => chiTiet(r.id, toi, ve) } },
        h("div", { class: "cv-g-ten", title: `${r.tieu_de}\n${meta}` }, h("span", { class: `dot ${MAU[r.nhan] === "r" ? "r" : MAU[r.nhan] === "w" ? "w" : ""}` }), h("div", { class: "cv-g-nd" }, h("span", { class: "cv-g-tt" }, r.tieu_de), h("small", {}, meta))),
        h("div", { class: "cv-g-luoi", style: `width:${soNgay * W}px` }, thanh));
    });
    const hn = vt(hom);
    return h("div", { class: "card cach" }, h("h2", {}, `Tiến độ ${vn(tu)} – ${vn(den)}`), ds.length ? h("div", { class: "cuon-ngang cv-g-khung" }, h("div", { class: "cv-g", style: `--w:${W}px` },
      h("div", { class: "cv-g-hang dau" }, h("div", { class: "cv-g-ten" }, `Nhiệm vụ (${ds.length})`), h("div", { class: "cv-g-luoi", style: `width:${soNgay * W}px` }, truc)), hang,
      hn >= 0 && hn < soNgay ? h("div", { class: "cv-g-hom", style: `left:calc(var(--ten-w) + ${hn * W + W / 2}px)` }) : null)) : h("div", { class: "rong" }, "Không có việc trong khoảng này. Chọn “Tháng này/Tháng sau” hoặc nhập khoảng ngày khác."),
      h("p", { class: "nho" }, "Thanh đậm = phần đã làm. Vạch ngọc = hôm nay. Bấm một dòng để xem/cập nhật."));
  }

  await ve();
  const id = new URLSearchParams(location.hash.split("?")[1] ?? "").get("id");
  if (id) chiTiet(Number(id), toi, ve);
  moc.chuyenTabCv = (k) => { st.tab = k; ve(); };
  moc.suaNhiemVu = async (r, lamMoi) => bieuMau(phongs, lamMoi ?? ve, r, await layNhanSu());
  return h("div", {}, thanhCong, vung);
});

// Form giao việc mới / sửa-giao lại (r có giá trị = sửa)
function bieuMau(phongs, lamMoi, r = null, nhanSu = [], toi = {}) {
  const ten = h("input", { placeholder: "Nội dung nhiệm vụ", value: r?.tieu_de ?? "" });
  const ct = h("select", {}, h("option", { value: "" }, "— Phòng chủ trì —"), phongs.map((p) => h("option", { value: p.id, ...(r?.chu_tri_phong_id === p.id ? { selected: "" } : {}) }, p.ten)));
  // Cá nhân đầu mối: chọn trong danh sách nhân sự (Cài đặt → Nhân sự); chọn phòng thì ưu tiên người của phòng đó, chọn người thì tự điền phòng.
  const dm = h("select", {});
  const veDm = () => { const cur = dm.value || String(r?.nhan_su_id ?? ""), p = ct.value; dm.replaceChildren(h("option", { value: "" }, nhanSu.length ? "— Chọn cá nhân đầu mối —" : "— Chưa có nhân sự —"),
    ...[...nhanSu].sort((a, b) => (String(b.phong_id) === p) - (String(a.phong_id) === p) || a.ho_ten.localeCompare(b.ho_ten, "vi")).map((n) => h("option", { value: n.id, ...(String(n.id) === cur ? { selected: "" } : {}) }, `${n.ho_ten} · ${n.ma_nv} · ${n.phong}`))); };
  veDm(); ct.addEventListener("change", veDm);
  dm.addEventListener("change", () => { const n = nhanSu.find((x) => String(x.id) === dm.value); if (n && !ct.value) ct.value = String(n.phong_id); });
  const bd = h("input", { type: "date", value: r?.ngay_bat_dau ?? iso(new Date()) }), han = h("input", { type: "date", value: r?.han ?? "" });
  const phoi = phongs.map((p) => { const cb = h("input", { type: "checkbox", value: p.id, ...(r?.phoi_hop?.includes(p.id) ? { checked: "" } : {}) }); return h("label", { class: "cv-chon" }, cb, p.ten); });
  const mat = h("select", {}, [["noi-bo", "Chung (cả đơn vị)"], ["han-che", "Chỉ Chủ tịch"]].map(([v, t]) => h("option", { value: v }, t)));
  const hop = hopThoai(r ? `Sửa / giao lại #${r.id}` : "Giao nhiệm vụ mới", h("div", { class: "form" }, h("label", { class: "full" }, "Nội dung", ten), h("label", {}, "Chủ trì", ct), h("label", { class: "full" }, "Cá nhân đầu mối (chịu trách nhiệm xử lý và báo cáo)", dm, nhanSu.length ? null : h("small", { class: "nho" }, "Chưa có nhân sự — vào Cài đặt → Nhân sự để thêm.")), h("label", {}, "Bắt đầu", bd), h("label", {}, "Hạn hoàn thành (để trống = thường xuyên)", han),
    r ? null : h("label", {}, "Mức hạn chế", mat), h("div", { class: "full" }, h("b", {}, "Phối hợp"), h("div", { class: "cv-chon-luoi" }, phoi)),
    h("div", { class: "full" }, h("button", { class: "btn", type: "button", on: { click: (e) => quayNut(e.currentTarget, r ? "Đang lưu…" : "Đang giao việc…", async () => { try {
      const pc = phoi.map((l) => l.firstChild).filter((c) => c.checked && +c.value !== (ct.value ? +ct.value : -1)).map((c) => +c.value);
      const goc = { tieu_de: ten.value, chu_tri_phong_id: ct.value ? +ct.value : null, ngay_bat_dau: bd.value || null, han: han.value || null, phoi_hop: pc, nhan_su_id: dm.value ? +dm.value : null };
      if (r) await post(`/api/nhiem-vu/${r.id}/sua`, goc); else await post("/api/nhiem-vu", { ...goc, do_mat: mat.value });
      hop.remove(); thongBao(r ? "Đã lưu thay đổi." : "Đã giao nhiệm vụ."); lamMoi();
    } catch (er) { loiHien(er); } }) } }, r ? "Lưu" : "Giao việc"))));
  if (!r) ganCachGiao(hop, { toi, lamMoi });
}
