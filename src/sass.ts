import fs from "node:fs";
import path from "node:path";
import tcolor from "@suseejs/color";
import { compileSassFile } from "peisar-sass";
import type { ResolvedSite } from "./config/index.js";
import { isValidDir } from "./file-system.js";

type SassCss = {
  type: "sass-css";
  url: string;
  devSlug: string;
  inputFilePath: string;
  outputFilePath: string;
  content: string;
  mimeType: string;
};
type SassCssMap = {
  type: "sass-css-map";
  outputFilePath: string;
  raw: string;
};

type LoadedSass = {
  cssObj: SassCss;
  cssMapObj: SassCssMap;
  sassFiles: string[];
};

async function loadSass(site: ResolvedSite): Promise<LoadedSass | undefined> {
  const sassDir = site.theme.sassDir;
  if (isValidDir(sassDir, false, "Sass directory")) {
    const outDir = site.outDir;
    const entries = await fs.promises.readdir(sassDir, {
      recursive: true,
      withFileTypes: true,
    });
    const entry = entries
      .filter((e) => e.isFile())
      .filter((f) => path.extname(f.name) === ".scss")
      .find((g) => !g.name.startsWith("_"));
    if (!entry) {
      console.warn(`[${tcolor.yellow("warning")}] : No sass entry file found.`);
      return;
    }
    const inputFilePath = path.join(entry.parentPath, entry.name);
    const fileName = entry.name.split(".")[0] as string;
    const cssSlug =
      site.baseUrl === "/"
        ? `/${fileName}.css`
        : `/${site.baseUrl}/${fileName}.css`;
    const cssUrl = `/${fileName}.css`;
    const outputCssFilePath = path.join(outDir, `${fileName}.css`);
    const outputCssMapFilePath = path.join(outDir, `${fileName}.css.map`);
    const result = await compileSassFile(inputFilePath, {
      sourceMapUrl: `${fileName}.css.map`,
    });
    const cssObj: SassCss = {
      type: "sass-css",
      url: cssUrl,
      devSlug: cssSlug,
      inputFilePath,
      outputFilePath: outputCssFilePath,
      content: result.css,
      mimeType: "text/css; charset=utf-8",
    };
    const cssMapObj: SassCssMap = {
      type: "sass-css-map",
      outputFilePath: outputCssMapFilePath,
      raw: result.sourceMap,
    };

    return { cssObj, cssMapObj, sassFiles: result.loadedFiles };
  }
}

export type { LoadedSass, SassCss, SassCssMap };
export { loadSass };
