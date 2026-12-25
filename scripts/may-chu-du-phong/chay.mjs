// Máy chủ DỰ PHÒNG: chạy web khi máy đã bật nhưng CHƯA ai đăng nhập macOS.
// Có người đăng nhập → tự tắt, nhường cổng cho LaunchAgent vn.satarobo.lanh-dao-server (bản đầy đủ: mail, AI).
import { execFileSync, spawn } from "node:child_process";
import { homedir, userInfo } from "node:os";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

export const GOC = fileURLToPath(new URL("../../", import.meta.url));

export function taoCanh({ nguoiDung, nguoiOManHinh, moMayChu, ghi = () => {} }) {
  let con = null;
  return function nhip() {
    const daDangNhap = nguoiOManHinh() === nguoiDung;
    if (!daDangNhap && !con) {
      ghi("chưa ai đăng nhập → bật máy chủ dự phòng");
      const p = moMayChu();
      con = p;
      p.on("exit", () => { if (con === p) con = null; });
    } else if (daDangNhap && con) {
      ghi("đã đăng nhập → nhường cho máy chủ chính");
      con.kill("SIGTERM");
      con = null;
    }
  };
}

function chinh() {
  const plist = join(homedir(), "Library/LaunchAgents/vn.satarobo.lanh-dao-server.plist");
  const ghi = (s) => console.log(`${new Date().toISOString()} ${s}`);
  let con = null;
  const nhip = taoCanh({
    nguoiDung: userInfo().username,
    nguoiOManHinh: () => execFileSync("/usr/bin/stat", ["-f", "%Su", "/dev/console"]).toString().trim(),
    moMayChu: () => {
      // Đọc biến môi trường ngay từ plist của máy chủ chính — không chép token sang tệp thứ hai.
      const cauHinh = JSON.parse(execFileSync("/usr/bin/plutil", ["-convert", "json", "-o", "-", plist]).toString());
      con = spawn(process.execPath, ["app/server.mjs"], { cwd: GOC, env: { ...process.env, ...cauHinh.EnvironmentVariables }, stdio: "inherit" });
      return con;
    },
    ghi,
  });
  for (const tinHieu of ["SIGTERM", "SIGINT"]) process.on(tinHieu, () => { con?.kill("SIGTERM"); process.exit(0); });
  nhip();
  setInterval(nhip, 5000);
}

if (import.meta.url === pathToFileURL(process.argv[1] || "").href) chinh();
