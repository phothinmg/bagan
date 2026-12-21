import fs from "node:fs";
import path from "node:path";
import type { ResolvedSite } from "../config/index.js";
import { loadAssetsFiles } from "../file-system/index.js";
import { mimeList } from "../mime/index.js";
import type { AssetsObject, MapObject, ScriptObject } from "./nodes.js";
import { pathToUrlPath } from "./path-url.js";

async function fileToAssetsNode(
	file: string,
	site: ResolvedSite,
	group: "theme" | "site",
	sub: "script" | "assets" | "map",
) {
	const fileExtension = path.extname(file);
	const mimeType =
		mimeList[fileExtension as keyof typeof mimeList].type ??
		"application/octet-stream";
	const inputFilePath = file;
	let realPath: string | undefined;
	if (group === "site") {
		realPath = path.relative(site.assetsDir as string, file);
	} else {
		if (site.theme.type === "npm") {
			realPath = path.relative(site.theme.assetsDir as string, file);
		}
	}
	if (!realPath) {
		return {} as ScriptObject | AssetsObject | MapObject;
	}
	const devSlug =
		site.baseUrl === "/"
			? `/${pathToUrlPath(realPath)}`
			: `/${site.baseUrl}/${pathToUrlPath(realPath)}`;
	const url = `/${pathToUrlPath(realPath)}`;
	const outputFilePath = path.join(site.outDir, realPath);
	const content =
		sub === "assets"
			? await fs.promises.readFile(file)
			: await fs.promises.readFile(file, "utf8");
	if (sub === "script") {
		return {
			type: "script",
			inputFilePath,
			outputFilePath,
			url,
			devSlug,
			content,
			mimeType,
			fileExtension,
		} as ScriptObject;
	} else if (sub === "assets") {
		return {
			type: "assets",
			inputFilePath,
			outputFilePath,
			url,
			devSlug,
			content,
			mimeType,
			fileExtension,
		} as AssetsObject;
	} else {
		return {
			type: "map",
			outputFilePath,
			content,
		} as MapObject;
	}
}

async function generateAssetsTree(site: ResolvedSite) {
	const tree: (AssetsObject | ScriptObject | MapObject)[] = [];
	const loadedFiles = await loadAssetsFiles(site);
	if (loadedFiles.siteAssetsFiles.length > 0) {
		for (const file of loadedFiles.siteAssetsFiles) {
			const node = await fileToAssetsNode(file, site, "site", "assets");
			tree.push(node);
		}
	}
	if (loadedFiles.siteScriptFiles.length > 0) {
		for (const file of loadedFiles.siteScriptFiles) {
			const node = await fileToAssetsNode(file, site, "site", "script");
			tree.push(node);
		}
	}
	if (loadedFiles.siteMapFiles.length > 0) {
		for (const file of loadedFiles.siteMapFiles) {
			const node = await fileToAssetsNode(file, site, "site", "map");
			tree.push(node);
		}
	}
	if (loadedFiles.themeAssetsFiles.length > 0) {
		for (const file of loadedFiles.themeAssetsFiles) {
			const node = await fileToAssetsNode(file, site, "theme", "assets");
			tree.push(node);
		}
	}
	if (loadedFiles.themeScriptFiles.length > 0) {
		for (const file of loadedFiles.themeScriptFiles) {
			const node = await fileToAssetsNode(file, site, "theme", "script");
			tree.push(node);
		}
	}
	if (loadedFiles.themeMapFiles.length > 0) {
		for (const file of loadedFiles.themeMapFiles) {
			const node = await fileToAssetsNode(file, site, "theme", "map");
			tree.push(node);
		}
	}
	return tree;
}

export { generateAssetsTree };
