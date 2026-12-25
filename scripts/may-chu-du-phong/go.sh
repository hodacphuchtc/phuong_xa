#!/bin/bash
# Gỡ máy chủ dự phòng. Chạy: sudo bash scripts/may-chu-du-phong/go.sh
set -euo pipefail
NHAN=vn.satarobo.lanh-dao-du-phong
launchctl bootout system/$NHAN 2>/dev/null || true
rm -f /Library/LaunchDaemons/$NHAN.plist
echo "Đã gỡ."
