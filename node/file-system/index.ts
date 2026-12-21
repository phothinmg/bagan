import fs from "node:fs";
import path from "node:path";
import {
	assetsExtensions,
	fontExtensions,
	imageExtensions,
	liquidExtensions,
	markdownExtensions,
	mediaExtensions,
	scriptExtensions,
	sourceExtensions,
} from "./extensions.js";
import { loadAssetsFiles, loadSourceFiles } from "./load_files.js";
import { isValidDir } from "./valid_dir.js";

async function writeFileSafe(
	filePath: string,
	content: string | Uint8Array<ArrayBufferLike>,
): Promise<void> {
	const parent = path.dirname(filePath);
	if (!fs.existsSync(parent)) {
		await fs.promises.mkdir(parent, { recursive: true });
	}
	await fs.promises.writeFile(filePath, content);
}

async function copyAssetsFile(from: string, to: string): Promise<void> {
	const dirName = path.dirname(to);
	if (!fs.existsSync(dirName)) {
		await fs.promises.mkdir(dirName);
	}
	await fs.promises.copyFile(from, to);
}

export {
	assetsExtensions,
	copyAssetsFile,
	fontExtensions,
	imageExtensions,
	isValidDir,
	liquidExtensions,
	loadAssetsFiles,
	loadSourceFiles,
	markdownExtensions,
	mediaExtensions,
	scriptExtensions,
	sourceExtensions,
	writeFileSafe,
};
