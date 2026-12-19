// Tạo VĂN BẢN MẪU giao nhiệm vụ (PDF, số liệu giả) để thử "Giao việc theo file": node scripts/cong-viec/tao-van-ban-mau.mjs
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { pdfTuHtml } from "../../modules/cong-viec/xuat/pdf.mjs";
const ra = join(process.cwd(), "UI", "mau-xuat"); mkdirSync(ra, { recursive: true });
const html = `<!DOCTYPE html><html lang="vi"><head><meta charset="utf-8"><title>Thông báo kết luận giao nhiệm vụ (văn bản mẫu)</title>
<style>@page{size:A4;margin:20mm 18mm 20mm 25mm}body{font-family:"Times New Roman",Times,serif;font-size:14pt;line-height:1.45;color:#000}
.dau{display:flex;justify-content:space-between;gap:16px}.dau>div{text-align:center;font-size:13pt}.dau .tren b{display:block}.dau .phai b{display:block;text-transform:uppercase}
.gach{border-top:1px solid #000;width:40%;margin:2px auto 6px}.so{display:flex;justify-content:space-between;margin:14px 0 6px;font-style:italic}.so span:first-child{font-style:normal}
h1{text-align:center;font-size:14pt;margin:14px 0 2px;text-transform:uppercase}.trichyeu{text-align:center;font-weight:bold;margin:0 0 12px}
p{margin:6px 0;text-align:justify}.muc{margin:10px 0 2px;font-weight:bold}.vb-mau{border:1px dashed #888;padding:5px 10px;font-size:11pt;font-style:italic;color:#444;margin-top:18px}
.noi-nhan{display:flex;justify-content:space-between;margin-top:20px;font-size:12pt}.noi-nhan .ky{text-align:center;font-weight:bold;font-size:13pt}.noi-nhan .ky i{display:block;font-weight:normal;margin-top:60px}</style></head><body>
<div class="dau"><div class="tren"><b>ỦY BAN NHÂN DÂN PHƯỜNG HƯƠNG TRÀ</b><b>VĂN PHÒNG HĐND-UBND</b><div class="gach"></div></div>
<div class="phai"><b>Cộng hòa xã hội chủ nghĩa Việt Nam</b><b style="text-transform:none">Độc lập – Tự do – Hạnh phúc</b><div class="gach"></div></div></div>
<div class="so"><span>Số: 125/TB-UBND</span><span>Hương Trà, ngày 17 tháng 12 năm 2026</span></div>
<h1>Thông báo</h1><p class="trichyeu">Kết luận của Chủ tịch UBND phường tại cuộc họp giao ban cuối năm<br>và giao nhiệm vụ trọng tâm tháng 12/2026 – quý I/2027</p>
<p>Ngày 16 tháng 12 năm 2026, Chủ tịch UBND phường chủ trì cuộc họp giao ban đánh giá kết quả thực hiện nhiệm vụ năm 2026 và triển khai nhiệm vụ dịp cuối năm, Tết Nguyên đán Bính Ngọ. Sau khi nghe báo cáo của các phòng, ban và ý kiến thảo luận, Chủ tịch UBND phường kết luận như sau:</p>
<p class="muc">I. CÁC NHIỆM VỤ GIAO CỤ THỂ</p>
<p>1. Giao Phòng Kinh tế, Hạ tầng và Đô thị chủ trì, phối hợp Công an phường và Văn phòng HĐND-UBND kiểm tra an toàn phòng cháy chữa cháy các cơ sở kinh doanh dịch vụ, khu chợ trên địa bàn phường; hoàn thành trước ngày 25/12/2026.</p>
<p>2. Giao Công an phường chủ trì, phối hợp Ban Chỉ huy Quân sự phường tăng cường tuần tra, bảo đảm an ninh trật tự các tuyến phố trung tâm và khu dân cư trong dịp Tết Nguyên đán; thực hiện trong 10 ngày kể từ ngày ký thông báo này.</p>
<p>3. Giao Phòng Văn hóa – Xã hội chủ trì rà soát, lập danh sách hộ nghèo, cận nghèo để tặng quà Tết, báo cáo kết quả chậm nhất ngày 28/12/2026.</p>
<p>4. Giao Văn phòng HĐND-UBND chủ trì tổng hợp báo cáo kết quả công tác năm 2026 gửi UBND thành phố; các phòng, ban phối hợp cung cấp số liệu; hoàn thành trước ngày 30/12/2026.</p>
<p>5. Giao Trung tâm Phục vụ hành chính công thường xuyên niêm yết công khai thủ tục hành chính và tiếp nhận phản ánh của người dân tại bộ phận một cửa.</p>
<p class="muc">II. NHIỆM VỤ ĐỀ NGHỊ BỔ SUNG</p>
<p>6. Đề nghị Ban Chỉ huy Quân sự phường chuẩn bị phương án diễn tập phòng chống thiên tai, dự kiến tổ chức từ ngày 05/01/2027 đến ngày 08/01/2027; gửi kế hoạch cho Văn phòng trước ngày 31/12/2026.</p>
<p>7. Phòng Kinh tế, Hạ tầng và Đô thị phối hợp Văn phòng HĐND-UBND xây dựng kế hoạch vệ sinh môi trường dịp Tết, trình Chủ tịch phê duyệt trước ngày 22/12/2026.</p>
<p>Văn phòng HĐND-UBND thông báo để các phòng, ban biết, thực hiện và báo cáo kết quả về Chủ tịch UBND phường đúng thời hạn.</p>
<div class="noi-nhan"><div><b><i>Nơi nhận:</i></b><br>- Chủ tịch, các Phó Chủ tịch;<br>- Các phòng, ban, Công an phường, Ban CHQS phường;<br>- Trung tâm Phục vụ hành chính công;<br>- Lưu: VT.</div><div class="ky">KT. CHỦ TỊCH<br>CHÁNH VĂN PHÒNG<i>(Đã ký)</i></div></div>
<div class="vb-mau">Văn bản MẪU dùng để thử hệ thống “Giao việc theo file” — tên đơn vị, số liệu và nội dung đều là giả, không có giá trị pháp lý.</div></body></html>`;
writeFileSync(join(ra, "mau-van-ban-giao-nhiem-vu.html"), html);
writeFileSync(join(ra, "mau-van-ban-giao-nhiem-vu.pdf"), await pdfTuHtml(html));
console.log("Đã tạo", join(ra, "mau-van-ban-giao-nhiem-vu.pdf"));
