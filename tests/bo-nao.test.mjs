import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, cpSync, readFileSync, writeFileSync, mkdirSync, existsSync, utimesSync, readdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { moDb, khoiTaoCore } from "../modules/core/db.mjs";
import { SCHEMA, ghiVaoBoNao, slug, trichSoHieu, doanLoai } from "../modules/bo-nao/ghi-nho.mjs";
import { laDiaChiRieng, kiemTraDiaChi, docLink, htmlThanhChu } from "../modules/bo-nao/doc-link.mjs";
import { docChuTuTep } from "../modules/bo-nao/doc-tep.mjs";
import { dongBoDrive } from "../modules/bo-nao/drive.mjs";
import { phanTichThuMuc, lietKe, urlTai, idHopLe } from "../modules/bo-nao/drive-cong-khai.mjs";

process.env.BO_NAO_DRIVE_ID = ""; // các test cũ chỉ dùng thư mục máy, không gọi mạng
const GOC = fileURLToPath(new URL("..", import.meta.url));
const tao = (d, ...a) => spawnSync("node", [join(GOC, "scripts/tao-don-vi.mjs"), ...a], { cwd: d, encoding: "utf8" });
function moi() {
  const d = mkdtempSync(join(tmpdir(), "bn-"));
  for (const k of ["_MAU", "_MAU_CHUNG", "_MAU_CHUNG_QG", "_MAU_CHUNG_TINH"]) cpSync(join(GOC, "BO_NAO", k), join(d, "BO_NAO", k), { recursive: true });
  for (const a of [["vn", "Cả nước", "--cap", "quoc-gia"], ["da-nang", "Thành phố Đà Nẵng", "--cap", "tinh-tp", "--cha", "vn"], ["huong-tra", "Phường Hương Trà", "--cha", "da-nang"], ["thu-nghiem", "Phường Thử Nghiệm", "--cha", "da-nang"]]) assert.equal(tao(d, ...a).status, 0);
  const db = moDb(":memory:"); khoiTaoCore(db); db.exec(SCHEMA);
  const dv = (ma, cap, cha = null) => db.prepare("INSERT INTO dv_don_vi (ma, ten, cap, ma_cha) VALUES (?,?,?,?)").run(ma, ma, cap, cha);
  dv("vn", "quoc-gia"); dv("da-nang", "tinh-tp", "vn"); dv("huong-tra", "phuong-xa", "da-nang"); dv("thu-nghiem", "phuong-xa", "da-nang"); dv("khong-vault", "phuong-xa", "da-nang");
  return { d, db };
}
const doc = (p) => readFileSync(p, "utf8");

test("nạp văn bản: đúng thư mục loại+năm, frontmatter, liên kết Obsidian tới chỉ mục + hub chủ đề, tệp gốc ở 09_DINH_KEM", () => {
  const { d, db } = moi();
  const r = ghiVaoBoNao({ db, goc: d, maDonVi: "huong-tra", tieuDe: "Công văn 45/UBND-VP về đất đai", noiDung: "Kính gửi các phòng. Theo công văn 45/UBND-VP, rà soát đất đai và thủ tục hành chính trước 25/12.", nguon: { loai: "tep", ref: "cv45.txt" }, ngayVanBan: "2026-12-10", tepGoc: { ten: "cv45.txt", buf: Buffer.from("x") } });
  const V = join(d, "BO_NAO/don-vi/huong-tra");
  assert.equal(r.loai, "van-ban"); assert.equal(r.duong_dan, `05_VAN_BAN/2026/${r.ten}.md`);
  const nd = doc(join(V, r.duong_dan));
  assert.match(nd, /^---\nloai: van-ban\n/); assert.match(nd, /ngay: 2026-12-10/); assert.match(nd, /so_hieu: \["45\/UBND-VP"\]/); assert.match(nd, /chu_de: \["đất đai", "thủ tục hành chính"\]/);
  assert.match(nd, /\[\[05_VAN_BAN\/_CHI_MUC\|Văn bản\]\]/); assert.match(nd, /\[\[10_CHU_DE\/dat-dai\|đất đai\]\]/); assert.match(nd, /\[\[09_DINH_KEM\/2026\/.*\.txt\]\]/);
  assert.ok(doc(join(V, "05_VAN_BAN/_CHI_MUC.md")).includes(`[[${r.ten}]]`));
  assert.ok(doc(join(V, "10_CHU_DE/dat-dai.md")).includes(`[[${r.ten}]]`));
  assert.ok(existsSync(join(V, `09_DINH_KEM/2026/${r.ten}.txt`)));
  // trùng nội dung → không ghi lại
  const lai = ghiVaoBoNao({ db, goc: d, maDonVi: "huong-tra", tieuDe: "Công văn 45/UBND-VP về đất đai", noiDung: "Kính gửi các phòng. Theo công văn 45/UBND-VP, rà soát đất đai và thủ tục hành chính trước 25/12.", nguon: { loai: "tep", ref: "cv45.txt" }, ngayVanBan: "2026-12-10", tepGoc: { ten: "cv45.txt", buf: Buffer.from("x") } });
  assert.equal(lai.trung, true);
  // ghi chú thứ hai cùng chủ đề → liên kết tới ghi chú đầu
  const hai = ghiVaoBoNao({ db, goc: d, maDonVi: "huong-tra", tieuDe: "Họp triển khai đất đai", noiDung: "Giao Phòng Kinh tế báo cáo đất đai cuối tuần.", nguon: { loai: "chat", ref: "" } });
  assert.ok(hai.lien_quan.includes(r.ten)); assert.match(doc(join(V, hai.duong_dan)), new RegExp(`Liên quan: \\[\\[${r.ten}\\]\\]`));
  // máy canh cô lập vẫn xanh sau khi nạp
  const canh = spawnSync("node", [join(GOC, "scripts/kiem-tra-co-lap-nao.mjs"), join(d, "BO_NAO")], { encoding: "utf8" });
  assert.equal(canh.status, 0, canh.stderr);
});
test("nạp: độ mật 'hạn chế' → do_mat: mat; mật nhà nước bị chặn 422; đơn vị không có vault 404; tiêu đề lạ không thoát thư mục; cô lập đơn vị", () => {
  const { d, db } = moi();
  const r = ghiVaoBoNao({ db, goc: d, maDonVi: "huong-tra", tieuDe: "Ý kiến chỉ đạo riêng", noiDung: "Nội dung nội bộ cao.", nguon: { loai: "chat" }, doMat: "han-che" });
  assert.match(doc(join(d, "BO_NAO/don-vi/huong-tra", r.duong_dan)), /do_mat: mat/);
  assert.throws(() => ghiVaoBoNao({ db, goc: d, maDonVi: "huong-tra", tieuDe: "x", noiDung: "TỐI MẬT\nnội dung", nguon: { loai: "chat" } }), (e) => e.status === 422);
  assert.throws(() => ghiVaoBoNao({ db, goc: d, maDonVi: "khong-vault", tieuDe: "x", noiDung: "y", nguon: { loai: "chat" } }), (e) => e.status === 404);
  assert.throws(() => ghiVaoBoNao({ db, goc: d, maDonVi: "huong-tra", tieuDe: "x", noiDung: "y", nguon: { loai: "chat" }, doMat: "bay-ba" }), /Độ mật/);
  const l = ghiVaoBoNao({ db, goc: d, maDonVi: "huong-tra", tieuDe: "../../../etc/passwd \\ evil", noiDung: "nội dung kiểm tra đường dẫn", nguon: { loai: "chat" } });
  assert.ok(!l.duong_dan.includes("..") && l.duong_dan.startsWith("11_GHI_CHEP/")); assert.ok(!existsSync(join(d, "etc")));
  // thu-nghiem không thấy ghi chú của huong-tra trong vault của mình
  assert.deepEqual(readdirSync(join(d, "BO_NAO/don-vi/thu-nghiem")).filter((x) => /^\d\d_/.test(x) && existsSync(join(d, "BO_NAO/don-vi/thu-nghiem", x, "2026"))), []);
});
test("phân loại / số hiệu / slug", () => {
  assert.equal(doanLoai("Báo cáo tổng kết năm", "số liệu"), "bao-cao"); assert.equal(doanLoai("Giấy mời họp", "cuộc họp giao ban"), "lich"); assert.equal(doanLoai("Ý kiến", "nhớ gọi anh A"), "ghi-chep");
  assert.deepEqual(trichSoHieu("QĐ 5874/QĐ-UBND và 45/UBND-VP, NĐ 12/2026/NĐ-CP"), ["5874/QĐ-UBND", "45/UBND-VP", "12/2026/NĐ-CP"]);
  assert.equal(slug("Đất đai — Quyết định số 5/2026!"), "dat-dai-quyet-dinh-so-5-2026");
});
test("đọc link có rào: chặn http, cổng lạ, tài khoản trong link, localhost, IP riêng (trực tiếp, qua DNS, qua chuyển hướng); đọc được trang thường", async () => {
  for (const ip of ["127.0.0.1", "10.1.2.3", "192.168.1.5", "172.20.0.1", "169.254.169.254", "100.64.0.1", "0.0.0.0", "::1", "fd00::1", "fe80::1", "::ffff:10.0.0.1"]) assert.ok(laDiaChiRieng(ip), ip);
  for (const ip of ["8.8.8.8", "113.171.0.1", "2606:4700::1"]) assert.ok(!laDiaChiRieng(ip), ip);
  const cong = async () => [{ address: "93.184.216.34" }], rieng = async () => [{ address: "10.0.0.8" }];
  for (const u of ["http://a.vn/x", "https://a.vn:8443/x", "https://u:p@a.vn/x", "https://localhost/x", "https://127.0.0.1/x", "https://[::1]/x", "https://may.local/x", "khong-phai-url"]) await assert.rejects(kiemTraDiaChi(u, { lookupFn: cong }), u);
  await assert.rejects(kiemTraDiaChi("https://tên-giả.vn/x", { lookupFn: rieng }), /nội bộ/);
  const html = `<html><head><title>Tiêu đề bài</title><meta property="article:published_time" content="2026-12-17T08:00:00+07:00"></head><body><nav>menu</nav><article><h1>Bài</h1><p>Đoạn một về đất đai.</p><p>Đoạn hai.</p></article><script>alert(1)</script></body></html>`;
  const mk = (body, o = {}) => async () => ({ status: o.status ?? 200, ok: (o.status ?? 200) < 300, headers: { get: (k) => (k.toLowerCase() === "content-type" ? o.loai ?? "text/html; charset=utf-8" : k.toLowerCase() === "location" ? o.loc : null) }, body: (async function* () { yield Buffer.from(body); })() });
  const r = await docLink("https://bao.vn/bai", { fetchFn: mk(html), lookupFn: cong });
  assert.equal(r.tieuDe, "Tiêu đề bài"); assert.equal(r.ngay, "2026-12-17"); assert.ok(r.text.includes("Đoạn một về đất đai.") && !r.text.includes("alert") && !r.text.includes("menu"));
  await assert.rejects(docLink("https://bao.vn/a", { fetchFn: mk("", { status: 302, loc: "https://127.0.0.1/admin" }), lookupFn: cong }), /nội bộ|không hợp lệ|Địa chỉ/);
  await assert.rejects(docLink("https://bao.vn/a", { fetchFn: mk("x".repeat(100), { loai: "image/png" }), lookupFn: cong }), /không phải trang chữ/);
  await assert.rejects(docLink("https://bao.vn/a", { fetchFn: mk("x".repeat(2000)), lookupFn: cong, toiDaByte: 500 }), /quá lớn/);
  await assert.rejects(docLink("https://bao.vn/a", { fetchFn: mk("", { status: 403 }), lookupFn: cong }), /mã 403/);
  assert.ok(htmlThanhChu("<body><p>a &amp; b &lt;script&gt;</p></body>").text.includes("a & b <script>"));
});
test("đọc tệp: txt đọc trực tiếp; định dạng lạ (ảnh) → không đọc được chữ, chỉ đính kèm", () => {
  assert.deepEqual(docChuTuTep("a.txt", Buffer.from("xin chào"), tmpdir()), { text: "xin chào", doc: true });
  const a = docChuTuTep("anh.jpg", Buffer.from("x"), tmpdir()); assert.equal(a.doc, false); assert.match(a.ly_do, /đính kèm/);
});
test("đồng bộ Drive: nạp đúng đơn vị theo thư mục con, XÓA tệp đã nạp, không nạp lại, giữ tệp lỗi/mật, bỏ qua tệp mới & Google Docs", async () => {
  const { d, db } = moi();
  const dr = mkdtempSync(join(tmpdir(), "drive-")); process.env.BO_NAO_DRIVE_DIR = dr;
  try {
    mkdirSync(join(dr, "da-nang")); mkdirSync(join(dr, "khong-co-don-vi-nay"));
    const cu = (p, nd) => { writeFileSync(join(dr, p), nd); const t = new Date(Date.now() - 3600e3); utimesSync(join(dr, p), t, t); };
    cu("cv-goc.txt", "Công văn 12/UBND-VP về thuế và giá cả, gửi các phường.");
    cu("da-nang/chi-dao-tp.txt", "Chỉ đạo của thành phố về an ninh trật tự dịp Tết.");
    cu("khong-co-don-vi-nay/x.txt", "Rơi về đơn vị mặc định vì tên thư mục không phải mã đơn vị.");
    cu("mat.txt", "TỐI MẬT\nKhông được nạp.");
    cu("trang.gdoc", "{}");
    writeFileSync(join(dr, "moi-dua-len.txt"), "tệp vừa đưa lên, chưa đủ 2 phút");
    const kq = await dongBoDrive({ db, goc: d, nguon: "nut" });
    assert.equal(kq.da_cau_hinh, true); assert.equal(kq.da_nap, 3); assert.equal(kq.loi, 1); assert.equal(kq.bo_qua, 2);
    assert.ok(!existsSync(join(dr, "cv-goc.txt")) && !existsSync(join(dr, "da-nang/chi-dao-tp.txt")), "tệp đã nạp bị xóa");
    assert.ok(existsSync(join(dr, "mat.txt")) && existsSync(join(dr, "moi-dua-len.txt")) && existsSync(join(dr, "trang.gdoc")), "tệp lỗi/mới/gdoc được giữ");
    assert.equal(db.prepare("SELECT COUNT(*) n FROM bn_ghi_chu WHERE ma_don_vi = 'huong-tra'").get().n, 2);
    assert.equal(db.prepare("SELECT COUNT(*) n FROM bn_ghi_chu WHERE ma_don_vi = 'da-nang'").get().n, 1);
    // đưa LẠI đúng tệp cũ → không nạp lại, chỉ xóa bản trùng
    cu("cv-goc.txt", "Công văn 12/UBND-VP về thuế và giá cả, gửi các phường.");
    const lai = await dongBoDrive({ db, goc: d, nguon: "cron" });
    assert.equal(lai.da_nap, 0); assert.equal(lai.trung, 1); assert.ok(!existsSync(join(dr, "cv-goc.txt")));
    assert.equal(db.prepare("SELECT COUNT(*) n FROM bn_ghi_chu WHERE ma_don_vi = 'huong-tra'").get().n, 2);
    assert.equal(db.prepare("SELECT COUNT(*) n FROM bn_dong_bo").get().n, 2);
    // máy canh cô lập vẫn xanh
    assert.equal(spawnSync("node", [join(GOC, "scripts/kiem-tra-co-lap-nao.mjs"), join(d, "BO_NAO")], { encoding: "utf8" }).status, 0);
  } finally { delete process.env.BO_NAO_DRIVE_DIR; }
});
test("đồng bộ Drive: chưa cấu hình / thư mục chưa có trên máy → báo rõ, không lỗi", async () => {
  const { d, db } = moi();
  delete process.env.BO_NAO_DRIVE_DIR;
  assert.match((await dongBoDrive({ db, goc: d })).ghi_chu, /Chưa cấu hình/);
  process.env.BO_NAO_DRIVE_DIR = join(d, "khong-co");
  try { assert.match((await dongBoDrive({ db, goc: d })).ghi_chu, /chưa có/); } finally { delete process.env.BO_NAO_DRIVE_DIR; }
});

const mucHtml = (id, ten, href) => `<div class="flip-entry" id="entry-${id}" tabindex="0"><div class="flip-entry-info"><a href="${href}" target="_blank"><div class="flip-entry-title">${ten}</div></a></div></div>`;
const FOLDER = "FOLDERhuongtra1234", F1 = "FILEvanban0000001", F2 = "FILEdocgoogle00002", F3 = "FILEroot00000000003", GOC_ID = "ROOTfolderid123456";
const trang = (...m) => `<html><body><div class="flip-list">${m.join("")}</div></body></html>`;
const LIST = {
  [GOC_ID]: trang(mucHtml(FOLDER, "huong-tra", `https://drive.google.com/drive/folders/${FOLDER}`), mucHtml(F3, "ghi-chu-goc.txt", `https://drive.google.com/file/d/${F3}/view?usp=drive_web`)),
  [FOLDER]: trang(mucHtml(F1, "cong-van-77.txt", `https://drive.google.com/file/d/${F1}/view?usp=drive_web`), mucHtml(F2, "Ke hoach tet", `https://docs.google.com/document/d/${F2}/edit?usp=drive_web`)),
};
test("Drive công khai: phân tích danh sách thư mục (thư mục con, tệp, Google Docs) và dựng URL tải đúng, id không hợp lệ bị loại", () => {
  const ds = phanTichThuMuc(LIST[FOLDER] + mucHtml("ngan", "x", "https://drive.google.com/file/d/ngan/view"));
  assert.deepEqual(ds.map((m) => [m.id, m.ten, m.loai]), [[F1, "cong-van-77.txt", "tep"], [F2, "Ke hoach tet", "doc"]]);
  assert.deepEqual(urlTai({ id: F2, loai: "doc" }), { url: `https://docs.google.com/document/d/${F2}/export?format=docx`, duoi: ".docx" });
  assert.match(urlTai({ id: F1, loai: "tep" }).url, /^https:\/\/drive\.google\.com\/uc\?export=download&id=FILE/);
  assert.ok(idHopLe(GOC_ID) && !idHopLe("../x") && !idHopLe("a b"));
});
test("Drive công khai: liệt kê đệ quy; nạp đúng đơn vị theo thư mục con; ghi sổ id → lần sau KHÔNG tải lại; lỗi tải không ghi sổ (thử lại hôm sau)", async () => {
  const { d, db } = moi();
  process.env.BO_NAO_DRIVE_ID = GOC_ID;
  try {
    const goi = [];
    const phanHoi = (body, loai = "text/plain; charset=utf-8", status = 200) => ({ ok: status < 300, status, url: "https://drive.usercontent.google.com/x", headers: { get: () => loai }, text: async () => body, body: (async function* () { yield Buffer.from(body); })() });
    let hong = true;
    const fetchFn = async (url) => {
      goi.push(url);
      const m = /embeddedfolderview\?id=([^&]+)/.exec(url); if (m) return phanHoi(LIST[m[1]], "text/html");
      if (url.includes(F1)) return phanHoi("Công văn 77/UBND-VP về thuế và an ninh trật tự.");
      if (url.includes(F3)) return phanHoi("Ghi chú ở thư mục gốc, rơi về đơn vị mặc định.");
      if (url.includes(F2)) return hong ? phanHoi("<html>Bạn cần quyền truy cập</html>", "text/html") : phanHoi("Kế hoạch Tết: bình ổn giá, an ninh trật tự.");
      throw new Error("URL lạ: " + url);
    };
    assert.equal((await lietKe(GOC_ID, { fetchFn })).length, 3);
    const kq = await dongBoDrive({ db, goc: d, nguon: "cron", fetchFn });
    assert.equal(kq.da_nap, 2); assert.equal(kq.loi, 1); assert.match(kq.chi_tiet.find((c) => c.kieu === "loi").ly_do, /trang web/);
    assert.equal(db.prepare("SELECT COUNT(*) n FROM bn_ghi_chu WHERE ma_don_vi = 'huong-tra'").get().n, 2);
    assert.equal(db.prepare("SELECT COUNT(*) n FROM bn_drive_id").get().n, 2);
    // chạy lại, tệp lỗi nay tải được: chỉ tải đúng tệp lỗi, hai tệp đã nạp không bị tải lại
    hong = false; goi.length = 0;
    const lai = await dongBoDrive({ db, goc: d, nguon: "cron", fetchFn });
    assert.equal(lai.da_nap, 1); assert.ok(!goi.some((u) => u.includes(F1) || u.includes(F3)), "không tải lại tệp đã nạp");
    assert.equal(db.prepare("SELECT COUNT(*) n FROM bn_ghi_chu").get().n, 3);
    assert.equal(spawnSync("node", [join(GOC, "scripts/kiem-tra-co-lap-nao.mjs"), join(d, "BO_NAO")], { encoding: "utf8" }).status, 0);
    // tên miền lạ qua chuyển hướng bị chặn
    await assert.rejects(import("../modules/bo-nao/drive-cong-khai.mjs").then((m) => m.taiTep({ id: F1, loai: "tep", ten: "a.txt" }, { fetchFn: async () => ({ ok: true, status: 200, url: "https://evil.example/x", headers: { get: () => "text/plain" }, body: (async function* () {})() }), toiDaByte: 100 })), /ngoài Google/);
  } finally { process.env.BO_NAO_DRIVE_ID = ""; }
});
