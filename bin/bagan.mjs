#!/usr/bin/env node

import { writeFile, unlink } from "node:fs/promises";
import { existsSync } from "node:fs";
import tcolor from "@suseejs/color";
import { SiteBuilder } from "../dist/index.mjs";
import { configText } from "./config-text.mjs";
import { createRequire } from "node:module";
import path from "node:path";
const require = createRequire(import.meta.url);

const pkgFile = path.resolve(process.cwd(), "package.json");
const pkg = require(pkgFile);
/**
 * @type {"module"|"commonjs"|undefined}
 */
const pkgType = pkg.type;

const isEsm = pkgType === "module";

const configFileName = isEsm ? "site.config.mjs" : "site.config.cjs";
const configFilePath = path.resolve(process.cwd(), configFileName);

const command = process.argv[2] ?? "init";
const builder = new SiteBuilder();

if (command === "build") {
  await builder.build();
} else if (command === "dev") {
  await builder.dev();
} else if (command === "init") {
  if (existsSync(configFilePath)) {
    await unlink(configFilePath);
  }
  const txt = configText(isEsm);
  await writeFile(configFilePath, txt);
} else {
  throw new Error(
    `[${tcolor.magenta("error")}] : Unknown command "${command}". Use ${tcolor.cyan("build")},${tcolor.cyan("dev")} or ${tcolor.cyan("init")}.`,
  );
}
