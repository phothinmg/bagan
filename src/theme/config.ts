import path from "node:path";
import { siteDefault } from "../config/defaults.js";

type LocalTheme = {
  type: "local";
  layoutsDir: string;
  includesDir: string;
};

type NpmTheme = {
  type: "npm";
  /** Name of theme , that must be same as npm module name. */
  name: string;
  layoutsDir: string;
  includesDir: string;
  assetsDir: string;
  version?: string | undefined;
  author?: string | undefined;
  dataDir?: string | undefined;
};
type ThemeConfig = LocalTheme | NpmTheme;

function resolveNpmThemeDir(
  dir: string,
  theme: ThemeConfig,
): string | undefined {
  if (theme.type === "npm") {
    return path.resolve(
      siteDefault.root,
      path.join("node_modules", theme.name, dir),
    );
  }
}

const resolveThemeConfig = (theme: ThemeConfig) => {
  const layoutsDir =
    theme.type === "npm"
      ? resolveNpmThemeDir(theme.layoutsDir, theme)
      : path.resolve(siteDefault.root, theme.layoutsDir);
  const includesDir =
    theme.type === "npm"
      ? resolveNpmThemeDir(theme.includesDir, theme)
      : path.resolve(siteDefault.root, theme.includesDir);
  if (theme.type === "local") {
    return {
      type: "local",
      layoutsDir,
      includesDir,
    } as ThemeConfig;
  } else {
    const assetsDir = resolveNpmThemeDir(theme.assetsDir, theme);
    return {
      type: "npm",
      layoutsDir,
      includesDir,
      assetsDir,
      version: theme.version ?? undefined,
      author: theme.author ?? undefined,
      dataDir: theme.dataDir ?? undefined,
    } as ThemeConfig;
  }
};

export type { ThemeConfig };
export { resolveThemeConfig };
