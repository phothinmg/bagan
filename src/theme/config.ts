import path from "node:path";
import type { EncreConfig } from "peisar-encre";
import type { SassCompileOptions } from "peisar-sass";
import { siteDefault } from "../config/defaults.js";

type SassStyle = {
	type: "sass";
	entryFile: string;
	options?: SassCompileOptions | undefined;
};

type VanillaStyle = {
	type: "vanilla";
	entryFile: string;
	minify?: boolean | undefined;
	sourceMap?: boolean | undefined;
};

type EncreStyle = {
	type: "encre";
	options?: EncreConfig | undefined;
	minify?: boolean | undefined;
	sourceMap?: boolean | undefined;
};

type StyleLoader = SassStyle | VanillaStyle | EncreStyle;

type LocalTheme = {
	type: "local";
	layoutsDir: string;
	includesDir: string;
	style?: StyleLoader | undefined;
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
	style?: StyleLoader | undefined;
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
function resolveStyleLoader(theme: ThemeConfig): StyleLoader | undefined {
	if (!theme.style) return undefined;
	if (theme.type === "local") {
		if (theme.style.type === "sass") {
			return {
				type: "sass",
				entryFile: path.resolve(siteDefault.root, theme.style.entryFile),
				options: theme.style.options,
			} as StyleLoader;
		}
		if (theme.style.type === "vanilla") {
			return {
				type: "vanilla",
				entryFile: path.resolve(siteDefault.root, theme.style.entryFile),
				minify: theme.style.minify,
				sourceMap: theme.style.sourceMap,
			} as StyleLoader;
		}
		if (theme.style.type === "encre") {
			return {
				type: "encre",
				options: theme.style.options,
				minify: theme.style.minify,
				sourceMap: theme.style.sourceMap,
			} as StyleLoader;
		}
	} else {
		if (theme.style.type === "sass") {
			return {
				type: "sass",
				entryFile: resolveNpmThemeDir(theme.style.entryFile, theme),
				options: theme.style.options,
			} as StyleLoader;
		}
		if (theme.style.type === "vanilla") {
			return {
				type: "vanilla",
				entryFile: resolveNpmThemeDir(theme.style.entryFile, theme),
				minify: theme.style.minify,
				sourceMap: theme.style.sourceMap,
			} as StyleLoader;
		}
		if (theme.style.type === "encre") {
			return {
				type: "encre",
				options: theme.style.options,
				minify: theme.style.minify,
				sourceMap: theme.style.sourceMap,
			} as StyleLoader;
		}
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
	const style = resolveStyleLoader(theme);
	if (theme.type === "local") {
		return {
			type: "local",
			layoutsDir,
			includesDir,
			style,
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
			style,
		} as ThemeConfig;
	}
};

export type { EncreStyle, SassStyle, ThemeConfig, VanillaStyle };
export { resolveThemeConfig };
