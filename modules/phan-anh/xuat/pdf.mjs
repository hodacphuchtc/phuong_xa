import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { mkdtemp, writeFile, readFile, rm } from "node:fs/promises";
import { existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
const chay = promisify(execFile);
const UNG_VIEN = [process.env.TRINH_DUYET_PDF, "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", "/Applications/Chromium.app/Contents/MacOS/Chromium", "/usr/bin/google-chrome", "/usr/bin/chromium"].filter(Boolean);
// PDF = in bản HTML bằng Chrome chạy ẩn (hồ sơ tạm riêng, không đụng Chrome đang mở). Không có Chrome → báo rõ, các định dạng khác vẫn dùng được.
export async function dungPdf(html) {
  const chrome = UNG_VIEN.find((p) => existsSync(p));
  if (!chrome) throw Object.assign(new Error("Máy chủ chưa có Chrome để tạo PDF — hãy dùng Word/HTML hoặc cài Chrome."), { status: 501 });
  const thu = await mkdtemp(join(tmpdir(), "pa-pdf-"));
  try {
    const vao = join(thu, "bao-cao.html"), ra = join(thu, "bao-cao.pdf");
    await writeFile(vao, html);
    await chay(chrome, ["--headless=new", "--disable-gpu", "--no-first-run", "--no-pdf-header-footer", `--user-data-dir=${join(thu, "ho-so")}`, `--print-to-pdf=${ra}`, pathToFileURL(vao).href], { timeout: 60000 });
    return await readFile(ra);
  } catch (e) { throw Object.assign(new Error("Không tạo được PDF: " + String(e.message).slice(0, 120)), { status: 500 }); }
  finally { await rm(thu, { recursive: true, force: true }); }
}
