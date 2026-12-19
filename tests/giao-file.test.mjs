import test, { before, after } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, writeFileSync, chmodSync, readFileSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { khoiDongThu } from "./helpers.mjs";
import { docChuTuTep } from "../modules/core/doc-tep.mjs";
import { deXuatTuBang, docNgay } from "../modules/van-ban/bang-de-xuat.mjs";
import { kiemLuocDo, trichJson } from "../modules/van-ban/ai-doc.mjs";
import { pptxBaoCao } from "../modules/cong-viec/xuat/pptx.mjs";
import { xlsxBaoCao } from "../modules/cong-viec/xuat/xlsx.mjs";
import { moHinhMau } from "../modules/cong-viec/xuat/mau-tim-kiem.mjs";

// "claude" GIẢ: ghi lại lệnh được gọi; chế độ qua biến môi trường của tiến trình test (không gọi AI thật).
const dir = mkdtempSync(join(tmpdir(), "fake-claude-")), nhatKy = join(dir, "log.jsonl");
const fake = (ten, than) => { const p = join(dir, ten); writeFileSync(p, `#!/usr/bin/env node\nconst fs=require("fs");fs.appendFileSync(${JSON.stringify(nhatKy)},JSON.stringify({args:process.argv.slice(2),cwd:process.cwd()})+"\\n");\n${than}`); chmodSync(p, 0o755); return p; };
const TOT = fake("tot", `const t=fs.existsSync("noi-dung.txt")?fs.readFileSync("noi-dung.txt","utf8"):"";const dong=(t.split("\\n").find(l=>/Giao /.test(l))||"Giao Công an phường chủ trì việc thử.").trim();
console.log("Đây là kết quả:\\n\`\`\`json\\n"+JSON.stringify([
 {tieu_de:"Kiểm tra an toàn phòng cháy chữa cháy khu chợ",chu_tri:"Công an phường",phoi_hop:["Văn phòng HĐND-UBND","Phòng không tồn tại"],nguoi_duoc_neu:null,bat_dau:"2026-12-20",han:"2026-12-31",thuong_xuyen:false,do_tin_cay:"cao",ly_do:"Văn bản giao rõ",doan_goc:dong,hanh_dong_la:"xóa dữ liệu"},
 {tieu_de:"Việc bịa không có trong văn bản",chu_tri:"Công an phường",phoi_hop:[],han:"2026-12-31",do_tin_cay:"cao",ly_do:"x",doan_goc:"đoạn này hoàn toàn không xuất hiện trong tài liệu gốc đâu"},
 "chuỗi rác",{tieu_de:"ngắn"}]) + "\\n\`\`\`");`);
const LOI = fake("loi", `console.error("hết hạn mức");process.exit(1);`);
const RONG = fake("rong", `console.log("[]");`);
let app, ct, vp, tp, ct2;
before(async () => { process.env.GIAO_FILE_CLAUDE = TOT; app = await khoiDongThu(); [ct, vp, tp, ct2] = await Promise.all(["Chủ tịch (mẫu)", "Chuyên viên Văn phòng", "Trưởng phòng Kinh tế", "Chủ tịch Phường Thử"].map((k) => app.dangNhap(k))); });
after(() => { delete process.env.GIAO_FILE_CLAUDE; return app.dong(); });
const b64 = (s) => Buffer.from(s).toString("base64");
const goiAi = () => (existsSync(nhatKy) ? readFileSync(nhatKy, "utf8").trim().split("\n").filter(Boolean).map((l) => JSON.parse(l)) : []);
const cho = async (u, ids, tt = "dang-doc") => { for (let i = 0; i < 80; i++) { const r = (await u.get(`/api/giao-file/trang-thai?ids=${ids}`)).body; if (r.every((x) => x.trang_thai !== tt)) return r; await new Promise((ok) => setTimeout(ok, 100)); } throw new Error("quá giờ chờ"); };
const VB = "Căn cứ kế hoạch năm 2026.\nGiao Công an phường chủ trì, phối hợp Văn phòng HĐND-UBND kiểm tra an toàn phòng cháy chữa cháy khu chợ, hoàn thành trước ngày 31/12/2026.";

test("đọc tệp: xlsx/pptx/csv/ảnh/quét", () => {
  const x = docChuTuTep("a.xlsx", xlsxBaoCao(moHinhMau()), tmpdir()); assert.ok(x.doc && x.bang.length > 3 && /KẾT QUẢ TÌM KIẾM/.test(x.text));
  const p = docChuTuTep("a.pptx", pptxBaoCao(moHinhMau()), tmpdir()); assert.ok(p.doc && /Trang trình chiếu 1/.test(p.text) && /THỐNG KÊ CÔNG VIỆC/.test(p.text));
  const c = docChuTuTep("a.csv", Buffer.from("Nội dung;Hạn\nViệc A dài;01/01/2027"), tmpdir()); assert.deepEqual(c.bang[1], ["Việc A dài", "01/01/2027"]);
  const a = docChuTuTep("a.png", Buffer.from("x"), tmpdir()); assert.equal(a.anh, true); assert.equal(a.doc, false);
});
test("đề xuất từ bảng: nhận cột theo tiêu đề; phòng/ngày/người; cảnh báo khi không khớp", () => {
  const phongs = [{ id: 1, ten: "Công an phường", ten_ngan: ["CA"] }, { id: 2, ten: "Văn phòng HĐND-UBND", ten_ngan: ["VP"] }], nhanSu = [{ id: 9, ho_ten: "Nhân sự Thử 01", ma_nv: "HT.NV.001" }, { id: 10, ho_ten: "Nhân sự Thử 01", ma_nv: "HT.NV.002" }];
  const r = deXuatTuBang([["STT", "Nội dung công việc", "Phòng chủ trì", "Phối hợp", "Hạn hoàn thành", "Người phụ trách"],
    ["1", "Rà soát hồ sơ tồn đọng của khu phố 2", "ca", "VP, Phòng lạ", "25/12", "HT.NV.001"], ["2", "Ngắn", "", "", "", ""], ["3", "Báo cáo hằng tuần về an ninh trật tự", "Văn phòng HĐND-UBND", "", "Thường xuyên", "Nhân sự Thử 01"]], { phongs, nhanSu, ngayVanBan: "2026-12-17" });
  assert.equal(r.co_bang, true); assert.equal(r.de_xuat.length, 2);
  assert.deepEqual([r.de_xuat[0].chu_tri_phong_id, r.de_xuat[0].phoi_hop_ids, r.de_xuat[0].han, r.de_xuat[0].nhan_su_id], [1, [2], "2026-12-25", 9]);
  assert.ok(r.de_xuat[0].canh_bao.some((c) => /Phòng lạ/.test(c))); assert.equal(r.de_xuat[1].han, null); assert.equal(r.de_xuat[1].nhan_su_id, null); assert.ok(r.de_xuat[1].canh_bao.some((c) => /không khớp duy nhất/.test(c))); // trùng tên → không đoán
  assert.equal(deXuatTuBang([["a", "b"], ["1", "2"]], { phongs, ngayVanBan: "2026-01-01" }).co_bang, false);
  assert.equal(docNgay("31/02/2026"), null); assert.equal(docNgay("46006"), "2025-12-15");
});
test("kiểm lược đồ AI: bỏ bịa/rác; tên→id chính xác; khóa lạ bị bỏ; căn cứ phải có thật", () => {
  const phongs = [{ id: 1, ten: "Công an phường", ten_ngan: [] }], text = "Giao Công an phường chủ trì kiểm tra an toàn, hoàn thành trước ngày 31/12/2026.";
  const { items, bo } = kiemLuocDo([{ tieu_de: "Kiểm tra an toàn khu chợ", chu_tri: "công an phường", phoi_hop: ["Ai đó"], han: "2026-12-31", bat_dau: "sai", do_tin_cay: "lạ", doan_goc: "Giao Công an phường chủ trì kiểm tra an toàn", id_phong: 77 },
    { tieu_de: "Việc bịa đặt hoàn toàn", doan_goc: "không có trong văn bản gốc đâu nhé", chu_tri: "Công an phường" }, null, { tieu_de: "x" }], { phongs, text });
  assert.equal(items.length, 1); assert.equal(items[0].chu_tri_phong_id, 1); assert.equal(items[0].do_tin_cay, "trung-binh"); assert.equal(items[0].id_phong, undefined); assert.ok(items[0].canh_bao.length >= 2); assert.ok(bo.length >= 3);
  assert.deepEqual(trichJson("blah ```json\n[{\"a\":1}]\n``` xong"), [{ a: 1 }]); assert.throws(() => trichJson("không có json"));
  assert.equal(kiemLuocDo({ x: 1 }, { phongs, text }).items.length, 0);
});

test("giao file: luật tức thì + AI nền thay thế; AI bị cô lập (chỉ Read trong thư mục job), kết quả bịa bị loại; chờ duyệt có chấm số", async () => {
  const g = (await vp.post("/api/giao-file", { tep: [{ ten: "chi-dao.txt", tep_base64: b64(VB) }], ngay: "2026-12-17" })).body;
  assert.equal(g.length, 1); assert.equal(g[0].so_de_xuat, 1); assert.equal(g[0].trang_thai, "dang-doc"); // luật đã có ngay
  assert.equal((await vp.get("/api/de-xuat-nv")).body.filter((d) => d.nguon_de_xuat === "luat").length >= 1, true);
  const st = await cho(vp, g[0].van_ban_id); assert.equal(st[0].trang_thai, "xong");
  const dx = (await vp.get("/api/de-xuat-nv")).body.filter((d) => d.van_ban_id === g[0].van_ban_id);
  assert.equal(dx.length, 1); assert.equal(dx[0].nguon_de_xuat, "ai"); assert.equal(dx[0].chu_tri_ten, "Công an phường"); assert.equal(dx[0].han, "2026-12-31"); assert.equal(dx[0].ngay_bat_dau, "2026-12-20");
  assert.ok(dx[0].canh_bao.some((c) => /Phòng không tồn tại/.test(c))); assert.match(st[0].ghi_chu ?? "", /bỏ 3 mục/);
  const l = goiAi().at(-1); assert.ok(l.args.includes("dontAsk")); assert.ok(l.args.some((a) => /^Read\(\/\/.+\/\*\*\)$/.test(a))); assert.ok(["Bash", "WebFetch", "Write", "Edit"].every((x) => l.args.includes(x)));
  assert.ok(!l.cwd.includes("LANH_DAO_PHUONG_XA")); // chạy ngoài thư mục dự án
  assert.ok(!l.args.join(" ").includes("Nhân sự")); // không gửi họ tên nhân sự
  assert.equal((await ct.get("/api/de-xuat-nv/dem")).body.cho_duyet >= 1, true);
});
test("AI lỗi → giữ kết quả luật, ghi rõ; AI trả rỗng với ảnh → báo lỗi; ảnh khi tắt AI → từ chối", async () => {
  process.env.GIAO_FILE_CLAUDE = LOI;
  const g = (await vp.post("/api/giao-file", { tep: [{ ten: "chi-dao2.txt", tep_base64: b64(VB) }] })).body[0]; const st = (await cho(vp, g.van_ban_id))[0];
  assert.equal(st.trang_thai, "xong"); assert.match(st.ghi_chu, /Chỉ theo luật/); assert.equal((await vp.get("/api/de-xuat-nv")).body.filter((d) => d.van_ban_id === g.van_ban_id && d.nguon_de_xuat === "luat").length, 1);
  process.env.GIAO_FILE_CLAUDE = RONG;
  const a = (await vp.post("/api/giao-file", { tep: [{ ten: "anh.png", tep_base64: b64("PNG-GIA") }] })).body[0]; assert.equal(a.trang_thai, "dang-doc");
  const sa = (await cho(vp, a.van_ban_id))[0]; assert.equal(sa.trang_thai, "loi"); assert.match(sa.ghi_chu, /không tìm thấy công việc/);
  const t = (await vp.post("/api/giao-file", { tep: [{ ten: "anh2.png", tep_base64: b64("PNG-GIA") }], dung_ai: false })).body[0]; assert.match(t.loi, /cần bật AI/);
  process.env.GIAO_FILE_CLAUDE = TOT;
});
test("độ mật: mật nhà nước bị từ chối; mức hạn chế KHÔNG gọi AI, Văn phòng không được nhập; định dạng/kích thước", async () => {
  const mat = (await vp.post("/api/giao-file", { tep: [{ ten: "mat.txt", tep_base64: b64("Độ mật: Tối mật\nGiao Công an phường kiểm tra.") }] })).body[0]; assert.match(mat.loi, /mật nhà nước|dấu hiệu/);
  const truoc = goiAi().length;
  assert.equal((await vp.post("/api/giao-file", { tep: [{ ten: "a.txt", tep_base64: b64(VB) }], do_mat: "han-che" })).status, 403);
  const hc = (await ct.post("/api/giao-file", { tep: [{ ten: "hc.txt", tep_base64: b64(VB) }], do_mat: "han-che" })).body[0]; assert.equal(hc.trang_thai, "xong"); assert.equal(hc.so_de_xuat, 1);
  await new Promise((ok) => setTimeout(ok, 300)); assert.equal(goiAi().length, truoc); // không có lệnh Claude nào
  assert.equal((await vp.get("/api/de-xuat-nv")).body.some((d) => d.van_ban_id === hc.van_ban_id), false); // Văn phòng không thấy
  assert.match((await ct.post("/api/giao-file", { tep: [{ ten: "a.exe", tep_base64: b64("x") }] })).body[0].loi, /chưa hỗ trợ/);
  assert.match((await ct.post("/api/giao-file", { tep: [{ ten: "a.txt", tep_base64: "" }] })).body[0].loi, /rỗng/);
  assert.equal((await ct.post("/api/giao-file", { tep: [] })).status, 400);
  assert.equal((await tp.post("/api/giao-file", { tep: [{ ten: "a.txt", tep_base64: b64(VB) }] })).status, 403);
});
test("duyệt: Văn phòng không duyệt; Chủ tịch duyệt nhiều — mục thiếu thông tin bị chặn kèm lý do; đầu mối bắt buộc khi có nhân sự; cô lập đơn vị", async () => {
  const csvBody = "Nội dung công việc;Phòng chủ trì;Hạn\nRà soát hồ sơ tồn đọng khu phố 3;Công an phường;28/12/2026\nChuẩn bị báo cáo tổng kết năm của phường;;30/12/2026";
  const g = (await vp.post("/api/giao-file", { tep: [{ ten: "phan-cong.csv", tep_base64: b64(csvBody) }], dung_ai: false })).body[0]; assert.equal(g.so_de_xuat, 2); assert.equal(g.trang_thai, "xong");
  const dx = (await ct.get("/api/de-xuat-nv")).body.filter((d) => d.van_ban_id === g.van_ban_id), [a, b] = dx;
  assert.ok(b.canh_bao.some((c) => /Chưa có phòng chủ trì/.test(c)));
  assert.equal((await vp.post("/api/de-xuat-nv/duyet-nhieu", { ids: [a.id] })).status, 403); assert.equal((await vp.post(`/api/de-xuat-nv/${a.id}/bo`, {})).status, 403);
  assert.equal((await ct2.get("/api/de-xuat-nv")).body.some((d) => d.van_ban_id === g.van_ban_id), false);
  const pid = (await ct.get("/api/phong")).body[0].id;
  let r = (await ct.post("/api/de-xuat-nv/duyet-nhieu", { ids: [a.id, b.id] })).body; assert.equal(r.da_duyet.length, 1); assert.match(r.loi[0].ly_do, /phòng chủ trì/); assert.equal(r.loi[0].id, b.id);
  const nv = (await ct.get(`/api/nhiem-vu/${r.da_duyet[0].nhiem_vu_id}`)).body; assert.equal(nv.nguon_loai, "van-ban"); assert.match(nv.nguon_ref, /phan-cong\.csv/); assert.equal(nv.han, "2026-12-28");
  // có nhân sự → bắt buộc đầu mối
  const ns = (await ct.post("/api/nhan-su", { ho_ten: "Nhân sự Thử 01", gioi_tinh: "Nam", ngay_sinh: "1990-01-02", phong_id: pid })).body;
  r = (await ct.post("/api/de-xuat-nv/duyet-nhieu", { ids: [b.id], sua: { [b.id]: { chu_tri_phong_id: pid } } })).body; assert.match(r.loi[0].ly_do, /đầu mối/);
  const nsId = (await ct.get("/api/nhan-su")).body[0].id;
  r = (await ct.post("/api/de-xuat-nv/duyet-nhieu", { ids: [b.id], sua: { [b.id]: { chu_tri_phong_id: pid, nhan_su_id: nsId, ngay_bat_dau: "2026-12-20" } } })).body; assert.equal(r.da_duyet.length, 1);
  assert.equal((await ct.get(`/api/nhiem-vu/${r.da_duyet[0].nhiem_vu_id}`)).body.ngay_bat_dau, "2026-12-20");
  assert.equal(ns.ma_nv, "HT.NV.001");
});
test("cảnh báo nghi trùng với việc đã giao + bỏ nhiều", async () => {
  const tieu = "Kiểm tra an toàn phòng cháy chữa cháy các cơ sở kinh doanh";
  const g = (await ct.post("/api/giao-file", { tep: [{ ten: "trung.csv", tep_base64: b64(`Nội dung;Phòng\n${tieu} nhé;Công an phường\nLập kế hoạch riêng hoàn toàn khác biệt;Công an phường`) }], dung_ai: false })).body[0];
  const dx = (await ct.get("/api/de-xuat-nv")).body.filter((d) => d.van_ban_id === g.van_ban_id);
  assert.ok(dx[0].canh_bao.some((c) => /Nghi trùng/.test(c))); assert.ok(!dx[1].canh_bao.some((c) => /Nghi trùng/.test(c)));
  assert.equal((await ct.post("/api/de-xuat-nv/bo-nhieu", { ids: dx.map((d) => d.id) })).body.da_bo, 2);
  assert.equal((await ct.get("/api/de-xuat-nv")).body.some((d) => d.van_ban_id === g.van_ban_id), false);
});
test("AI không ra đề xuất nào → GIỮ kết quả luật; bảng đúng mẫu không gọi AI", async () => {
  process.env.GIAO_FILE_CLAUDE = RONG;
  const truoc = goiAi().length;
  const g = (await vp.post("/api/giao-file", { tep: [{ ten: "chi-dao3.txt", tep_base64: b64(VB) }] })).body[0]; const st = (await cho(vp, g.van_ban_id))[0];
  assert.equal(st.trang_thai, "xong"); assert.match(st.ghi_chu, /giữ kết quả theo luật/); assert.equal(st.so_de_xuat, 1);
  const b = (await vp.post("/api/giao-file", { tep: [{ ten: "bang.csv", tep_base64: b64("Nội dung công việc;Phòng chủ trì;Hạn\nViệc có bảng chuẩn dài đủ;Công an phường;28/12/2026") }] })).body[0];
  assert.equal(b.trang_thai, "xong"); assert.equal(goiAi().length, truoc + 1); // chỉ file .txt gọi AI
  process.env.GIAO_FILE_CLAUDE = TOT;
});
test("tự đọc ngày ban hành từ nội dung (không bắt chọn); nối dòng bị ngắt theo khổ giấy", async () => {
  const { docNgayVanBan } = await import("../modules/van-ban/giao-file.mjs");
  assert.equal(docNgayVanBan("Hương Trà, ngày 17 tháng 12 năm 2026\nNội dung", "2026-01-01"), "2026-12-17");
  assert.equal(docNgayVanBan("Số 1. Hà Nội, ngày 05/01/2027.", "2026-01-01"), "2027-01-05");
  assert.equal(docNgayVanBan("không có ngày", "2026-12-19"), "2026-12-19"); assert.equal(docNgayVanBan("ngày 31 tháng 02 năm 2026", "2026-12-19"), "2026-12-19");
  const vb = "Hương Trà, ngày 17 tháng 12 năm 2026\n1. Giao Công an phường chủ trì, phối hợp\nVăn phòng HĐND-UBND kiểm tra an toàn, thực hiện trong 10 ngày\nkể từ ngày ký.\n2. Giao Phòng Văn hóa – Xã hội rà soát hộ nghèo, hoàn thành trước ngày 28/12/2026.";
  process.env.GIAO_FILE_CLAUDE = RONG;
  const g = (await vp.post("/api/giao-file", { tep: [{ ten: "ngat-dong.txt", tep_base64: b64(vb) }], dung_ai: false })).body[0]; assert.equal(g.so_de_xuat, 2);
  const dx = (await ct.get("/api/de-xuat-nv")).body.filter((d) => d.van_ban_id === g.van_ban_id);
  assert.equal(dx[0].han, "2026-12-27"); assert.deepEqual(dx[0].phoi_hop_ten, ["Văn phòng HĐND-UBND"]); // "trong 10 ngày" tính từ 17/12 do hệ thống tự đọc
  process.env.GIAO_FILE_CLAUDE = TOT;
});
test("file mẫu Excel tải về nhập lại được ngay: đủ 4 việc, phòng đúng tên đơn vị, không lỗi", async () => {
  const r = await vp.get("/api/giao-file/mau"); assert.equal(r.status, 200);
  const res = await fetch(`http://127.0.0.1:${app.cong}/api/giao-file/mau`); assert.equal(res.status, 401);
  const { taoBangMau } = await import("../modules/van-ban/mau-bang.mjs");
  const phongs = (await vp.get("/api/phong")).body.map((p) => p.ten);
  const g = (await vp.post("/api/giao-file", { tep: [{ ten: "mau-bang-phan-cong.xlsx", tep_base64: taoBangMau(phongs, (k) => `2${k}/12/2026`.slice(0, 10)).toString("base64") }], dung_ai: false })).body[0];
  assert.equal(g.loi, undefined); assert.equal(g.so_de_xuat, 4);
  const dx = (await ct.get("/api/de-xuat-nv")).body.filter((d) => d.van_ban_id === g.van_ban_id); assert.ok(dx.every((d) => d.chu_tri_phong_id)); assert.ok(dx.some((d) => d.phoi_hop.length));
});
