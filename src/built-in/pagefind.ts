import path from "node:path";
import * as pagefind from "pagefind";
import type { BaganPlugin } from "../config/index.js";
import type { Tree, TreeNode } from "../tree.js";
import { mimeTypes } from "../mime.js";
import { siteDefault } from "../defaults.js";

const pagefindPlugin: BaganPlugin = {
  type: "local",
  async: true,
  hook: async (site, tree) => {
    let return_tree = [] as Tree;
    const { index } = await pagefind.createIndex();
    if (typeof index !== "undefined") {
      for (const node of tree) {
        if (node.type === "source") {
          await index?.addHTMLFile({
            url: node.url,
            content: node.content,
          });
        }
        return_tree.push(node);
      }
      // Extract all bundle files (.js, .wasm, .pf_meta, chunks) into memory
      const { files } = await index.getFiles();
      for (const file of files) {
        // Normalize path so it always starts with /pagefind/
        const cleanPath = file.path.replace(/^\.?\//, "");
        const filePath = `pagefind/${cleanPath}`;
        const url = `/${filePath}`;
        const slug =
          site.baseUrl === "/" ? url : `/${site.baseUrl}/${filePath}`;
        //const slug = url;
        const ext = path.extname(filePath);
        const mimeType = mimeTypes[ext] ?? "application/octet-stream";
        const outputFilePath = path.resolve(
          siteDefault.root,
          path.join(site.outDir, filePath),
        );
        const content = file.content;
        return_tree.push({
          type: "assets",
          url,
          devSlug: slug,
          content,
          outputFilePath,
          mimeType,
        } as TreeNode);
      }
    } else {
      return_tree = tree;
    }
    return return_tree;
  },
  liquid: async (site) => {
    return (liquid) => {
      liquid.registerTag("pagefind_config", () => {
        const bundle_path =
          site.baseUrl === "/" ? "/pagefind/" : `/${site.baseUrl}/pagefind/`;
        const base_url = site.baseUrl === "/" ? "/" : `/${site.baseUrl}`;

        return `<pagefind-config bundle-path="${bundle_path}" base-url="${base_url}"></pagefind-config>`;
      });
    };
  },
};

export { pagefindPlugin };
