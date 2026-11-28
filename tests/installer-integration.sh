#!/bin/bash
set -euo pipefail
umask 077
export PGHOST=127.0.0.1 PGPORT=5432 PGUSER=installer_test PGPASSWORD=test_only_password PGDATABASE=install_test
config=$(mktemp)
restored=$(mktemp)
dump=$(mktemp)
server_pid=''
VIDEO_ROOT=$(mktemp -d)
VIDEO_CONFIG=$(mktemp)
export VIDEO_ROOT VIDEO_CONFIG
trap 'if [ -n "$server_pid" ]; then kill "$server_pid" 2>/dev/null || true; fi; rm -f "$config" "$restored" "$dump" "$VIDEO_CONFIG"; rm -rf "$VIDEO_ROOT"' EXIT
printf '%s\n' 'DATABASE_URL=postgresql://installer_test:test_only_password@127.0.0.1:5432/install_test' 'PORT=3100' 'HOSTNAME=127.0.0.1' > "$config"
printf '%s' '{"confirm":"127.0.0.1:5432/install_test","store":"Magasin fictif","fullName":"Test admin","email":"installer@example.invalid","password":"Synthetic-test-password-123!"}' | candidate/runtime/node candidate/setup-server.cjs "$config" new --input-stdin
[ "$(psql -XqAt -c 'SELECT count(*) FROM "User"')" = 1 ]
[ "$(psql -XqAt -c 'SELECT count(*) FROM "Store"')" = 1 ]
[ "$(psql -XqAt -c 'SELECT count(*) FROM "Client"')" = 0 ]
if printf '%s' '{"confirm":"127.0.0.1:5432/install_test","store":"No overwrite","fullName":"Test admin","email":"other@example.invalid","password":"Synthetic-test-password-123!"}' | candidate/runtime/node candidate/setup-server.cjs "$config" new --input-stdin; then echo 'Duplicate initialization accepted'; exit 1; fi
if printf '%s' '{"confirm":"wrong"}' | candidate/runtime/node candidate/setup-server.cjs "$config" existing --input-stdin; then echo 'Wrong identity accepted'; exit 1; fi
printf '%s' '{"confirm":"127.0.0.1:5432/install_test"}' | candidate/runtime/node candidate/setup-server.cjs "$config" existing --input-stdin
pg_dump --format=custom --file="$dump"
test -s "$dump"
createdb install_restore
pg_restore --exit-on-error --dbname=install_restore "$dump"
[ "$(PGDATABASE=install_restore psql -XqAt -c 'SELECT count(*) FROM "User"')" = 1 ]
[ "$(PGDATABASE=install_restore psql -XqAt -c 'SELECT count(*) FROM "Store"')" = 1 ]
printf '%s\n' 'DATABASE_URL=postgresql://installer_test:test_only_password@127.0.0.1:5432/install_restore' 'PORT=3100' 'HOSTNAME=127.0.0.1' > "$restored"
STORE_ID=$(PGDATABASE=install_restore psql -XqAt -c 'SELECT id FROM "Store"')
export STORE_ID
mkdir -p "$VIDEO_ROOT/test-camera"
ffmpeg -hide_banner -loglevel error -f lavfi -i testsrc2=size=320x180:rate=15 -t 6 -c:v libx264 -pix_fmt yuv420p -g 30 -sc_threshold 0 -f hls -hls_time 2 -hls_flags independent_segments+omit_endlist -hls_segment_filename "$VIDEO_ROOT/test-camera/seg-%09d.ts" "$VIDEO_ROOT/test-camera/index.m3u8"
candidate/runtime/node -e 'require("node:fs").writeFileSync(process.env.VIDEO_CONFIG, JSON.stringify({root:process.env.VIDEO_ROOT,cameras:[{id:"test-camera",name:"Synthetic camera",storeId:process.env.STORE_ID,roles:["admin"]}]}))'
printf '%s\n' 'MON_MAGASIN_VIDEO_ENABLED=true' "MON_MAGASIN_VIDEO_CONFIG=$VIDEO_CONFIG" >> "$restored"
candidate/runtime/node candidate/start-server.cjs "$restored" > /tmp/installer-server.log 2>&1 &
server_pid=$!
for i in $(seq 1 60); do if curl -fsS http://127.0.0.1:3100/login >/dev/null; then break; fi; sleep 1; done
candidate/runtime/node tests/installer-sessions.mjs
