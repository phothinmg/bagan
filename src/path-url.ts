import path from "node:path";

function pathToUrlPath(filePath: string): string {
	return filePath.split(path.sep).join("/");
}

export { pathToUrlPath };
