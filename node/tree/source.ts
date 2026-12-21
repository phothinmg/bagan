import fs from "node:fs";
import path from "node:path";
import tcolor from "@suseejs/color";
import { peisar } from "peisar";
import { PeisarLiquid } from "peisar-liquid";
import type { ResolvedConfig, ResolvedSite } from "../config/index.js";
import { getResolvedConfigForContext } from "../config/index.js";
import type { DataObject } from "../data/index.js";
import { liquidExtensions, loadSourceFiles } from "../file-system/index.js";
import {
	builtinPlugins,
	parseLiquidPlugin,
	parseMarkdownPlugin,
} from "../plugin/index.js";
import type { TemplateObject } from "../theme/index.js";
import { matter } from "./matter.js";
import type { SourceObject } from "./nodes.js";
import { pathToUrlPath } from "./path-url.js";

type LayoutsContext = Record<string, any>;
type SiteContext = {
	site: ResolvedConfig & {
		data: DataObject;
	} & LayoutsContext;
};
type ObjectToRender = (Omit<SourceObject, "content"> & {
	contentToRender: string;
})[];

const parseSource = async (file: string, site: ResolvedSite) => {
	const out_dir = site.outDir;
	const source_dir = site.sourceDir;
	const inputFilePath = file;
	// ---------------------------------------------------
	const ext = path.extname(inputFilePath);
	const isLiquid = liquidExtensions.includes(ext);
	const relPath = path.relative(source_dir, inputFilePath);
	const fileName = path.basename(relPath).split(".")[0] as string;
	const basePath = path.dirname(relPath);
	const urlBasePath = pathToUrlPath(basePath);
	// ---------------------------------------------------------------
	let url = "";
	let slug = "";
	let outFilePath = "";
	if (basePath === "." && fileName === "index") {
		url = "/";
		slug = site.baseUrl === "/" ? "/" : `/${site.baseUrl}`;
		outFilePath = path.join(out_dir, "index.html");
	} else if (basePath === "." && fileName !== "index") {
		url = `/${fileName}`;
		slug =
			site.baseUrl === "/" ? `/${fileName}` : `/${site.baseUrl}/${fileName}`;
		outFilePath = path.join(out_dir, fileName, "index.html");
	} else if (basePath !== "." && fileName === "index") {
		url = `/${urlBasePath}`;
		slug =
			site.baseUrl === "/"
				? `/${urlBasePath}`
				: `/${site.baseUrl}/${urlBasePath}`;
		outFilePath = path.join(out_dir, basePath, "index.html");
	} else {
		url = `/${urlBasePath}/${fileName}`;
		slug =
			site.baseUrl === "/"
				? `/${urlBasePath}/${fileName}`
				: `/${site.baseUrl}/${urlBasePath}/${fileName}`;
		outFilePath = path.join(out_dir, basePath, fileName, "index.html");
	}
	//---------------------------------------------------------------------
	const rawContent = await fs.promises.readFile(inputFilePath, "utf8");
	const { data, rawData, content } = matter(rawContent);
	if (!data?.layout) {
		console.error(
			`[${tcolor.magenta("error")}]: Source file ${relPath} is missing the required "${tcolor.cyan("layout")}" frontmatter property.`,
		);
		process.exit(1);
	}
	const { layout, ...rest } = data;
	const fileData: { url: string } & Record<string, any> = { url, ...rest };
	return {
		layout: data.layout as string,
		fileData,
		rawContent,
		rawData,
		cleanContent: content,
		url,
		slug,
		outFilePath,
		inputFilePath,
		type: "source",
		isLiquid,
	};
};

const parseContent = async (
	site: ResolvedSite,
	rawContent: string,
	cleanContent: string,
	url: string,
	isLiquid: boolean,
	rawData?: string,
) => {
	if (isLiquid) {
		if (rawData) {
			return `---\n${rawData}\nurl: ${url}\n---\n${cleanContent}`;
		} else {
			return `---\nurl: ${url}\n---\n${cleanContent}`;
		}
	} else {
		let pei = new peisar.Peisar(rawContent, {
			fragment: true,
			headingIds: true,
			gfm: true,
			kramdown: true,
		});
		if (builtinPlugins.length > 0) {
			pei = await parseMarkdownPlugin(builtinPlugins, pei, site);
		}
		//-----------------
		if (site.plugins.length > 0) {
			pei = await parseMarkdownPlugin(site.plugins, pei, site);
		}
		// --------------------------
		if (pei.frontmatter.frontmatterType !== "Empty") {
			return `---\n${pei.frontmatter.raw}\nurl: ${url}\n---\n${pei.html}`;
		} else {
			return `---\nurl: ${url}\n---\n${pei.html}`;
		}
	}
};

const createEngine = async (site: ResolvedSite, templates: TemplateObject) => {
	let engine = new PeisarLiquid("LoaderFirst");
	engine.registerPartialLoader(
		async (name) => templates.includes[name] as string,
	);
	engine.registerLayoutLoader(
		async (name) => templates.layouts[name] as string,
	);
	// -----------------------------------------------
	if (builtinPlugins.length > 0) {
		engine = await parseLiquidPlugin(builtinPlugins, engine, site);
	}
	//-----------------
	if (site.plugins.length > 0) {
		engine = await parseLiquidPlugin(site.plugins, engine, site);
	}
	// -------------------------
	return engine;
};
async function generateSourceTree(
	site: ResolvedSite,
	siteData: DataObject,
	templates: TemplateObject,
): Promise<SourceObject[]> {
	const sourceObjects: SourceObject[] = [];
	const layoutObjects: LayoutsContext = {};
	const objectToRender: ObjectToRender = [];
	const sourceFiles = await loadSourceFiles(site);

	for (const file of sourceFiles) {
		const parsed = await parseSource(file, site);
		if (parsed.layout in layoutObjects) {
			layoutObjects[parsed.layout]?.push(parsed.fileData);
		} else {
			layoutObjects[parsed.layout] = [parsed.fileData];
		}
		const fileExtension = path.extname(file);
		const contentToRender = await parseContent(
			site,
			parsed.rawContent,
			parsed.cleanContent,
			parsed.url,
			parsed.isLiquid,
			parsed.rawData,
		);
		objectToRender.push({
			inputFilePath: parsed.inputFilePath,
			outputFilePath: parsed.outFilePath,
			url: parsed.url,
			devSlug: parsed.slug,
			type: "source",
			layout: parsed.layout,
			mimeType: "text/html; charset=utf-8",
			contentToRender,
			fileExtension,
		});
	}
	//-------------------
	const contextOfSite = getResolvedConfigForContext(site);
	const context: SiteContext = {
		site: {
			...contextOfSite,
			data: { ...siteData },
			...layoutObjects,
		},
	};
	const engine = await createEngine(site, templates);
	for (const obj of objectToRender) {
		const content = await engine.render(obj.contentToRender, context);
		sourceObjects.push({
			type: obj.type,
			layout: obj.layout,
			url: obj.url,
			devSlug: obj.devSlug,
			inputFilePath: obj.inputFilePath,
			outputFilePath: obj.outputFilePath,
			content,
			mimeType: obj.mimeType,
			fileExtension: obj.fileExtension,
		});
	}
	return sourceObjects;
}

export { generateSourceTree };
