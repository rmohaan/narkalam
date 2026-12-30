#!/bin/bash
set -eu
cd "$(dirname "$0")/backend"
device=$(networksetup -listallhardwareports | awk '/Hardware Port: Wi-Fi/{getline; print $2; exit}')
ip=$(ipconfig getifaddr "${device:-en0}") || { echo 'Connect this Mac to private Wi-Fi first.'; exit 1; }
url="http://$ip:8097/"
echo "On your phone or iPad, open $url"
if curl --noproxy '*' -fsS --max-time 2 "${url}api/config" 2>/dev/null | grep -q '"pakshi"'; then
  echo 'Wi-Fi sharing is already active.'
  exit 0
fi
if curl --noproxy '*' -fsS --max-time 2 http://127.0.0.1:8097/api/config > /dev/null 2>&1; then
  echo 'Stop the local-only launcher with Control-C, then open this launcher again.'
  exit 1
fi
echo 'Use trusted Wi-Fi only. Press Control-C to stop this server.'
exec java -jar target/planner-1.0.0.jar --muhurtham.wifi="$ip"
