#!/bin/sh
set -eu
cd "$(dirname "$0")"
(cd frontend && npm ci && node prepare.cjs && npm run build)
(cd backend && mvn clean package)
