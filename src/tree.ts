import {
	type AssetsObject,
	loadAssetsFiles,
	type ScriptObject,
} from "./assets.js";
import { builtInPlugins } from "./built-in/index.js";
import type { ResolvedSite } from "./config/site.js";
import type { DataObject } from "./data.js";
import type { SassCss, SassCssMap } from "./sass.js";
import { parseSourceFiles, type SourceObject } from "./source.js";
import type { TemplateObject } from "./templates.js";

// ---------------------------
type TreeNode =
	SassCss | SassCssMap | AssetsObject | SourceObject | ScriptObject;
type Tree = TreeNode[];

async function loadTree(
	site: ResolvedSite,
	siteData: DataObject,
	template: TemplateObject,
	sassNode?: SassCss | undefined,
	sassMapNode?: SassCssMap | undefined,
): Promise<Tree> {
	const sourceObjects = await parseSourceFiles(site, siteData, template);
	const assetsObjects = await loadAssetsFiles(site);

	let return_tree = [
		...sourceObjects,
		...assetsObjects,
		...(sassNode ? [sassNode] : []),
		...(sassMapNode ? [sassMapNode] : []),
	];
	// call hook plugins
	for (let plugin of builtInPlugins) {
		if (typeof plugin === "function") {
			plugin = plugin();
		}
		if (plugin.hook) {
			if (plugin.async) {
				return_tree = await plugin.hook(site, return_tree);
			} else {
				return_tree = plugin.hook(site, return_tree) as Tree;
			}
		}
	}
	if (site.plugins.length > 0) {
		for (let plugin of site.plugins) {
			if (typeof plugin === "function") {
				plugin = plugin();
			}
			if (plugin.hook) {
				if (plugin.async) {
					return_tree = await plugin.hook(site, return_tree);
				} else {
					return_tree = plugin.hook(site, return_tree) as Tree;
				}
			}
		}
	}
	return return_tree;
}

export type { Tree, TreeNode };

export { loadTree };
