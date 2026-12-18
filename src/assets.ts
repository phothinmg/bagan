import fs from "node:fs";
import path from "node:path";
import type { ResolvedSite } from "./config/index.js";
import { assetsExtensions, scriptExtensions } from "./extensions.js";
import { isValidDir } from "./file-system.js";
import { mimeTypes } from "./mime.js";
import { pathToUrlPath } from "./path-url.js";

type AssetsObject = {
  type: "assets";
  url: string;
  devSlug: string;
  content: Uint8Array<ArrayBufferLike>;
  inputFilePath: string;
  outputFilePath: string;
  mimeType: string;
};
type ScriptObject = {
  type: "script";
  url: string;
  devSlug: string;
  inputFilePath: string;
  outputFilePath: string;
  content: string;
  mimeType: string;
};

async function loadAssetsDir(dir: string, site: ResolvedSite) {
  const objects: (AssetsObject | ScriptObject)[] = [];
  const entries = await fs.promises.readdir(dir, {
    recursive: true,
    withFileTypes: true,
  });
  const files = entries
    .filter((e) => e.isFile())
    .filter((f) => assetsExtensions.includes(path.extname(f.name)))
    .map((g) => path.join(g.parentPath, g.name));
  for (const file of files) {
    const ext = path.extname(file);
    const isScript = scriptExtensions.includes(ext);
    const mimeType = mimeTypes[ext] ?? "application/octet-stream";
    const inputFilePath = file;
    const realPath = path.relative(dir, file);
    const slug =
      site.baseUrl === "/"
        ? `/${pathToUrlPath(realPath)}`
        : `/${site.baseUrl}/${pathToUrlPath(realPath)}`;
    const url = `/${pathToUrlPath(realPath)}`;
    const outputFilePath = path.join(site.outDir, realPath);
    if (isScript) {
      const raw = await fs.promises.readFile(file, "utf8");
      objects.push({
        type: "script",
        inputFilePath,
        outputFilePath,
        url,
        devSlug: slug,
        content: raw,
        mimeType,
      });
    } else {
      const buff = await fs.promises.readFile(file);
      objects.push({
        type: "assets",
        inputFilePath,
        outputFilePath,
        url,
        devSlug: slug,
        mimeType,
        content: buff,
      });
    }
  }
  return objects;
}

async function loadAssetsFiles(site: ResolvedSite) {
  let objects: (AssetsObject | ScriptObject)[] = [];
  const siteAssetsDir = site.assetsDir;
  const themeAssetsDir = site.theme.assetsDir;
  if (isValidDir(siteAssetsDir, false, "Site assets directory")) {
    const siteFiles = await loadAssetsDir(siteAssetsDir, site);
    objects = [...objects, ...siteFiles];
  }
  if (isValidDir(themeAssetsDir, false, " Theme assets directory")) {
    const themeFiles = await loadAssetsDir(themeAssetsDir, site);
    objects = [...objects, ...themeFiles];
  }
  return objects;
}

export type { AssetsObject, ScriptObject };
export { loadAssetsFiles };
