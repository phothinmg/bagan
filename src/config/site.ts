import path from "node:path";
import tcolor from "@suseejs/color";
import type { BaganPlugin } from "../plugin/index.js";
import { resolveThemeConfig, type ThemeConfig } from "../theme/config.js";
import { siteDefault } from "./defaults.js";

type DevServer = {
  host?: string;
  port?: number;
};

type ResolvedDevServer = {
  host: string;
  port: number;
};

type Config = {
  title: string;
  description?: string | undefined;
  author?: string | undefined;
  baseUrl?: string | undefined;
};

type ResolvedConfig = {
  title: string;
  description: string;
  author: string;
  baseUrl: string;
} & Record<string, any>;

type Site = Config & {
  theme: ThemeConfig;
  sourceDir?: string | undefined;
  assetsDir?: string | undefined;
  dataDir?: string | undefined;
  outDir?: string | undefined;
  cacheDir?: string | undefined;
  plugins?: BaganPlugin[] | undefined;
  devServer?: DevServer | undefined;
} & Record<string, any>;

type ResolvedSite = ResolvedConfig & {
  sourceDir: string;
  outDir: string;
  cacheDir: string;
  plugins: BaganPlugin[];
  theme: ThemeConfig;
  devServer: ResolvedDevServer;
  assetsDir?: string | undefined;
  dataDir?: string | undefined;
} & Record<string, any>;

const resolveDevServer = (dev?: DevServer): ResolvedDevServer => {
  return {
    host: dev?.host ?? "127.0.0.1",
    port: dev?.port ?? 3838,
  };
};

const resolveSite = (site: Site): ResolvedSite => {
  if (!site.title || !site.theme) {
    console.error(
      `[${tcolor.magenta("error")}] : Site title and theme config are required.`,
    );
    process.exit(1);
  }
  const defConfig: ResolvedSite = {
    title: site.title,
    description: site?.description ?? siteDefault.siteDescription,
    author: site?.author ?? siteDefault.siteAuthor,
    baseUrl: site?.baseUrl ?? siteDefault.siteBaseUrl,
    sourceDir: site?.sourceDir
      ? path.resolve(siteDefault.root, site?.sourceDir)
      : path.resolve(siteDefault.root, siteDefault.siteSourceDirName),
    outDir: site?.outDir
      ? path.resolve(siteDefault.root, site?.outDir)
      : path.resolve(siteDefault.root, siteDefault.siteOutDirName),
    cacheDir: site?.cacheDir
      ? path.resolve(siteDefault.root, site?.cacheDir)
      : path.resolve(siteDefault.root, siteDefault.siteCacheDirName),
    theme: resolveThemeConfig(site.theme),
    devServer: resolveDevServer(site?.devServer),
    plugins: site?.plugins ?? ([] as BaganPlugin[]),
    assetsDir: site?.assetsDir
      ? path.resolve(siteDefault.root, site?.assetsDir)
      : undefined,
    dataDir: site?.dataDir
      ? path.resolve(siteDefault.root, site?.dataDir)
      : undefined,
    sass: site.sass ?? undefined,
  };
  const {
    title,
    description,
    author,
    baseUrl,
    sourceDir,
    outDir,
    assetsDir,
    dataDir,
    cacheDir,
    theme,
    devServer,
    plugins,
    sass,
    ...rest
  } = site;
  return { ...defConfig, ...rest } as ResolvedSite;
};

const getResolvedConfigForContext = (site: ResolvedSite): ResolvedConfig => {
  const {
    title,
    description,
    author,
    baseUrl,
    sourceDir,
    outDir,
    assetsDir,
    dataDir,
    cacheDir,
    theme,
    devServer,
    plugins,
    sass,
    ...rest
  } = site;
  const site_theme =
    site.theme.type === "npm"
      ? {
          theme: {
            name: site.theme.name,
            ...(site.theme.author ? { author: site.theme.author } : {}),
            ...(site.theme.version ? { version: site.theme.version } : {}),
          },
        }
      : {};
  const config: ResolvedConfig = {
    title,
    description,
    author,
    baseUrl,
    ...site_theme,
    ...rest,
  };
  return config;
};

export type { ResolvedConfig, ResolvedSite, Site };
export { getResolvedConfigForContext, resolveSite };
