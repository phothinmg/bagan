import fs from "node:fs";
import path from "node:path";
import type { ResolvedSite } from "./config/site.js";
import { siteDefault } from "./defaults.js";

async function updateGitignore(
  site: Pick<ResolvedSite, "outDir" | "cacheDir">,
) {
  const root = path.resolve(siteDefault.root);
  const gitignorePath = path.join(root, ".gitignore");
  let contents = "";

  try {
    contents = await fs.promises.readFile(gitignorePath, "utf8");
  } catch (error) {
    if (
      !(error instanceof Error) ||
      !("code" in error) ||
      error.code !== "ENOENT"
    ) {
      throw error;
    }
  }

  const existingEntries = new Set(
    contents
      .split(/\r?\n/)
      .map((line) => line.trim().replace(/^\/+|\/+$/g, "")),
  );
  const entries = [site.outDir, site.cacheDir]
    .map((directory) => {
      const relative = path.relative(root, path.resolve(directory));
      if (
        !relative ||
        relative === ".." ||
        relative.startsWith(`..${path.sep}`) ||
        path.isAbsolute(relative)
      ) {
        return undefined;
      }
      return relative.split(path.sep).join("/");
    })
    .filter((entry): entry is string => entry !== undefined);
  const additions = [...new Set(entries)].filter(
    (entry) => !existingEntries.has(entry),
  );

  if (additions.length > 0) {
    const separator = contents && !contents.endsWith("\n") ? "\n" : "";
    await fs.promises.writeFile(
      gitignorePath,
      `${contents}${separator}${additions.map((entry) => `/${entry}/`).join("\n")}\n`,
    );
  }
}

export { updateGitignore };
