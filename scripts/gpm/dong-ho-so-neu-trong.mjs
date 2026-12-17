#!/usr/bin/env node
/**
 * dong-ho-so-neu-trong.mjs — đóng hồ sơ GPM "gpm tool" CHỈ KHI không còn thẻ thật của việc nào khác
 * (luật thẻ riêng: còn thẻ Flow/ChatGPT của người khác thì để mở). Giúp nhẹ RAM Mac mini.
 *   node scripts/gpm/dong-ho-so-neu-trong.mjs
 */
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";

const cfg = JSON.parse(fs.readFileSync(path.join(process.cwd(), "config/gpm.json"), "utf8"));
const { chromium } = createRequire(import.meta.url)(cfg.playwright_core);
const id = encodeURIComponent(cfg.ho_so.gpm_id);

const k = await (await fetch(`${cfg.api}/api/v1/profiles/start/${id}`)).json(); // đã mở thì trả lại cổng cũ
const d = k.data || {};
const cdp = d.websocket_debugging_url || (d.remote_debugging_port ? `http://127.0.0.1:${d.remote_debugging_port}` : null);
if (!cdp) { console.log(JSON.stringify({ ket_qua: "LOI", loi: "GPM không trả địa chỉ debug" })); process.exit(1); }

let browser = null;
for (let i = 0; i < 15 && !browser; i++) {
  try { browser = await chromium.connectOverCDP(cdp); } catch { await new Promise((r) => setTimeout(r, 2000)); }
}
if (!browser) { console.log(JSON.stringify({ ket_qua: "LOI", loi: "Không nối được CDP" })); process.exit(1); }

const urls = browser.contexts().flatMap((c) => c.pages().map((p) => p.url()));
const thatSu = urls.filter((u) => u && !/^(about:blank|chrome:\/\/newtab|chrome:\/\/new-tab-page)/.test(u));
await browser.close().catch(() => {}); // chỉ ngắt CDP
if (thatSu.length) {
  console.log(JSON.stringify({ ket_qua: "GIU_MO", ly_do: "còn thẻ thật của việc khác", so_the: thatSu.length }));
} else {
  const c = await (await fetch(`${cfg.api}/api/v1/profiles/close/${id}`)).json();
  console.log(JSON.stringify({ ket_qua: c.success ? "DA_DONG" : "LOI_DONG", the_trong: urls.length }));
}
