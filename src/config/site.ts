import path from "node:path";
import type { peisar } from "peisar";
import type { PeisarLiquidPlugin } from "peisar-liquid";
import { siteDefault } from "../defaults.js";
import {
  type ResolvedThemeConfig,
  resolveThemeConfig,
  type ThemeConfig,
} from "./theme.js";
import type { Tree } from "../tree.js";

type DevServer = {
  host?: string;
  port?: number;
};

type ResolvedDevServer = {
  host: string;
  port: number;
};

type Config = {
  title?: string | undefined;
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

type LocalPlugin = {
  type: "local";
  async: boolean;
  markdown?: (
    site: ResolvedConfig,
  ) => peisar.PeisarPlugin[] | Promise<peisar.PeisarPlugin[]>;
  liquid?: (
    site: ResolvedConfig,
  ) => PeisarLiquidPlugin | Promise<PeisarLiquidPlugin>;
  hook?: (site: ResolvedConfig, tree: Tree) => Tree | Promise<Tree>;
};
type NpmPlugin = {
  type: "npm";
  name?: string;
  version?: string;
  async: boolean;
  markdown?: (
    site: ResolvedConfig,
  ) => peisar.PeisarPlugin[] | Promise<peisar.PeisarPlugin[]>;
  liquid?: (
    site: ResolvedConfig,
  ) => PeisarLiquidPlugin | Promise<PeisarLiquidPlugin>;
  hook?: (site: ResolvedConfig, tree: Tree) => Tree | Promise<Tree>;
  assetsFiles?: string[];
};
type SitePlugin = LocalPlugin | NpmPlugin;
type SitePluginFactory = (...args: any[]) => SitePlugin;
type BaganPlugin = SitePlugin | SitePluginFactory;

type Site = Config & {
  sourceDir?: string | undefined;
  assetsDir?: string | undefined;
  dataDir?: string | undefined;
  outDir?: string | undefined;
  cacheDir?: string | undefined;
  plugins?: BaganPlugin[] | undefined;
  theme?: ThemeConfig | undefined;
  devServer?: DevServer | undefined;
  pagefindSearch?: boolean | undefined;
} & Record<string, any>;

type ResolvedSite = ResolvedConfig & {
  sourceDir: string;
  assetsDir: string;
  dataDir: string;
  outDir: string;
  cacheDir: string;
  plugins: BaganPlugin[];
  theme: ResolvedThemeConfig;
  devServer: ResolvedDevServer;
  pagefindSearch: boolean;
} & Record<string, any>;

const resolveDevServer = (dev?: DevServer): ResolvedDevServer => {
  return {
    host: dev?.host ?? "127.0.0.1",
    port: dev?.port ?? 3838,
  };
};

const resolveConfig = (site?: Site): ResolvedSite => {
  let siteResult = {} as ResolvedSite;
  const defConfig: ResolvedSite = {
    title: site?.title ?? siteDefault.siteTitle,
    description: site?.description ?? siteDefault.siteDescription,
    author: site?.author ?? siteDefault.siteAuthor,
    baseUrl: site?.baseUrl ?? siteDefault.siteBaseUrl,
    sourceDir: site?.sourceDir
      ? path.resolve(siteDefault.root, site?.sourceDir)
      : path.resolve(siteDefault.root, siteDefault.siteSourceDirName),
    outDir: site?.outDir
      ? path.resolve(siteDefault.root, site?.outDir)
      : path.resolve(siteDefault.root, siteDefault.siteOutDirName),
    assetsDir: site?.assetsDir
      ? path.resolve(siteDefault.root, site?.assetsDir)
      : path.resolve(siteDefault.root, siteDefault.siteAssetsDirName),
    dataDir: site?.dataDir
      ? path.resolve(siteDefault.root, site?.dataDir)
      : path.resolve(siteDefault.root, siteDefault.dataDirName),
    cacheDir: site?.cacheDir
      ? path.resolve(siteDefault.root, site?.cacheDir)
      : path.resolve(siteDefault.root, siteDefault.siteCacheDirName),
    theme: resolveThemeConfig(site?.theme),
    devServer: resolveDevServer(site?.devServer),
    plugins: site?.plugins ?? ([] as BaganPlugin[]),
    pagefindSearch: site?.pagefindSearch ?? true,
  };
  if (site) {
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
      pagefindSearch,
      ...rest
    } = site;
    siteResult = { ...defConfig, ...rest };
  } else {
    siteResult = { ...defConfig };
  }
  return siteResult;
};

const getResolvedConfigForContext = (site: ResolvedSite) => {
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
    ...rest
  } = site;
  const config: ResolvedConfig = {
    title,
    description,
    author,
    baseUrl,
    ...rest,
  };
  return config;
};

export type { ResolvedConfig, ResolvedSite, Site, BaganPlugin };
export { getResolvedConfigForContext, resolveConfig };
