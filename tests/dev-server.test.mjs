import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { mkdtemp, mkdir, rm, writeFile } from "node:fs/promises";
import net from "node:net";
import os from "node:os";
import path from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const cli = fileURLToPath(new URL("../bin/bagan.mjs", import.meta.url));

async function availablePort() {
  const server = net.createServer();
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  const port = server.address().port;
  await new Promise((resolve, reject) =>
    server.close((error) => (error ? reject(error) : resolve())),
  );
  return port;
}

test("serves nested pages and assets with URL separators", { timeout: 90000 }, async (t) => {
  const root = await mkdtemp(path.join(os.tmpdir(), "bagan test #"));
  let child;
  t.after(async () => {
    if (child && child.exitCode === null && child.signalCode === null) {
      const exited = once(child, "exit");
      child.kill();
      await exited;
    }
    await rm(root, { recursive: true, force: true });
  });

  const files = {
    "package.json": JSON.stringify({ type: "commonjs" }),
    "theme/layouts/default.html": "<html><body>{{ content }}</body></html>",
    "theme/includes/placeholder.html": "",
    "source/index.html": '---\nlayout: default\n---\nRoot page <div id="crafts">Crafts</div>',
    "source/about.html": "---\nlayout: default\n---\nAbout page",
    "source/docs/guide/index.html": "---\nlayout: default\n---\nGuide index",
    "source/docs/guide/topic.html": "---\nlayout: default\n---\nGuide topic",
    "source/docs/my guide/topic.html": "---\nlayout: default\n---\nSpaced topic",
    "public/js/nested/app.js": "console.log('nested script');",
    "public/images/nested/icon.svg": "<svg></svg>",
    "public/images/my icons/icon.svg": "<svg>spaced</svg>",
  };
  const port = await availablePort();
  files["site.config.cjs"] =
    `module.exports = { baseUrl: "foo", devServer: { port: ${port} } };`;
  for (const [name, content] of Object.entries(files)) {
    const target = path.join(root, ...name.split("/"));
    await mkdir(path.dirname(target), { recursive: true });
    await writeFile(target, content);
  }

  child = spawn(process.execPath, [cli, "dev"], {
    cwd: root,
    stdio: ["ignore", "pipe", "pipe"],
  });
  let output = "";
  const ready = new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`Server did not start:\n${output}`)), 60000);
    const onData = (chunk) => {
      output += chunk.toString();
      if (output.includes("Dev server is running at")) {
        clearTimeout(timer);
        resolve();
      }
    };
    child.stdout.on("data", onData);
    child.stderr.on("data", onData);
    child.once("error", (error) => {
      clearTimeout(timer);
      reject(error);
    });
    child.once("exit", (code, signal) => {
      clearTimeout(timer);
      reject(new Error(`Server exited (${code ?? signal}):\n${output}`));
    });
  });
  await ready;

  for (const [url, expected] of [
    ["/foo", "Root page"],
    ["/foo/", 'id="crafts"'],
    ["/foo/#crafts", 'id="crafts"'],
    ["/foo/about", "About page"],
    ["/foo/docs/guide", "Guide index"],
    ["/foo/docs/guide/topic", "Guide topic"],
    ["/foo/docs/my%20guide/topic", "Spaced topic"],
    ["/foo/js/nested/app.js", "nested script"],
    ["/foo/images/nested/icon.svg", "<svg></svg>"],
    ["/foo/images/my%20icons/icon.svg", "<svg>spaced</svg>"],
  ]) {
    const response = await fetch(`http://127.0.0.1:${port}${url}`);
    assert.equal(response.status, 200, `${url} should be served`);
    assert.match(await response.text(), new RegExp(expected), url);
  }
});
