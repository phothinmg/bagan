import fs from "node:fs";
import path from "node:path";
import type { Mark, MarkPlugin } from "peisar";
import type { PeisarLiquid, PeisarLiquidPlugin } from "peisar-liquid";
import { type SiteDefault, siteDefault } from "../config/defaults.js";
import type { ResolvedSite } from "../config/index.js";
import {
  assetsExtensions,
  scriptExtensions,
} from "../file-system/extensions.js";
import {
  type MimeType,
  mimeList,
  mimiExtensions,
  type MimeExts,
} from "../mime/index.js";
import type {
  AssetsObject,
  MapObject,
  ScriptObject,
  Tree,
  TreeNode,
} from "../tree/index.js";
import { pathToUrlPath } from "../tree/path-url.js";
import { liquidPlugins } from "./built-in/liquid.js";
import tcolor from "@suseejs/color";

type HooksPluginProps = {
  site: ResolvedSite;
  siteDefault: SiteDefault;
  mime: MimeType;
};

type HooksPluginReturn = {
  /**
   * Tree Nodes
   */
  treeNodes: TreeNode[];
  /**
   * List of files to add file watcher list,if its exists.
   *
   * Bagan development server will add this list to file watcher list
   * when your theme type is `local`
   */
  filesForWatch?: string[];
};

type MarkdownPlugin =
  | {
      async: true;
      fun: (site: ResolvedSite) => Promise<MarkPlugin>;
    }
  | {
      async: false;
      fun: (site: ResolvedSite) => MarkPlugin;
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
      ) => Promise<HooksPluginReturn>;
    }
  | {
      async: false;
      fun: (
        { site, siteDefault, mime }: HooksPluginProps,
        tree: Tree,
      ) => HooksPluginReturn;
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
  pei: Mark,
  site: ResolvedSite,
): Promise<Mark> {
  for (let plugin of plugins) {
    if (typeof plugin === "function") {
      plugin = plugin();
    }
    if (plugin.markdown) {
      for (const mp of plugin.markdown) {
        let markPlugin = {} as MarkPlugin;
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
  const returnTree = tree;
  for (let plugin of plugins) {
    if (typeof plugin === "function") {
      plugin = plugin();
    }
    if (plugin.hooks) {
      if (plugin.hooks.async) {
        const hooks = await plugin.hooks.fun({ site, siteDefault, mime }, tree);
        for (const node of hooks.treeNodes) {
          returnTree.push(node);
        }
      } else {
        const hooks = plugin.hooks.fun({ site, siteDefault, mime }, tree);
        for (const node of hooks.treeNodes) {
          returnTree.push(node);
        }
      }
    }
  }
  return returnTree;
}

async function parseHooksPluginFileWatcherList(
  plugins: BaganPlugin[],
  tree: Tree,
  site: ResolvedSite,
  siteDefault: SiteDefault,
  mime: MimeType,
) {
  const fileList: string[] = [];
  for (let plugin of plugins) {
    if (typeof plugin === "function") {
      plugin = plugin();
    }
    if (plugin.type === "local" && plugin.hooks) {
      if (plugin.hooks.async) {
        const hooks = await plugin.hooks.fun({ site, siteDefault, mime }, tree);
        if (hooks.filesForWatch && hooks.filesForWatch.length > 0) {
          for (const file of hooks.filesForWatch) {
            fileList.push(file);
          }
        }
      } else {
        const hooks = plugin.hooks.fun({ site, siteDefault, mime }, tree);
        if (hooks.filesForWatch && hooks.filesForWatch.length > 0) {
          for (const file of hooks.filesForWatch) {
            fileList.push(file);
          }
        }
      }
    }
  }
  return fileList;
}

async function parsePluginAssetsExports(
  plugins: BaganPlugin[],
  tree: Tree,
  site: ResolvedSite,
) {
  const returnTree = tree;
  const exts = [...assetsExtensions, ...scriptExtensions, ".map"];
  const modulesRoot = path.resolve(siteDefault.root, "node_modules");
  const isWithinRoot = (root: string, target: string) => {
    const relativePath = path.relative(root, target);
    return (
      relativePath !== ".." &&
      !relativePath.startsWith(`..${path.sep}`) &&
      !path.isAbsolute(relativePath)
    );
  };
  const warn = (message: string) => {
    console.warn(`[${tcolor.yellow("warning")}]: ${message}`);
  };

  for (let plugin of plugins) {
    if (typeof plugin === "function") {
      plugin = plugin();
    }
    if (
      plugin.type === "npm" &&
      plugin.exportedAssetsFiles &&
      plugin.exportedAssetsFiles.length > 0
    ) {
      const parent_path = path.resolve(modulesRoot, plugin.name);
      if (!isWithinRoot(modulesRoot, parent_path)) {
        warn(
          `Plugin "${plugin.name}" resolves outside the node_modules directory; its exported assets will be skipped.`,
        );
        continue;
      }
      if (!fs.existsSync(parent_path)) {
        warn(
          `Package directory for plugin "${plugin.name}" does not exist: ${parent_path}; its exported assets will be skipped.`,
        );
        continue;
      }
      let packageRoot: string;
      try {
        packageRoot = await fs.promises.realpath(parent_path);
      } catch (error) {
        warn(
          `Could not resolve package directory for plugin "${plugin.name}"; its exported assets will be skipped. ${String(error)}`,
        );
        continue;
      }

      for (const file of plugin.exportedAssetsFiles) {
        const fileExtension = path.extname(file);
        if (
          !exts.includes(fileExtension) ||
          (fileExtension !== ".map" && !mimiExtensions.includes(fileExtension))
        ) {
          warn(
            `Plugin "${plugin.name}" declares unsupported exported asset "${file}" (extension "${fileExtension}"); it will be skipped.`,
          );
          continue;
        }

        const inputFilePath = path.resolve(packageRoot, file);
        if (!isWithinRoot(packageRoot, inputFilePath)) {
          warn(
            `Exported asset "${file}" from plugin "${plugin.name}" resolves outside its package directory; it will be skipped.`,
          );
          continue;
        }
        if (!fs.existsSync(inputFilePath)) {
          warn(
            `Exported asset "${file}" from plugin "${plugin.name}" does not exist; it will be skipped.`,
          );
          continue;
        }

        let resolvedInputFilePath: string;
        try {
          resolvedInputFilePath = await fs.promises.realpath(inputFilePath);
        } catch (error) {
          warn(
            `Could not resolve exported asset "${file}" from plugin "${plugin.name}"; it will be skipped. ${String(error)}`,
          );
          continue;
        }
        if (!isWithinRoot(packageRoot, resolvedInputFilePath)) {
          warn(
            `Exported asset "${file}" from plugin "${plugin.name}" resolves outside its package directory; it will be skipped.`,
          );
          continue;
        }
        let isFile: boolean;
        try {
          isFile = (await fs.promises.stat(resolvedInputFilePath)).isFile();
        } catch (error) {
          warn(
            `Could not inspect exported asset "${file}" from plugin "${plugin.name}"; it will be skipped. ${String(error)}`,
          );
          continue;
        }
        if (!isFile) {
          warn(
            `Exported asset "${file}" from plugin "${plugin.name}" is not a file; it will be skipped.`,
          );
          continue;
        }

        const realPath = path.relative(packageRoot, resolvedInputFilePath);
        const devSlug =
          site.baseUrl === "/"
            ? `/${pathToUrlPath(realPath)}`
            : `/${site.baseUrl}/${pathToUrlPath(realPath)}`;
        const url = `/${pathToUrlPath(realPath)}`;
        const outputFilePath = path.join(site.outDir, realPath);

        if (fileExtension === ".map") {
          let content: string;
          try {
            content = await fs.promises.readFile(
              resolvedInputFilePath,
              "utf8",
            );
          } catch (error) {
            warn(
              `Could not read exported asset "${file}" from plugin "${plugin.name}"; it will be skipped. ${String(error)}`,
            );
            continue;
          }
          returnTree.push({
            type: "map",
            outputFilePath,
            content,
          } as MapObject);
        } else {
          let content: string | Buffer;
          try {
            content = assetsExtensions.includes(fileExtension)
              ? await fs.promises.readFile(resolvedInputFilePath)
              : await fs.promises.readFile(resolvedInputFilePath, "utf8");
          } catch (error) {
            warn(
              `Could not read exported asset "${file}" from plugin "${plugin.name}"; it will be skipped. ${String(error)}`,
            );
            continue;
          }
          if (assetsExtensions.includes(fileExtension)) {
            returnTree.push({
              type: "assets",
              inputFilePath: resolvedInputFilePath,
              outputFilePath,
              url,
              devSlug,
              content,
              mimeType: mimeList[fileExtension as MimeExts].type,
              fileExtension,
            } as AssetsObject);
          } else if (scriptExtensions.includes(fileExtension)) {
            returnTree.push({
              type: "script",
              inputFilePath: resolvedInputFilePath,
              outputFilePath,
              url,
              devSlug,
              content,
              mimeType: mimeList[fileExtension as MimeExts].type,
              fileExtension,
            } as ScriptObject);
          }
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
  parseHooksPluginFileWatcherList,
};
