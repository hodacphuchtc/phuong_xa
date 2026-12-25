import { fileURLToPath } from "node:url";
import { xuatTheoMau } from "../../core/xuat/phuong/index.mjs";
import { DINH_DANG } from "../../core/xuat/chung.mjs";
import { tenTep } from "./chung.mjs";
import { moHinh } from "./mau.mjs";

const GOC = fileURLToPath(new URL("../../../", import.meta.url));
export { DINH_DANG };
export async function render(dd, bc) {
  const noi = await xuatTheoMau(GOC, bc.ma, moHinh(bc, dd), dd);
  return { noiDung: Buffer.from(noi), ten: tenTep(bc, dd) };
}
