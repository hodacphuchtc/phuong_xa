import { readFileSync } from "node:fs";
import { join } from "node:path";
import { GOC_DU_AN } from "../core/cau-hinh.mjs";
const doc = (t) => JSON.parse(readFileSync(join(GOC_DU_AN, "config", t), "utf8"));
export const cfg = doc("chinh-sach.json");
export const nguonTin = doc("nguon-tin.json");
