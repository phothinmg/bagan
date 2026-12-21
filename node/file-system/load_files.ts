import fs from "node:fs";
import path from "node:path";
import tcolor from "@suseejs/color";
import { ignore } from "peisar-utils";
import { siteDefault } from "../config/defaults.js";
import type { ResolvedSite } from "../config/index.js";
import { matter } from "../tree/matter.js";
import {
	assetsExtensions,
	scriptExtensions,
	sourceExtensions,
} from "./extensions.js";

/**
 * Load source files (markdown or liquid)
 * Handled possible bugs here.
 *
 * 1. `site.sourceDir` exists or not (ERROR)
 * 2. `sourceFile` has no `layout` frontmatter (WARN)
 * 3. No index file at source directory (ERROR)
 * 4. More than one index files at source directory (ERROR)
 *
 * @param site Resolved Site Config
 * @returns Resolved source file paths
 *
 * This returns are use in
 * 1. `SourceObject` generating
 * 2. File watcher with dev server
 */
async function loadSourceFiles(site: ResolvedSite): Promise<string[]> {
	const matcher = new ignore.IgnoreMatcher([
		...siteDefault.ignores,
		site.outDir,
		site.cacheDir,
	]);
	const sourceDir = site.sourceDir;
	if (!fs.existsSync(sourceDir)) {
		console.error(
			`[${tcolor.magenta("error")}]: Source directory ${tcolor.cyan(site.sourceDir)} does not exist.`,
		);
		process.exit(1);
	}
	const entries = await fs.promises.readdir(sourceDir, {
		recursive: true,
		withFileTypes: true,
	});
	let foundIndex = false;
	const indexFiles: string[] = [];
	const files = entries
		.filter((e) => e.isFile())
		.filter((f) => sourceExtensions.includes(path.extname(f.name)))
		.map((m) => path.join(m.parentPath, m.name))
		// ignored default ignores and out dir , cache dir
		// TODO : Add ignore files or dirs options in site config
		.filter((i) => !matcher.isIgnored(i))
		.filter((n) => {
			const raw = fs.readFileSync(n, "utf8");
			const { data } = matter(raw);
			if (data && Object.keys(data).includes("layout")) {
				const relPath = path.relative(sourceDir, n);
				const basePath = path.dirname(relPath);
				if (basePath === ".") {
					const fileName = path.basename(n).split(".")[0] as string;
					if (fileName === "index") {
						foundIndex = true;
						indexFiles.push(n);
					}
				}
				return true;
			} else {
				console.warn(
					`[${tcolor.yellow("warning")}]: Source file ${tcolor.cyan(n)} is missing the "${tcolor.cyan("layout")}" frontmatter property and will be skipped.`,
				);
				return false;
			}
		});
	if (!foundIndex) {
		console.error(
			`[${tcolor.magenta("error")}]: No index file (for example, index.md, index.html, or index.liquid) was found in the source directory. An index file is required for the home page.`,
		);
		process.exit(1);
	}
	if (indexFiles.length > 1) {
		console.error(
			`[${tcolor.magenta("error")}]: Multiple index files were found (${tcolor.cyan(indexFiles.join(", "))}). They may conflict when loading the home page.`,
		);
		process.exit(1);
	}
	return files;
}

async function loadAssetsDir(dir: string, type: "Site" | "Theme") {
	if (!fs.existsSync(dir)) {
		console.error(
			`[${tcolor.magenta("error")}]: ${type} assets directory ${tcolor.cyan(dir)} does not exist.`,
		);
		process.exit(1);
	}
	const entries = await fs.promises.readdir(dir, {
		recursive: true,
		withFileTypes: true,
	});
	const files = entries.filter((e) => e.isFile());
	const scriptFiles: string[] = [];
	const assetsFiles: string[] = [];
	const mapFiles: string[] = [];

	for (const file of files) {
		const ext = path.extname(file.name);
		if (scriptExtensions.includes(ext)) {
			scriptFiles.push(path.join(file.parentPath, file.name));
		}
		if (assetsExtensions.includes(ext)) {
			assetsFiles.push(path.join(file.parentPath, file.name));
		}
		if (ext === ".map") {
			mapFiles.push(path.join(file.parentPath, file.name));
		}
	}
	return {
		scriptFiles,
		assetsFiles,
		mapFiles,
	};
}

async function loadAssetsFiles(site: ResolvedSite) {
	const matcher = new ignore.IgnoreMatcher([
		...siteDefault.ignores,
		site.outDir,
		site.cacheDir,
	]);
	let siteScriptFiles: string[] = [];
	let siteAssetsFiles: string[] = [];
	let siteMapFiles: string[] = [];
	let themeAssetsFiles: string[] = [];
	let themeScriptFiles: string[] = [];
	let themeMapFiles: string[] = [];
	if (site.assetsDir && fs.existsSync(site.assetsDir)) {
		const site_files = await loadAssetsDir(site.assetsDir, "Site");
		siteScriptFiles = site_files.scriptFiles.filter(
			(f) => !matcher.isIgnored(f),
		);
		siteAssetsFiles = site_files.assetsFiles.filter(
			(f) => !matcher.isIgnored(f),
		);
		siteMapFiles = site_files.mapFiles.filter((f) => !matcher.isIgnored(f));
	}
	if (site.theme.type === "npm" && fs.existsSync(site.theme.assetsDir)) {
		const theme_files = await loadAssetsDir(site.theme.assetsDir, "Theme");

		themeScriptFiles = theme_files.scriptFiles.filter(
			(f) => !matcher.isIgnored(f),
		);
		themeAssetsFiles = theme_files.assetsFiles.filter(
			(f) => !matcher.isIgnored(f),
		);
		themeMapFiles = theme_files.mapFiles.filter((f) => !matcher.isIgnored(f));
	}

	return {
		siteScriptFiles,
		siteAssetsFiles,
		siteMapFiles,
		themeAssetsFiles,
		themeScriptFiles,
		themeMapFiles,
	};
}

export { loadAssetsFiles, loadSourceFiles };
