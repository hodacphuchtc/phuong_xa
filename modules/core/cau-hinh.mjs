import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
const goc = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
export const GOC_DU_AN = goc;
export default JSON.parse(readFileSync(join(goc, "config", "nghiep-vu.json"), "utf8"));
