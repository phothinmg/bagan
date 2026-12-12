import type { SitePlugin } from "../config/index.js";

const relativeUrl: SitePlugin = {
  type: "liquid",
  fn(site) {
    return (liquid) => {
      liquid.registerFilter("relative_url", async (input) => {
        if (site.baseUrl === "/" || site.baseUrl === undefined) {
          return input;
        } else {
          if (input === "/") {
            return `/${site.baseUrl}`;
          } else {
            return `/${site.baseUrl}${input}`;
          }
        }
      });
    };
  },
};

const parseJson: SitePlugin = {
  type: "liquid",
  fn(_site) {
    return (liquid) => {
      liquid.registerFilter("parse_json", async (input) => {
        if (typeof input === "string") {
          return JSON.parse(input);
        }
        return input;
      });
    };
  },
};

const strDate: SitePlugin = {
  type: "liquid",
  fn(_site) {
    return (liquid) => {
      liquid.registerFilter("str_date", async (input) => {
        const isoDateRegex = /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12][0-9]|3[01])$/;
        if (isoDateRegex.test(input)) {
          const d = new Date(input);
          return d.toLocaleDateString("en-US", {
            day: "2-digit",
            month: "short",
            year: "numeric",
          });
        }
        return input;
      });
    };
  },
};

const pagefindConfig: SitePlugin = {
  type: "liquid",
  fn(site) {
    return (liquid) => {
      liquid.registerTag("pagefind_config", () => {
        const bundle_path =
          site.baseUrl === "/" ? "/pagefind/" : `/${site.baseUrl}/pagefind/`;
        const base_url = site.baseUrl === "/" ? "/" : `/${site.baseUrl}`;

        return `<pagefind-config bundle-path="${bundle_path}" base-url="${base_url}"></pagefind-config>`;
      });
    };
  },
};

export { parseJson, relativeUrl, strDate, pagefindConfig };
