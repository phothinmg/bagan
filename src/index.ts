import type { Site } from "./config/site.js";
import { readSiteCache } from "./dev/cache.js";
import { SiteDev } from "./dev/index.js";
import { writeFileSafe } from "./file-system/index.js";
import type { BaganPlugin } from "./plugin/index.js";
import type { ThemeConfig } from "./theme/config.js";
import type {
  Tree,
  SourceObject,
  AssetsObject,
  ScriptObject,
  MapObject,
  TreeNode,
} from "./tree/nodes.js";
import type {
  Block,
  Inline,
  InlineVisitorControl,
  VisitorControl,
  Table,
  TableCell,
  TableRow,
  MarkDocument,
  InlineCallback,
  InlineParseResult,
  BlockCallback,
  BlockParseCallback,
  BlockParseResult,
  LinkReferenceDefinition,
  ListItem,
  Position,
  Span,
  RenderHtmlCallback,
  MarkOptions,
  MarkPlugin,
  TaskState,
} from "peisar";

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
  BaganPlugin,
  Site,
  ThemeConfig,
  ScriptObject,
  AssetsObject,
  SourceObject,
  MapObject,
  TreeNode,
  Tree,
  Block,
  Inline,
  InlineVisitorControl,
  VisitorControl,
  Table,
  TableCell,
  TableRow,
  MarkDocument,
  InlineCallback,
  InlineParseResult,
  BlockCallback,
  BlockParseCallback,
  BlockParseResult,
  LinkReferenceDefinition,
  ListItem,
  Position,
  Span,
  RenderHtmlCallback,
  MarkOptions,
  MarkPlugin,
  TaskState,
};
export { SiteBuilder };
