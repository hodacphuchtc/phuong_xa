import { extname } from "node:path";

// Đọc một thư mục Google Drive chia sẻ "bất kỳ ai có liên kết" (chỉ xem) — KHÔNG cần đăng nhập, KHÔNG cần cài ứng dụng.
// Danh sách: trang embeddedfolderview; tải: uc?export=download (tệp thường) hoặc /export (Google Docs/Sheets/Slides).
// Chỉ nói chuyện với drive.google.com / docs.google.com / *.googleusercontent.com; id tệp phải đúng dạng.
const ID = /^[A-Za-z0-9_-]{10,80}$/;
const MIEN_TAI = /(^|\.)(google\.com|googleusercontent\.com)$/;
export const idHopLe = (id) => ID.test(String(id ?? ""));

const giaiMa = (s) => String(s).replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n));

// → [{ id, ten, loai: "thu-muc"|"tep"|"doc"|"bang"|"trinh-chieu" }]
export function phanTichThuMuc(html) {
  const kq = [], thay = new Set();
  const cac = String(html).split(/<div class="flip-entry"/).slice(1);
  for (const blk of cac) {
    const id = /id="entry-([A-Za-z0-9_-]+)"/.exec(blk)?.[1];
    const ten = giaiMa(/class="flip-entry-title"[^>]*>([^<]*)</.exec(blk)?.[1] ?? "").trim();
    const href = giaiMa(/<a[^>]+href="([^"]+)"/.exec(blk)?.[1] ?? "");
    if (!id || !idHopLe(id) || !ten || thay.has(id)) continue;
    thay.add(id);
    const loai = /\/drive\/folders\//.test(href) ? "thu-muc" : /docs\.google\.com\/document\//.test(href) ? "doc" : /docs\.google\.com\/spreadsheets\//.test(href) ? "bang" : /docs\.google\.com\/presentation\//.test(href) ? "trinh-chieu" : "tep";
    kq.push({ id, ten, loai });
  }
  return kq;
}
export const urlDanhSach = (id) => `https://drive.google.com/embeddedfolderview?id=${id}&hl=vi`;
// URL tải + đuôi tệp theo loại (Google Docs → docx, Sheets → csv, Slides → pdf)
export function urlTai({ id, loai }) {
  if (loai === "doc") return { url: `https://docs.google.com/document/d/${id}/export?format=docx`, duoi: ".docx" };
  if (loai === "bang") return { url: `https://docs.google.com/spreadsheets/d/${id}/export?format=csv`, duoi: ".csv" };
  if (loai === "trinh-chieu") return { url: `https://docs.google.com/presentation/d/${id}/export/pdf`, duoi: ".pdf" };
  return { url: `https://drive.google.com/uc?export=download&id=${id}`, duoi: "" };
}

async function layVanBan(url, fetchFn) {
  const r = await fetchFn(url, { redirect: "follow", signal: AbortSignal.timeout(25000), headers: { "User-Agent": "Mozilla/5.0 (TroLyDieuHanh; drive)" } });
  if (!r.ok) throw new Error(`Drive trả mã ${r.status}`);
  return r.text();
}
export async function lietKe(idGoc, { fetchFn = fetch, toiDaSau = 2, toiDa = 300 } = {}) {
  if (!idHopLe(idGoc)) throw new Error("Mã thư mục Drive không hợp lệ.");
  const kq = [];
  const duyet = async (id, duong, sau) => {
    const ds = phanTichThuMuc(await layVanBan(urlDanhSach(id), fetchFn));
    for (const m of ds) {
      if (kq.length >= toiDa) return;
      if (m.loai === "thu-muc") { if (sau < toiDaSau) await duyet(m.id, [...duong, m.ten], sau + 1); }
      else kq.push({ ...m, duong });
    }
  };
  await duyet(idGoc, [], 0);
  return kq;
}
export async function taiTep(muc, { fetchFn = fetch, toiDaByte }) {
  const { url, duoi } = urlTai(muc);
  const r = await fetchFn(url, { redirect: "follow", signal: AbortSignal.timeout(60000), headers: { "User-Agent": "Mozilla/5.0 (TroLyDieuHanh; drive)" } });
  if (r.url && !MIEN_TAI.test(new URL(r.url).hostname)) throw new Error("Chuyển hướng ra ngoài Google — bỏ qua.");
  if (!r.ok) throw new Error(`Không tải được (mã ${r.status}) — kiểm tra tệp có chia sẻ cho người có liên kết.`);
  const loai = (r.headers.get("content-type") ?? "").toLowerCase();
  if (loai.includes("text/html")) throw new Error("Drive trả trang web thay vì tệp (tệp quá lớn hoặc chưa chia sẻ công khai).");
  const chunks = []; let n = 0;
  for await (const c of r.body) { n += c.length; if (n > toiDaByte) throw new Error("Tệp quá lớn."); chunks.push(c); }
  const ten = muc.ten.includes(".") && !duoi ? muc.ten : `${muc.ten}${duoi || extname(muc.ten) ? "" : ""}${duoi}`;
  return { buf: Buffer.concat(chunks), ten };
}
