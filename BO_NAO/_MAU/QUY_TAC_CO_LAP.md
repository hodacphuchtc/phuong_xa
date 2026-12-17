---
loai: quy-tac
---
# Quy tắc cô lập (BẤT BIẾN)

1. Bộ não này thuộc về **MỘT đơn vị** ({{TEN_DON_VI}}). Chỉ lãnh đạo được cấp quyền của đơn vị này
   (kênh bot/giao diện đã xác thực) mới đọc được; hệ thống chỉ mở đúng thư mục này cho họ.
2. **CẤM** link ra ngoài thư mục này: không link lên thư mục cha, không đường dẫn tuyệt đối,
   không symlink/alias tới bộ não khác.
3. **CẤM** chép nguyên văn nội dung từ bộ não của đơn vị khác. Văn bản chung của Nhà nước nằm ở vault
   CHUNG: trích dẫn bằng `can_cu: ["CHUNG:<số-hiệu>"]` (chữ thường, không phải link), không chép sang đây.
4. Không ghi tên, mã, số liệu của đơn vị khác vào bất kỳ ghi chú nào.
5. Ghi chú `do_mat: mat` hoặc có `chi_cho` chỉ trả lời đúng người được phép; không đưa qua kênh ngoài.
6. Người quản trị chỉ cấu hình đơn vị; muốn đọc nội dung phải qua thao tác riêng có ghi nhật ký.
7. Kiểm tra tự động: `node scripts/kiem-tra-co-lap-nao.mjs` phải xanh trước khi sao lưu/chuyển máy.
