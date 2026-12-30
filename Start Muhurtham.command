#!/bin/bash
set -eu
cd "$(dirname "$0")"
url=http://127.0.0.1:8097/
if curl -fsS "${url}api/config" 2>/dev/null | grep -q '"pakshi"'; then
  open "$url"
  exit 0
fi
if ! java -version >/dev/null 2>&1; then
  echo "Install JDK 21 or later, then try again."
  exit 1
fi
cd backend
( for i in {1..45}; do
    if curl -fsS "${url}api/config" >/dev/null 2>&1; then open "$url"; exit; fi
    sleep 1
  done ) &
echo "Muhurtham runs at $url — press Control-C to stop."
exec java -jar target/planner-1.0.0.jar
