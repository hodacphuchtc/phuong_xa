import { test } from "node:test";
import assert from "node:assert/strict";
import net from "node:net";
import { guiMailThat } from "../modules/core/gui-mail.mjs";
import { chonThuMucDaGui } from "../modules/core/imap-luu.mjs";

// Máy chủ SMTP + IMAP GIẢ (TCP thường) để kiểm: gửi xong phải chép bản sao vào thư mục Đã gửi. Không đụng hộp thư thật.
function smtpGia(ghi) {
  return net.createServer((s) => {
    s.write("220 gia\r\n"); let buf = "", dang = null, buoc = 0;
    s.on("data", (d) => {
      buf += d.toString("utf8");
      for (;;) {
        if (dang !== null) { const i = buf.indexOf("\r\n.\r\n"); if (i < 0) return; ghi.smtp = buf.slice(0, i); buf = buf.slice(i + 5); dang = null; s.write("250 ok\r\n"); continue; }
        const i = buf.indexOf("\r\n"); if (i < 0) return; const l = buf.slice(0, i); buf = buf.slice(i + 2);
        if (/^EHLO/i.test(l)) s.write("250 ok\r\n");
        else if (/^AUTH LOGIN/i.test(l)) { buoc = 1; s.write("334 VXNlcg==\r\n"); }
        else if (buoc === 1) { buoc = 2; s.write("334 UGFzcw==\r\n"); }
        else if (buoc === 2) { buoc = 0; ghi.dangNhap = true; s.write("235 ok\r\n"); }
        else if (/^MAIL FROM|^RCPT TO/i.test(l)) s.write("250 ok\r\n");
        else if (/^DATA/i.test(l)) { dang = ""; s.write("354 go\r\n"); }
        else if (/^QUIT/i.test(l)) s.end();
      }
    });
  });
}
function imapGia(ghi, danhSach) {
  return net.createServer((s) => {
    s.write("* OK gia\r\n"); let buf = "", cho = null;
    s.on("data", (d) => {
      buf += d.toString("utf8");
      for (;;) {
        if (cho) { if (Buffer.byteLength(buf) < cho.n + 2) return; ghi.imap = { thuMuc: cho.thuMuc, thu: buf.slice(0, cho.n) }; buf = buf.slice(cho.n + 2); s.write(cho.tag + " OK APPEND xong\r\n"); cho = null; continue; }
        const i = buf.indexOf("\r\n"); if (i < 0) return; const l = buf.slice(0, i); buf = buf.slice(i + 2);
        const [tag, lenh] = l.split(" ");
        if (lenh === "LOGIN") s.write(tag + " OK ok\r\n");
        else if (lenh === "LIST") s.write(danhSach + tag + " OK ok\r\n");
        else if (lenh === "APPEND") { const m = /APPEND "((?:[^"\\]|\\.)*)" .*\{(\d+)\}$/.exec(l); cho = { tag, thuMuc: m[1], n: +m[2] }; s.write("+ go\r\n"); }
        else if (lenh === "LOGOUT") s.end();
      }
    });
  });
}
const nghe = (sv) => new Promise((ok) => sv.listen(0, "127.0.0.1", () => ok(sv.address().port)));

test("gửi thư xong tự chép bản sao vào thư mục có cờ \\Sent (kể cả tên tiếng Việt)", async () => {
  const ghi = {};
  const smtp = smtpGia(ghi), imap = imapGia(ghi, '* LIST (\\HasNoChildren) "/" "INBOX"\r\n* LIST (\\HasNoChildren \\Sent) "/" "Đã gửi"\r\n');
  const [pS, pI] = [await nghe(smtp), await nghe(imap)];
  try {
    const cfg = { mayChu: "127.0.0.1", cong: pS, baoMat: "none", imapCong: pI, imapBaoMat: "none", tenHienThi: "Sếp thử", taiKhoan: "gui@thu-nghiem.invalid" };
    const r = await guiMailThat({ den: "nhan@thu-nghiem.invalid", tieuDe: "Thư thử Đã gửi", noiDung: "Nội dung thử" }, { env: { LDPX_SMTP_TAI_KHOAN: "gui@thu-nghiem.invalid", LDPX_SMTP_MAT_KHAU: "mat-khau-gia" }, cfg });
    assert.deepEqual(r, { ok: true, luuDaGui: true });
    assert.ok(ghi.dangNhap, "đã đăng nhập SMTP");
    assert.match(ghi.smtp, /Message-ID: <[0-9a-f]{24}@thu-nghiem\.invalid>/);
    assert.equal(ghi.imap.thuMuc, "Đã gửi", "chọn đúng thư mục theo cờ \\Sent");
    assert.equal(ghi.imap.thu.replace(/\r\n$/, ""), ghi.smtp.replace(/\r\n$/, ""), "bản sao giống hệt thư đã gửi");
  } finally { smtp.close(); imap.close(); }
});

test("lưu bản sao lỗi thì thư vẫn coi là đã gửi; chọn thư mục dự phòng theo tên", async () => {
  const ghi = {}, smtp = smtpGia(ghi); const pS = await nghe(smtp);
  try {
    const cfg = { mayChu: "127.0.0.1", cong: pS, baoMat: "none", imapCong: 1, imapBaoMat: "none", tenHienThi: "Sếp", taiKhoan: "gui@thu-nghiem.invalid" }; // cổng IMAP không có ai nghe
    const r = await guiMailThat({ den: "nhan@thu-nghiem.invalid", tieuDe: "x", noiDung: "y" }, { env: { LDPX_SMTP_TAI_KHOAN: "gui@thu-nghiem.invalid", LDPX_SMTP_MAT_KHAU: "mk" }, cfg });
    assert.deepEqual(r, { ok: true, luuDaGui: false });
  } finally { smtp.close(); }
  assert.equal(chonThuMucDaGui('* LIST () "/" "INBOX"\r\n* LIST () "/" "Sent Items"\r\n'), "Sent Items");
  assert.equal(chonThuMucDaGui('* LIST () "/" "INBOX"\r\n'), "Sent");
  assert.equal(chonThuMucDaGui('* LIST (\\HasNoChildren \\Sent) "/" "Sent"\r\n'), "Sent");
});
