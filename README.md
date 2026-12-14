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

## Publishing

The repository is not the package: its package.json is `private`, so `npm publish` here refuses. Each version
is built into a folder of its own, and that folder is published (here to GitHub Packages; npmjs: below):

```sh
NODE_OPTIONS=--max-old-space-size=6144 npm run build -- 1.154.0 dist/1.154.0
npm publish ./dist/1.154.0 --tag latest --registry https://npm.pkg.github.com        # the newest version
npm publish ./dist/1.148.11 --tag maintenance --registry https://npm.pkg.github.com  # any other version
```

CI does this on main ([release.yml](.github/workflows/release.yml)) for every version of versions.json that is
not published yet: to GitHub Packages, and to npmjs once the repository variable `NPMJS_PUBLISH` is `true`.

**The first publish to npmjs is by hand,** once: npm's trusted publishing can only be set up for a package that
exists. As a member of the `abnamo` organization on npmjs:

```sh
npm login --registry https://registry.npmjs.org
NODE_OPTIONS=--max-old-space-size=6144 npm run build -- 1.154.0 dist/1.154.0
npm publish ./dist/1.154.0 --tag latest --registry https://registry.npmjs.org
```

Then on https://www.npmjs.com/package/@abnamo/openui5/access → Trusted publishing: GitHub Actions, repository
`abnamo/openui5-dist`, workflow `release.yml`. And let CI publish the other versions to npmjs:

```sh
gh variable set NPMJS_PUBLISH -R abnamo/openui5-dist --body true
gh workflow run release -R abnamo/openui5-dist
```

## License

OpenUI5 is © SAP SE and others, under the Apache License 2.0. Each package carries OpenUI5's LICENSE.txt,
THIRDPARTY.txt (the third-party parts of all its libraries) and LICENSES/ (their license texts). This
repository's own files: Apache License 2.0 ([LICENSE](LICENSE)).
