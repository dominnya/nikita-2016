FROM ghcr.io/lavalink-devs/lavalink:4.2.2

# Plugins are baked in instead of downloaded at startup: restarts never depend on the maven repo,
# and Lavalink loads every jar in ./plugins without listing them in application.yml.
ARG MAVEN=https://maven.lavalink.dev/releases
ARG YOUTUBE_PLUGIN_VERSION=1.18.2
ARG LAVASRC_VERSION=4.8.3
ARG LAVALYRICS_VERSION=1.1.0

ADD --chown=lavalink:lavalink \
  ${MAVEN}/dev/lavalink/youtube/youtube-plugin/${YOUTUBE_PLUGIN_VERSION}/youtube-plugin-${YOUTUBE_PLUGIN_VERSION}.jar \
  ${MAVEN}/com/github/topi314/lavasrc/lavasrc-plugin/${LAVASRC_VERSION}/lavasrc-plugin-${LAVASRC_VERSION}.jar \
  ${MAVEN}/com/github/topi314/lavalyrics/lavalyrics-plugin/${LAVALYRICS_VERSION}/lavalyrics-plugin-${LAVALYRICS_VERSION}.jar \
  /opt/Lavalink/plugins/

COPY lavalink/application.yml /opt/Lavalink/application.yml
