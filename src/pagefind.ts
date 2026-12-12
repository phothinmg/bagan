import path from "node:path";
import * as pagefind from "pagefind";
import type { ResolvedSite } from "./config/site.js";
import { siteDefault } from "./defaults.js";
import { mimeTypes } from "./mime.js";
import type { SourceObject } from "./source.js";

type PageFindObject = {
  type: "pagefind";
  url: string;
  slug: string;
  content: Uint8Array<ArrayBufferLike>;
  outputFilePath: string;
  mimeType: string;
};

async function getPagefindObject(
  site: ResolvedSite,
  sourceObjects: SourceObject[],
) {
  const objects: PageFindObject[] = [];
  const { index } = await pagefind.createIndex();
  if (typeof index !== "undefined") {
    for (const obj of sourceObjects) {
      await index?.addHTMLFile({
        url: obj.url,
        content: obj.content,
      });
    }
    // Extract all bundle files (.js, .wasm, .pf_meta, chunks) into memory
    const { files } = await index.getFiles();
    for (const file of files) {
      // Normalize path so it always starts with /pagefind/
      const cleanPath = file.path.replace(/^\.?\//, "");
      const filePath = `pagefind/${cleanPath}`;
      const url = `/${filePath}`;
      const slug = site.baseUrl === "/" ? url : `/${site.baseUrl}/${filePath}`;
      //const slug = url;
      const ext = path.extname(filePath);
      const mimeType = mimeTypes[ext] ?? "application/octet-stream";
      const outputFilePath = path.resolve(
        siteDefault.root,
        path.join(site.outDir, filePath),
      );
      const content = file.content;
      objects.push({
        type: "pagefind",
        url,
        slug,
        content,
        outputFilePath,
        mimeType,
      });
    }
    return {
      index,
      objects,
    };
  }
}

export type { PageFindObject };
export { getPagefindObject };
