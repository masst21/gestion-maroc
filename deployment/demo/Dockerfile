FROM ubuntu:24.04
ENV DEBIAN_FRONTEND=noninteractive
RUN apt-get update && apt-get install -y --no-install-recommends postgresql-16 postgresql-client-16 ffmpeg ca-certificates libssl3t64 && rm -rf /var/lib/apt/lists/* && useradd --system --create-home --shell /usr/sbin/nologin demo
WORKDIR /opt/demo
COPY candidate/ ./
COPY start-demo.sh /usr/local/bin/start-demo
RUN chmod 755 runtime/node /usr/local/bin/start-demo && mkdir -p app/.next/cache && chown -R demo:demo app/.next/cache
EXPOSE 3310
ENTRYPOINT ["/usr/local/bin/start-demo"]
