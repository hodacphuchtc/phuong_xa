import test, { before, after } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, cpSync, writeFileSync, readFileSync, existsSync, rmSync, chmodSync, mkdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { taoMayChu } from "../app/server.mjs";
import { nap } from "../app/seed-demo.mjs";
import { anDanh, moAnDanh } from "../modules/core/an-danh.mjs";
import { kiemTraLoi } from "../modules/bo-nao/tong-hop.mjs";
import { locNguonNgoai } from "../modules/bo-nao/nguon-ngoai.mjs";

// Máy chủ + vault GIẢ; “Claude” là một lệnh giả ghi lại đúng những gì nhận được rồi trả theo kịch bản.
const GOC = fileURLToPath(new URL("..", import.meta.url));
const d = mkdtempSync(join(tmpdir(), "bnt-")), NHAN = join(d, "nhan.json"), TRA = join(d, "tra.txt"), GIA = join(d, "claude-gia.mjs");
writeFileSync(GIA, `#!${process.execPath}
import { readFileSync, writeFileSync } from "node:fs";
let v = ""; for await (const c of process.stdin) v += c;
writeFileSync(${JSON.stringify(NHAN)}, JSON.stringify({ vao: v, args: process.argv.slice(2), env: Object.keys(process.env) }));
const t = readFileSync(${JSON.stringify(TRA)}, "utf8"); if (t === "LOI") process.exit(1); process.stdout.write(t);
`);
chmodSync(GIA, 0o755);
process.env.HOI_DAP_CLAUDE = GIA;
process.env.TELEGRAM_BOT_TOKEN__THU = "bi-mat-thu";

let m, ct, vp, pho;
before(async () => {
  for (const k of ["_MAU", "_MAU_CHUNG", "_MAU_CHUNG_QG", "_MAU_CHUNG_TINH"]) cpSync(join(GOC, "BO_NAO", k), join(d, "BO_NAO", k), { recursive: true });
  for (const a of [["vn", "Cả nước", "--cap", "quoc-gia"], ["da-nang", "Thành phố Đà Nẵng", "--cap", "tinh-tp", "--cha", "vn"], ["huong-tra", "Phường Hương Trà", "--cha", "da-nang"]])
    assert.equal(spawnSync("node", [join(GOC, "scripts/tao-don-vi.mjs"), ...a], { cwd: d }).status, 0);
  m = taoMayChu({ duongDanDb: ":memory:", duongDanKhoa: null, demo: true, goc: d });
  nap(m.db, { hom: "2026-12-17" });
  await new Promise((ok) => m.server.listen(0, "127.0.0.1", ok));
  const goc = `http://127.0.0.1:${m.server.address().port}`;
  const vao = async (ten) => {
    const id = m.db.prepare("SELECT id FROM nd_nguoi_dung WHERE ten LIKE ?").get(`%${ten}%`).id;
    const r = await fetch(`${goc}/api/dang-nhap`, { method: "POST", headers: { "Content-Type": "application/json", "X-Yeu-Cau": "fetch" }, body: JSON.stringify({ id }) });
    const h = { "Content-Type": "application/json", "X-Yeu-Cau": "fetch", cookie: r.headers.get("set-cookie").split(";")[0] };
    return { post: async (p, b) => { const x = await fetch(goc + p, { method: "POST", headers: h, body: JSON.stringify(b) }); return { status: x.status, body: await x.json() }; }, get: (p) => fetch(goc + p, { headers: h }) };
  };
  ct = await vao("Chủ tịch (mẫu)"); vp = await vao("Chuyên viên Văn phòng");
  m.db.prepare("UPDATE nd_nguoi_dung SET uy_quyen_den = '2099-01-01' WHERE ten LIKE '%Phó%'").run();
  pho = await vao("Phó Chủ tịch (mẫu)");
  await ct.post("/api/bo-nao/nap", { do_mat: "noi-bo", tieu_de: "Kế hoạch chợ Zeta", noi_dung: "Văn bản kế hoạch phòng cháy chợ Zeta: kinh phí 100.000.000.000 đồng, hạn ngày 30/12. Đầu mối ông Trần Văn Bình, điện thoại 0905 123 456." });
  await ct.post("/api/bo-nao/nap", { do_mat: "han-che", tieu_de: "Ý kiến riêng chợ Zeta", noi_dung: "Văn bản ý kiến riêng về phòng cháy chợ Zeta: mật hiệu QUYTOC cần xử lý kín trong tuần." });
});
after(() => m.dong());

const kich = (ds) => { writeFileSync(TRA, typeof ds === "string" ? ds : JSON.stringify({ tra_loi: ds })); rmSync(NHAN, { force: true }); };
const nhan = () => JSON.parse(readFileSync(NHAN, "utf8"));
const hoi = (ai, cau = "phòng cháy chợ Zeta") => ai.post("/api/bo-nao/hoi", { cau }).then((r) => r.body);

test("che dữ liệu cá nhân mà không làm sai số tiền", () => {
  assert.equal(anDanh("chi 100.000.000.000 đồng, mã 1020000000000"), "chi 100.000.000.000 đồng, mã 1020000000000");
  const bang = new Map(), che = anDanh("Gặp ông Trần Văn Bình, số 0905 123 456, thư a@b.gov.vn.", bang);
  assert.doesNotMatch(che, /Bình|0905|a@b/);
  assert.equal(moAnDanh(che, bang), "Gặp ông Trần Văn Bình, số 0905 123 456, thư a@b.gov.vn.");
  assert.doesNotMatch(anDanh("Đồng chí Nguyễn Văn A, đ/c Lê Thị Hoa và ông TRẦN VĂN BÌNH."), /Nguyễn|Hoa|TRẦN/);
});

test("máy loại ý bịa số, sai nguồn, lạc từ ngữ", () => {
  const nguon = [{ so: 1, tieu_de: "Kế hoạch chợ", trich: ["Kinh phí 1.500.000 đồng, hạn ngày 05/12."] }];
  const r = kiemTraLoi(JSON.stringify({ tra_loi: [
    { cau: "Kinh phí là 1500000 đồng, hạn ngày 5/12.", nguon: [1] },
    { cau: "Kinh phí là 9.000.000 đồng, hạn ngày 05/12.", nguon: [1] },
    { cau: "Kinh phí là 1.500.000 đồng.", nguon: [2] },
    { cau: "Hạn ngày 05/12.", nguon: [] },
    { cau: "Đoàn thanh niên tổ chức hội thi văn nghệ rất thành công.", nguon: [1] },
  ] }), nguon, { nguongKhop: 0.55 });
  assert.equal(r.doan.length, 1); assert.equal(r.bo, 4);
  const n2 = [{ so: 1, tieu_de: "Kế hoạch", trich: ["Kinh phí 100 triệu đồng do [HỌ TÊN 1] phụ trách."] }, { so: 2, tieu_de: "Khác", trich: ["Đầu mối [HỌ TÊN 2] phụ trách."] }];
  const k = kiemTraLoi(JSON.stringify({ tra_loi: [{ cau: "Kinh phí 100 tỷ đồng.", nguon: [1] }, { cau: "Kinh phí đồng do [HỌ TÊN 2] phụ trách.", nguon: [1] }, { cau: "Kinh phí [5 tỷ] đồng phụ trách.", nguon: [1] }] }), n2, { nguongKhop: 0.55 });
  assert.equal(k.doan.length, 0);
  assert.throws(() => kiemTraLoi("xin chào", nguon, { nguongKhop: 0.5 }), /sai-dang/);
});

test("Chủ tịch hỏi: nội dung riêng được gửi, thông tin cá nhân bị che, máy chủ không đưa token cho tiến trình AI", async () => {
  kich([{ cau: "Kế hoạch phòng cháy chợ Zeta có kinh phí 100.000.000.000 đồng, hạn ngày 30/12.", nguon: [1, 2] }]);
  const r = await hoi(ct);
  assert.equal(r.tra_loi?.length, 1, r.ghi_chu_ai);
  const g = nhan();
  assert.match(g.vao, /QUYTOC/); assert.match(g.vao, /100\.000\.000\.000 đồng/);
  assert.doesNotMatch(g.vao, /0905|Trần Văn Bình/);
  assert.doesNotMatch(g.args.join(" "), /Zeta/);
  assert.ok(g.args.includes("--safe-mode") && g.args.includes("--tools"));
  assert.ok(!g.env.includes("TELEGRAM_BOT_TOKEN__THU"));
});

test("người khác và Phó được ủy quyền không làm nội dung riêng đi ra ngoài", async () => {
  kich([{ cau: "Kế hoạch phòng cháy chợ Zeta có hạn ngày 30/12.", nguon: [1] }]);
  const a = await hoi(vp);
  assert.doesNotMatch(nhan().vao + JSON.stringify(a), /QUYTOC/);
  kich([{ cau: "Kế hoạch phòng cháy chợ Zeta có hạn ngày 30/12.", nguon: [1] }]);
  const b = await hoi(pho);
  assert.match(JSON.stringify(b.nguon), /QUYTOC/); // Phó được ủy quyền vẫn XEM được trên máy
  assert.doesNotMatch(nhan().vao, /QUYTOC/); // nhưng không gửi cho AI
  assert.match(b.ghi_chu_ai, /không gửi/);
});

test("AI lỗi → trả bản trích kèm ghi chú", async () => {
  kich("LOI");
  const r = await hoi(ct);
  assert.ok(!r.tra_loi && r.y_chinh.length); assert.match(r.ghi_chu_ai, /trích nguyên văn/);
});

test("“văn bản mới nhất bộ não mới được học” → lấy theo thứ tự nạp", async () => {
  await ct.post("/api/bo-nao/nap", { do_mat: "noi-bo", tieu_de: "Thông báo trồng cây Delta", noi_dung: "Văn bản thông báo phát động trồng cây tại công viên Delta vào sáng thứ bảy." });
  kich("LOI");
  const r = await hoi(ct, "trích dẫn cho tôi thông tin văn bản mới nhất bộ não mới được học");
  assert.equal(r.moi_nhat, true); assert.equal(r.nguon[0].tieu_de, "Thông báo trồng cây Delta");
  assert.match(JSON.stringify(r.y_chinh), /Delta/);
  const b = await hoi(vp, "văn bản mới nạp gần đây nhất");
  assert.doesNotMatch(JSON.stringify(b), /QUYTOC/);
});

test("“mới nhất” có chủ đề chỉ nằm ở kho chung vẫn tìm ra", async () => {
  writeFileSync(join(d, "BO_NAO", "chung", "tinh-tp", "da-nang", "dat-dai.md"), "---\nloai: van-ban\ntieu_de: Quy định đất đai\n---\nQuy định đất đai Omega yêu cầu rà soát hồ sơ địa chính.\n");
  kich("LOI");
  const r = await hoi(ct, "quy định mới nhất về đất đai Omega");
  assert.match(JSON.stringify(r.nguon), /Omega/);
});

test("xuất đúng câu trả lời đã hiện; mã của người khác không dùng được", async () => {
  kich([{ cau: "Kế hoạch phòng cháy chợ Zeta có hạn ngày 30/12.", nguon: [1, 2] }]); // không phụ thuộc thứ tự xếp hạng
  const r = await hoi(ct);
  rmSync(NHAN, { force: true });
  const x = await ct.post("/api/bo-nao/xuat", { ma: r.ma, dinh_dang: "html" });
  assert.equal(x.status, 200, x.body.loi);
  assert.match(await (await ct.get(x.body.tai_url)).text(), /Nội dung trả lời[\s\S]*hạn ngày 30\/12/);
  assert.equal(existsSync(NHAN), false, "xuất không gọi AI lần nữa");
  assert.equal((await vp.post("/api/bo-nao/xuat", { ma: r.ma, dinh_dang: "html" })).status, 410);
});

test("trợ lý không thấy câu trả lời → báo không có trong bộ não, không bày đoạn trích lạc đề; ý bị máy loại thì vẫn đưa bản trích", async () => {
  kich([]);
  const r = await hoi(ct);
  assert.equal(r.khong_co, true); assert.equal(r.y_chinh.length, 0); assert.equal(r.nguon.length, 0);
  kich([{ cau: "Kinh phí là 999 tỷ đồng.", nguon: [1] }]);
  const b = await hoi(ct);
  assert.ok(!b.khong_co && b.y_chinh.length);
});

test("ghi chú chi_cho (vd tài khoản đăng nhập): Chủ tịch xem được trên máy nhưng KHÔNG gửi cho trợ lý AI", async () => {
  mkdirSync(join(d, "BO_NAO", "don-vi", "huong-tra", "01_DON_VI"), { recursive: true });
  writeFileSync(join(d, "BO_NAO", "don-vi", "huong-tra", "01_DON_VI", "tk.md"), "---\ntieu_de: Tài khoản thử\ndo_mat: rieng\nchi_cho: chu_tich\nhien_toan_van: co\n---\ntài khoản đăng nhập thử, mật mã ZXCVBN giả.\n");
  kich([]);
  const r = await hoi(ct, "tài khoản đăng nhập thử");
  assert.ok(!existsSync(NHAN) || !nhan().vao.includes("ZXCVBN"));
  assert.match(JSON.stringify(r.nguon), /ZXCVBN/);
  assert.ok(r.nguon.some((x) => x.han_che));
});

// Giả dòng sự kiện stream-json của Claude khi bật WebSearch.
const suKien = (ds, links = [{ title: "Trang chính thống", url: "https://vi-du.gov.vn/a" }]) =>
  [JSON.stringify({ type: "user", tool_use_result: { results: [{ content: links }] } }), JSON.stringify({ type: "result", result: JSON.stringify({ tra_loi: ds }) })].join("\n");

test("nguồn ngoài: đường dẫn AI tự bịa bị bỏ; không tìm kiếm thì không có gì", () => {
  const duong = new Map([["https://vi-du.gov.vn/a", "A"]]);
  const r = locNguonNgoai({ duong, chu: JSON.stringify({ tra_loi: [{ cau: "Ý có nguồn thật.", nguon: ["https://vi-du.gov.vn/a", "https://bia.example/x"] }, { cau: "Ý chỉ dẫn nguồn bịa.", nguon: ["https://bia.example/x"] }] }) }, 6);
  assert.deepEqual(r.tra_loi, [{ cau: "Ý có nguồn thật.", nguon: [1] }]);
  assert.deepEqual(r.nguon, [{ so: 1, tieu_de: "A", url: "https://vi-du.gov.vn/a" }]);
  assert.equal(locNguonNgoai({ duong: new Map(), chu: JSON.stringify({ tra_loi: [{ cau: "Trả lời theo trí nhớ.", nguon: ["https://vi-du.gov.vn/a"] }] }) }, 6).tra_loi.length, 0);
});

test("nguồn ngoài: chỉ gửi câu hỏi đã che, không gửi bộ não; lưu vào phiên, mở lại và xuất được; người khác không dùng được", async () => {
  kich("LOI");
  const r = (await ct.post("/api/bo-nao/hoi", { cau: "phòng cháy chợ Zeta 0905 123 456", phien: 0 })).body;
  assert.ok(r.tin);
  assert.equal((await ct.post("/api/bo-nao/hoi-ngoai", { tin: r.tin })).status, 422); // AI lỗi: phần bộ não còn nguyên, hỏi lại được
  kich(suKien([{ cau: "Quy định phòng cháy chợ công bố trên cổng nhà nước.", nguon: ["https://vi-du.gov.vn/a"] }]));
  const k = await ct.post("/api/bo-nao/hoi-ngoai", { tin: r.tin, cau: "câu do trình duyệt bịa" });
  assert.equal(k.status, 200, k.body.loi); assert.equal(k.body.tra_loi.length, 1);
  const g = nhan();
  assert.match(g.vao, /phòng cháy chợ Zeta/);
  assert.doesNotMatch(g.vao, /QUYTOC|kinh phí|Kế hoạch|0905|bịa/);
  assert.equal(g.args[g.args.indexOf("--tools") + 1], "WebSearch");
  rmSync(NHAN, { force: true });
  assert.equal((await ct.post("/api/bo-nao/hoi-ngoai", { tin: r.tin })).status, 200);
  assert.equal(existsSync(NHAN), false, "đã có thì không tìm lại");
  assert.equal((await vp.post("/api/bo-nao/hoi-ngoai", { tin: r.tin })).status, 404);
  assert.equal((await (await ct.get(`/api/bo-nao/phien-chi-tiet?id=${r.phien_id}`)).json()).tin[0].du_lieu.ngoai.nguon[0].url, "https://vi-du.gov.vn/a");
  const x = (await ct.post("/api/bo-nao/xuat", { tin: r.tin, dinh_dang: "html" })).body;
  assert.match(await (await ct.get(x.tai_url)).text(), /Nguồn ngoài[\s\S]*vi-du\.gov\.vn\/a/);
});

test("nguồn ngoài khi bộ não không có: vẫn mở lại và xuất đủ 5 định dạng; lượt gọi bộ não không có công cụ", async () => {
  kich([]);
  const r = (await ct.post("/api/bo-nao/hoi", { cau: "phòng cháy chợ Zeta", phien: 0 })).body;
  assert.equal(r.khong_co, true); assert.equal(nhan().args[nhan().args.indexOf("--tools") + 1], "");
  assert.equal((await ct.post("/api/bo-nao/xuat", { tin: r.tin, dinh_dang: "html" })).status, 422);
  kich(suKien([{ cau: "Thông tin công khai về phòng cháy chợ.", nguon: ["https://vi-du.gov.vn/a"] }]));
  assert.equal((await ct.post("/api/bo-nao/hoi-ngoai", { tin: r.tin })).status, 200);
  for (const dinh_dang of ["html", "docx", "xlsx", "pptx", "pdf"]) {
    const x = await ct.post("/api/bo-nao/xuat", { tin: r.tin, dinh_dang });
    assert.equal(x.status, 200, `${dinh_dang}: ${x.body.loi}`);
  }
});
