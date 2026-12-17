---
loai: trang-chu
don_vi: "{{TEN_DON_VI}}"
tao_ngay: {{NGAY}}
---
# Bộ não — {{TEN_DON_VI}}

> Bộ não RIÊNG của {{TEN_DON_VI}}: một vault cho cả đơn vị, mọi lãnh đạo được cấp quyền của đơn vị này
> cùng dùng. Chỉ chứa thông tin của {{TEN_DON_VI}}. Đọc [[QUY_TAC_CO_LAP]] trước khi thêm ghi chú.
> Văn bản/chủ trương/chính sách của Nhà nước nằm ở vault CHUNG (chỉ đọc) — ghi chú ở đây chỉ TRÍCH DẪN
> bằng thuộc tính `can_cu`, không chép lại.

## Bản đồ (MOC — bắt đầu truy vấn từ đây)

- **Đơn vị:** [[ho-so-don-vi]] · [[co-cau-to-chuc]] · [[chinh-sach-rieng]]
- **Lãnh đạo:** [[danh-sach-lanh-dao]]
- **Công việc:** 03_CONG_VIEC — giao việc / chỉ đạo, hạn, tiến độ
- **Lịch:** 04_LICH_CONG_TAC — lịch họp, lịch công tác
- **Văn bản:** 05_VAN_BAN — văn bản đến/đi của đơn vị, tóm tắt, căn cứ pháp lý
- **Báo cáo:** 06_BAO_CAO — báo cáo, số liệu
- **Nhật ký:** 07_NHAT_KY — theo ngày
- **Mẫu:** 08_MAU_BIEU · **Đính kèm:** 09_DINH_KEM · **Lưu trữ:** 99_LUU_TRU

## Quy ước thuộc tính (frontmatter) — để truy vấn nhanh

```yaml
loai: cong-viec | lich | van-ban | bao-cao | nhat-ky | ho-so | chinh-sach
do_mat: thuong | noi-bo | mat        # mặc định noi-bo; `mat` = CHỈ Chủ tịch xem (CEO chốt 17/12/2026)
chi_cho: [ma-ld]                     # (tuỳ chọn) chỉ lãnh đạo này xem được; bỏ trống = cả đơn vị
chu_de: [dat-dai, ngan-sach, ...]    # từ khoá chủ đề, dùng chung bảng chủ đề của hệ thống
lien_quan: ["[[ghi-chu-khac-cua-don-vi]]"]
can_cu: ["CHUNG:<so-hieu>#dieu-x"]   # trích dẫn văn bản của vault CHUNG — CHỈ là chữ, KHÔNG phải link
tao_ngay: YYYY-MM-DD
```
