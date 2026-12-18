#!/usr/bin/env node
// In số tin đã nạp HÔM NAY theo khối (cho nhật ký lịch quét). Chỉ ĐỌC data/app.db.
import { DatabaseSync } from "node:sqlite";
import { join } from "node:path";
const db = new DatabaseSync(join(process.cwd(), "data", "app.db"), { readOnly: true });
const hom = new Date().toLocaleDateString("sv-SE");
const rows = db.prepare(`SELECT d.cap, t.trang_thai, COUNT(*) n FROM cs_tin t JOIN dv_don_vi d ON d.ma = t.ma_so_huu WHERE t.ngay_nap = ? GROUP BY 1, 2`).all(hom);
console.log(`Tin nạp ngày ${hom}:`, rows.length ? rows.map((r) => `${r.cap}/${r.trang_thai}=${r.n}`).join(" · ") : "KHÔNG CÓ tin nào");
