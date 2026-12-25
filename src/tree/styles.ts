import fs from "node:fs";
import path from "node:path";
import tcolor from "@suseejs/color";
import { cssBundler, EncreCompiler, type EncreConfig } from "peisar-encre";
import {
  compileSassFile,
  type SassCompileOptions,
  type SassCompileResult,
} from "peisar-sass";
import { siteDefault } from "../config/defaults.js";
import type { Site } from "../config/index.js";
import { mimeList } from "../mime/index.js";
import type { EncreStyle, SassStyle, VanillaStyle } from "../theme/config.js";
import type { MapObject, ScriptObject } from "./nodes.js";
import type { Tree } from "./nodes.js";

async function sassParser(site: Site) {
  const sassStyle = site.theme.style as SassStyle;
  if (!fs.existsSync(sassStyle.entryFile)) {
    console.error(
      `[${tcolor.magenta("error")}] : Sass entry ${tcolor.cyan(sassStyle.entryFile)} dose not exists.`,
    );
    process.exit(1);
  }
  const relativePath = path.basename(sassStyle.entryFile);
  const relativeFileName = relativePath
    .replace(".scss", ".css")
    .replace(".sass", ".css");
  const url = `/${relativeFileName}`;
  const devSlug = site.baseUrl === "/" ? url : `/${site.baseUrl}${url}`;
  const outputFilePath = path.join(site.outDir as string, relativeFileName);
  const compiled = await compileSassFile(
    sassStyle.entryFile,
    sassStyle.options,
  );
  const sassObj: ScriptObject = {
    type: "script",
    url,
    devSlug,
    content: compiled.css,
    inputFilePath: sassStyle.entryFile,
    outputFilePath,
    mimeType: mimeList[".css"].type,
    fileExtension: ".css",
  };
  const mapObj: MapObject = {
    type: "map",
    content: compiled.sourceMap,
    outputFilePath: path.join(site.outDir as string, `${relativeFileName}.map`),
  };
  return { sassObj, mapObj, files: compiled.loadedFiles };
}

export { sassParser };
