#!/usr/bin/env node

import { SiteBuilder } from "../dist/index.mjs";

const command = process.argv[2] ?? "dev";
const builder = new SiteBuilder();

if (command === "build") {
  await builder.build();
} else if (command === "dev") {
  await builder.dev();
} else {
  throw new Error(`Unknown command "${command}". Use "build" or "dev".`);
}
