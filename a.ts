import { convert } from "ts2rs";

const result = await convert({
  entryFile: "./src/tree/nodes.ts",
  outputPath: "./rs/nodes.rs", // optional
});
