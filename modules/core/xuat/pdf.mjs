// PDF = in chính trang HTML của báo cáo bằng Chrome không giao diện (có sẵn trên máy; không gói ngoài). Mỗi lần chỉ chạy MỘT tiến trình (luật RAM).
import { spawn } from "node:child_process";
import { existsSync, mkdtempSync, writeFileSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
const CHROME = process.env.CHROME_BIN || "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
let dang = Promise.resolve();
export const coChrome = () => existsSync(CHROME);
export function pdfTuHtml(html, giayToiDa = 45000) {
  const chay = () => new Promise((ok, loi) => {
    if (!coChrome()) return loi(Object.assign(new Error("Máy chủ chưa có Chrome để tạo PDF. Hãy mở bản HTML rồi chọn In → Lưu thành PDF."), { status: 501 }));
    const t = mkdtempSync(join(tmpdir(), "bc-pdf-")); const vao = join(t, "bc.html"), ra = join(t, "bc.pdf");
    writeFileSync(vao, html);
    const p = spawn(CHROME, ["--headless=new", "--disable-gpu", "--no-first-run", "--disable-extensions", `--user-data-dir=${join(t, "hs")}`, "--no-pdf-header-footer", `--print-to-pdf=${ra}`, `file://${vao}`], { stdio: "ignore" });
    const dong = setTimeout(() => p.kill("SIGKILL"), giayToiDa);
    p.on("exit", () => { clearTimeout(dong); try { const b = readFileSync(ra); rmSync(t, { recursive: true, force: true }); ok(b); } catch { rmSync(t, { recursive: true, force: true }); loi(Object.assign(new Error("Không tạo được PDF (Chrome không trả tệp)."), { status: 500 })); } });
    p.on("error", (e) => loi(e));
  });
  const kq = dang.then(chay, chay); dang = kq.catch(() => {}); return kq; // xếp hàng
}
