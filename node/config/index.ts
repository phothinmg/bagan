import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import tcolor from "@suseejs/color";
import {
	getResolvedConfigForContext,
	type ResolvedConfig,
	type ResolvedSite,
	resolveSite,
	type Site,
} from "./site.js";
import { updateGitignore } from "./update_gitignore.js";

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
			`[${tcolor.magenta("error")}]: No configuration file was found. Expected one of: ${files.join(", ")}.`,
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
	const con: { default: Site } = await import(pathToFileURL(configFile).href);
	const config = resolveSite(con.default);
	await updateGitignore(config);
	return { config, configFile };
}

export type { ResolvedConfig, ResolvedSite, Site };
export { getResolvedConfigForContext, loadConfig };
