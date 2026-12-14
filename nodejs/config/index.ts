import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import tcolor from "@suseejs/color";
import { updateGitignore } from "../update_gitignore.js";
import {
  getResolvedConfigForContext,
  type ResolvedConfig,
  type ResolvedSite,
  resolveConfig,
  type Site,
  type SitePlugin,
  type BaganPlugin,
} from "./site.js";

const getConfigFile = (): string => {
  let configFile: string | undefined;
  const files = ["site.config.mjs", "site.config.cjs"];
  for (const file of files) {
    const filePath = path.resolve(process.cwd(), file);
    if (fs.existsSync(filePath)) {
      configFile = filePath;
      break;
    }
  }
  if (!configFile) {
    console.error(
      `[${tcolor.magenta("error")}] : No config file found, should be one of ${files}`,
    );
    process.exit(1);
  }
  return configFile;
};

async function loadConfig(): Promise<{
  config: ResolvedSite;
  configFile: string;
}> {
  const configFile = getConfigFile();
  const con: { default: Site | undefined } = await import(
    pathToFileURL(configFile).href
  );
  const config = resolveConfig(con.default);
  await updateGitignore(config);
  return { config, configFile };
}

export type { ResolvedConfig, ResolvedSite, Site, SitePlugin, BaganPlugin };
export { getResolvedConfigForContext, loadConfig };
