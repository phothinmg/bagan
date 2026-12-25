import { siteDefault } from "../config/defaults.js";
import type { ResolvedSite } from "../config/site.js";
import type { DataObject } from "../data/index.js";
import { mimeList } from "../mime/index.js";
import {
	builtinPlugins,
	parseHooksPlugin,
	parsePluginAssetsExports,
} from "../plugin/index.js";
import type { TemplateObject } from "../theme/index.js";
import { generateAssetsTree } from "./assets.js";
import type {
	AssetsObject,
	MapObject,
	ScriptObject,
	SourceObject,
	Tree,
	TreeNode,
} from "./nodes.js";
import { generateSourceTree } from "./source.js";
import { sassParser } from "./styles.js";

async function loadTree(
	site: ResolvedSite,
	siteData: DataObject,
	template: TemplateObject,
): Promise<Tree> {
	const [sourceObjects, assetsObjects] = await Promise.all([
		generateSourceTree(site, siteData, template),
		generateAssetsTree(site),
	]);

	let return_tree = [...sourceObjects, ...assetsObjects];
	// run style loaders
	if (site.theme.style && site.theme.style.type === "sass") {
		const sassCompiled = await sassParser(site);
		return_tree.push(sassCompiled.sassObj);
		return_tree.push(sassCompiled.mapObj);
	}
	// call plugin assets exports
	return_tree = await parsePluginAssetsExports(
		builtinPlugins,
		return_tree,
		site,
	);
	return_tree = await parsePluginAssetsExports(site.plugins, return_tree, site);
	// call hook plugins
	return_tree = await parseHooksPlugin(
		builtinPlugins,
		return_tree,
		site,
		siteDefault,
		mimeList,
	);
	// call from site.plugins
	return_tree = await parseHooksPlugin(
		site.plugins,
		return_tree,
		site,
		siteDefault,
		mimeList,
	);
	return return_tree;
}

export type {
	AssetsObject,
	MapObject,
	ScriptObject,
	SourceObject,
	Tree,
	TreeNode,
};
export { loadTree };
