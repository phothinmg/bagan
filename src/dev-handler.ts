import fs from "node:fs";
import type http from "node:http";
import type { Tree } from "./tree.js";
import type { ResolvedSite } from "./config/site.js";

type DevHandlerCallback = (
  req: http.IncomingMessage,
  res: http.ServerResponse,
) => Promise<void>;

const html_404 = (site: ResolvedSite) => {
  const home_url = site.baseUrl === "/" ? "/" : `/${site.baseUrl}`;
  const html404 = `
<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>404</title>
    <style>
      main {
        position: absolute;
        top: 50%;
        left: 50%;
        transform: translate(-50%, -50%);
        color: #888;
        text-align: center;
      }
      a {
        text-decoration: none;
        padding: 7px;
        border: 1px solid #888;
        color: #888;
      }
    </style>
  </head>
  <body>
    <main>
      <h1>404 Not Found</h1>
      <br />
      <a href="${home_url}">Home</a>
    </main>
  </body>
</html>
`;
  return html404;
};

const liveReloadScript = `<script>(() => {
  const events = new EventSource("/__dev/events");
  events.addEventListener("reload", () => window.location.reload());
})();</script>`;

const devHandler = (tree: Tree, site: ResolvedSite): DevHandlerCallback => {
  const objs = tree.filter((t) => t.type !== "sass-css-map");
  return async (req, res) => {
    if (req.method !== "GET" && req.method !== "HEAD") {
      res.writeHead(405, { Allow: "GET, HEAD" }).end();
      return;
    }
    let res_content = null;
    let isHtml = false;
    let statusCode = 200;
    let headers: http.OutgoingHttpHeaders = {};
    try {
      const pathname = decodeURIComponent(
        new URL(req.url ?? "/", "http://localhost").pathname,
      );
      const normalizedPathname =
        pathname.length > 1 ? pathname.replace(/\/+$/, "") : pathname;
      const found = objs.find((obj) => {
        const normalizedSlug =
          obj.slug.length > 1 ? obj.slug.replace(/\/+$/, "") : obj.slug;
        return normalizedSlug === normalizedPathname;
      });
      if (!found) {
        statusCode = 404;
        headers = {
          "Content-Type": "text/html; charset=utf-8",
        };
        res_content = html_404(site);
        isHtml = true;
      } else {
        switch (found.type) {
          case "assets":
            res_content = await fs.promises.readFile(found.inputFilePath);
            break;
          case "sass-css":
            res_content = found.raw;
            break;
          case "source":
            res_content = found.content;
            break;
          case "script":
            res_content = found.raw;
            break;
          case "pagefind":
            res_content = found.content;
            break;
        }
        isHtml = found.mimeType?.startsWith("text/html") ?? false;
        headers = {
          "Content-Type": found.mimeType ?? "application/octet-stream",
        };
      }
    } catch {
      res.writeHead(400).end("Bad Request");
      return;
    }

    if (res_content === null) {
      res.writeHead(403).end("Forbidden");
      return;
    } else {
      if (isHtml && typeof res_content === "string") {
        const bodyEnd = res_content.search(/<\/body\s*>/i);
        res_content =
          bodyEnd === -1
            ? `${res_content}\n${liveReloadScript}`
            : `${res_content.slice(0, bodyEnd)}${liveReloadScript}${res_content.slice(bodyEnd)}`;
      }
      res.writeHead(statusCode, headers);
      res.end(res_content);
    }
  };
};

export type { DevHandlerCallback };
export { devHandler };
