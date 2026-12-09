import path from "node:path";
import { siteDefault } from "../defaults.js";

type LocalTheme = {
	type: "local";
	layoutsDir?: string | undefined;
	includesDir?: string | undefined;
	assetsDir?: string | undefined;
	dataDir?: string | undefined;
	sassDir?: string | undefined;
};

type ResolvedLocalTheme = {
	type: "local";
	layoutsDir: string;
	includesDir: string;
	assetsDir: string;
	dataDir: string;
	sassDir: string;
};

type NpmTheme = {
	type: "npm";
	/** Name of theme , that must be same as npm module name. */
	name: string;
	version?: string;
	author?: string;
	layoutsDir?: string | undefined;
	includesDir?: string | undefined;
	assetsDir?: string | undefined;
	dataDir?: string | undefined;
	sassDir?: string | undefined;
};

type ResolvedNpmTheme = {
	type: "npm";
	/** Name of theme , that must be same as npm module name. */
	name: string;
	version: string;
	author: string;
	layoutsDir: string;
	includesDir: string;
	assetsDir: string;
	dataDir: string;
	sassDir: string;
};

type ThemeConfig = LocalTheme | NpmTheme;
type ResolvedThemeConfig = ResolvedLocalTheme | ResolvedNpmTheme;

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

const resolveThemeConfig = (theme?: ThemeConfig): ResolvedThemeConfig => {
	let result = {} as ResolvedThemeConfig;
	const defaultTheme: ResolvedThemeConfig = {
		type: "local",
		layoutsDir: theme?.layoutsDir
			? path.resolve(siteDefault.root, theme?.layoutsDir)
			: path.resolve(
					siteDefault.root,
					path.join(siteDefault.localThemeDir, siteDefault.layoutsDirName),
				),
		includesDir: theme?.includesDir
			? path.resolve(siteDefault.root, theme?.includesDir)
			: path.resolve(
					siteDefault.root,
					path.join(siteDefault.localThemeDir, siteDefault.includesDirName),
				),
		assetsDir: theme?.assetsDir
			? path.resolve(siteDefault.root, theme?.assetsDir)
			: path.resolve(
					siteDefault.root,
					path.join(siteDefault.localThemeDir, siteDefault.assetsDirName),
				),
		dataDir: theme?.dataDir
			? path.resolve(siteDefault.root, theme?.dataDir)
			: path.resolve(
					siteDefault.root,
					path.join(siteDefault.localThemeDir, siteDefault.dataDirName),
				),
		sassDir: theme?.sassDir
			? path.resolve(siteDefault.root, theme?.sassDir)
			: path.resolve(
					siteDefault.root,
					path.join(siteDefault.localThemeDir, siteDefault.sassDirName),
				),
	};
	if (
		!theme ||
		(theme && (theme.type === "local" || Object.keys(theme).length === 0))
	) {
		result = defaultTheme;
	} else {
		result = {
			type: theme.type,
			name: theme.name,
			version: theme.version ?? "0.0.0",
			author: theme.author ?? "",
			layoutsDir: theme.layoutsDir
				? resolveNpmThemeDir(theme.layoutsDir, theme)
				: resolveNpmThemeDir(siteDefault.layoutsDirName, theme),
			includesDir: theme.includesDir
				? resolveNpmThemeDir(theme.includesDir, theme)
				: resolveNpmThemeDir(siteDefault.includesDirName, theme),
			assetsDir: theme.assetsDir
				? resolveNpmThemeDir(theme.assetsDir, theme)
				: resolveNpmThemeDir(siteDefault.assetsDirName, theme),
			dataDir: theme.dataDir
				? resolveNpmThemeDir(theme.dataDir, theme)
				: resolveNpmThemeDir(siteDefault.dataDirName, theme),
			sassDir: theme.sassDir
				? resolveNpmThemeDir(theme.sassDir, theme)
				: resolveNpmThemeDir(siteDefault.sassDirName, theme),
		} as ResolvedThemeConfig;
	}
	return result;
};

export type { ResolvedThemeConfig, ThemeConfig };
export { resolveThemeConfig };
