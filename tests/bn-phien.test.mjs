import test, { before, after } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, cpSync, rmSync, existsSync, readdirSync, writeFileSync, utimesSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { taoMayChu } from "../app/server.mjs";
import { nap } from "../app/seed-demo.mjs";
import { goi } from "../modules/core/dich-vu.mjs";
import { taoZip } from "../modules/core/zip.mjs";

process.env.HOI_DAP_CLAUDE = "tat";
const GOC = fileURLToPath(new URL("..", import.meta.url));
const d = mkdtempSync(join(tmpdir(), "ph-"));
const THU_MUC = join(d, "OUTPUT", "huong-tra", "bo-nao-tra-cuu");
let m, goc, ct, vp, qt;

before(async () => {
  for (const k of ["_MAU", "_MAU_CHUNG", "_MAU_CHUNG_QG", "_MAU_CHUNG_TINH"]) cpSync(join(GOC, "BO_NAO", k), join(d, "BO_NAO", k), { recursive: true });
  for (const a of [["vn", "Cả nước", "--cap", "quoc-gia"], ["da-nang", "Thành phố Đà Nẵng", "--cap", "tinh-tp", "--cha", "vn"], ["huong-tra", "Phường Hương Trà", "--cha", "da-nang"]])
    assert.equal(spawnSync("node", [join(GOC, "scripts/tao-don-vi.mjs"), ...a], { cwd: d }).status, 0);
  m = taoMayChu({ duongDanDb: ":memory:", duongDanKhoa: null, demo: true, goc: d });
  nap(m.db, { hom: "2026-12-17" });
  await new Promise((ok) => m.server.listen(0, "127.0.0.1", ok));
  goc = `http://127.0.0.1:${m.server.address().port}`;
  const vao = async (dk) => {
    const id = m.db.prepare(`SELECT id FROM nd_nguoi_dung WHERE ${dk} LIMIT 1`).get().id;
    const r = await fetch(`${goc}/api/dang-nhap`, { method: "POST", headers: { "Content-Type": "application/json", "X-Yeu-Cau": "fetch" }, body: JSON.stringify({ id }) });
    const h = { "Content-Type": "application/json", "X-Yeu-Cau": "fetch", cookie: r.headers.get("set-cookie").split(";")[0] };
    return {
      id,
      post: async (duong, b) => { const x = await fetch(goc + duong, { method: "POST", headers: h, body: JSON.stringify(b) }); return { status: x.status, body: await x.json() }; },
      get: async (duong) => { const x = await fetch(goc + duong, { headers: h }); return { status: x.status, body: (x.headers.get("content-type") ?? "").includes("json") ? await x.json() : Buffer.from(await x.arrayBuffer()) }; },
    };
  };
  ct = await vao("ten LIKE '%Chủ tịch (mẫu)%'"); vp = await vao("ten LIKE '%Chuyên viên Văn phòng%'"); qt = await vao("vai_tro = 'quan_tri'");
});
after(() => { m.dong(); rmSync(d, { recursive: true, force: true }); });

const hoi = async (ai, cau, phien = 0) => (await ai.post("/api/bo-nao/hoi", { cau, phien })).body;

test("phiên: lưu lượt hỏi, mở lại, xuất tệp và tạo lại khi tệp đã dọn; người khác không xem được", async () => {
  await ct.post("/api/bo-nao/nap", { noi_dung: "Kế hoạch trồng cây xanh tuyến đường mẫu. Hoàn thành trồng cây xanh trước ngày 30 tháng 12.", do_mat: "noi-bo" });
  const a = await hoi(ct, "trồng cây xanh");
  assert.ok(a.phien_id && a.tin && a.y_chinh.length);
  const b = await hoi(ct, "cây xanh tuyến đường", a.phien_id);
  assert.equal(b.phien_id, a.phien_id);
  const ds = (await ct.get("/api/bo-nao/phien")).body.ds;
  assert.equal(ds.length, 1); assert.equal(ds[0].ten, "trồng cây xanh");
  assert.equal((await ct.get(`/api/bo-nao/phien-chi-tiet?id=${a.phien_id}`)).body.tin.length, 2);

  const x = (await ct.post("/api/bo-nao/xuat", { tin: a.tin, dinh_dang: "docx" })).body;
  assert.ok(x.tai_url && x.xem_url);
  assert.equal((await ct.get(x.tai_url)).status, 200);
  assert.ok(!readdirSync(THU_MUC).some((t) => t.endsWith(".html")), "bản xem chỉ dựng khi bấm xem");
  assert.match(String((await ct.get(x.xem_url)).body), /trồng cây/i);
  rmSync(THU_MUC, { recursive: true });
  assert.equal((await ct.get(x.tai_url)).status, 200, "tạo lại từ câu trả lời đã lưu");
  assert.equal((await ct.get(`/api/bo-nao/phien-chi-tiet?id=${a.phien_id}`)).body.tin[0].tep.length, 1);
  assert.equal((await ct.get("/api/bo-nao/tai-lieu")).body.ds.length, 1);

  for (const ai of [vp, qt]) {
    assert.ok((await ai.get(`/api/bo-nao/phien-chi-tiet?id=${a.phien_id}`)).status >= 400);
    assert.ok((await ai.get(x.tai_url)).status >= 400);
    assert.ok((await ai.post("/api/bo-nao/phien-xoa", { id: a.phien_id })).status >= 400);
    assert.ok((await ai.post("/api/bo-nao/xuat", { tin: a.tin, dinh_dang: "docx" })).status >= 400);
  }
  assert.equal((await vp.get("/api/bo-nao/phien")).body.ds.length, 0);
  // gửi mã phiên của người khác → tạo phiên của mình, không chèn vào phiên kia
  assert.notEqual((await hoi(vp, "trồng cây xanh", a.phien_id)).phien_id, a.phien_id);
});

test("phiên: mất quyền thì nội dung “chỉ Chủ tịch” bị ẩn, tệp không tải được", async () => {
  await ct.post("/api/bo-nao/nap", { noi_dung: "Phương án bí mật hồ chứa nước mẫu. Kiểm tra hồ chứa nước trong tuần.", do_mat: "han-che" });
  const a = await hoi(ct, "hồ chứa nước");
  const x = (await ct.post("/api/bo-nao/xuat", { tin: a.tin, dinh_dang: "docx" })).body;
  m.db.prepare("UPDATE nd_nguoi_dung SET vai_tro = 'van_phong' WHERE id = ?").run(ct.id);
  try {
    const p = (await ct.get(`/api/bo-nao/phien-chi-tiet?id=${a.phien_id}`)).body;
    assert.equal(p.tin[0].an, true); assert.ok(!JSON.stringify(p.tin).includes("hồ chứa"));
    assert.equal((await ct.get(x.tai_url)).status, 403);
    assert.ok(!JSON.stringify(p).includes("hồ chứa"), "tên phiên cũng không lộ");
    const ds = (await ct.get("/api/bo-nao/phien")).body.ds;
    assert.ok(!JSON.stringify(ds).includes("hồ chứa"));
    assert.ok((await ct.post("/api/bo-nao/phien-sua", { id: a.phien_id, ten: "Tên khác" })).status >= 400);
    assert.ok(!(await ct.get("/api/bo-nao/tai-lieu")).body.ds.some((t) => t.tai_url === x.tai_url));
  } finally { m.db.prepare("UPDATE nd_nguoi_dung SET vai_tro = 'chu_tich' WHERE id = ?").run(ct.id); }
});

test("phiên: điền mẫu được lưu và tải lại được; nạp qua chat chỉ lưu tên", async () => {
  const W = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"';
  const mau = taoZip([{ ten: "[Content_Types].xml", noi: "<Types/>" }, { ten: "word/document.xml", noi: `<?xml version="1.0"?><w:document ${W}><w:body><w:p><w:r><w:t>Tổng số: {thuoc_ky} việc; kỳ {ky}.</w:t></w:r></w:p></w:body></w:document>` }]);
  const r = (await ct.post("/api/bo-nao/theo-mau", { phien: 0, cau: "thống kê năm 2026 theo mẫu", ten_tep: "mau.docx", tep_base64: mau.toString("base64") })).body;
  assert.equal((await ct.get(r.tai_url)).status, 200);
  const n = (await ct.post("/api/bo-nao/nap", { phien: r.phien_id, do_mat: "noi-bo", ten_tep: "ghi-chu.txt", tep_base64: Buffer.from("Nội dung riêng của tệp đính kèm mẫu.").toString("base64") })).body;
  assert.equal(n.phien_id, r.phien_id);
  const p = (await ct.get(`/api/bo-nao/phien-chi-tiet?id=${r.phien_id}`)).body;
  assert.deepEqual(p.tin.map((t) => t.loai), ["mau", "nap"]);
  assert.equal(p.tin[0].du_lieu.tai_url, p.tin[0].tep[0].tai_url);
  assert.ok(!JSON.stringify(p.tin[1]).includes("Nội dung riêng"));
});

test("phiên: đổi tên, ghim, xóa; dọn theo hạn chỉ đụng mục trong bảng phiên", async () => {
  const cu = await hoi(ct, "trồng cây xanh"), ghim = await hoi(ct, "cây xanh đường");
  const xCu = (await ct.post("/api/bo-nao/xuat", { tin: cu.tin, dinh_dang: "xlsx" })).body;
  const xGhim = (await ct.post("/api/bo-nao/xuat", { tin: ghim.tin, dinh_dang: "pptx" })).body;
  assert.equal((await ct.post("/api/bo-nao/phien-sua", { id: ghim.phien_id, ten: "Cây xanh", ghim: true })).body.ten, "Cây xanh");
  const ngoai = join(THU_MUC, "tep-co-tu-truoc-u1.docx"); writeFileSync(ngoai, "x");
  const xua = new Date(Date.now() - 200 * 86400000);
  for (const t of readdirSync(THU_MUC)) utimesSync(join(THU_MUC, t), xua, xua);
  m.db.prepare("UPDATE bn_phien SET dung_luc = ? WHERE id IN (?, ?)").run(xua.toISOString(), cu.phien_id, ghim.phien_id);
  const kq = goi("bo-nao.donPhien");
  assert.equal(kq.phien, 1);
  assert.equal((await ct.get(`/api/bo-nao/phien-chi-tiet?id=${cu.phien_id}`)).status, 404);
  assert.equal((await ct.get(xCu.tai_url)).status, 404);
  assert.ok(existsSync(ngoai), "tệp ngoài bảng phiên giữ nguyên");
  assert.equal((await ct.get(xGhim.tai_url)).status, 200, "phiên ghim còn, tệp tạo lại");
  assert.equal((await ct.post("/api/bo-nao/phien-xoa", { id: ghim.phien_id })).body.ok, true);
  assert.equal((await ct.get(xGhim.tai_url)).status, 404);
});

test("phiên: còn nguyên sau khi máy chủ khởi động lại", async () => {
  const csdl = join(d, "lai.db"), mo = async () => {
    const x = taoMayChu({ duongDanDb: csdl, duongDanKhoa: null, demo: true, goc: d });
    if (!x.db.prepare("SELECT 1 FROM nd_nguoi_dung LIMIT 1").get()) nap(x.db, { hom: "2026-12-17" });
    await new Promise((ok) => x.server.listen(0, "127.0.0.1", ok));
    const g = `http://127.0.0.1:${x.server.address().port}`;
    const id = x.db.prepare("SELECT id FROM nd_nguoi_dung WHERE ten LIKE '%Chủ tịch (mẫu)%'").get().id;
    const r = await fetch(`${g}/api/dang-nhap`, { method: "POST", headers: { "Content-Type": "application/json", "X-Yeu-Cau": "fetch" }, body: JSON.stringify({ id }) });
    const h = { "Content-Type": "application/json", "X-Yeu-Cau": "fetch", cookie: r.headers.get("set-cookie").split(";")[0] };
    return { x, goi: (duong, b) => fetch(g + duong, b ? { method: "POST", headers: h, body: JSON.stringify(b) } : { headers: h }) };
  };
  let may = await mo();
  const a = await (await may.goi("/api/bo-nao/hoi", { cau: "trồng cây xanh", phien: 0 })).json();
  may.x.dong();
  may = await mo();
  try {
    assert.equal((await (await may.goi(`/api/bo-nao/phien-chi-tiet?id=${a.phien_id}`)).json()).tin.length, 1);
    const tep = await (await may.goi("/api/bo-nao/xuat", { tin: a.tin, dinh_dang: "pdf" })).json();
    assert.equal((await may.goi(tep.tai_url)).status, 200);
  } finally { may.x.dong(); }
});
