import fs from "node:fs";
import path from "node:path";
import tcolor from "@suseejs/color";
import { peisar } from "peisar";
import { PeisarLiquid, type PeisarLiquidPlugin } from "peisar-liquid";
import { liquidPlugins } from "./built-in/liquid.js";
import type {
  ResolvedConfig,
  ResolvedSite,
  BaganPlugin,
} from "./config/index.js";
import { getResolvedConfigForContext } from "./config/index.js";
import type { DataObject } from "./data.js";
import { liquidExtensions, markdownExtensions } from "./extensions.js";
import { isValidDir } from "./file-system.js";
import { matter } from "./matter.js";
import { pathToUrlPath } from "./path-url.js";
import type { TemplateObject } from "./templates.js";
import { pagefindPlugin } from "./built-in/pagefind.js";

type SourceObject = {
  type: "source";
  layout: string;
  url: string;
  devSlug: string;
  inputFilePath: string;
  outputFilePath: string;
  content: string;
  isLiquid: boolean;
  mimeType: string;
};

type LayoutsContext = Record<string, Record<string, any>>;

type SiteContext = {
  site: ResolvedConfig & {
    data: DataObject;
  } & {
    layout: LayoutsContext;
  };
};

type ObjectToRender = (Omit<SourceObject, "content"> & {
  contentToRender: string;
})[];

// =======================================================================//
const builtInPlugins: BaganPlugin[] = [liquidPlugins, pagefindPlugin];
// =======================================================================//

async function getSourceFiles(site: ResolvedSite) {
  let files: string[] = [];
  const exts = [...markdownExtensions, ...liquidExtensions];
  const sourceDir = site.sourceDir;
  if (isValidDir(sourceDir, true, "Source Directory")) {
    const entries = await fs.promises.readdir(sourceDir, {
      recursive: true,
      withFileTypes: true,
    });
    files = entries
      .filter((en) => en.isFile())
      .filter((e) => exts.includes(path.extname(e.name)))
      .map((f) => path.join(f.parentPath, f.name));
  }

  return files;
}

const parseSource = async (file: string, site: ResolvedSite) => {
  const out_dir = site.outDir;
  const source_dir = site.sourceDir;
  const inputFilePath = file;
  // ---------------------------------------------------
  const ext = path.extname(inputFilePath);
  const isLiquid = liquidExtensions.includes(ext);
  const relPath = path.relative(source_dir, inputFilePath);
  const fileName = path.basename(relPath).split(".")[0] as string;
  const basePath = path.dirname(relPath);
  const urlBasePath = pathToUrlPath(basePath);
  // ---------------------------------------------------------------
  let url = "";
  let slug = "";
  let outFilePath = "";
  if (basePath === "." && fileName === "index") {
    url = "/";
    slug = site.baseUrl === "/" ? "/" : `/${site.baseUrl}`;
    outFilePath = path.join(out_dir, "index.html");
  } else if (basePath === "." && fileName !== "index") {
    url = `/${fileName}`;
    slug =
      site.baseUrl === "/" ? `/${fileName}` : `/${site.baseUrl}/${fileName}`;
    outFilePath = path.join(out_dir, fileName, "index.html");
  } else if (basePath !== "." && fileName === "index") {
    url = `/${urlBasePath}`;
    slug =
      site.baseUrl === "/"
        ? `/${urlBasePath}`
        : `/${site.baseUrl}/${urlBasePath}`;
    outFilePath = path.join(out_dir, basePath, "index.html");
  } else {
    url = `/${urlBasePath}/${fileName}`;
    slug =
      site.baseUrl === "/"
        ? `/${urlBasePath}/${fileName}`
        : `/${site.baseUrl}/${urlBasePath}/${fileName}`;
    outFilePath = path.join(out_dir, basePath, fileName, "index.html");
  }
  //---------------------------------------------------------------------
  const rawContent = await fs.promises.readFile(inputFilePath, "utf8");
  const { data, rawData, content } = matter(rawContent);
  if (!data?.layout) {
    console.error(
      `[${tcolor.magenta("error")}] : Source file ${relPath} has not frontmatter layout property.It is required.`,
    );
    process.exit(1);
  }
  const { layout, ...rest } = data;
  const fileData: { url: string } & Record<string, any> = { url, ...rest };
  return {
    layout: data.layout as string,
    fileData,
    rawContent,
    rawData,
    cleanContent: content,
    url,
    slug,
    outFilePath,
    inputFilePath,
    type: "source",
    isLiquid,
  };
};

const parseContent = async (
  site: ResolvedSite,
  rawContent: string,
  cleanContent: string,
  url: string,
  isLiquid: boolean,
  rawData?: string,
) => {
  if (isLiquid) {
    if (rawData) {
      return `---\n${rawData}\nurl: ${url}\n---\n${cleanContent}`;
    } else {
      return `---\nurl: ${url}\n---\n${cleanContent}`;
    }
  } else {
    const pei = new peisar.Peisar(rawContent, {
      fragment: true,
      headingIds: true,
      gfm: true,
      kramdown: true,
    });
    if (builtInPlugins.length > 0) {
      for (let plugin of builtInPlugins) {
        if (typeof plugin === "function") {
          plugin = plugin();
        }
        if (plugin.markdown) {
          let ps: peisar.PeisarPlugin[] = [];
          if (plugin.async) {
            ps = await plugin.markdown(site);
          } else {
            ps = plugin.markdown(site) as peisar.PeisarPlugin[];
          }

          for (const p of ps) {
            pei.use(p);
          }
        }
      }
    }
    //-----------------
    if (site.plugins.length > 0) {
      for (let plugin of site.plugins) {
        if (typeof plugin === "function") {
          plugin = plugin();
        }
        if (plugin.markdown) {
          let ps: peisar.PeisarPlugin[] = [];
          if (plugin.async) {
            ps = await plugin.markdown(site);
          } else {
            ps = plugin.markdown(site) as peisar.PeisarPlugin[];
          }
          for (const p of ps) {
            pei.use(p);
          }
        }
      }
    }
    // --------------------------
    if (pei.frontmatter.frontmatterType !== "Empty") {
      return `---\n${pei.frontmatter.raw}\nurl: ${url}\n---\n${pei.html}`;
    } else {
      return `---\nurl: ${url}\n---\n${pei.html}`;
    }
  }
};

const createEngine = async (site: ResolvedSite, templates: TemplateObject) => {
  const engine = new PeisarLiquid("LoaderFirst");
  engine.registerPartialLoader(
    async (name) => templates.includes[name] as string,
  );
  engine.registerLayoutLoader(
    async (name) => templates.layouts[name] as string,
  );
  // -----------------------------------------------
  if (builtInPlugins.length > 0) {
    for (let plugin of builtInPlugins) {
      if (typeof plugin === "function") {
        plugin = plugin();
      }
      if (plugin.liquid) {
        let p = {} as PeisarLiquidPlugin;
        if (plugin.async) {
          p = await plugin.liquid(site);
        } else {
          p = plugin.liquid(site) as PeisarLiquidPlugin;
        }
        engine.use(p);
      }
    }
  }
  //-----------------
  if (site.plugins.length > 0) {
    for (let plugin of site.plugins) {
      if (typeof plugin === "function") {
        plugin = plugin();
      }
      if (plugin.liquid) {
        let p = {} as PeisarLiquidPlugin;
        if (plugin.async) {
          p = await plugin.liquid(site);
        } else {
          p = plugin.liquid(site) as PeisarLiquidPlugin;
        }
        engine.use(p);
      }
    }
  }
  // -------------------------
  return engine;
};

async function parseSourceFiles(
  site: ResolvedSite,
  siteData: DataObject,
  templates: TemplateObject,
): Promise<SourceObject[]> {
  const sourceObjects: SourceObject[] = [];
  const layoutObjects: LayoutsContext = {};
  const objectToRender: ObjectToRender = [];
  const sourceFiles = await getSourceFiles(site);

  for (const file of sourceFiles) {
    const parsed = await parseSource(file, site);
    if (parsed.layout in layoutObjects) {
      layoutObjects[parsed.layout]?.push(parsed.fileData);
    } else {
      layoutObjects[parsed.layout] = [parsed.fileData];
    }

    const contentToRender = await parseContent(
      site,
      parsed.rawContent,
      parsed.cleanContent,
      parsed.url,
      parsed.isLiquid,
      parsed.rawData,
    );
    objectToRender.push({
      inputFilePath: parsed.inputFilePath,
      outputFilePath: parsed.outFilePath,
      url: parsed.url,
      devSlug: parsed.slug,
      isLiquid: parsed.isLiquid,
      type: "source",
      layout: parsed.layout,
      mimeType: "text/html; charset=utf-8",
      contentToRender,
    });
  }
  //-------------------
  const contextOfSite = getResolvedConfigForContext(site);
  const context: SiteContext = {
    site: {
      ...contextOfSite,
      data: { ...siteData },
      layout: { ...layoutObjects },
    },
  };
  const engine = await createEngine(site, templates);
  for (const obj of objectToRender) {
    const content = await engine.render(obj.contentToRender, context);
    sourceObjects.push({
      type: obj.type,
      layout: obj.layout,
      url: obj.url,
      devSlug: obj.devSlug,
      inputFilePath: obj.inputFilePath,
      outputFilePath: obj.outputFilePath,
      content,
      isLiquid: obj.isLiquid,
      mimeType: obj.mimeType,
    });
  }
  // if (site.pagefindSearch) {
  //   const pf = await getPagefindObject(site, sourceObjects);
  //   if (pf) {
  //     const pf_index = pf.index;
  //     const result = [...sourceObjects, ...pf.objects];
  //     // Free memory in the background Rust binary when rebuilding
  //     await pf_index.deleteIndex();
  //     return result;
  //   } else {
  //     return sourceObjects;
  //   }
  // } else {
  //   return sourceObjects;
  // }
  return sourceObjects;
}

export type { SourceObject };
export { parseSourceFiles };
