import { readFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import { GOC_DU_AN } from "../core/cau-hinh.mjs";
const doc = (t) => JSON.parse(readFileSync(join(GOC_DU_AN, "config", t), "utf8"));
const cfg = doc("bo-nao.json");
// Cấu hình RIÊNG của máy (gitignore): đè lên bo-nao.json, dùng cho giá trị không được lên repo công khai (vd ID thư mục Drive).
if (existsSync(join(GOC_DU_AN, "config", "bo-nao.local.json"))) { const rieng = doc("bo-nao.local.json"); cfg.drive = { ...cfg.drive, ...(rieng.drive ?? {}) }; }
export default cfg;
