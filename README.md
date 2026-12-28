# openui5-dist

OpenUI5 built for serving, one npm package per version: `@abnamo/openui5@<version>` on npmjs. Pages and tests
load UI5 from where they run instead of a CDN.

```json
"dependencies": { "@abnamo/openui5": "1.154.0" }
```

```js
import { resources, version } from "@abnamo/openui5";   // resources: the folder to serve as /resources
```

## What is in a package

[scripts/build.mjs](scripts/build.mjs) builds every OpenUI5 library of the version from npm (the `@openui5/*`
sources) with UI5 Tooling: library and component preloads, compiled themes, `sap-ui-version.json`. Then it trims
what a page does not load: debug sources and source maps, right-to-left and `.less` theme files, themes other
than the Horizon family (`sap_horizon`, `sap_horizon_dark`, `sap_horizon_hcb`, `sap_horizon_hcw`; and `base`),
texts and CLDR data in languages other than English and German, OPA/QUnit (`sap/ui/test`) and the standalone
card bundles.

Published versions: the ones SAP maintains, each at its newest patch ([versions.json](versions.json)). The
`latest` tag is the newest; the others carry `maintenance`.

## Publish it to your own registry

To serve it from your company's registry (Artifactory, Nexus, GitHub Packages, ...), or to build another
version or another trim, build the package yourself and publish it there. You need Node 26, about 6 GB of
free memory and access to npmjs (the build fetches the OpenUI5 sources from there).

**1. Build** one version into a folder. Any OpenUI5 version on npm works
(`npm view @openui5/sap.ui.core versions`):

```sh
git clone https://github.com/abnamo/openui5-dist.git && cd openui5-dist
NODE_OPTIONS=--max-old-space-size=6144 npm run build -- 1.154.0 dist/1.154.0
```

**2. Name it in your scope,** for example `@acme/openui5`. The package's `publishConfig` makes it public on
npmjs; drop it so that your registry's defaults apply:

```sh
(cd dist/1.154.0 && npm pkg set name=@acme/openui5 && npm pkg delete publishConfig)
```

**3. Point the scope at your registry,** in `.npmrc` (the project's or `~/.npmrc`), with a token that may publish:

```ini
@acme:registry=https://npm.acme.example/
//npm.acme.example/:_authToken=${NPM_TOKEN}
```

**4. Publish** the folder. The `./` matters: without it npm takes `dist/1.154.0` for a GitHub repository. The
repository's own package.json is `private`, so `npm publish` without a folder refuses.

```sh
npm publish ./dist/1.154.0 --tag latest         # the newest version you publish
npm publish ./dist/1.148.11 --tag maintenance   # older ones: latest stays on the newest
```

Versions may be published in any order, but without `--tag` npm moves `latest` to whatever was published
last. Most registries publish a version only once: look at the build's output (sizes per library, the
checks) before publishing.

**5. Use it** under your name: `"@acme/openui5": "1.154.0"`, same `import { resources }`.

## How this repository releases

Add the version to versions.json (replace the patch of its line) and merge: CI
([release.yml](.github/workflows/release.yml)) builds every version that is not published yet and publishes it
to npmjs (trusted publishing), and the `latest` line also to the abnamo organization's GitHub Packages. One
version without a change: run the `release` workflow with that version.

## License

OpenUI5 is © SAP SE and others, under the Apache License 2.0. Each package carries OpenUI5's LICENSE.txt,
THIRDPARTY.txt (the third-party parts of all its libraries) and LICENSES/ (their license texts); keep them
when you republish. This repository's own files: Apache License 2.0 ([LICENSE](LICENSE)).
