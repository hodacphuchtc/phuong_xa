#!/bin/zsh
# chay-quet-ngay.sh — chạy /quet_tin bằng Claude ở chế độ nền (LaunchAgent gọi lúc 4:00 mỗi ngày (đổi từ 5:30 ngày 19/12/2026)) rồi ghi nhật ký.
# An toàn: chế độ dontAsk (mọi thứ ngoài danh sách cho phép bị TỪ CHỐI), chỉ tải web + chạy script nạp tin + ghi vào data/tin-ngay.
# Mã thoát khác 0 = thất bại (xem data/tin-ngay/nhat-ky.log). Không đọc .env*, không đụng vault/INPUT/OUTPUT.
export PATH="$HOME/.local/bin:/opt/homebrew/bin:/usr/local/bin:/usr/bin:/bin"
cd "$(dirname "$0")/../.." || exit 1
mkdir -p data/tin-ngay
LOG=data/tin-ngay/nhat-ky.log
{
  echo "=== $(date '+%d/%m/%Y %H:%M:%S') — bắt đầu quét tin ==="
  # Tối đa 25 phút; quá hạn thì dừng (không treo máy)
  perl -e 'alarm 1500; exec @ARGV' claude -p "/quet_tin" \
    --permission-mode dontAsk \
    --allowedTools "WebSearch" "WebFetch" "Read" "Glob" "Grep" "Edit(data/tin-ngay/*)" "Bash(date)" "Bash(date *)" "Bash(mkdir -p data/tin-ngay)" "Bash(node scripts/chinh-sach/nap-tin-that.mjs *)" \
    --disallowedTools "Read(.env*)" "Read(**/.env*)" \
    --max-budget-usd 3 --no-session-persistence --output-format text
  RC=$?
  echo "--- claude thoát mã $RC ---"
  # Quét thông tin tiêu cực / phản ánh của người dân (mục riêng của Chủ tịch) — bước riêng, lỗi không làm hỏng quét tin chung
  perl -e 'alarm 1500; exec @ARGV' claude -p "/quet_tin_tieu_cuc" \
    --permission-mode dontAsk \
    --allowedTools "WebSearch" "WebFetch" "Read" "Glob" "Grep" "Edit(data/tin-ngay/*)" "Bash(date)" "Bash(date *)" "Bash(mkdir -p data/tin-ngay)" "Bash(node scripts/chinh-sach/nap-tin-tieu-cuc.mjs *)" "Bash(node scripts/chinh-sach/ung-vien-tin.mjs)" "Bash(node scripts/chinh-sach/ung-vien-tin.mjs *)" \
    --disallowedTools "Read(.env*)" "Read(**/.env*)" \
    --max-budget-usd 3 --no-session-persistence --output-format text
  echo "--- quét tiêu cực thoát mã $? ---"
  node scripts/chinh-sach/lay-anh-that.mjs --ghi   # ảnh THẬT của bài gốc (cắt 16:9, ghi nguồn)
  node scripts/chinh-sach/don-tin-cu.mjs --ghi     # xóa tin cũ hơn 30 ngày (kể cả ảnh)
  node scripts/chinh-sach/tom-tat-hom-nay.mjs
  echo "=== $(date '+%H:%M:%S') — xong ==="
  exit $RC
} >> "$LOG" 2>&1
