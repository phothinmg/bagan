import type { Site } from "./config/site.js";
import { readSiteCache } from "./dev/cache.js";
import { SiteDev } from "./dev/index.js";
import { writeFileSafe } from "./file-system/index.js";
import type { BaganPlugin } from "./plugin/index.js";
import type { ThemeConfig } from "./theme/config.js";
import type { Tree } from "./tree/nodes.js";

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

export type { BaganPlugin, Site, ThemeConfig };
export { SiteBuilder };
