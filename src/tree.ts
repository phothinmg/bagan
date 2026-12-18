import {
  type AssetsObject,
  loadAssetsFiles,
  type ScriptObject,
} from "./assets.js";
import type { ResolvedSite } from "./config/site.js";
import type { DataObject } from "./data.js";
import type { PageFindObject } from "./pagefind.js";
import type { SassCss, SassCssMap } from "./sass.js";
import { parseSourceFiles, type SourceObject } from "./source.js";
import type { TemplateObject } from "./templates.js";

// ---------------------------
type TreeNode =
  | SassCss
  | SassCssMap
  | AssetsObject
  | SourceObject
  | ScriptObject;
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

  const result = [
    ...sourceObjects,
    ...assetsObjects,
    ...(sassNode ? [sassNode] : []),
    ...(sassMapNode ? [sassMapNode] : []),
  ];
  return result;
}

export type { Tree, TreeNode };

export { loadTree };
