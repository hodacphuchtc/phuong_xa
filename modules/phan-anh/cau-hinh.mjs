import { readFileSync } from "node:fs";
import { join } from "node:path";
import { GOC_DU_AN } from "../core/cau-hinh.mjs";
const doc = (t) => JSON.parse(readFileSync(join(GOC_DU_AN, "config", t), "utf8"));
export const cfg = doc("phan-anh.json");
// Tên miền cổng riêng của từng đơn vị bị loại (CEO 18/12/2026) — dùng chung bản khai ở config/nguon-tin.json
export const loaiTruTheoDonVi = doc("nguon-tin.json").loaiTruTheoDonVi ?? {};
