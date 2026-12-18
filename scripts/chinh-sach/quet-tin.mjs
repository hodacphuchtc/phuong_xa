#!/usr/bin/env node
/**
 * quet-tin.mjs — quét tin chủ trương–chính sách từ NGUỒN CHÍNH THỐNG (config/nguon-tin.json) vào HÀNG CHỜ DUYỆT.
 *   node scripts/chinh-sach/quet-tin.mjs          → chạy thử: chỉ tải và phân tích, KHÔNG ghi CSDL
 *   node scripts/chinh-sach/quet-tin.mjs --ghi    → ghi vào hàng chờ (data/app.db); quản trị duyệt trên giao diện
 * Nguồn nào `bat:false` hoặc chưa có `url` thì bị bỏ qua. Chỉ https + tên miền trong allowlist. Không tự duyệt bất cứ tin nào.
 */
import { join } from "node:path";
import { moDb, khoiTaoCore } from "../../modules/core/db.mjs";
import { xoaTatCa, goi } from "../../modules/core/dich-vu.mjs";
import { cfg, nguonTin } from "../../modules/chinh-sach/cau-hinh.mjs";
import { quetNguon } from "../../modules/chinh-sach/quet.mjs";
import * as chinhSach from "../../modules/chinh-sach/index.mjs";

const ghi = process.argv.includes("--ghi");
let db = null;
if (ghi) {
  xoaTatCa(); db = moDb(join(process.cwd(), "data", "app.db")); khoiTaoCore(db);
  chinhSach.khoiTao({ db, route: () => {}, goc: process.cwd() });
}
for (const n of nguonTin.nguon) {
  const r = await quetNguon(n, { gioiHan: nguonTin.gioiHan, cfgCs: cfg });
  const dong = { nguon: r.nguon, so_muc: r.muc.length, bo_qua: r.bo_qua, loi: r.loi };
  if (ghi && r.muc.length) Object.assign(dong, goi("chinh-sach.napHangCho", r.muc));
  console.log(JSON.stringify(dong));
}
if (!ghi) console.log("(chạy thử — chưa ghi gì. Thêm --ghi để đưa vào hàng chờ duyệt.)");
