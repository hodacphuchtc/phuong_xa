process.env.KHONG_GHI_BO_NAO = "1"; // kiểm thử KHÔNG được ghi vào vault thật BO_NAO/
import { taoMayChu } from "../app/server.mjs";
import { nap } from "../app/seed-demo.mjs";
import { datNgayGiaLap } from "../modules/core/gio.mjs";
import { trichXuatNhiemVu } from "../modules/core/trich-xuat.mjs";

export const HOM = "2026-12-17";
// Khởi động ứng dụng thật trên CSDL bộ nhớ + dữ liệu mẫu, ngày cố định để kết quả tái lập.
export async function khoiDongThu({ seed = true } = {}) {
  datNgayGiaLap(HOM);
  const m = taoMayChu({ duongDanDb: ":memory:", duongDanKhoa: null, demo: true });
  if (seed) {
    nap(m.db, { hom: HOM });
    const vb = m.db.prepare("SELECT * FROM vb_van_ban LIMIT 1").get();
    const phongs = m.db.prepare("SELECT id, ten, ten_ngan FROM dv_phong WHERE ma_don_vi='huong-tra'").all().map((p) => ({ ...p, ten_ngan: JSON.parse(p.ten_ngan) }));
    for (const i of trichXuatNhiemVu(vb.noi_dung, { ngayVanBan: vb.ngay, phongs }))
      m.db.prepare("INSERT INTO vb_de_xuat (ma_don_vi, van_ban_id, tieu_de, chu_tri_phong_id, phoi_hop, han, do_tin_cay, doan_goc) VALUES ('huong-tra',?,?,?,?,?,?,?)").run(vb.id, i.tieu_de, i.chu_tri_phong_id, JSON.stringify(i.phoi_hop_ids), i.han, i.do_tin_cay, i.doan_goc);
  }
  await new Promise((ok) => m.server.listen(0, "127.0.0.1", ok));
  const cong = m.server.address().port;
  const nguoiTheoTen = (kw) => m.db.prepare("SELECT id FROM nd_nguoi_dung WHERE ten LIKE ?").get(`%${kw}%`).id;
  async function dangNhap(kw) {
    const id = typeof kw === "number" ? kw : nguoiTheoTen(kw);
    const r = await fetch(`http://127.0.0.1:${cong}/api/dang-nhap`, { method: "POST", headers: { "Content-Type": "application/json", "X-Yeu-Cau": "fetch" }, body: JSON.stringify({ id }) });
    const cookie = r.headers.get("set-cookie").split(";")[0];
    const goi = async (method, duong, body) => {
      const res = await fetch(`http://127.0.0.1:${cong}${duong}`, { method, headers: { "Content-Type": "application/json", "X-Yeu-Cau": "fetch", cookie }, body: body ? JSON.stringify(body) : undefined });
      const t = await res.text(); let j; try { j = JSON.parse(t); } catch { j = t; }
      return { status: res.status, body: j };
    };
    return { id, getRaw: (p) => fetch(`http://127.0.0.1:${cong}${p}`, { headers: { "X-Yeu-Cau": "fetch", cookie } }), get: (p) => goi("GET", p), post: (p, b = {}) => goi("POST", p, b) };
  }
  return { ...m, cong, dangNhap, dong: m.dong };
}
