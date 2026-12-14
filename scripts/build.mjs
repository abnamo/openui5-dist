// Builds OpenUI5 of one version from npm (the @openui5/* packages, sources) with UI5 Tooling into an
// npm package @abnamo/openui5@<version>: every OpenUI5 library (the @openui5/* ones of @sapui5/distribution-metadata), with library
// and component preloads and compiled themes, then trimmed to what a page loads:
//   out: debug sources and source maps (-dbg, *.map), right-to-left and .less theme files, themes other than
//   the Horizon family (sap_horizon, _dark, _hcb, _hcw; and base, which they build on), texts and CLDR data in languages other than English and German,
//   OPA/QUnit (sap/ui/test) and the standalone card bundles (sap-ui-integration*.js).
// Usage: node scripts/build.mjs <version> <folder>   (the package is written to <folder>)
import { execFileSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, renameSync, rmSync, statSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const [version, folder] = process.argv.slice(2);
if (!/^\d+\.\d+\.\d+$/.test(version ?? "") || !folder) throw new Error("usage: node scripts/build.mjs <version> <folder>");
const here = dirname(fileURLToPath(import.meta.url));
const out = resolve(folder);
const work = resolve(out, "..", `.work-${version}`);
const UI5_CLI = "4.0.73";
const sh = (cmd, args, cwd) => execFileSync(cmd, args, { cwd, stdio: "inherit" });

// the project: every library of the version
rmSync(work, { recursive: true, force: true });
mkdirSync(join(work, "webapp"), { recursive: true });
writeFileSync(join(work, "package.json"), JSON.stringify({ name: "build", version: "0.0.0", private: true, devDependencies: {
	"@ui5/cli": UI5_CLI, "@sapui5/distribution-metadata": `~${version.replace(/\.\d+$/, ".0")}` } }, null, 2));
sh("npm", ["install", "--no-audit", "--no-fund", "--loglevel=error"], work);
// the OpenUI5 libraries of the version's line (the metadata is SAPUI5's: the same libraries within a minor version)
const all = JSON.parse(readFileSync(join(work, "node_modules/@sapui5/distribution-metadata/metadata.json"), "utf8")).libraries;
const names = Object.keys(all).filter((name) => all[name].npmPackageName?.startsWith("@openui5/")).sort();
const libraries = Object.fromEntries(names.map((name) => [name, { version }]));
writeFileSync(join(work, "ui5.yaml"), [
	"specVersion: \"4.0\"", "metadata:", "  name: build", "type: application", "framework:", "  name: OpenUI5",
	`  version: "${version}"`, "  libraries:", ...names.map((name) => `    - name: ${name}`), ""].join("\n"));
writeFileSync(join(work, "webapp/manifest.json"), JSON.stringify({ "_version": "1.60.0",
	"sap.app": { id: "build", type: "application" }, "sap.ui5": {} }));
const started = Date.now();
sh("npx", ["ui5", "build", "--all", "--include-task", "generateVersionInfo", "--dest", "dist"], work);
console.log(`built ${names.length} libraries in ${Math.round((Date.now() - started) / 1000)} s`);

// the trim
const resources = join(work, "dist/resources");
// the Horizon family: light, dark and the two high-contrast themes (and base, which they build on)
const HORIZON = ["base", "sap_horizon", "sap_horizon_dark", "sap_horizon_hcb", "sap_horizon_hcw"];
const ENGLISH_GERMAN = /_(en|de)(_[A-Za-z]+)*\.properties$/;
const size = (path) => statSync(path).isDirectory()
	? readdirSync(path).reduce((sum, name) => sum + size(join(path, name)), 0) : statSync(path).size;
function trim(dir) {
	for (const name of readdirSync(dir)) {
		const path = join(dir, name);
		const rel = path.slice(resources.length + 1);
		if (statSync(path).isDirectory()) {
			const theme = /(^|\/)themes\/([^/]+)$/.exec(rel)?.[2];
			if ((theme && !HORIZON.includes(theme)) || rel === "sap/ui/test") rmSync(path, { recursive: true });
			else trim(path);
			continue;
		}
		const text = /^(messagebundle|i18n)_.+\.properties$/.test(name) && !ENGLISH_GERMAN.test(name);
		const cldr = /(^|\/)cldr\/[^/]+\.json$/.test(rel) && !/^(en|de)(_[A-Za-z]+)*\.json$/.test(name);
		if (/-dbg\./.test(name) || name.endsWith(".map") || /-RTL\.css$/.test(name) || name.endsWith(".less") ||
			text || cldr || /^sap-ui-integration.*\.js$/.test(rel)) rmSync(path);
		// the source maps are gone, so are the comments pointing at them (else devtools asks for each: 404)
		else if (name.endsWith(".js")) {
			const js = readFileSync(path, "utf8");
			const without = js.replace(/^\/\/# sourceMappingURL=\S+\.map[ \t]*$/gm, "");
			if (without !== js) writeFileSync(path, without);
		}
	}
}
const full = size(resources);
trim(resources);

// UI5 reads sap-ui-version.json at start: the libraries with their dependencies (manifestHints) and the components
// inside them (components: library, hasOwnPreload). From it UI5 knows that a component without its own preload
// comes with its library's preload, and asks for no Component-preload.js. UI5 Tooling writes it as for SAP's
// distribution (generateVersionInfo), under the build project's name and version: the distribution's here.
const core = JSON.parse(readFileSync(join(resources, "sap/ui/core/manifest.json"), "utf8"));
if (core["sap.app"]?.applicationVersion?.version !== libraries["sap.ui.core"].version) {
	throw new Error(`sap.ui.core was built at ${core["sap.app"]?.applicationVersion?.version}, not ${libraries["sap.ui.core"].version}`);
}
const info = JSON.parse(readFileSync(join(resources, "sap-ui-version.json"), "utf8"));
if (!Object.keys(info.components ?? {}).length) throw new Error("sap-ui-version.json lists no components");
const off = info.libraries.filter((library) => library.version !== libraries[library.name]?.version);
if (off.length) throw new Error(`sap-ui-version.json: ${off.map((l) => `${l.name} ${l.version}`).join(", ")} not as in the metadata`);
writeFileSync(join(resources, "sap-ui-version.json"), JSON.stringify({ ...info, name: "OpenUI5 Distribution", version }, null, "\t") + "\n");
console.log(`sap-ui-version.json: ${info.libraries.length} libraries, ${Object.keys(info.components).length} components`);

// what it is
for (const file of ["sap-ui-core.js", "sap/ui/core/library-preload.js", "sap/m/library-preload.js",
	"sap/f/library-preload.js", "sap/m/themes/sap_horizon/library.css"]) {
	if (!existsSync(join(resources, file))) throw new Error(`missing: resources/${file}`);
}

// the package
rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });
renameSync(resources, join(out, "resources"));
writeFileSync(join(out, "package.json"), JSON.stringify({
	name: "@abnamo/openui5", version,
	description: `OpenUI5 ${version} built for serving: preloads, sap_horizon, English and German; no debug sources`,
	keywords: ["openui5", "ui5", "runtime", "resources", "offline"],
	homepage: "https://github.com/abnamo/openui5-dist#readme",
	bugs: { url: "https://github.com/abnamo/openui5-dist/issues" },
	repository: { type: "git", url: "git+https://github.com/abnamo/openui5-dist.git" },
	license: "Apache-2.0",
	author: "abnamo (https://github.com/abnamo)",
	contributors: ["SAP SE (https://www.sap.com): OpenUI5"],
	type: "module",
	exports: { ".": "./index.js", "./package.json": "./package.json" },
	files: ["index.js", "resources", "LICENSE.txt", "THIRDPARTY.txt", "LICENSES"],
	engines: { node: ">=26" },
	publishConfig: { access: "public" }
}, null, 2) + "\n");
writeFileSync(join(out, "index.js"), [
	"// The folder to serve as UI5's resources/ (sap-ui-core.js, sap/m/library-preload.js ...).",
	"import { fileURLToPath } from \"node:url\";",
	"export const resources = fileURLToPath(new URL(\"./resources/\", import.meta.url));",
	`export const version = ${JSON.stringify(version)};`, ""].join("\n"));
writeFileSync(join(out, "README.md"), readFileSync(join(here, "../README.md")));
// OpenUI5's license files, from sap.ui.core as UI5 Tooling downloaded it: every OpenUI5 library ships the same
// LICENSE.txt, THIRDPARTY.txt (the third-party parts of all libraries) and LICENSES/ (the texts THIRDPARTY.txt names)
const coreSource = join(process.env.UI5_DATA_DIR ?? join(homedir(), ".ui5"), "framework/packages/@openui5/sap.ui.core", version);
for (const file of ["LICENSE.txt", "THIRDPARTY.txt", "LICENSES"]) {
	if (!existsSync(join(coreSource, file))) throw new Error(`missing: @openui5/sap.ui.core ${file}`);
	cpSync(join(coreSource, file), join(out, file), { recursive: true });
}
rmSync(work, { recursive: true, force: true });
// what is left, by library (the largest first)
const bySize = names.map((name) => [name, join(out, "resources", ...name.split("."))]).filter(([, dir]) => existsSync(dir))
	.map(([name, dir]) => [name, size(dir)]).sort((a, b) => b[1] - a[1]);
for (const [name, bytes] of bySize.slice(0, 25)) console.log(`${(bytes / 1e6).toFixed(1).padStart(7)} MB  ${name}`);
const left = size(join(out, "resources"));
console.log(`@abnamo/openui5@${version}: ${Math.round(full / 1e6)} MB built, ${Math.round(left / 1e6)} MB after the trim`);
