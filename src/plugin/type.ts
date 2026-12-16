import type { peisar } from "peisar";
import type { PeisarLiquidPlugin } from "peisar-liquid";
import type { ResolvedConfig } from "../config/site.js";

type LocalPlugin = {
  type: "local";
  markdown?: (site: ResolvedConfig) => peisar.PeisarPlugin[];
  liquid?: (site: ResolvedConfig) => PeisarLiquidPlugin;
};
