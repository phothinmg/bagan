import fs from "node:fs";
import path from "node:path";
import { yaml } from "peisar-utils";
import type { ResolvedSite } from "./config/index.js";

export type DataObject = Record<string, unknown>;
const dataExtensions = new Set([".yml", ".yaml", ".json", ".csv", ".tsv"]);

/**
 * Parses delimited text into objects keyed by the first row's headers.
 *
 * Quoted fields may contain delimiters, line breaks, and escaped quotes.
 * Rows with no non-empty cells are omitted.
 */
function parseDelimited(
  content: string,
  delimiter: string,
): {
  [k: string]: string;
}[] {
  const rows: string[][] = [];
  let row: string[] = [];
  let value = "";
  let quoted = false;

  for (let i = 0; i < content.length; i++) {
    const char = content[i];
    if (quoted) {
      if (char === '"' && content[i + 1] === '"') {
        value += '"';
        i++;
      } else if (char === '"') {
        quoted = false;
      } else {
        value += char;
      }
    } else if (char === '"' && value.length === 0) {
      quoted = true;
    } else if (char === delimiter) {
      row.push(value);
      value = "";
    } else if (char === "\n" || char === "\r") {
      if (char === "\r" && content[i + 1] === "\n") i++;
      row.push(value);
      if (row.some((cell) => cell.length > 0)) rows.push(row);
      row = [];
      value = "";
    } else {
      value += char;
    }
  }

  if (quoted) {
    throw new Error("Unterminated quoted field in data file");
  }
  if (row.length > 0 || value.length > 0) {
    row.push(value);
    if (row.some((cell) => cell.length > 0)) rows.push(row);
  }

  const [headers, ...records] = rows;
  if (!headers) return [];
  return records.map((record) =>
    Object.fromEntries(
      headers.map((header, index) => [header, record[index] ?? ""]),
    ),
  );
}
/**
 * Loads and parses a supported data file.
 *
 * YAML files are loaded from their path; JSON and delimited files are read as
 * UTF-8. Delimited files use tabs for TSV and commas otherwise.
 *
 */
async function loadDataFile(filePath: string): Promise<unknown> {
  const extension = path.extname(filePath).toLowerCase();
  if (extension === ".yml" || extension === ".yaml") {
    return yaml.loadYaml(filePath);
  }

  const content = await fs.promises.readFile(filePath, "utf8");
  if (extension === ".json") return JSON.parse(content);
  return parseDelimited(content, extension === ".tsv" ? "\t" : ",");
}
/**
 * Recursively loads supported data files into an object.
 *
 * Directory and file entries are processed by name in ascending order.
 * Nested directories become nested objects, and file extensions are removed
 * from their keys. Missing or undefined directories are ignored.
 *
 */
async function loadDataDirectory(dir: string | undefined, target: DataObject) {
  if (!dir || !fs.existsSync(dir)) return;

  const entries = await fs.promises.readdir(dir, { withFileTypes: true });
  entries.sort((a, b) => a.name.localeCompare(b.name));
  for (const entry of entries) {
    const entryPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      const current = target[entry.name];
      const nested =
        current && typeof current === "object" && !Array.isArray(current)
          ? current
          : {};
      target[entry.name] = nested;
      await loadDataDirectory(entryPath, nested as DataObject);
      continue;
    }

    const extension = path.extname(entry.name).toLowerCase();
    if (!entry.isFile() || !dataExtensions.has(extension)) continue;
    const key = path.basename(entry.name, path.extname(entry.name));
    target[key] = await loadDataFile(entryPath);
  }
}

async function getDataFiles(site: ResolvedSite) {
  const siteDataDir = site.dataDir;
  const themeDataDir = site.theme.dataDir;
  const siteDataFiles: string[] = [];
  const themeDataFiles: string[] = [];
  if (!(!siteDataDir || !fs.existsSync(siteDataDir))) {
    const files = await fs.promises.readdir(siteDataDir, {
      recursive: true,
      withFileTypes: true,
    });
    const entries = files
      .filter((f) => f.isFile())
      .filter((d) => dataExtensions.has(path.extname(d.name)));
    for (const entry of entries) {
      const filePath = path.join(entry.parentPath, entry.name);
      siteDataFiles.push(filePath);
    }
  }

  if (!(!themeDataDir || !fs.existsSync(themeDataDir))) {
    const files = await fs.promises.readdir(themeDataDir, {
      recursive: true,
      withFileTypes: true,
    });
    const entries = files
      .filter((f) => f.isFile())
      .filter((d) => dataExtensions.has(path.extname(d.name)));
    for (const entry of entries) {
      const filePath = path.join(entry.parentPath, entry.name);
      themeDataFiles.push(filePath);
    }
  }

  return { siteDataFiles, themeDataFiles };
}
/**
 * Loads site data from the theme and site data directories.
 *
 * Site data is loaded after theme data, so matching keys in the site directory
 * override values loaded from the theme directory.
 */
async function loadData(site: ResolvedSite): Promise<DataObject> {
  const data = {} as DataObject;
  await loadDataDirectory(site.theme.dataDir, data);
  await loadDataDirectory(site.dataDir, data);
  return data;
}

export { getDataFiles, loadData };
