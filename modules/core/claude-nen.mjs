// Gọi Claude Code chạy nền để VIẾT LẠI chữ (không công cụ, không MCP, không hook/CLAUDE.md cá nhân, không lưu phiên).
// `congCu` (chỉ dùng cho nguồn ngoài, ADR-008): bật đúng công cụ đó và trả nguyên dòng sự kiện JSON.
// Nội dung đi qua stdin (không nằm trong tham số lệnh, `ps` không đọc được). Môi trường tối thiểu: không truyền token của máy chủ.
import { spawn } from "node:child_process";
import { tmpdir, userInfo, homedir } from "node:os";

export function hoiClaude({ lenh, he, vao, model, nganSachUsd, timeoutMs, congCu = "" }) {
  const args = ["-p", "--safe-mode", "--tools", congCu, ...(congCu ? ["--allowedTools", congCu] : []), "--strict-mcp-config", "--no-session-persistence", "--system-prompt", he,
    "--model", model, "--max-budget-usd", String(nganSachUsd), "--output-format", ...(congCu ? ["stream-json", "--verbose"] : ["text"])];
  const home = process.env.HOME || homedir();
  const env = { HOME: home, USER: process.env.USER || userInfo().username, TMPDIR: tmpdir(), LANG: "vi_VN.UTF-8",
    PATH: `${home}/.local/bin:/opt/homebrew/bin:/usr/local/bin:/usr/bin:/bin` };
  return new Promise((ok, no) => {
    const p = spawn(lenh, args, { cwd: tmpdir(), env, stdio: ["pipe", "pipe", "pipe"] });
    let out = "", xong = false;
    const ket = (f, v) => { if (!xong) { xong = true; clearTimeout(t); f(v); } };
    const t = setTimeout(() => { p.kill("SIGKILL"); ket(no, new Error("qua-gio")); }, timeoutMs);
    p.stdout.on("data", (d) => { out += d; if (out.length > (congCu ? 8e6 : 1e6)) p.kill("SIGKILL"); });
    p.stderr.on("data", () => {});
    p.stdin.on("error", () => {});
    p.on("error", () => ket(no, new Error("khong-co-lenh")));
    p.on("close", (c) => (c === 0 ? ket(ok, out) : ket(no, new Error(`ma-${c}`))));
    p.stdin.end(vao);
  });
}
