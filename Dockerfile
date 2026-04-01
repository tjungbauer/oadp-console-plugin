# Build plugin assets, then serve with nginx (TLS terminated in-cluster via Helm chart + serving cert).
#
# Pin BOTH stages or the final stage may still be arm64 under Podman on Apple Silicon (same
# "exec ... nginx: Exec format error" on typical amd64 workers). Override platform at build:
#   podman build --platform linux/amd64 -t "$PLUGIN_IMAGE" .
# If workers are ARM, replace linux/amd64 with linux/arm64 on BOTH lines below (or maintain the
# two FROM platform values in lockstep with: oc get nodes -o jsonpath='{.items[0].status.nodeInfo.architecture}{"\n"}').
#
# Build stage uses UBI 9 Node (not UBI 10): the UBI 10 nodejs image can fail `npm ci` against
# registry.npmjs.org with TLS errors (npm then prints the misleading "Exit handler never called!").
# Runtime stays on UBI 10 nginx. If you are behind an HTTPS-inspecting proxy, set NODE_EXTRA_CA_CERTS
# (or add your CA to the trust store) in this stage.
FROM --platform=linux/amd64 registry.access.redhat.com/ubi9/nodejs-22:latest AS build
USER root
WORKDIR /usr/src/app
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
# Only sources needed for webpack (keeps this layer cached when README, charts, or images change).
COPY tsconfig.json webpack.config.ts console-extensions.json ./
COPY src ./src
COPY locales ./locales
RUN npm run build

FROM --platform=linux/amd64 registry.access.redhat.com/ubi10/nginx-126:latest
LABEL org.opencontainers.image.title="OADP Console Plugin" \
      org.opencontainers.image.description="OpenShift dynamic console plugin for Velero / OADP backup and restore"
COPY --from=build /usr/src/app/dist /usr/share/nginx/html
USER 1001
EXPOSE 9443
ENTRYPOINT ["/usr/sbin/nginx", "-g", "daemon off;"]
