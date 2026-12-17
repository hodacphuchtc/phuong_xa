---
loai: trang-chu
---
# Kho văn bản chung (CHUNG)

> Văn bản, chủ trương, chính sách của Nhà nước dùng chung cho mọi phường/xã. **Chỉ đọc** với lãnh đạo;
> chỉ quản trị viên nạp/sửa (có duyệt, có nhật ký). KHÔNG chứa dữ liệu riêng của bất kỳ phường/xã nào.

## Bản đồ

- 01_LUAT_NGHI_DINH — luật, nghị định, thông tư
- 02_NGHI_QUYET_CHU_TRUONG — nghị quyết, chủ trương, chỉ đạo của cấp trên
- 03_CHINH_SACH — chính sách, đề án, chương trình
- 04_HUONG_DAN_NGHIEP_VU — hướng dẫn, quy trình, biểu mẫu chuẩn
- 99_LUU_TRU — văn bản hết hiệu lực (giữ để tra lịch sử)

## Quy ước

Mỗi văn bản một ghi chú, tên file = số hiệu (vd `so-xx-2024-nd-cp.md`):

```yaml
loai: van-ban-chung
so_hieu:
co_quan:
ngay_ban_hanh:
hieu_luc: con-hieu-luc | het-hieu-luc | sua-doi
thay_the: []        # số hiệu bị thay thế
chu_de: []
nguon: (liên kết công khai/ghi chú nguồn)
```

Điều khoản quan trọng đặt thành tiêu đề con (`## Điều 5`) để vault đơn vị trích dẫn `CHUNG:<số-hiệu>#dieu-5`.
