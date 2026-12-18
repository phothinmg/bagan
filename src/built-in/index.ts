import type { BaganPlugin } from "../config/site.js";
import { liquidPlugins } from "./liquid.js";

export const builtInPlugins: BaganPlugin[] = [liquidPlugins];
