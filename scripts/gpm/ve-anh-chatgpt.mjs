#!/usr/bin/env node
/**
 * ve-anh-chatgpt.mjs — vẽ ảnh bằng ChatGPT trong hồ sơ GPM "gpm tool" (cấu hình: config/gpm.json).
 * Khuôn theo AGENT_CEO (ve-anh-gpt.mjs): MỘT hồ sơ, MỖI TÁC VỤ MỘT THẺ RIÊNG, xong chỉ đóng thẻ của mình.
 *
 *   node scripts/gpm/ve-anh-chatgpt.mjs kiem
 *   node scripts/gpm/ve-anh-chatgpt.mjs ve --prompt "<lời nhắc MỘT DÒNG>" --ra UI/ten.png [--kem anh-tham-chieu.png] [--cho 300]
 *
 * Mã thoát: 0 OK · 1 lỗi · 2 CẦN NGƯỜI (chưa đăng nhập/sai tài khoản/xác minh) · 3 hạn mức · 4 không thấy ảnh.
 * DỪNG khi CAPTCHA/xác minh/cảnh báo/hết hạn mức — không thử lại, không nhập mật khẩu.
 * Không đưa dữ liệu thật (phường/xã, lãnh đạo, văn bản mật) vào lời nhắc.
 */
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";

const ROOT = process.cwd();
const cfg = JSON.parse(fs.readFileSync(path.join(ROOT, "config/gpm.json"), "utf8"));
const { chromium } = createRequire(import.meta.url)(cfg.playwright_core);
const a = process.argv.slice(2);
const arg = (k) => (a.includes(k) ? a[a.indexOf(k) + 1] : undefined);
const nghi = (x = 1200, y = 3200) => new Promise((r) => setTimeout(r, x + Math.random() * (y - x)));
const CHUP = path.join(process.env.TMPDIR || "/tmp", "ldpx-ve-anh-chup.png");
const nói = (o) => console.log(JSON.stringify(o));

// 1) Mở hồ sơ (nếu đã mở thì GPM trả lại cổng debug cũ)
const r = await fetch(`${cfg.api}/api/v1/profiles/start/${encodeURIComponent(cfg.ho_so.gpm_id)}`);
const kq = await r.json().catch(() => ({}));
const d = kq?.data || {};
if (kq?.success === false) { nói({ ket_qua: "LOI", loi: `GPM không mở được hồ sơ: ${kq.message || r.status}` }); process.exit(1); }
const cdp = d.websocket_debugging_url || (d.remote_debugging_port ? `http://127.0.0.1:${d.remote_debugging_port}` : null);
if (!cdp) { nói({ ket_qua: "LOI", loi: "GPM không trả địa chỉ debug" }); process.exit(1); }

// Hồ sơ vừa khởi động thì cổng debug chưa mở ngay: chờ tối đa ~30 giây (không phải thử lại thao tác trên nền tảng)
let browser = null, loiNoi = "";
for (let i = 0; i < 15 && !browser; i++) {
  try { browser = await chromium.connectOverCDP(cdp); } catch (e) { loiNoi = String(e.message).split("\n")[0]; await nghi(1800, 2200); }
}
if (!browser) { nói({ ket_qua: "LOI", loi: `Không nối được CDP của hồ sơ GPM: ${loiNoi}` }); process.exit(1); }
const page = await browser.contexts()[0].newPage(); // thẻ RIÊNG của mình
page.setDefaultTimeout(30000);
let xong = 0;
try {
  await page.goto("https://chatgpt.com/", { waitUntil: "domcontentloaded" });
  await nghi(3500, 6000);
  const u = page.url();
  const oBox = page.locator("#prompt-textarea, div[contenteditable='true'], textarea").first();
  const chuaDangNhap = !(await oBox.count()) || /auth\/login|log-in|accounts\.google|challenge|captcha/i.test(u);
  if (chuaDangNhap) {
    await page.screenshot({ path: CHUP }).catch(() => {});
    nói({ ket_qua: "CAN_NGUOI", url: u, ly_do: "ChatGPT chưa đăng nhập hoặc có xác minh", chup: CHUP });
    xong = 2;
  } else {
    // Kiểm đúng tài khoản (rule: không phải tài khoản được duyệt thì dừng, không tự đổi)
    const nut = page.locator("[data-testid='profile-button']").first();
    await nut.waitFor({ state: "visible", timeout: 25000 }).catch(() => {}); // chờ hết khung xương tải
    const chu = (await page.locator("body").innerText().catch(() => "")) || "";
    const dungTk = cfg.chatgpt.tai_khoan_chap_nhan.some((t) => chu.includes(t));
    if (!dungTk) {
      await page.screenshot({ path: CHUP }).catch(() => {});
      nói({ ket_qua: "CAN_NGUOI", ly_do: `Tài khoản ChatGPT không nằm trong danh sách được duyệt ${cfg.chatgpt.tai_khoan_chap_nhan.join(", ")} (không tự đổi tài khoản)`, chup: CHUP });
      xong = 2;
    } else if (a[0] === "kiem") {
      await page.screenshot({ path: CHUP });
      nói({ ket_qua: "OK", tai_khoan: cfg.chatgpt.tai_khoan_chap_nhan, url: u, chup: CHUP });
    } else if (a[0] === "ve") {
      const prompt = arg("--prompt"), ra = arg("--ra");
      if (!prompt || !ra) throw new Error("Cần --prompt và --ra");
      if (/\n/.test(prompt)) throw new Error("Lời nhắc phải MỘT DÒNG (xuống dòng sẽ gửi sớm)");
      const kem = arg("--kem");
      if (kem) { await page.locator("input[type='file']").first().setInputFiles(path.resolve(kem)); await nghi(6000, 9000); }
      await oBox.click(); await nghi(500, 1200);
      for (const doan of prompt.match(/[\s\S]{1,8}/g) || []) await page.keyboard.type(doan, { delay: 25 + Math.random() * 45 });
      await nghi(1000, 2200);
      await page.keyboard.press("Enter");
      let daThayVe = false; const batDau = Date.now();
      const han = Date.now() + Number(arg("--cho") || cfg.cho_toi_da_giay_ve_anh) * 1000;
      let src = null;
      while (Date.now() < han) {
        await nghi(4000, 6000);
        if (await page.getByText(/You've reached|đạt giới hạn|usage limit|Too many requests|try again later|giới hạn/i).count()) { nói({ ket_qua: "DUNG", ly_do: "ChatGPT báo giới hạn" }); xong = 3; break; }
        if (/challenge|captcha/i.test(page.url())) { nói({ ket_qua: "CAN_NGUOI", ly_do: "Có xác minh/CAPTCHA" }); xong = 2; break; }
        const imgs = await page.evaluate(() => [...document.querySelectorAll("img")].filter((i) => { if (i.closest("[data-message-author-role='user'], form")) return false; const luot = i.closest("[data-testid^='conversation-turn'], article, section[data-turn]"); return !(luot && (luot.getAttribute("data-turn") === "user" || luot.querySelector("[data-message-author-role='user']"))); }).filter((i) => (i.naturalWidth >= 600 && /backend-api|oaiusercontent|estuary|files/.test(i.src)) || i.src.startsWith("blob:")).map((i) => i.src));
        const dangVe = await page.locator("button[aria-label*='Stop'], button[data-testid='stop-button']").count();
        if (dangVe) daThayVe = true;
        if (imgs.length && !dangVe && (!kem || daThayVe || Date.now() - batDau > 90000)) { src = imgs[imgs.length - 1]; break; }
      }
      if (xong === 0) {
        if (!src) { await page.screenshot({ path: CHUP }); nói({ ket_qua: "KHONG_CO_ANH", chup: CHUP }); xong = 4; }
        else {
          const b64 = await page.evaluate(async (s) => { const rr = await fetch(s, { credentials: "include" }); const b = await rr.blob(); return await new Promise((res) => { const f = new FileReader(); f.onload = () => res(String(f.result).split(",")[1]); f.readAsDataURL(b); }); }, src);
          fs.mkdirSync(path.dirname(path.resolve(ra)), { recursive: true });
          fs.writeFileSync(path.resolve(ra), Buffer.from(b64, "base64"));
          nói({ ket_qua: "OK", ra: path.resolve(ra), byte: fs.statSync(path.resolve(ra)).size });
        }
      }
    }
  }
} catch (e) { nói({ ket_qua: "LOI", loi: String(e.message).slice(0, 300) }); xong = 1; }
finally {
  await page.close({ runBeforeUnload: false }).catch(() => {}); // chỉ đóng THẺ CỦA MÌNH
  await browser.close().catch(() => {}); // chỉ ngắt CDP; hồ sơ GPM vẫn mở cho việc khác (Flow...)
}
process.exit(xong);
