# openui5-dist

OpenUI5 built for serving, one npm package per version: `@abnamo/openui5@<version>` (npmjs, public; also on
GitHub Packages), so pages and tests load UI5 from where they run instead of a CDN.

- **How it is built:** [scripts/build.mjs](scripts/build.mjs) builds every OpenUI5 library of the version from
  npm (the `@openui5/*` sources) with UI5 Tooling: library and component preloads, compiled themes. Then it
  trims what a page does not load: debug sources and source maps, right-to-left and `.less` theme files, themes
  other than `sap_horizon` (and `base`), texts and CLDR data in languages other than English and German,
  OPA/QUnit (`sap/ui/test`), the standalone card bundles.
- **Versions:** the ones SAP maintains, each at its newest OpenUI5 patch on npm ([versions.json](versions.json)).
  The SAPUI5 counterpart is internal.
- **Use it:**

  ```json
  "dependencies": { "@abnamo/openui5": "1.154.0" }
  ```

  ```js
  import { resources } from "@abnamo/openui5";   // the folder to serve as /resources
  ```

## A new version

Add it to versions.json (replace the patch of its line) and merge: CI builds, checks and publishes it.
One version without a change: run the `release` workflow with that version.

## License

OpenUI5 is © SAP SE and others, under the Apache License 2.0: see LICENSE.txt, NOTICE.txt and
THIRDPARTY.txt in each package. This repository's own files: Apache License 2.0.
