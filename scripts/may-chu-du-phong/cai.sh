#!/bin/bash
# Cài máy chủ dự phòng (LaunchDaemon). Chạy: sudo bash scripts/may-chu-du-phong/cai.sh
set -euo pipefail
[ "$(id -u)" = 0 ] && [ -n "${SUDO_USER:-}" ] || { echo "Chạy bằng: sudo bash $0"; exit 1; }
GOC="$(cd "$(dirname "$0")/../.." && pwd)"
NHAN=vn.satarobo.lanh-dao-du-phong
DICH=/Library/LaunchDaemons/$NHAN.plist
cat > "$DICH" <<PLIST
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
  <key>Label</key><string>$NHAN</string>
  <key>UserName</key><string>$SUDO_USER</string>
  <key>WorkingDirectory</key><string>$GOC</string>
  <key>ProgramArguments</key><array>
    <string>/opt/homebrew/bin/node</string>
    <string>$GOC/scripts/may-chu-du-phong/chay.mjs</string>
  </array>
  <key>RunAtLoad</key><true/>
  <key>KeepAlive</key><true/>
  <key>StandardOutPath</key><string>$GOC/data/du-phong.log</string>
  <key>StandardErrorPath</key><string>$GOC/data/du-phong.log</string>
</dict></plist>
PLIST
chown root:wheel "$DICH"; chmod 644 "$DICH"
plutil -lint "$DICH"
launchctl bootout system/$NHAN 2>/dev/null || true
launchctl bootstrap system "$DICH"
sleep 2
launchctl print system/$NHAN | grep -m1 'state ='
echo "Đã cài. Thử: khởi động lại máy, KHÔNG đăng nhập, mở https://chutich.agentceo.vn bằng điện thoại."
