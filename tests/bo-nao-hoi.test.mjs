import test, { before, after } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, cpSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { taoMayChu } from "../app/server.mjs";
import { nap } from "../app/seed-demo.mjs";
import { docChuTuTep } from "../modules/core/doc-tep.mjs";
import { coChrome, pdfTuHtml } from "../modules/core/xuat/pdf.mjs";

// KHÔNG gọi Claude thật trong test: các ca cũ tắt trợ lý; các ca trợ lý dùng lệnh giả.
process.env.HOI_DAP_CLAUDE = "tat";
// Máy chủ + vault GIẢ trong thư mục tạm: không đụng bộ não thật.
const GOC = fileURLToPath(new URL("..", import.meta.url));
const d = mkdtempSync(join(tmpdir(), "bnh-"));
let m, ct, vp, cong;
before(async () => {
  for (const k of ["_MAU", "_MAU_CHUNG", "_MAU_CHUNG_QG", "_MAU_CHUNG_TINH"]) cpSync(join(GOC, "BO_NAO", k), join(d, "BO_NAO", k), { recursive: true });
  for (const a of [["vn", "Cả nước", "--cap", "quoc-gia"], ["da-nang", "Thành phố Đà Nẵng", "--cap", "tinh-tp", "--cha", "vn"], ["huong-tra", "Phường Hương Trà", "--cha", "da-nang"]])
    assert.equal(spawnSync("node", [join(GOC, "scripts/tao-don-vi.mjs"), ...a], { cwd: d }).status, 0);
  m = taoMayChu({ duongDanDb: ":memory:", duongDanKhoa: null, demo: true, goc: d });
  nap(m.db, { hom: "2026-12-17" });
  await new Promise((ok) => m.server.listen(0, "127.0.0.1", ok));
  cong = m.server.address().port;
  const vao = async (ten) => {
    const id = m.db.prepare("SELECT id FROM nd_nguoi_dung WHERE ten LIKE ?").get(`%${ten}%`).id;
    const r = await fetch(`http://127.0.0.1:${cong}/api/dang-nhap`, { method: "POST", headers: { "Content-Type": "application/json", "X-Yeu-Cau": "fetch" }, body: JSON.stringify({ id }) });
    const h = { "Content-Type": "application/json", "X-Yeu-Cau": "fetch", cookie: r.headers.get("set-cookie").split(";")[0] };
    return { post: async (p, b) => { const x = await fetch(`http://127.0.0.1:${cong}${p}`, { method: "POST", headers: h, body: JSON.stringify(b) }); return { status: x.status, body: await x.json() }; }, get: (p) => fetch(`http://127.0.0.1:${cong}${p}`, { headers: h }) };
  };
  ct = await vao("Chủ tịch (mẫu)"); vp = await vao("Chuyên viên Văn phòng");
});
after(() => m.dong());

const b64 = (s) => Buffer.from(s).toString("base64");
let riengTen;

test("đính kèm: tự phân loại, báo đọc được chữ hay không", async () => {
  const r = (await ct.post("/api/bo-nao/nap", { do_mat: "noi-bo", ten_tep: "ke-hoach-pccc.txt", tep_base64: b64("Kế hoạch phòng cháy chữa cháy khu chợ Zeta. Yêu cầu rà soát bình chữa cháy trước ngày 30. Giao tổ dân phố kiểm tra lối thoát nạn.") })).body;
  assert.equal(r.loai, "van-ban"); assert.ok(r.chu_de.includes("phòng cháy chữa cháy")); assert.equal(r.doc_duoc, true);
  const anh = (await ct.post("/api/bo-nao/nap", { do_mat: "noi-bo", ten_tep: "anh.jpg", tep_base64: b64("khong-phai-anh") })).body;
  assert.equal(anh.doc_duoc, false); assert.match(anh.ly_do, /ảnh/);
  riengTen = (await ct.post("/api/bo-nao/nap", { do_mat: "han-che", noi_dung: "Ý kiến riêng về phòng cháy chợ Zeta: mật hiệu QUYTOC cần xử lý kín." })).body.ten;
});
test("hỏi: có ý chính + nguồn; Văn phòng không thấy nội dung hạn chế kể cả khi gửi tên ghi chú", async () => {
  const a = (await ct.post("/api/bo-nao/hoi", { cau: "phòng cháy chợ Zeta thế nào?" })).body;
  assert.ok(a.y_chinh.length && a.nguon.length); assert.match(JSON.stringify(a), /QUYTOC/); assert.match(JSON.stringify(a), /bình chữa cháy/);
  const b = (await vp.post("/api/bo-nao/hoi", { cau: "phòng cháy chợ Zeta", ghi_chu: [riengTen] })).body;
  assert.match(JSON.stringify(b), /bình chữa cháy/); assert.doesNotMatch(JSON.stringify(b), /QUYTOC/);
  const loc = (await ct.post("/api/bo-nao/hoi", { cau: "phòng cháy chợ Zeta", loai: "lich" })).body;
  assert.equal(loc.nguon.length, 0);
  assert.ok((await ct.post("/api/bo-nao/hoi", { cau: "phòng cháy chợ Zeta", loai: "van-ban" })).body.nguon.length);
});
test("xuất 4 định dạng: đọc ngược được, đúng quyền, người khác không tải được", async () => {
  for (const dd of ["html", "docx", "pptx", "xlsx", ...(coChrome() ? ["pdf"] : [])]) {
    const r = await vp.post("/api/bo-nao/xuat", { cau: "phòng cháy chợ Zeta", ghi_chu: [riengTen], dinh_dang: dd });
    assert.equal(r.status, 200, `${dd}: ${r.body.loi}`);
    const tai = await vp.get(r.body.tai_url), buf = Buffer.from(await tai.arrayBuffer());
    assert.equal(tai.status, 200);
    let chu = dd === "html" ? buf.toString("utf8") : dd === "xlsx" ? "" : docChuTuTep(`x.${dd}`, buf, join(d, "tmp")).text;
    if (dd === "xlsx") { const f = join(d, "x.xlsx"); writeFileSync(f, buf); chu = spawnSync("unzip", ["-p", f, "xl/worksheets/*.xml"], { encoding: "utf8" }).stdout; } // mọi trang tính
    assert.match(chu, /bình chữa cháy/, dd); assert.doesNotMatch(chu, /QUYTOC/, dd); assert.match(chu, /Nguồn|NGUỒN/i, dd);
    assert.doesNotMatch(chu, /sổ nhiệm vụ/, dd);
    assert.equal((await ct.get(r.body.tai_url)).status, 404);
  }
  assert.equal((await vp.post("/api/bo-nao/xuat", { cau: "xyzkhongco", dinh_dang: "docx" })).status, 422);
  assert.equal((await vp.post("/api/bo-nao/xuat", { cau: "phòng cháy", dinh_dang: "exe" })).status, 400);
});

test("tệp dài: tìm được câu ở gần cuối; lượt sau không chèn câu lạc đề; 'giao thông' không dính chữ 'giao'", async () => {
  const dai = Array.from({ length: 50 }, (_, i) => `Điều ${i + 1}: nội dung thủ tục chung số ${i + 1} của đơn vị.`).join("\n") + "\nGiao Phòng Kinh tế lập danh sách hộ kinh doanh.\nPhương án giao thông quanh chợ Omega làm một chiều.";
  const n = (await ct.post("/api/bo-nao/nap", { do_mat: "noi-bo", ten_tep: "quy-che-dai.txt", tep_base64: b64(dai) })).body;
  const a = (await ct.post("/api/bo-nao/hoi", { cau: "giao thông", ghi_chu: [n.ten] })).body;
  assert.match(JSON.stringify(a.y_chinh), /chợ Omega/); assert.doesNotMatch(JSON.stringify(a.y_chinh), /hộ kinh doanh|Điều 1:/);
  const b = (await ct.post("/api/bo-nao/hoi", { cau: "tóm tắt tệp này", ghi_chu: [n.ten] })).body;
  assert.ok(b.y_chinh.length >= 3);
});
test("PDF nhiều dòng: ý chính là câu trọn vẹn", { skip: !coChrome() }, async () => {
  const cau = "Yêu cầu toàn bộ hộ kinh doanh tại khu chợ Sigma phải trang bị bình chữa cháy xách tay, niêm yết nội quy an toàn và giữ lối thoát hiểm luôn thông thoáng trong suốt thời gian hoạt động hằng ngày.";
  const pdf = await pdfTuHtml(`<meta charset="utf-8"><body style="font-size:22px"><p>${cau}</p></body>`);
  const n = (await ct.post("/api/bo-nao/nap", { do_mat: "noi-bo", ten_tep: "sigma.pdf", tep_base64: pdf.toString("base64") })).body;
  const a = (await ct.post("/api/bo-nao/hoi", { cau: "bình chữa cháy chợ Sigma", ghi_chu: [n.ten] })).body;
  assert.ok(a.y_chinh.some((y) => y.noi.startsWith("Yêu cầu toàn bộ") && y.noi.endsWith("hằng ngày.")), JSON.stringify(a.y_chinh));
});
