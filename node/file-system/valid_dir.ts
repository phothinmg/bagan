import fs from "node:fs";
import path from "node:path";
import tcolor from "@suseejs/color";

const directoryWarnings = new Map<string, string>();

function warnDirectory(
	dir: string,
	message: string,
	condition: string,
	warning: string,
): void {
	const key = `${message}:${path.resolve(dir)}`;
	if (directoryWarnings.get(key) !== condition) {
		console.warn(warning);
	}
	directoryWarnings.set(key, condition);
}

function isValidDir(dir: string, required = false, message = ""): boolean {
	let result = true;
	const exists = fs.existsSync(dir);
	const warningKey = `${message}:${path.resolve(dir)}`;
	if (!exists) {
		if (required) {
			console.error(
				`[${tcolor.magenta("error")}]: ${message} ${tcolor.cyan(dir)} is required but does not exist.`,
			);
			process.exit(1);
		} else {
			warnDirectory(
				dir,
				message,
				"missing",
				`[${tcolor.yellow("warning")}]: ${message} ${tcolor.cyan(dir)} does not exist.`,
			);
		}
		result = false;
	} else {
		const stat = fs.statSync(dir);
		if (!stat.isDirectory()) {
			if (required) {
				console.error(
					`[${tcolor.magenta("error")}]: ${message} ${tcolor.cyan(dir)} must be a directory.`,
				);
				process.exit(1);
			} else {
				warnDirectory(
					dir,
					message,
					"not-directory",
					`[${tcolor.yellow("warning")}]: ${message} ${tcolor.cyan(dir)} is not a directory.`,
				);
			}
			result = false;
		} else {
			const entries = fs.readdirSync(dir);
			if (entries.length === 0) {
				if (required) {
					console.error(
						`[${tcolor.magenta("error")}]: ${message} ${tcolor.cyan(dir)} is empty; at least one entry is required.`,
					);
					process.exit(1);
				} else {
					warnDirectory(
						dir,
						message,
						"empty",
						`[${tcolor.yellow("warning")}]: ${message} ${tcolor.cyan(dir)} is empty.`,
					);
				}
				result = false;
			}
		}
	}

	if (result) {
		directoryWarnings.delete(warningKey);
	}

	return result;
}

export { isValidDir };
