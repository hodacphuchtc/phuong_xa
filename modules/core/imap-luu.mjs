import tls from "node:tls";
import net from "node:net";

// IMAP tối thiểu (TLS 993) chỉ để chép BẢN SAO thư đã gửi vào thư mục "Đã gửi" (SMTP không tự lưu).
// Đăng nhập → tìm thư mục có cờ \Sent (dự phòng: Sent / Đã gửi / Sent Items) → APPEND với cờ \Seen. Không bao giờ gửi thư.
const qStr = (s) => '"' + String(s).replace(/(["\\])/g, "\\$1") + '"';
const DU_PHONG = ["Sent", "Đã gửi", "Sent Items"];

export function chonThuMucDaGui(traLoiList) {
  const dong = String(traLoiList).split("\r\n").filter((l) => /^\* LIST /i.test(l));
  const ten = (l) => /"((?:[^"\\]|\\.)*)"\s*$/.exec(l)?.[1] ?? l.trim().split(" ").pop();
  const coCo = dong.find((l) => /\\Sent\b/i.test(l));
  if (coCo) return ten(coCo);
  const theoTen = dong.map(ten).find((t) => DU_PHONG.some((d) => d.toLowerCase() === t.toLowerCase()));
  return theoTen ?? "Sent";
}

export async function imapLuuDaGui({ thu, tu, mk, cfg }) {
  const host = cfg.imapMayChu || cfg.mayChu;
  const opt = { host, port: cfg.imapCong || 993, servername: host };
  const sock = cfg.imapBaoMat === "none" ? net.connect(opt) : tls.connect({ ...opt, minVersion: "TLSv1.2" });
  sock.setTimeout(20000, () => sock.destroy(new Error("IMAP không trả lời.")));
  let buf = "", cho = null, dem = 0;
  const xet = () => {
    if (!cho) return;
    const m = cho.re.exec(buf);
    if (!m) return;
    const r = { tho: buf.slice(0, m.index + m[0].length), dong: m[0] };
    buf = buf.slice(m.index + m[0].length);
    const f = cho.ok; cho = null; f(r);
  };
  sock.on("data", (d) => { buf += d.toString("utf8"); xet(); });
  const doi = (re) => new Promise((ok, no) => { cho = { re, ok }; sock.once("error", no); sock.once("close", () => no(new Error("IMAP đóng kết nối."))); xet(); });
  const lenh = async (c, literal) => {
    const tag = "a" + ++dem;
    sock.write(tag + " " + c + (literal === undefined ? "" : " {" + Buffer.byteLength(literal) + "}") + "\r\n");
    if (literal !== undefined) { await doi(/^\+.*\r\n/m); sock.write(literal + "\r\n"); }
    const r = await doi(new RegExp("^" + tag + " (OK|NO|BAD)[^\\r]*\\r\\n", "m"));
    if (!/^\S+ OK/.test(r.dong)) throw new Error("IMAP " + c.split(" ")[0] + " lỗi: " + r.dong.trim());
    return r;
  };
  try {
    await doi(/^\* (OK|PREAUTH)[^\r]*\r\n/m);
    await lenh("LOGIN " + qStr(tu) + " " + qStr(mk));
    const ds = await lenh('LIST "" "*"');
    await lenh("APPEND " + qStr(chonThuMucDaGui(ds.tho)) + " (\\Seen)", thu);
    sock.write("a" + ++dem + " LOGOUT\r\n");
  } finally { sock.end(); }
}
