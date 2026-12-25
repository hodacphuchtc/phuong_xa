// Canh máy chủ web: cứ 60 giây kiểm 127.0.0.1:3940; chết/treo → khởi động lại qua launchd.
// Đường hầm Cloudflare chạy bằng root (tự bật lại qua KeepAlive) — ở đây chỉ ghi nhật ký nếu cổng công khai lỗi.
import { execFileSync } from "node:child_process";
import { appendFileSync, mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";

const CONG = process.env.CONG || "3940";
const NHAN = "vn.satarobo.lanh-dao-server";
const LOG = fileURLToPath(new URL("../data/giam-sat.log", import.meta.url));
mkdirSync(fileURLToPath(new URL("../data/", import.meta.url)), { recursive: true });
const ghi = (s) => appendFileSync(LOG, `${new Date().toISOString()} ${s}\n`);

async function song(url) {
  try {
    const r = await fetch(url, { signal: AbortSignal.timeout(8000), redirect: "manual" });
    return r.status < 500 ? r.status : 0;
  } catch { return 0; }
}

let local = await song(`http://127.0.0.1:${CONG}/`);
if (!local) {
  await new Promise((r) => setTimeout(r, 5000));
  local = await song(`http://127.0.0.1:${CONG}/`);
}
if (!local) {
  ghi("LOI máy chủ không trả lời → kickstart");
  try {
    execFileSync("/bin/launchctl", ["kickstart", "-k", `gui/${process.getuid()}/${NHAN}`], { stdio: "ignore" });
    ghi("đã khởi động lại máy chủ");
  } catch (e) { ghi("kickstart lỗi: " + e.message.slice(0, 120)); }
} else {
  const pub = await song("https://chutich.agentceo.vn/");
  if (!pub) ghi("CẢNH BÁO cổng công khai lỗi dù máy chủ local ổn (đường hầm Cloudflare?)");
}
