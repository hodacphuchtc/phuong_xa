import { createServer } from "node:http";
import { readFileSync, existsSync, statSync } from "node:fs";
import { join, normalize, extname, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { dungUngDung } from "./khoi-dong.mjs";
import { taoKhoa, taoCookie, docCookie } from "../modules/core/phien.mjs";
import { goi } from "../modules/core/dich-vu.mjs";
import { homNay, dinhDangVN } from "../modules/core/gio.mjs";
import { xemNoiDung } from "../modules/core/quyen.mjs";
import { xuLyLenh, batDauBotThat } from "./kenh/bot.mjs";

const GOC = join(fileURLToPath(new URL(".", import.meta.url)), "..");
const KIEU = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".mjs": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8",
  ".svg": "image/svg+xml", ".png": "image/png", ".json": "application/json; charset=utf-8" };
const THU_MUC_TINH = [["/ui/", join(GOC, "UI")], ["/", join(GOC, "app", "web")]];
const GIOI_HAN_BODY = 30 << 20; // 30 MB (tệp base64)

export function taoMayChu({ duongDanDb = join(GOC, "data", "app.db"), duongDanKhoa = join(GOC, "data", ".khoa-phien"), demo = true, taoVault = false } = {}) {
  const ung = dungUngDung({ duongDanDb, goc: GOC, demo, taoVault });
  const khoa = taoKhoa(duongDanKhoa);
  const { db, routes } = ung;
  const docBody = (req) => new Promise((ok, loi) => {
    const parts = []; let n = 0;
    req.on("data", (c) => { n += c.length; if (n > GIOI_HAN_BODY) { loi(Object.assign(new Error("Tệp quá lớn (tối đa 30 MB)."), { status: 413 })); req.destroy(); } else parts.push(c); });
    req.on("end", () => { try { const t = Buffer.concat(parts).toString("utf8"); ok(t ? JSON.parse(t) : {}); } catch { loi(Object.assign(new Error("Nội dung gửi lên không phải JSON hợp lệ."), { status: 400 })); } });
    req.on("error", loi);
  });
  const cookieDoc = (req) => Object.fromEntries((req.headers.cookie ?? "").split(/;\s*/).filter(Boolean).map((c) => { const i = c.indexOf("="); return [c.slice(0, i), c.slice(i + 1)]; }));
  const json = (res, status, obj, extra = {}) => { res.writeHead(status, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", ...extra }); res.end(JSON.stringify(obj)); };

  const server = createServer(async (req, res) => {
    const url = new URL(req.url, "http://localhost");
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Referrer-Policy", "no-referrer");
    res.setHeader("Content-Security-Policy", "default-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; img-src 'self' data:; connect-src 'self'");
    try {
      if (url.pathname.startsWith("/api/")) {
        if (req.method !== "GET" && req.headers["x-yeu-cau"] !== "fetch") return json(res, 403, { loi: "Thiếu tiêu đề xác thực yêu cầu." }); // chống CSRF đơn giản
        const query = Object.fromEntries(url.searchParams);
        // Mô phỏng bot Telegram trên giao diện (không cần token thật)
        let tim = null, params = {};
        for (const r of routes) { if (r.method !== req.method) continue; const m = r.re.exec(url.pathname); if (m) { tim = r; r.ten.forEach((k, i) => (params[k] = decodeURIComponent(m[i + 1]))); break; } }
        let nguoi = null;
        const uid = docCookie(khoa, cookieDoc(req).phien);
        if (uid) nguoi = db.prepare("SELECT * FROM nd_nguoi_dung WHERE id = ? AND hoat_dong = 1").get(uid) ?? null;
        if (url.pathname === "/api/hom-nay" && req.method === "GET") { if (!nguoi) return json(res, 401, { loi: "Chưa đăng nhập." }); return json(res, 200, homNayData(nguoi)); }
        if (url.pathname === "/api/bot-mo-phong" && req.method === "POST") {
          if (!nguoi) return json(res, 401, { loi: "Chưa đăng nhập." });
          const b = await docBody(req);
          const tgId = db.prepare("SELECT telegram_id FROM nd_nguoi_dung WHERE id = ?").get(Number(b.nguoi_id ?? nguoi.id))?.telegram_id;
          // Mô phỏng chỉ cho phép đóng vai CHÍNH MÌNH (không mạo danh người khác)
          if (Number(b.nguoi_id ?? nguoi.id) !== nguoi.id) return json(res, 403, { loi: "Chỉ mô phỏng bot cho chính tài khoản đang đăng nhập." });
          const tra = await xuLyLenh(db, tgId, String(b.text ?? ""));
          return json(res, 200, { tra_loi: tra });
        }
        if (url.pathname === "/api/bot-nhac" && req.method === "POST") {
          if (!nguoi) return json(res, 401, { loi: "Chưa đăng nhập." });
          if (!xemNoiDung(nguoi)) return json(res, 403, { loi: "Không có quyền." });
          return json(res, 200, goi("cong-viec.nhacViec", nguoi.ma_don_vi).filter((x) => x.nguoi_id === nguoi.id));
        }
        if (!tim) return json(res, 404, { loi: "Không có đường dẫn này." });
        if (!tim.congKhai && !nguoi) return json(res, 401, { loi: "Chưa đăng nhập hoặc phiên đã hết hạn." });
        const body = req.method === "GET" ? {} : await docBody(req);
        const kq = await tim.handler({ nguoi, body, query, params, taoPhien: (id) => taoCookie(khoa, id) });
        if (kq && typeof kq === "object" && "_html" in kq) {
          res.writeHead(200, { "Content-Type": "text/html; charset=utf-8", "Content-Disposition": query.tai ? `attachment; filename="${kq._ten}"` : "inline" });
          return res.end(kq._html);
        }
        const hs = {};
        if (kq && typeof kq === "object" && "_cookie" in kq) {
          const { _cookie, ...rest } = kq;
          hs["Set-Cookie"] = `phien=${_cookie}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${_cookie ? 43200 : 0}`;
          return json(res, 200, rest, hs);
        }
        return json(res, 200, kq ?? { ok: true });
      }
      // tệp tĩnh
      for (const [tienTo, thuMuc] of THU_MUC_TINH) {
        if (!url.pathname.startsWith(tienTo)) continue;
        let rel = decodeURIComponent(url.pathname.slice(tienTo.length)) || "index.html";
        if (rel.endsWith("/")) rel += "index.html";
        const p = normalize(join(thuMuc, rel));
        if (!p.startsWith(thuMuc + sep) || !existsSync(p) || !statSync(p).isFile()) continue;
        res.writeHead(200, { "Content-Type": KIEU[extname(p)] ?? "application/octet-stream", "Cache-Control": "no-cache" });
        return res.end(readFileSync(p));
      }
      res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" }); res.end("Không tìm thấy.");
    } catch (e) {
      const status = e.status ?? 500;
      if (status === 500) console.error("[loi]", e.stack ?? e);
      json(res, status, { loi: status === 500 ? "Lỗi hệ thống. Vui lòng thử lại." : e.message });
    }
  });

  function homNayData(n) {
    const hom = homNay();
    if (!xemNoiDung(n)) return { hom_nay: hom, hom_nay_vn: dinhDangVN(hom), quan_tri: true };
    const tk = goi("cong-viec.thongKe", n);
    const ds = goi("cong-viec.danhSach", n, { dang_mo: true });
    const chu = ["ton-dong", "qua-han", "sap-han", "cho-xac-nhan"];
    const vb = goi("van-ban.thongKe", n);
    return { hom_nay: hom, hom_nay_vn: dinhDangVN(hom),
      so: { can_xu_ly: tk.dang_mo, qua_han: (tk.dem["qua-han"] ?? 0) + (tk.dem["ton-dong"] ?? 0), sap_han: tk.dem["sap-han"] ?? 0, cho_xac_nhan: tk.dem["cho-xac-nhan"] ?? 0, van_ban_cho_duyet: vb.cho_duyet },
      can_chu_y: ds.filter((r) => chu.includes(r.nhan)).sort((a, b) => chu.indexOf(a.nhan) - chu.indexOf(b.nhan)).slice(0, 8),
      lich: goi("cuoc-hop.homNay", n) };
  }
  return { server, db, dong: () => new Promise((ok) => server.close(() => { db.close(); ok(); })) };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const cong = Number(process.env.CONG ?? 3939);
  const { server, db } = taoMayChu();
  if (!db.prepare("SELECT 1 FROM dv_don_vi LIMIT 1").get()) console.log("⚠️  CSDL trống — chạy `node app/seed-demo.mjs` để nạp dữ liệu MẪU.");
  const dungBot = batDauBotThat(db); // chỉ chạy khi có biến môi trường TELEGRAM_BOT_TOKEN__…; không có thì bỏ qua
  process.on("SIGINT", () => { dungBot(); process.exit(0); });
  server.listen(cong, "127.0.0.1", () => console.log(`✅ Trợ lý Điều hành chạy tại http://127.0.0.1:${cong}  (chỉ máy này truy cập được)`));
}
