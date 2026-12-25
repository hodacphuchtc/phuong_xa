import test, { before, after } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, cpSync, writeFileSync, readFileSync, rmSync, chmodSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { taoMayChu } from "../app/server.mjs";
import { nap } from "../app/seed-demo.mjs";
import { taoZip } from "../modules/core/zip.mjs";
import { docZip } from "../modules/core/mau/zip-doc.mjs";
import { ghepGiaTri } from "../modules/bo-nao/theo-mau.mjs";
import { kyTrongCau } from "../modules/bo-nao/theo-mau-ke-hoach.mjs";

const GOC = fileURLToPath(new URL("..", import.meta.url));
const d = mkdtempSync(join(tmpdir(), "tm-")), NHAN = join(d, "nhan.json"), TRA = join(d, "tra.json"), GIA = join(d, "claude-gia.mjs");
writeFileSync(GIA, `#!${process.execPath}
import { readFileSync, appendFileSync } from "node:fs";
let v = ""; for await (const c of process.stdin) v += c;
appendFileSync(${JSON.stringify(NHAN)}, v + "\\n");
const kb = JSON.parse(readFileSync(${JSON.stringify(TRA)}, "utf8"));
process.stdout.write(JSON.stringify(v.includes('"muc"') ? kb.tra : kb.keHoach));
`);
chmodSync(GIA, 0o755);
process.env.HOI_DAP_CLAUDE = "tat";

// ---- tệp mẫu dựng tay ----
const W = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"';
const p = (...chu) => `<w:p>${chu.map((c) => `<w:r><w:t xml:space="preserve">${c}</w:t></w:r>`).join("")}</w:p>`;
const hang = (o) => `<w:tr>${o.map((c) => `<w:tc>${p(c)}</w:tc>`).join("")}</w:tr>`;
const docx = (than) => taoZip([{ ten: "[Content_Types].xml", noi: "<Types/>" }, { ten: "word/styles.xml", noi: "<giu-nguyen mã='Đ'/>" },
  { ten: "word/document.xml", noi: `<?xml version="1.0"?><w:document ${W}><w:body>${than}</w:body></w:document>` }]);
const MAU_WORD = docx(p("Tổng số: {thuoc", "_ky} việc; kỳ {ky}.") + `<w:tbl>${hang(["TT", "Nội dung công việc", "Thời hạn"])}${hang(["1", "Việc cũ số 99", "01/01/2020"])}</w:tbl>` + p("Người lập"));

const o = (ref, v) => (typeof v === "number" ? `<c r="${ref}" s="1"><v>${v}</v></c>` : `<c r="${ref}" t="inlineStr"><is><t>${v}</t></is></c>`);
const xlsx = taoZip([
  { ten: "[Content_Types].xml", noi: '<Types><Override PartName="/xl/calcChain.xml" ContentType="x"/></Types>' },
  { ten: "xl/workbook.xml", noi: '<workbook xmlns:r="r"><sheets><sheet name="Biểu 01" sheetId="1" r:id="rId1"/></sheets></workbook>' },
  { ten: "xl/_rels/workbook.xml.rels", noi: '<Relationships><Relationship Id="rId1" Type="ws" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="calcChain" Target="calcChain.xml"/></Relationships>' },
  { ten: "xl/calcChain.xml", noi: "<calcChain/>" },
  { ten: "xl/worksheets/sheet1.xml", noi: `<worksheet><sheetData><row r="1">${o("A1", "THỐNG KÊ THEO PHÒNG")}</row><row r="2">${o("A2", "STT")}${o("B2", "Phòng, ban")}${o("C2", "Tổng số")}${o("D2", "Hoàn thành")}</row>`
    + `<row r="3">${o("A3", 1)}${o("B3", "Phòng cũ")}${o("C3", 77)}<c r="D3"/></row><row r="4">${o("B4", "Tổng cộng")}<c r="C4"><f>SUM(C3:C3)</f><v>77</v></c><c r="D4"><f t="shared" ref="D4:E4" si="0">SUM(D3)</f></c><c r="E4"><f t="shared" si="0"/></c></row>`
    + `<row r="5">${o("B5", "Người lập biểu")}</row></sheetData><mergeCells count="1"><mergeCell ref="B5:C5"/></mergeCells></worksheet>` },
]);

let m, ct, vp;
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
    const post = async (duong, b) => { const x = await fetch(goc + duong, { method: "POST", headers: h, body: JSON.stringify(b) }); return { status: x.status, body: await x.json() }; };
    const dien = async (ten_tep, buf, cau = "thống kê năm 2026 theo mẫu") => {
      const k = await post("/api/bo-nao/theo-mau", { cau, ten_tep, tep_base64: buf.toString("base64") });
      if (k.status === 200) k.tep = docZip(Buffer.from(await (await fetch(goc + k.body.tai_url, { headers: h })).arrayBuffer()));
      return k;
    };
    return { post, dien, get: (duong) => fetch(goc + duong, { headers: h }) };
  };
  ct = await vao("Chủ tịch (mẫu)"); vp = await vao("Chuyên viên Văn phòng");
});
after(() => { m.dong(); rmSync(d, { recursive: true, force: true }); });

const chu = (tep, ten) => [...tep.get(ten).toString("utf8").matchAll(/<(?:w:)?t[^>]*>([^<]*)<\/(?:w:)?t>/g)].map((x) => x[1]).join("|");
const thongKe = async (ai) => (await (await ai.get("/api/nhiem-vu?tu=2026-01-01&den=2026-12-31")).json()).length;

test("kỳ thống kê lấy từ câu hỏi; ghép giá trị tra được không làm mất chữ của mẫu", () => {
  assert.deepEqual(kyTrongCau("thống kê quý IV/2026", "2026-12-25"), { kieu: "quy", moc: "2026-10-01" });
  assert.deepEqual(kyTrongCau("số liệu tháng trước", "2026-01-05"), { kieu: "thang", moc: "2025-12-01" });
  assert.deepEqual(kyTrongCau("từ 1/3 đến 15/4/2026", "2026-12-25"), { kieu: "tuy", tu: "2026-03-01", den: "2026-04-15" });
  assert.equal(kyTrongCau("thống kê theo mẫu", "2026-12-25"), null);
  assert.equal(ghepGiaTri("Số hộ: ...... hộ.", "1.234 hộ"), "Số hộ: 1.234 hộ.");
  assert.equal(ghepGiaTri("900", "1.234"), "1.234");
  assert.equal(ghepGiaTri("Năm 2025 đạt 80%", "90%"), null); // hai con số: không đoán
});

test("Word: điền chỗ đánh dấu bị cắt đoạn + danh sách; phần khác giữ nguyên; số theo quyền người hỏi", async () => {
  const k = await ct.dien("mau.docx", MAU_WORD), k2 = await vp.dien("mau.docx", MAU_WORD);
  assert.equal(k.status, 200, JSON.stringify(k.body));
  const so = (x) => +/Tổng số: (\d+) việc/.exec(chu(x.tep, "word/document.xml"))[1];
  assert.ok(so(k) > so(k2), "chuyên viên không được đếm cả việc chỉ Chủ tịch");
  const t = chu(k.tep, "word/document.xml");
  assert.match(t, /kỳ Năm 2026/);
  assert.doesNotMatch(t, /Việc cũ|01\/01\/2020/);
  assert.match(t, /Người lập/);
  assert.equal(k.tep.get("word/styles.xml").toString(), "<giu-nguyen mã='Đ'/>");
  assert.equal((k.tep.get("word/document.xml").toString().match(/<w:tr>/g) ?? []).length, so(k) + 1);
  assert.ok(so(k) <= (await thongKe(ct)));
  assert.match(k.body.canh_bao[0], /chỉ Chủ tịch/);
  assert.ok(!k2.body.canh_bao.some((c) => /chỉ Chủ tịch/.test(c)));
});

test("Excel: chèn dòng, nới công thức tổng, bỏ giá trị đệm và calcChain", async () => {
  const k = await ct.dien("bieu.xlsx", xlsx);
  assert.equal(k.status, 200, JSON.stringify(k.body));
  const s = k.tep.get("xl/worksheets/sheet1.xml").toString(), n = +/(\d+) phòng/.exec(k.body.da_dien.at(-1).gia_tri)[1], cuoi = 2 + n;
  assert.ok(n > 1);
  assert.match(s, new RegExp(`<c r="C${cuoi + 1}"><f>SUM\\(C3:C${cuoi}\\)</f></c>`));
  assert.match(s, new RegExp(`<c r="E${cuoi + 1}"><f>SUM\\(E3:E${cuoi}\\)</f></c>`)); // công thức dùng chung được tách rồi nới
  assert.match(s, new RegExp(`<mergeCell ref="B${cuoi + 2}:C${cuoi + 2}"/>`));
  assert.doesNotMatch(s, /Phòng cũ|<v>77<\/v>/);
  assert.equal(k.tep.has("xl/calcChain.xml"), false);
  assert.doesNotMatch(k.tep.get("[Content_Types].xml").toString(), /calcChain/);
});

test("từ chối PDF, tệp hỏng, dấu hiệu mật nhà nước, mẫu không nhận ra chỗ điền", async () => {
  assert.equal((await ct.dien("a.pdf", Buffer.from("%PDF"))).status, 415);
  assert.equal((await ct.dien("a.docx", Buffer.from("không phải zip"))).status, 422);
  assert.equal((await ct.dien("a.docx", docx(p("TỐI MẬT") + p("{ky}")))).status, 422);
  assert.equal((await ct.dien("a.docx", docx(p("Thư chúc mừng")))).status, 422);
});

test("trợ lý AI chỉ chỉ chỗ: không bơm được số, không thấy tên việc; số tra cứu phải có trong văn bản", async () => {
  process.env.HOI_DAP_CLAUDE = GIA;
  try {
    await ct.post("/api/bo-nao/nap", { do_mat: "noi-bo", tieu_de: "Dân số Zeta", noi_dung: "Văn bản dân số: toàn phường hiện có 4.321 hộ dân sinh sống trên địa bàn." });
    const mau = docx(p("Được giao ...... việc.") + p("Kinh phí: ......") + p("Số hộ dân: ...... hộ.") + p("Số tổ: ......") + p("Người liên hệ: ông Trần Văn Bình, 0905 123 456."));
    writeFileSync(TRA, JSON.stringify({
      keHoach: { danh_sach: [], dien: [{ id: "D1", mau: "Được giao {thuoc_ky} việc." }, { id: "D2", mau: "Kinh phí: 999999 đồng" }],
        tra_cuu: [{ id: "D3", hoi: "số hộ dân toàn phường" }, { id: "D4", hoi: "số hộ dân toàn phường" }] },
      tra: { kq: [{ id: "D3", gia_tri: "4.321 hộ", so: 1 }, { id: "D4", gia_tri: "321", so: 1 }] },
    }));
    rmSync(NHAN, { force: true });
    const k = await ct.dien("tu-do.docx", mau);
    assert.equal(k.status, 200, JSON.stringify(k.body));
    const t = chu(k.tep, "word/document.xml");
    assert.match(t, /Được giao \d+ việc\./);
    assert.doesNotMatch(t, /999999/);
    assert.match(t, /Số hộ dân: 4\.321 hộ\./);
    assert.match(t, /Số tổ: \.{6}/); // “321” chỉ là mẩu của 4.321 → không nhận
    const gui = readFileSync(NHAN, "utf8");
    assert.doesNotMatch(gui, /Trần Văn Bình|0905 123 456|Kiểm tra an toàn/);
    assert.ok(m.db.prepare("SELECT 1 FROM nk_nhat_ky WHERE loai = 'bo-nao.mau-ai'").get());
    assert.ok(!existsSync(join(d, "BO_NAO/huong-tra/tu-do.docx")));
  } finally { process.env.HOI_DAP_CLAUDE = "tat"; }
});

const trang = (dong, them = "", ten = "Biểu 01", wbThem = "") => {
  const chu_ = (i) => String.fromCharCode(65 + i);
  const data = dong.map((r, i) => `<row r="${i + 1}">${r.map((v, c) => (v === "" || v == null ? "" : o(`${chu_(c)}${i + 1}`, v))).join("")}</row>`).join("");
  return taoZip([{ ten: "[Content_Types].xml", noi: "<Types/>" }, { ten: "xl/workbook.xml", noi: `<workbook xmlns:r="r"><sheets><sheet name="${ten}" sheetId="1" r:id="rId1"/></sheets>${wbThem}</workbook>` },
    { ten: "xl/_rels/workbook.xml.rels", noi: '<Relationships><Relationship Id="rId1" Type="ws" Target="worksheets/sheet1.xml"/></Relationships>' },
    { ten: "xl/worksheets/sheet1.xml", noi: `<worksheet><sheetData>${data}</sheetData>${them}</worksheet>` }]);
};
const oXlsx = (tep) => { const s = tep.get("xl/worksheets/sheet1.xml").toString(); return Object.fromEntries([...s.matchAll(/<c r="([A-Z]+\d+)"[^>]*?(?:\/>|>(.*?)<\/c>)/g)].map((x) => [x[1], (x[2] ?? "").replace(/<[^>]+>/g, "")])); };

test("kỳ dài: “6 tháng đầu năm”, “từ tháng 1 đến tháng 6” không bị hiểu thành cả năm hay một tháng", () => {
  const nua = { kieu: "tuy", tu: "2026-01-01", den: "2026-06-30" };
  for (const cau of ["6 tháng đầu năm 2026", "sáu tháng đầu năm", "từ tháng 1 đến tháng 6", "tháng 1-6/2026", "từ tháng 1/2026 đến tháng 6/2026"]) assert.deepEqual(kyTrongCau(cau, "2026-12-25"), nua, cau);
  assert.deepEqual(kyTrongCau("9 tháng đầu năm 2025", "2026-12-25"), { kieu: "tuy", tu: "2025-01-01", den: "2025-09-30" });
  assert.deepEqual(kyTrongCau("6 tháng cuối năm", "2026-12-25"), { kieu: "tuy", tu: "2026-07-01", den: "2026-12-31" });
  assert.deepEqual(kyTrongCau("tháng 3/2026", "2026-12-25"), { kieu: "thang", moc: "2026-03-01" });
});

test("biểu cũ đã điền: tiêu đề 2 tầng, dòng đánh số cột, tên phòng in sẵn, dòng tổng — mọi số cũ được thay hoặc được báo", async () => {
  const mau = trang([
    ["BÁO CÁO SỐ 41"],
    ["STT", "Phòng, ban", "Kết quả", "", "", ""],
    ["", "", "Tổng số", "Hoàn thành", "Tồn đọng", "Đang làm"],
    ["(1)", "(2)", "(3)", "(4)", "(5)", "(6)"],
    [1, "Công an phường", 501, 502, 503, 504],
    [2, "Văn phòng HĐND-UBND", 505, 506, 507, 508],
    [3, "Phòng không tồn tại", 509, 510, 511, 512],
    ["", "Tổng cộng", 513, 514, 515, 516],
    ["", "Ghi chú: còn 517 hồ sơ"],
  ]);
  const k = await ct.dien("cu.xlsx", mau);
  assert.equal(k.status, 200, JSON.stringify(k.body));
  const c = oXlsx(k.tep);
  assert.equal(c.B5, "Công an phường"); assert.equal(c.B6, "Văn phòng HĐND-UBND");
  assert.equal(c.A4, "(1)"); assert.equal(c.D3, "Hoàn thành");
  assert.equal(+c.C8, +c.C5 + +c.C6); // tổng khớp các dòng đang hiện
  assert.ok(+c.C5 + +c.C6 > 0);
  for (const r of [5, 6]) assert.equal(+c[`F${r}`], +c[`C${r}`] - +c[`D${r}`] - +c[`E${r}`]); // “đang làm” không gồm việc tồn
  const bao = k.body.giu_nguyen.join(" | ");
  for (let so = 501; so <= 517; so++) { const conTrongTep = Object.values(c).some((v) => v.includes(String(so))); if (conTrongTep) assert.match(bao, new RegExp(String(so)), `số cũ ${so} còn trong tệp mà không được báo`); }
  assert.match(bao, /517/); assert.match(bao, /41/);
  assert.match(k.body.canh_bao.join(" "), /Mẫu không có dòng cho: /);
});

test("điều kiện lọc lạ thì để trống, không in con số chưa lọc; lọc theo phòng khớp bảng theo phòng", async () => {
  const mau = docx(p("A: {thuoc_ky|tinh_trang=qua-han}; B: {thuoc_ky|phong=Công an phường}; C: {thuoc_ky|loai=x}.") + `<w:tbl>${hang(["TT", "Phòng, ban", "Tổng số"])}${hang(["1", "", ""])}</w:tbl>`);
  const k = await ct.dien("loc.docx", mau);
  assert.equal(k.status, 200, JSON.stringify(k.body));
  const t = chu(k.tep, "word/document.xml"), m2 = /A: \.{6}; B: (\d+); C: \.{6}\./.exec(t);
  assert.ok(m2, t);
  assert.match(t, new RegExp(`Công an phường\\|${m2[1]}(\\||$)`));
});

test("Excel: vùng in giãn theo dòng chèn; bảng lớn đã định dạng vẫn xử lý nhanh", async () => {
  const k = await ct.dien("in.xlsx", trang([["TT", "Nội dung công việc"], [1, ""], ["", "Người lập biểu", "x"]], "", "Biểu 01", "<definedNames><definedName name=\"_xlnm.Print_Area\">'Biểu 01'!$A$1:$B$3</definedName></definedNames>"));
  assert.equal(k.status, 200, JSON.stringify(k.body));
  const n = +/(\d+) nhiệm vụ/.exec(k.body.da_dien.at(-1).gia_tri)[1];
  assert.match(k.tep.get("xl/workbook.xml").toString(), new RegExp(`\\$A\\$1:\\$B\\$${3 + n - 1}<`));
  const to = [["STT", "Nội dung công việc", ...Array.from({ length: 18 }, (_, i) => `Cột ${i}`)], ...Array.from({ length: 2000 }, (_, i) => [i + 1, "cũ", ...Array(18).fill("x")])];
  const luc = Date.now(), k2 = await ct.dien("to.xlsx", trang(to));
  assert.equal(k2.status, 200, JSON.stringify(k2.body));
  assert.ok(Date.now() - luc < 4000, `mất ${Date.now() - luc} ms`);
});
