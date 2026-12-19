import tls from "node:tls";
import net from "node:net";
import { readFileSync } from "node:fs";
import { randomBytes } from "node:crypto";
import { imapLuuDaGui } from "./imap-luu.mjs";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

// Gửi thư qua SMTP (không gói ngoài): SSL/TLS cổng 465 (mặc định) hoặc "none" (chỉ cho test với máy chủ giả).
// Địa chỉ gửi + mật khẩu hộp thư: biến môi trường LDPX_SMTP_TAI_KHOAN / LDPX_SMTP_MAT_KHAU, hoặc Keychain (service lanh-dao-phuong-xa, account smtp).
export const cfgMail = JSON.parse(readFileSync(fileURLToPath(new URL("../../config/email.json", import.meta.url)), "utf8"));

const timKeychain = (dichVu, tk) => { try { return execFileSync("security", ["find-generic-password", "-s", dichVu, "-a", tk, "-w"], { encoding: "utf8", timeout: 5000, stdio: ["ignore", "pipe", "ignore"] }).trim(); } catch { return ""; } };
// Thứ tự: biến môi trường → Keychain DÙNG CHUNG với Agent CEO (chỉ ĐỌC) → Keychain riêng. Trả { mk, nguon }; không bao giờ in/ghi mật khẩu.
export function matKhauHopThu(env = process.env, taiKhoan = "") {
  if (env.LDPX_SMTP_MAT_KHAU) return { mk: env.LDPX_SMTP_MAT_KHAU, nguon: "bien-moi-truong" };
  const chung = taiKhoan && timKeychain("sata-agent-ceo", "mail:" + taiKhoan); if (chung) return { mk: chung, nguon: "keychain-agent-ceo" };
  const rieng = timKeychain("lanh-dao-phuong-xa", "smtp"); if (rieng) return { mk: rieng, nguon: "keychain-rieng" };
  return { mk: "", nguon: null };
}
const b64 = (s) => Buffer.from(String(s), "utf8").toString("base64");
const mimeChu = (s) => (/^[\x20-\x7e]*$/.test(s) ? s : `=?UTF-8?B?${b64(s)}?=`);

export function dungThu({ tu, tenHienThi, den, tieuDe, noiDung }) {
  return [`From: ${mimeChu(tenHienThi)} <${tu}>`, `Message-ID: <${randomBytes(12).toString("hex")}@${String(tu).split("@")[1] ?? "sep.local"}>`, `To: <${den}>`, `Subject: ${mimeChu(tieuDe)}`, `Date: ${new Date().toUTCString()}`, "MIME-Version: 1.0",
    "Content-Type: text/plain; charset=UTF-8", "Content-Transfer-Encoding: base64", "", b64(noiDung).replace(/(.{76})/g, "$1\r\n")].join("\r\n");
}

export async function guiMailThat({ den, tieuDe, noiDung }, { env = process.env, cfg = cfgMail } = {}) {
  const tu = env.LDPX_SMTP_TAI_KHOAN || cfg.taiKhoan, mk = matKhauHopThu(env, tu).mk;
  if (!tu || !mk) throw new Error("Chưa có hộp thư gửi hoặc mật khẩu hộp thư (Keychain Agent CEO / biến LDPX_SMTP_MAT_KHAU).");
  if (!/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(den)) throw new Error("Địa chỉ nhận không hợp lệ.");
  const thu = dungThu({ tu, tenHienThi: cfg.tenHienThi, den, tieuDe, noiDung });
  const opt = { host: cfg.mayChu, port: cfg.cong, servername: cfg.mayChu };
  const sock = cfg.baoMat === "none" ? net.connect(opt) : tls.connect({ ...opt, minVersion: "TLSv1.2" });
  sock.setTimeout(20000, () => sock.destroy(new Error("Máy chủ thư không trả lời.")));
  let buf = ""; const cho = [];
  sock.on("data", (d) => { buf += d.toString("utf8"); for (;;) { const m = /(?:^|\r\n)(\d{3}) [^\r\n]*\r\n/.exec(buf); if (!m || !cho.length) break; const ma = +m[1]; buf = buf.slice(m.index + m[0].length); cho.shift()(ma); } });
  const doi = () => new Promise((ok, no) => { cho.push(ok); sock.once("error", no); sock.once("close", () => no(new Error("Máy chủ thư đóng kết nối."))); });
  const gui = async (lenh, mong) => { sock.write(lenh + "\r\n"); const ma = await doi(); if (!mong.includes(ma)) throw new Error(`SMTP ${lenh.split(" ")[0]} lỗi mã ${ma}`); };
  try {
    const chao = doi(); if (+(await chao) !== 220) throw new Error("Máy chủ thư không sẵn sàng.");
    await gui("EHLO sep.local", [250]);
    await gui("AUTH LOGIN", [334]); await gui(b64(tu), [334]); await gui(b64(mk), [235]);
    await gui(`MAIL FROM:<${tu}>`, [250]); await gui(`RCPT TO:<${den}>`, [250, 251]); await gui("DATA", [354]);
    sock.write(thu + "\r\n.\r\n"); const ma = await doi(); if (ma !== 250) throw new Error(`SMTP DATA lỗi mã ${ma}`);
    sock.write("QUIT\r\n");
  } finally { sock.end(); }
  // SMTP KHÔNG tự lưu thư vào "Đã gửi" (chỉ ứng dụng thư mới làm) → tự chép một bản vào thư mục Sent bằng IMAP APPEND để xem lại trong hộp thư.
  let luuDaGui = false;
  if (cfg.luuDaGui !== false) {
    try { await imapLuuDaGui({ thu, tu, mk, cfg }); luuDaGui = true; }
    catch (e) { console.error("[gui-mail] không lưu được bản sao vào Đã gửi:", e.message); }
  }
  return { ok: true, luuDaGui };
}
