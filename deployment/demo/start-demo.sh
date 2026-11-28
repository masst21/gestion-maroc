#!/bin/bash
set -euo pipefail
umask 077
cd /opt/demo
NODE=/opt/demo/runtime/node
PG=/usr/lib/postgresql/16/bin
DATA=$(mktemp -d /tmp/monmagasin-demo.XXXXXX)
chmod 711 "$DATA"
mkdir "$DATA/db" "$DATA/socket" "$DATA/private" "$DATA/video"
chown postgres:postgres "$DATA/db" "$DATA/socket"
chown demo:demo "$DATA/private" "$DATA/video"
chmod 700 "$DATA/db" "$DATA/private" "$DATA/video"
runuser -u postgres -- "$PG/initdb" -D "$DATA/db" --auth-local=peer --auth-host=scram-sha-256 >/dev/null
runuser -u postgres -- "$PG/pg_ctl" -D "$DATA/db" -l "$DATA/db/log" -o "-h 127.0.0.1 -p 5432 -k $DATA/socket" -w start >/dev/null
cleanup(){ kill "${VIDEO_PID:-0}" "${WEB_PID:-0}" 2>/dev/null || true; runuser -u postgres -- "$PG/pg_ctl" -D "$DATA/db" -m fast stop >/dev/null 2>&1 || true; }
trap 'runuser -u postgres -- "$PG/pg_ctl" -D "$DATA/db" -m fast stop >/dev/null 2>&1 || true' EXIT
DBPASS=$("$NODE" -e 'process.stdout.write(require("crypto").randomBytes(24).toString("hex"))')
ADMINPASS=$("$NODE" -e 'process.stdout.write("Demo!A9"+require("crypto").randomBytes(12).toString("hex"))')
runuser -u postgres -- psql -X -q -v ON_ERROR_STOP=1 -h "$DATA/socket" -d postgres -v pwd="$DBPASS" <<'SQL'
CREATE ROLE demo_local LOGIN PASSWORD :'pwd';
CREATE DATABASE monmagasin_demo OWNER demo_local;
SQL
DBURL="postgresql://demo_local:$DBPASS@127.0.0.1:5432/monmagasin_demo"
printf '%s\n' "DATABASE_URL=$DBURL" "PORT=3310" "HOSTNAME=127.0.0.1" > "$DATA/private/server.env"
chown demo:demo "$DATA/private/server.env"
ADMINPASS="$ADMINPASS" "$NODE" -e 'process.stdout.write(JSON.stringify({confirm:"127.0.0.1:5432/monmagasin_demo",store:"Mon Magasin - DEMO ISOLEE",fullName:"Administrateur test",email:"demo@example.invalid",password:process.env.ADMINPASS}))' | runuser -u demo -- "$NODE" setup-server.cjs "$DATA/private/server.env" new --input-stdin
STORE_ID=$(PGPASSWORD="$DBPASS" psql -XqAt -h 127.0.0.1 -U demo_local -d monmagasin_demo -c 'SELECT id FROM "Store"')
mkdir "$DATA/video/demo-camera"
chown demo:demo "$DATA/video/demo-camera"
VIDEO_ROOT="$DATA/video" STORE_ID="$STORE_ID" "$NODE" -e 'process.stdout.write(JSON.stringify({root:process.env.VIDEO_ROOT,cameras:[{id:"demo-camera",name:"Camera de demonstration - image synthetique",storeId:process.env.STORE_ID,roles:["admin"]}]}))' > "$DATA/private/cameras.json"
chown demo:demo "$DATA/private/cameras.json"
mkdir -p /run/monmagasin-demo
printf '%s\n' 'Identifiant : demo@example.invalid' "Mot de passe : $ADMINPASS" > /run/monmagasin-demo/login.txt
chmod 600 /run/monmagasin-demo/login.txt
runuser -u demo -- ffmpeg -hide_banner -loglevel error -re -f lavfi -i testsrc2=size=640x360:rate=15 -c:v libx264 -pix_fmt yuv420p -preset ultrafast -g 30 -sc_threshold 0 -f hls -hls_time 2 -hls_list_size 5 -hls_delete_threshold 2 -hls_flags delete_segments+temp_file+independent_segments+omit_endlist -hls_segment_filename "$DATA/video/demo-camera/seg-%09d.ts" "$DATA/video/demo-camera/index.m3u8" &
VIDEO_PID=$!
cd app
runuser -u demo -- env DATABASE_URL="$DBURL" PORT=3310 HOSTNAME=0.0.0.0 NODE_ENV=production DASHBOARD_MET_TERMS_ACCEPTED=false MON_MAGASIN_VIDEO_ENABLED=true MON_MAGASIN_VIDEO_CONFIG="$DATA/private/cameras.json" "$NODE" server.js &
WEB_PID=$!
trap 'kill "$VIDEO_PID" "$WEB_PID" 2>/dev/null || true; exit 0' TERM INT
wait -n "$VIDEO_PID" "$WEB_PID"
