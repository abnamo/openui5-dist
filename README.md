# openui5-dist

OpenUI5 runtimes as SAP builds them, one container image per version, so pages and tests load UI5
from where they run instead of a CDN.

- **What is in it:** `resources/` from SAP's `openui5-runtime-<version>.zip` (the GitHub release of
  [SAP/openui5](https://github.com/SAP/openui5/releases)): library and component preloads, compiled themes,
  CLDR data, texts. The debug sources (`-dbg` files) and source maps are left out: only
  `sap-ui-debug=true` loads them.
- **Versions:** the latest release and the long-term ones still maintained ([versions.json](versions.json)).
  Each image is tagged with its version and its `major.minor`.
- **Use it** by copying the files into your image and serving them:

  ```dockerfile
  COPY --from=ghcr.io/abnamo/openui5:1.154.0 /resources /srv/ui5/1.154.0/resources
  ```

  ```html
  <script id="sap-ui-bootstrap" src="/ui5/1.154.0/resources/sap-ui-core.js" data-sap-ui-async="true"></script>
  ```

## A new version

Add it to versions.json (replace the patch of its line) and merge: CI fetches, checks and pushes the image.
One version without a change: run the `release` workflow with that version.

## License

OpenUI5 is © SAP SE and others, under the Apache License 2.0: see LICENSE.txt, NOTICE.txt and
THIRDPARTY.txt inside each image. This repository's own files: Apache License 2.0.
