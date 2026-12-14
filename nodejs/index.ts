import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import tcolor from "@suseejs/color";
import { watch } from "peisar-utils";
import { readSiteCache, writeSiteCache } from "./cache.js";
import { loadConfig } from "./config/index.js";
import type { ResolvedSite, Site, BaganPlugin } from "./config/site.js";
import type { ThemeConfig } from "./config/theme.js";
import { type DataObject, loadData } from "./data.js";
import { type DevHandlerCallback, devHandler } from "./dev-handler.js";
import { copyAssetsFile, writeFileSafe } from "./file-system.js";
import {
  type LoadedSass,
  loadSass,
  type SassCss,
  type SassCssMap,
} from "./sass.js";
import {
  getTemplateObject,
  type LoadedTemplatesObject,
  type TemplateObject,
} from "./templates.js";
import { loadTree, type Tree } from "./tree.js";

class SiteBuilder {
  private config = {} as { config: ResolvedSite; configFile: string };
  private configFile = "";
  private site = {} as ResolvedSite;
  private initialized = false;

  private siteCacheFilePath = "";
  private templateCacheFilePath = "";
  private dataCacheFilePath = "";

  private siteData = {} as DataObject;
  private tpl = {} as LoadedTemplatesObject;
  private templates = {} as TemplateObject;
  private sass: LoadedSass | undefined = undefined;
  private sassNode: SassCss | undefined = undefined;
  private sassMapNode: SassCssMap | undefined = undefined;

  private async init() {
    if (this.initialized) return;

    this.config = await loadConfig();
    this.site = this.config.config;
    this.configFile = this.config.configFile;
    this.siteCacheFilePath = path.resolve(this.site.cacheDir, "site.bin");
    this.templateCacheFilePath = path.resolve(
      this.site.cacheDir,
      "templates.bin",
    );
    this.dataCacheFilePath = path.resolve(this.site.cacheDir, "data.bin");

    [this.siteData, this.tpl, this.sass] = await Promise.all([
      loadData(this.site),
      getTemplateObject(this.site),
      loadSass(this.site),
    ]);
    this.templates = this.tpl.template;
    if (this.sass) {
      this.sassNode = this.sass.cssObj;
      this.sassMapNode = this.sass.cssMapObj;
    }

    //
    await writeSiteCache(this.dataCacheFilePath, this.siteData);
    await writeSiteCache(this.templateCacheFilePath, this.templates);
    this.initialized = true;
  }
  private async collect() {
    const site_data =
      (await readSiteCache(this.dataCacheFilePath)) ?? this.siteData;
    const liquid_template =
      (await readSiteCache(this.templateCacheFilePath)) ?? this.templates;
    const source_obj = await loadTree(
      this.site,
      site_data,
      liquid_template,
      this.sassNode,
      this.sassMapNode,
    );
    return source_obj;
  }
  async writeSiteCache() {
    const obj = await this.collect();
    await writeSiteCache(this.siteCacheFilePath, obj);
  }
  private async watcher(onTreeChange?: (tree: Tree) => void) {
    await this.init();
    await this.writeSiteCache();
    const watchPaths = [
      this.configFile,
      this.site.sourceDir,
      this.site.dataDir,
      this.site.assetsDir,
      this.site.theme.dataDir,
      this.site.theme.assetsDir,
      this.site.theme.layoutsDir,
      this.site.theme.includesDir,
      this.site.theme.sassDir,
    ].filter((target) => target && fs.existsSync(target));
    const to_watch = [...new Set(watchPaths)];
    let updateQueue = Promise.resolve();
    const watcher = new watch.FsWatcher((error, event) => {
      if (error) {
        console.error(
          `[${tcolor.magenta("File watcher error")}] : ${error.message}`,
        );
        return;
      }
      console.log(`[${tcolor.cyan(event.kind)}] : ${event.path}`);

      updateQueue = updateQueue
        .then(async () => {
          const eventPath = path.resolve(event.path);
          const isWithin = (dir: string) => {
            if (!dir) return false;
            const relative = path.relative(dir, eventPath);
            return (
              relative === "" ||
              (relative !== ".." &&
                !relative.startsWith(`..${path.sep}`) &&
                !path.isAbsolute(relative))
            );
          };
          if (eventPath === this.configFile) {
            console.info(
              `${tcolor.cyan(event.path)} is config file, changes take effect after restarting the dev server.`,
            );
          }

          if (
            isWithin(this.site.theme.dataDir) ||
            isWithin(this.site.theme.layoutsDir) ||
            isWithin(this.site.theme.includesDir) ||
            isWithin(this.site.theme.sassDir)
          ) {
            console.info(
              `${tcolor.cyan(event.path)} is from theme, changes take effect after restarting the dev server.`,
            );
          }
          const siteDataChanged = isWithin(this.site.dataDir);
          const shouldRebuild =
            siteDataChanged ||
            isWithin(this.site.sourceDir) ||
            isWithin(this.site.assetsDir) ||
            isWithin(this.site.theme.assetsDir);
          if (!shouldRebuild) return;

          if (siteDataChanged) {
            this.siteData = await loadData(this.site);
            await writeSiteCache(this.dataCacheFilePath, this.siteData);
          }

          const tree = await this.collect();
          await writeSiteCache(this.siteCacheFilePath, tree);
          onTreeChange?.(tree);
        })
        .catch((updateError) => {
          console.error(
            `[${tcolor.magenta("File watcher error")}] : Failed to rebuild after ${event.path}: ${updateError instanceof Error ? updateError.message : String(updateError)}`,
          );
        });
    }); // watcher
    const startWatch = () => watcher.watch(to_watch, true);
    const stopWatch = () => watcher.close();
    return {
      startWatch,
      stopWatch,
    };
  }
  async dev() {
    let handler: DevHandlerCallback;
    const liveReloadClients: Set<any> = new Set();
    const w = await this.watcher((tree) => {
      handler = devHandler(tree, this.site);
      for (const client of liveReloadClients) {
        client.write("event: reload\ndata: changed\n\n");
      }
    });
    handler = devHandler(
      await readSiteCache(this.siteCacheFilePath),
      this.site,
    );
    w.startWatch();
    console.info(`${tcolor.bold("Ready to watch for changes.")}`);
    const server = http.createServer(async (req, res) => {
      const pathname = req.url?.split("?", 1)[0];
      if (req.method === "GET" && pathname === "/__dev/events") {
        res.writeHead(200, {
          "Content-Type": "text/event-stream",
          "Cache-Control": "no-cache",
          Connection: "keep-alive",
        });
        res.flushHeaders();
        res.write(": connected\n\n");
        liveReloadClients.add(res);
        res.on("close", () => liveReloadClients.delete(res));
        return;
      }
      await handler(req, res);
    });
    const port = this.site.devServer.port;
    const host = this.site.devServer.host;
    const serverUrl =
      this.site.baseUrl === "/"
        ? `http://${host}:${port}`
        : `http://${host}:${port}/${this.site.baseUrl}`;
    server.listen(port, () => {
      console.log(`Dev server is running at : ${tcolor.cyan(serverUrl)}`);
      console.log(`Press ${tcolor.bold("Ctrl C")} to stop server.`);
    });
    process.on("SIGINT", () => {
      console.log(tcolor.dim("\nStopping server..."));
      w.stopWatch();
      for (const client of liveReloadClients) client.end();
      liveReloadClients.clear();
      // Stop accepting new connections
      server.close(() => {
        console.log(tcolor.dim("Server stopped."));
        process.exit(0); // Exit the process cleanly
      });

      // Force exit if connections hang for more than 5 seconds
      setTimeout(() => {
        console.error(tcolor.dim("Forcing shutdown..."));
        process.exit(1);
      }, 5000).unref();
    });
  }
  async build() {
    await this.init();
    await this.writeSiteCache();
    const tree = await readSiteCache(this.siteCacheFilePath);
    for (const obj of tree) {
      if (obj.type === "source") {
        await writeFileSafe(obj.outputFilePath, obj.content);
      } else if (obj.type === "pagefind") {
        await writeFileSafe(obj.outputFilePath, obj.content);
      } else if (obj.type === "assets") {
        await copyAssetsFile(obj.inputFilePath, obj.outputFilePath);
      } else {
        await writeFileSafe(obj.outputFilePath, obj.raw);
      }
    }
  }
}

export type { Site, BaganPlugin, ThemeConfig };
export { SiteBuilder };
