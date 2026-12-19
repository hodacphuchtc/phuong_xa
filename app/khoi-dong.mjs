import { moDb } from "../modules/core/db.mjs";
import { xoaTatCa } from "../modules/core/dich-vu.mjs";
import * as core from "../modules/core/index.mjs";
import * as congViec from "../modules/cong-viec/index.mjs";
import * as vanBan from "../modules/van-ban/index.mjs";
import * as chiTieu from "../modules/chi-tieu/index.mjs";
import * as baoCao from "../modules/bao-cao/index.mjs";
import * as cuocHop from "../modules/cuoc-hop/index.mjs";
import * as phanTich from "../modules/phan-tich/index.mjs";
import * as chinhSach from "../modules/chinh-sach/index.mjs";
import * as boNao from "../modules/bo-nao/index.mjs";
import * as phanAnh from "../modules/phan-anh/index.mjs";
import * as nhanSu from "../modules/nhan-su/index.mjs";

// Điểm ghép module (composition root). Module không biết nhau — chỉ gọi qua sổ dịch vụ core/dich-vu.
export function dungUngDung({ duongDanDb = ":memory:", goc, demo = false, taoVault = false }) {
  xoaTatCa();
  const db = moDb(duongDanDb);
  const routes = [];
  const route = (method, path, handler, opt = {}) => {
    const ten = [];
    const re = new RegExp("^" + path.replace(/:([a-z_]+)/g, (_, k) => (ten.push(k), "([^/]+)")) + "$");
    routes.push({ method, re, ten, handler, congKhai: !!opt.congKhai });
  };
  const ctx = { db, route, goc, demo, taoVault };
  core.khoiTao(ctx);
  for (const m of [congViec, vanBan, chiTieu, baoCao, cuocHop, phanTich, chinhSach, boNao, phanAnh, nhanSu]) m.khoiTao(ctx);
  return { db, routes };
}
