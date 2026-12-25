import type {
	Block,
	BlockCallback,
	BlockParseCallback,
	BlockParseResult,
	Inline,
	InlineCallback,
	InlineParseResult,
	InlineVisitorControl,
	LinkReferenceDefinition,
	ListItem,
	MarkDocument,
	MarkOptions,
	MarkPlugin,
	Position,
	RenderHtmlCallback,
	Span,
	Table,
	TableCell,
	TableRow,
	TaskState,
	VisitorControl,
} from "peisar";
import type { Site } from "./config/site.js";
import { readSiteCache } from "./dev/cache.js";
import { SiteDev } from "./dev/index.js";
import { writeFileSafe } from "./file-system/index.js";
import type { BaganPlugin } from "./plugin/index.js";
import type { ThemeConfig } from "./theme/config.js";
import type {
	AssetsObject,
	MapObject,
	ScriptObject,
	SourceObject,
	Tree,
	TreeNode,
} from "./tree/nodes.js";

class SiteBuilder extends SiteDev {
	async build() {
		await this.init();
		await this.writeSiteCache();
		const tree: Tree = await readSiteCache(this.siteCacheFilePath);
		for (const obj of tree) {
			await writeFileSafe(obj.outputFilePath, obj.content);
		}
	}
}

export type {
	AssetsObject,
	BaganPlugin,
	Block,
	BlockCallback,
	BlockParseCallback,
	BlockParseResult,
	Inline,
	InlineCallback,
	InlineParseResult,
	InlineVisitorControl,
	LinkReferenceDefinition,
	ListItem,
	MapObject,
	MarkDocument,
	MarkOptions,
	MarkPlugin,
	Position,
	RenderHtmlCallback,
	ScriptObject,
	Site,
	SourceObject,
	Span,
	Table,
	TableCell,
	TableRow,
	TaskState,
	ThemeConfig,
	Tree,
	TreeNode,
	VisitorControl,
};
export { SiteBuilder };
