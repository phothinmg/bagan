import fs from "node:fs";
import path from "node:path";
import type { peisar } from "peisar";
import type { PeisarLiquid, PeisarLiquidPlugin } from "peisar-liquid";
import { type SiteDefault, siteDefault } from "../config/defaults.js";
import type { ResolvedSite } from "../config/index.js";
import {
	assetsExtensions,
	scriptExtensions,
} from "../file-system/extensions.js";
import { type MimeType, mimeList } from "../mime/index.js";
import type {
	AssetsObject,
	MapObject,
	ScriptObject,
	Tree,
} from "../tree/index.js";
import { pathToUrlPath } from "../tree/path-url.js";
import { liquidPlugins } from "./built-in/liquid.js";

type HooksPluginProps = {
	site: ResolvedSite;
	siteDefault: SiteDefault;
	mime: MimeType;
};

type MarkdownPlugin =
	| {
			async: true;
			fun: (site: ResolvedSite) => Promise<peisar.PeisarPlugin>;
	  }
	| {
			async: false;
			fun: (site: ResolvedSite) => peisar.PeisarPlugin;
	  };

type LiquidPlugin =
	| {
			async: true;
			fun: (site: ResolvedSite) => Promise<PeisarLiquidPlugin>;
	  }
	| {
			async: false;
			fun: (site: ResolvedSite) => PeisarLiquidPlugin;
	  };
type HooksPlugin =
	| {
			async: true;
			fun: (
				{ site, siteDefault, mime }: HooksPluginProps,
				tree: Tree,
			) => Promise<Tree>;
	  }
	| {
			async: false;
			fun: ({ site, siteDefault, mime }: HooksPluginProps, tree: Tree) => Tree;
	  };
type LocalPlugin = {
	type: "local";
	markdown?: MarkdownPlugin[];
	liquid?: LiquidPlugin[];
	hooks?: HooksPlugin;
};
type NpmPlugin = {
	type: "npm";
	/**
	 * Name must be same as npm package name.
	 * Required for load correct assets files path
	 */
	name: string;
	markdown?: MarkdownPlugin[];
	liquid?: LiquidPlugin[];
	hooks?: HooksPlugin;
	exportedAssetsFiles?: string[];
};

type SitePlugin = LocalPlugin | NpmPlugin;
type SitePluginFactory = (...args: any[]) => SitePlugin;

type BaganPlugin = SitePlugin | SitePluginFactory;

const builtinPlugins: BaganPlugin[] = [liquidPlugins];

async function parseMarkdownPlugin(
	plugins: BaganPlugin[],
	pei: peisar.Peisar,
	site: ResolvedSite,
): Promise<peisar.Peisar> {
	for (let plugin of plugins) {
		if (typeof plugin === "function") {
			plugin = plugin();
		}
		if (plugin.markdown) {
			for (const mp of plugin.markdown) {
				let markPlugin = {} as peisar.PeisarPlugin;
				if (mp.async) {
					markPlugin = await mp.fun(site);
				} else {
					markPlugin = mp.fun(site);
				}
				pei.use(markPlugin);
			}
		}
	}
	return pei;
}
async function parseLiquidPlugin(
	plugins: BaganPlugin[],
	liq: PeisarLiquid,
	site: ResolvedSite,
): Promise<PeisarLiquid> {
	for (let plugin of plugins) {
		if (typeof plugin === "function") {
			plugin = plugin();
		}
		if (plugin.liquid) {
			for (const lp of plugin.liquid) {
				let liquidPlugin = {} as PeisarLiquidPlugin;
				if (lp.async) {
					liquidPlugin = await lp.fun(site);
				} else {
					liquidPlugin = lp.fun(site);
				}
				liq.use(liquidPlugin);
			}
		}
	}
	return liq;
}

async function parseHooksPlugin(
	plugins: BaganPlugin[],
	tree: Tree,
	site: ResolvedSite,
	siteDefault: SiteDefault,
	mime: MimeType,
) {
	let returnTree = tree;
	for (let plugin of plugins) {
		if (typeof plugin === "function") {
			plugin = plugin();
		}
		if (plugin.hooks) {
			if (plugin.hooks.async) {
				returnTree = await plugin.hooks.fun(
					{ site, siteDefault, mime },
					returnTree,
				);
			} else {
				returnTree = plugin.hooks.fun({ site, siteDefault, mime }, returnTree);
			}
		}
	}
	return returnTree;
}

async function parsePluginAssetsExports(
	plugins: BaganPlugin[],
	tree: Tree,
	site: ResolvedSite,
) {
	const returnTree = tree;
	for (let plugin of plugins) {
		if (typeof plugin === "function") {
			plugin = plugin();
		}
		if (
			plugin.type === "npm" &&
			plugin.exportedAssetsFiles &&
			plugin.exportedAssetsFiles.length > 0
		) {
			const parent_path = path.resolve(
				siteDefault.root,
				path.join("node_modules", plugin.name),
			);
			for (const file of plugin.exportedAssetsFiles) {
				const fileExtension = path.extname(file);
				const mimeType =
					mimeList[fileExtension as keyof typeof mimeList].type ??
					"application/octet-stream";
				const inputFilePath = path.join(parent_path, file);
				const realPath = path.relative(parent_path, inputFilePath);
				const devSlug =
					site.baseUrl === "/"
						? `/${pathToUrlPath(realPath)}`
						: `/${site.baseUrl}/${pathToUrlPath(realPath)}`;
				const url = `/${pathToUrlPath(realPath)}`;
				const outputFilePath = path.join(site.outDir, realPath);
				const content = assetsExtensions.includes(fileExtension)
					? await fs.promises.readFile(inputFilePath)
					: await fs.promises.readFile(inputFilePath, "utf8");
				if (assetsExtensions.includes(fileExtension)) {
					returnTree.push({
						type: "assets",
						inputFilePath,
						outputFilePath,
						url,
						devSlug,
						content,
						mimeType,
						fileExtension,
					} as AssetsObject);
				}
				if (scriptExtensions.includes(fileExtension)) {
					returnTree.push({
						type: "script",
						inputFilePath,
						outputFilePath,
						url,
						devSlug,
						content,
						mimeType,
						fileExtension,
					} as ScriptObject);
				}
				if (fileExtension === ".map") {
					returnTree.push({
						type: "map",
						outputFilePath,
						content,
					} as MapObject);
				}
			}
		}
	}
	return returnTree;
}

export type { BaganPlugin };
export {
	builtinPlugins,
	parseHooksPlugin,
	parseLiquidPlugin,
	parseMarkdownPlugin,
	parsePluginAssetsExports,
};
