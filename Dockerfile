# Only files: OpenUI5's resources/ of one version, for other images to copy, e.g.
#   COPY --from=ghcr.io/abnamo/openui5:1.154.0 /resources /srv/ui5/1.154.0/resources
FROM scratch
ARG VERSION
LABEL org.opencontainers.image.source="https://github.com/abnamo/openui5-dist" \
	org.opencontainers.image.description="OpenUI5 ${VERSION} runtime as SAP builds it (preloads, themes), without debug sources" \
	org.opencontainers.image.licenses="Apache-2.0" \
	org.opencontainers.image.version="${VERSION}"
COPY dist/ /
