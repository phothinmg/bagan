import fs from "node:fs";
import path from "node:path";
import type { ResolvedSite } from "./config/index.js";
import { liquidExtensions } from "./extensions.js";
import { isValidDir } from "./file-system.js";

type TemplateObject = {
	includes: Record<string, string>;
	layouts: Record<string, string>;
};

type LoadedTemplates = {
	obj: Record<string, string>;
	files: string[];
};

type LoadedTemplatesObject = {
	template: TemplateObject;
	templateFiles: string[];
};

async function loadTemplateDir(dir: string): Promise<LoadedTemplates> {
	const files: string[] = [];
	const obj = {} as Record<string, string>;
	const entries = await fs.promises.readdir(dir, {
		recursive: true,
		withFileTypes: true,
	});
	const entriesFiles = entries
		.filter((e) => e.isFile())
		.filter((f) => liquidExtensions.includes(path.extname(f.name)));
	for (const file of entriesFiles) {
		const fileName = file.name.split(".")[0] as string;
		const filePath = path.join(file.parentPath, file.name);
		const tpl = path.relative(dir, path.join(file.parentPath, fileName));
		const content = await fs.promises.readFile(filePath, "utf8");
		obj[tpl] = content;
		files.push(filePath);
	}
	return { obj, files };
}

async function getTemplateObject(
	site: ResolvedSite,
): Promise<LoadedTemplatesObject> {
	const themeLayoutsDir = site.theme.layoutsDir;
	const themeIncludesDir = site.theme.includesDir;

	let lay = {} as LoadedTemplates;
	let inc = {} as LoadedTemplates;

	if (isValidDir(themeLayoutsDir, true, "Layouts directory")) {
		lay = await loadTemplateDir(themeLayoutsDir);
	}
	if (isValidDir(themeIncludesDir, false, "Includes directory")) {
		inc = await loadTemplateDir(themeIncludesDir);
	}
	const template: TemplateObject = {
		includes: inc.obj,
		layouts: lay.obj,
	};
	return { template, templateFiles: [...inc.files, ...lay.files] };
}

export type { LoadedTemplatesObject, TemplateObject };

export { getTemplateObject };
