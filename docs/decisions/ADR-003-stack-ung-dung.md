# ADR-003 — Stack ứng dụng (web + bot) — ĐỀ XUẤT, chờ CEO chốt

- **Ngày:** 17/12/2026 · **Trạng thái:** Đề xuất (hướng đã nêu trong phương án được duyệt; chưa chốt từng công nghệ)
- Cho tới khi chốt: `.claude/rules/tech-defaults.md` giữ "(chưa chốt)", Claude KHÔNG tự chọn.

## Đề xuất
| Hạng mục | Đề xuất | Lý do |
| --- | --- | --- |
| Ngôn ngữ/khối | TypeScript, một repo: web + bot dùng chung lõi dịch vụ (`modules/*`) | Khớp cấu trúc module; một nơi kiểm thử |
| CSDL | Quan hệ (PostgreSQL; SQLite cho dev/pilot nhỏ nếu muốn gọn) | Nhiệm vụ/chỉ tiêu/số liệu cần truy vấn, đối chiếu, báo cáo |
| Kho tri thức | Vault Obsidian theo ADR-002 + chỉ mục riêng mỗi đơn vị | Đã chốt |
| Bot | Telegram, thư viện bot chuẩn; lớp `kênh` tách rời để thêm Zalo | Yêu cầu ban đầu; Zalo là kênh phổ biến ở cơ sở |
| AI | API mô hình ngôn ngữ, qua cổng độ mật + ẩn danh hóa; số liệu tính bằng code | Không để AI tính/bịa số liệu |
| Triển khai pilot | Tự lưu trữ (Mac mini) + kênh riêng (Tailscale/Tunnel) | Dữ liệu trong tầm kiểm soát; chưa cần hạ tầng đám mây |
| Giao diện | Theo mockup đã duyệt; token từ `config/thuong-hieu.json` | ADR/rule thương hiệu |

## Cần CEO chốt
(1) PostgreSQL hay SQLite cho pilot; (2) hosting dài hạn (Mac mini / máy chủ của Phường / đám mây trong nước); (3) nhà cung cấp mô hình AI và chính sách dữ liệu; (4) Zalo có vào phạm vi không.
