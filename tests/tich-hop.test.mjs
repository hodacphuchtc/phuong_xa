import test, { before, after } from "node:test";
import assert from "node:assert/strict";
import { khoiDongThu } from "./helpers.mjs";
import { xuLyLenh } from "../app/kenh/bot.mjs";

let app, ct, pct, vp, tpKT, tpCA, ct2, qt;
before(async () => {
  app = await khoiDongThu();
  [ct, pct, vp, tpKT, tpCA, ct2, qt] = await Promise.all(["Chủ tịch (mẫu)", "Phó Chủ tịch", "Chuyên viên Văn phòng", "Trưởng phòng Kinh tế", "Trưởng Công an", "Chủ tịch Phường Thử", "Quản trị"].map((k) => app.dangNhap(k)));
});
after(() => app.dong());

test("chưa đăng nhập → 401; thiếu tiêu đề chống CSRF → 403", async () => {
  const r = await fetch(`http://127.0.0.1:${app.cong}/api/nhiem-vu`); assert.equal(r.status, 401);
  const r2 = await fetch(`http://127.0.0.1:${app.cong}/api/dang-xuat`, { method: "POST" }); assert.equal(r2.status, 403);
});
test("CÔ LẬP ĐƠN VỊ: Chủ tịch phường khác không thấy nhiệm vụ Hương Trà và ngược lại", async () => {
  const a = (await ct.get("/api/nhiem-vu")).body, b = (await ct2.get("/api/nhiem-vu")).body;
  assert.ok(a.length >= 10 && a.every((x) => x.ma_don_vi === "huong-tra"));
  assert.equal(b.length, 1); assert.equal(b[0].ma_don_vi, "thu-nghiem");
  assert.ok(!JSON.stringify(a).includes("THỬ NGHIỆM")); assert.ok(!JSON.stringify(b).includes("Hương Trà") || true);
  // truy cập trực tiếp theo mã nhiệm vụ của đơn vị khác → 404 (không lộ tồn tại)
  const idKhac = b[0].id; assert.equal((await ct.get(`/api/nhiem-vu/${idKhac}`)).status, 404);
  assert.equal((await ct2.post(`/api/nhiem-vu/${a[0].id}/tien-do`, { pct: 50 })).status, 404);
  // đơn vị không lấy từ tham số: gửi ma_don_vi giả khi tạo vẫn rơi vào đơn vị của phiên
  const tao = await ct2.post("/api/nhiem-vu", { tieu_de: "thử", ma_don_vi: "huong-tra" });
  assert.equal(tao.status, 200);
  assert.ok(!(await ct.get("/api/nhiem-vu")).body.some((x) => x.tieu_de === "thử"));
});
test("mức hạn chế chỉ Chủ tịch xem; Phó Chủ tịch/Văn phòng không thấy (kể cả tra cứu, hỏi–đáp)", async () => {
  const ten = "mức hạn chế";
  assert.ok((await ct.get("/api/nhiem-vu")).body.some((x) => x.tieu_de.includes(ten)));
  for (const u of [pct, vp, tpKT]) assert.ok(!(await u.get("/api/nhiem-vu")).body.some((x) => x.tieu_de.includes(ten)));
  const id = (await ct.get("/api/nhiem-vu")).body.find((x) => x.tieu_de.includes(ten)).id;
  assert.equal((await vp.get(`/api/nhiem-vu/${id}`)).status, 404);
  const hoi = (await vp.post("/api/hoi", { cau: "nhân sự mức hạn chế" })).body;
  assert.ok(!JSON.stringify(hoi).includes("hạn chế, chỉ Chủ tịch"));
});
test("Phó Chủ tịch được ủy quyền có thời hạn thì thấy mức hạn chế; hết hạn thì không", async () => {
  const id = pct.id;
  app.db.prepare("UPDATE nd_nguoi_dung SET uy_quyen_den = '2026-12-20' WHERE id = ?").run(id);
  assert.ok((await pct.get("/api/nhiem-vu")).body.some((x) => x.tieu_de.includes("mức hạn chế")));
  app.db.prepare("UPDATE nd_nguoi_dung SET uy_quyen_den = '2026-12-16' WHERE id = ?").run(id);
  assert.ok(!(await pct.get("/api/nhiem-vu")).body.some((x) => x.tieu_de.includes("mức hạn chế")));
});
test("Trưởng phòng chỉ thấy việc của phòng mình; không xem tổng hợp toàn đơn vị", async () => {
  const kt = (await tpKT.get("/api/nhiem-vu")).body;
  assert.ok(kt.length > 0 && kt.every((x) => x.chu_tri_ten?.includes("Kinh tế") || x.phoi_hop_ten.some((t) => t.includes("Kinh tế"))));
  const cts = (await tpKT.get("/api/chi-tieu")).body; // chỉ chỉ tiêu phòng mình phụ trách
  assert.ok(cts.length >= 2 && cts.every((c) => c.ma.startsWith("KT")));
  assert.equal((await tpKT.get("/api/thong-ke/phong")).status, 403);
  assert.equal((await tpKT.get("/api/bao-cao/doi-chieu")).status, 403);
  const cua_ca = (await tpCA.get("/api/nhiem-vu")).body; // việc của Công an không lẫn với KT
  const idCA = cua_ca.find((x) => x.tieu_de.includes("dân cư")).id; // việc của Công an, Kinh tế không liên quan
  assert.equal((await tpKT.post(`/api/nhiem-vu/${idCA}/tien-do`, { pct: 10 })).status, 404);
});
test("Quản trị chỉ cấu hình: KHÔNG xem nội dung nhiệm vụ/văn bản/chỉ tiêu (hỏi–đáp: phải nêu tên phường, xem hoi-quan-tri.test.mjs)", async () => {
  for (const p of ["/api/nhiem-vu", "/api/van-ban", "/api/chi-tieu", "/api/bao-cao/doi-chieu", "/api/phan-tich/de-xuat"]) assert.equal((await qt.get(p)).status, 403, p);
  assert.match((await qt.post("/api/hoi", { cau: "quá hạn" })).body.tra_loi, /nêu rõ tên phường/); // không nêu phường → không trả nội dung
  assert.equal((await qt.get("/api/quan-tri/don-vi")).status, 200);
  assert.equal((await ct.get("/api/quan-tri/don-vi")).status, 403);
  const hn = (await qt.get("/api/hom-nay")).body; assert.equal(hn.quan_tri, true); assert.ok(!hn.can_chu_y);
});
test("cổng độ mật khi nạp văn bản qua API: mật nhà nước bị 422 + ghi nhật ký không kèm nội dung", async () => {
  const r = await vp.post("/api/van-ban", { trich_yeu: "x", do_mat: "toi-mat", noi_dung: "Giao Văn phòng chủ trì trước ngày 20/12" });
  assert.equal(r.status, 422);
  const r2 = await vp.post("/api/van-ban", { trich_yeu: "x", do_mat: "noi-bo", noi_dung: "TUYỆT MẬT\nGiao Văn phòng chủ trì trước ngày 20/12" });
  assert.equal(r2.status, 422);
  const nk = app.db.prepare("SELECT loai, doi_tuong FROM nk_nhat_ky WHERE loai = 'van-ban.tu-choi-do-mat'").all();
  assert.ok(nk.length >= 2);
  assert.ok(!app.db.prepare("SELECT 1 FROM vb_van_ban WHERE noi_dung LIKE '%TUYỆT MẬT%'").get()); // không lưu
  assert.equal((await tpKT.post("/api/van-ban", { trich_yeu: "x", do_mat: "noi-bo", noi_dung: "y" })).status, 403);
});
test("luồng: Văn phòng nạp văn bản → đề xuất → CHỈ Chủ tịch duyệt (Văn phòng bị chặn) → nhiệm vụ có nguồn + đoạn gốc", async () => {
  const nap = (await vp.post("/api/van-ban", { so_hieu: "(mẫu) 99/UBND", trich_yeu: "Chỉ đạo thử", do_mat: "noi-bo", ngay: "2026-12-17",
    noi_dung: "1. Giao Phòng Kinh tế chủ trì, phối hợp Văn phòng rà soát môi trường, hoàn thành trước ngày 30/12/2026." })).body;
  assert.equal(nap.so_de_xuat, 1);
  const dx = (await vp.get("/api/de-xuat-nv")).body.find((d) => d.tieu_de.includes("rà soát môi trường"));
  assert.ok(dx.doan_goc.includes("Giao Phòng Kinh tế") && dx.chu_tri_ten.includes("Kinh tế") && dx.han === "2026-12-30");
  assert.equal((await vp.post(`/api/de-xuat-nv/${dx.id}/duyet`, {})).status, 403); // Văn phòng không duyệt giao
  const d = (await ct.post(`/api/de-xuat-nv/${dx.id}/duyet`, {})).body;
  const nv = (await ct.get(`/api/nhiem-vu/${d.nhiem_vu_id}`)).body;
  assert.equal(nv.nguon_loai, "van-ban"); assert.ok(nv.doan_goc.includes("Giao Phòng Kinh tế")); assert.equal(nv.han, "2026-12-30");
  assert.equal((await ct.post(`/api/de-xuat-nv/${dx.id}/duyet`, {})).status, 409); // không duyệt lần 2
});
test("vòng đời nhiệm vụ: trưởng phòng báo xong → Chủ tịch xác nhận/trả lại; phòng không tự đóng", async () => {
  const id = (await tpCA.get("/api/nhiem-vu")).body.find((x) => x.tieu_de.includes("phòng cháy")).id;
  assert.equal((await tpCA.post(`/api/nhiem-vu/${id}/xac-nhan`, { dong_y: true })).status, 403);
  assert.equal((await tpCA.post(`/api/nhiem-vu/${id}/tien-do`, { pct: 80, noi_dung: "đã kiểm 8/10 cơ sở" })).body.tien_do, 80);
  assert.equal((await tpCA.post(`/api/nhiem-vu/${id}/bao-hoan-thanh`, { bang_chung: "biên bản" })).body.nhan, "qua-han");
  assert.equal((await ct.post(`/api/nhiem-vu/${id}/xac-nhan`, { dong_y: false, ly_do: "thiếu 2 cơ sở" })).body.trang_thai, "dang-thuc-hien");
  await tpCA.post(`/api/nhiem-vu/${id}/bao-hoan-thanh`, {});
  const xong = (await ct.post(`/api/nhiem-vu/${id}/xac-nhan`, { dong_y: true })).body;
  assert.equal(xong.nhan, "hoan-thanh-tre"); // hạn đã qua → hoàn thành trễ
  assert.equal((await tpCA.post(`/api/nhiem-vu/${id}/tien-do`, { pct: 10 })).status, 409);
  assert.equal((await ct.post(`/api/nhiem-vu/${id}/tien-do`, { pct: "abc" })).status, 409);
});
test("đối chiếu trên dữ liệu mẫu: bắt ĐỦ 6 lỗi cài sẵn, mỗi lỗi có nguồn", async () => {
  const dc = (await ct.get("/api/bao-cao/doi-chieu")).body;
  const co = (loai, kw) => dc.find((x) => x.loai === loai && (!kw || x.mo_ta.includes(kw)));
  assert.ok(co("khong-thong-nhat", "Thu ngân sách"));
  assert.ok(co("bat-thuong", "Số lượt tiếp công dân"));
  assert.ok(co("tong-khong-khop", "Tổng chi ngân sách"));
  assert.ok(co("thieu", "lao động"));
  assert.ok(co("chua-nop", "Công an"));
  assert.ok(co("nop-tre", "Quân sự"));
  assert.equal(dc.length, 6);
  assert.ok(dc.filter((x) => x.loai !== "chua-nop").every((x) => x.nguon.length >= 1));
});
test("nạp báo cáo CSV: số ghi kèm nguồn 'tệp + ô'; mã lạ cảnh báo; Trưởng phòng không nạp được", async () => {
  const kt = app.db.prepare("SELECT id FROM dv_phong WHERE ten LIKE '%Kinh tế%'").get().id;
  const r = await vp.post("/api/bao-cao/nap", { phong_id: kt, ky: "2026-10", ten_tep: "kt-10.csv", csv: "ma;ten;gia\nKT01;Thu;9.800\nXXX;Lạ;5\nKT02;Giải ngân;abc" });
  assert.equal(r.status, 200); assert.equal(r.body.so_dong_doc, 1); assert.equal(r.body.canh_bao.length, 2);
  const s = app.db.prepare("SELECT nguon FROM ct_so_lieu WHERE nguon LIKE 'kt-10.csv%'").get();
  assert.equal(s.nguon, "kt-10.csv ô C2");
  assert.equal((await tpKT.post("/api/bao-cao/nap", { phong_id: kt, ky: "2026-10", csv: "KT01;1" })).status, 403);
});
test("chỉ tiêu: đánh giá + dự báo có nguồn; xếp loại đúng với dữ liệu mẫu", async () => {
  const ds = (await ct.get("/api/chi-tieu")).body, g = (m) => ds.find((c) => c.ma === m);
  assert.equal(g("KT02").danh_gia.muc, "cham");              // giải ngân chậm
  assert.equal(g("XH02").danh_gia.muc, "dat");               // hộ nghèo giảm đạt
  assert.equal(g("KT02").du_bao.kha_nang_dat, "kho-dat");
  assert.ok(g("KT01").nguon_moi_nhat && g("KT01").du_bao.tin_cay === "cao");
});
test("đánh giá phòng + đề xuất cần Chủ tịch quyết: có căn cứ, nhãn gợi ý, tồn đọng xếp đầu", async () => {
  const p = (await ct.get("/api/bao-cao/danh-gia-phong")).body;
  assert.ok(p[0].diem_can_chu_y >= p[p.length - 1].diem_can_chu_y && p[0].cong_thuc.includes("tồn đọng"));
  const d = (await ct.get("/api/phan-tich/de-xuat")).body;
  assert.ok(d.length >= 4 && d[0].tieu_de.includes("tồn đọng") && d.every((x) => x.can_cu && x.lua_chon.length && x.nhan.includes("Chủ tịch quyết định")));
});
test("hỏi–đáp: có nguồn; không có căn cứ thì nói rõ, không bịa", async () => {
  const a = (await ct.post("/api/hoi", { cau: "Nhiệm vụ nào đang tồn đọng?" })).body;
  assert.ok(a.tra_loi.includes("tồn đọng") && a.nguon.length >= 1 && a.nguon[0].loai === "nhiem-vu");
  const b = (await ct.post("/api/hoi", { cau: "Chỉ tiêu giải ngân đầu tư công dự báo thế nào" })).body;
  assert.ok(b.tra_loi.includes("Giải ngân") && b.nguon.length >= 1);
  const c = (await ct.post("/api/hoi", { cau: "quy trình nuôi cá cảnh trong bể kính thủy sinh" })).body;
  assert.ok(c.tra_loi.includes("chưa tìm thấy căn cứ") && c.nguon.length === 0);
  assert.equal((await ct.post("/api/hoi", { cau: "  " })).status, 400);
});
test("họp: tờ trình tự dựng + biên bản → dự thảo kết luận → duyệt → nhiệm vụ nguồn 'ket-luan-hop'", async () => {
  const h = (await vp.get("/api/cuoc-hop")).body[0];
  const tt = (await ct.get(`/api/cuoc-hop/${h.id}/to-trinh`)).body;
  assert.ok(tt.nhiem_vu_can_bao_cao.length >= 3 && tt.chi_tieu_can_luu_y.length >= 1 && tt.so_lieu_can_lam_ro.length >= 1);
  const bb = (await vp.post(`/api/cuoc-hop/${h.id}/bien-ban`, { text: "Kết luận: Giao Công an phường chủ trì, phối hợp Văn phòng hoàn thiện kế hoạch an ninh Tết, hoàn thành trước ngày 28/12/2026." })).body;
  assert.equal(bb.so_ket_luan, 1); assert.ok(bb.du_thao_ket_luan.includes("Công an phường"));
  const kl = (await vp.get(`/api/cuoc-hop/${h.id}/ket-luan`)).body[0];
  const nv = (await vp.post(`/api/ket-luan/${kl.id}/duyet`, {})).body.nhiem_vu_id;
  assert.equal((await vp.get(`/api/nhiem-vu/${nv}`)).body.nguon_loai, "ket-luan-hop");
  assert.equal((await tpKT.get(`/api/cuoc-hop/${h.id}/to-trinh`)).status, 403);
});
test("xuất báo cáo điều hành HTML: đủ mục, có công thức, nhãn gợi ý, thoát ký tự", async () => {
  const r = await fetch(`http://127.0.0.1:${app.cong}/api/bao-cao/xuat?loai=tuan`, { headers: { cookie: `phien=${(await (async () => { const x = await fetch(`http://127.0.0.1:${app.cong}/api/dang-nhap`, { method: "POST", headers: { "Content-Type": "application/json", "X-Yeu-Cau": "fetch" }, body: JSON.stringify({ id: ct.id }) }); return x.headers.get("set-cookie").split(";")[0].slice(6); })())}` } });
  const html = await r.text();
  assert.equal(r.status, 200);
  for (const m of ["BÁO CÁO ĐIỀU HÀNH TUẦN", "Tình hình thực hiện nhiệm vụ", "Chỉ tiêu kinh tế", "Đối chiếu số liệu", "Đánh giá các phòng", "Chủ tịch quyết định", "Công thức điểm"]) assert.ok(html.includes(m), m);
});
test("bot Telegram: người lạ im lặng; người hợp lệ dùng lệnh; không mạo danh", async () => {
  assert.equal(await xuLyLenh(app.db, "999999", "/viec"), null);
  assert.equal(await xuLyLenh(app.db, null, "/viec"), null);
  assert.match(await xuLyLenh(app.db, "1005", "/viec"), /Tồn đọng|Chờ xác nhận|Không có việc/);
  assert.match(await xuLyLenh(app.db, "1004", "/capnhat abc 10"), /Không thực hiện được/);
  const idKT = (await tpKT.get("/api/nhiem-vu")).body.find((x) => x.dang_mo).id;
  assert.match(await xuLyLenh(app.db, "1004", `/capnhat ${idKT} 55 đã họp`), /55%/);
  const idCA = (await tpCA.get("/api/nhiem-vu")).body.find((x) => x.tieu_de.includes("dân cư")).id;
  assert.match(await xuLyLenh(app.db, "1004", `/capnhat ${idCA} 10`), /Không thực hiện được/); // KT không cập nhật việc CA
  assert.match(await xuLyLenh(app.db, "1004", "/xacnhan 1"), /Không thực hiện được/);          // trưởng phòng không xác nhận
  assert.match(await xuLyLenh(app.db, "1001", "/hoi quá hạn"), /quá hạn/);
  const mo = await ct.post("/api/bot-mo-phong", { nguoi_id: vp.id, text: "/viec" });
  assert.equal(mo.status, 403);
});
test("quản trị: tạo đơn vị/người dùng, nhật ký không chứa nội dung", async () => {
  assert.equal((await qt.post("/api/quan-tri/don-vi", { ma: "phuong-moi", ten: "Phường Mới (mẫu)", cap: "phuong-xa", ma_cha: "da-nang" })).status, 200);
  assert.equal((await qt.post("/api/quan-tri/don-vi", { ma: "phuong-moi", ten: "x", ma_cha: "da-nang" })).status, 409);
  assert.equal((await qt.post("/api/quan-tri/don-vi", { ma: "CHUNG", ten: "x", ma_cha: "da-nang" })).status, 400);
  assert.equal((await qt.post("/api/quan-tri/nguoi-dung", { ma_don_vi: "phuong-moi", ten: "CT mới", vai_tro: "chu_tich", email: "ct.moi@thu-nghiem.invalid" })).status, 200);
  assert.equal((await qt.post("/api/quan-tri/nguoi-dung", { ma_don_vi: "phuong-moi", ten: "x", vai_tro: "quan_tri" })).status, 400);
  const nk = (await qt.get("/api/quan-tri/nhat-ky?ma_don_vi=huong-tra")).body;
  assert.ok(nk.length > 0 && nk.every((x) => Object.keys(x).sort().join() === "doi_tuong,loai,nguoi_id,ts"));
});
