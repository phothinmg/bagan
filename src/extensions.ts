// File extensions recognized as Markdown, mirroring the (https://github.com/sindresorhus/markdown-extensions)
const markdownExtensions = [
  ".md",
  ".markdown",
  ".mdown",
  ".mkdn",
  ".mkd",
  ".mdwn",
  ".mkdown",
  ".ron",
];
const liquidExtensions = [".html", ".liquid"];

const sourceExtensions = [...markdownExtensions, ...liquidExtensions];

const scriptExtensions = [".js", ".css", ".map"];
const mediaExtensions = [".mp3", ".wav", ".ogg", ".mp4", ".webm"];
const fontExtensions = [".woff", ".woff2", ".ttf", ".eot"];
const imageExtensions = [
  ".png",
  ".jpg",
  ".jpeg",
  ".gif",
  ".svg",
  ".webp",
  ".avif",
  ".ico",
  ".bmp",
  ".tiff",
];
const assetsExtensions = [
  ".json",
  ".webmanifest",
  ...imageExtensions,
  ...scriptExtensions,
  ...mediaExtensions,
  ...fontExtensions,
];

export {
  assetsExtensions,
  fontExtensions,
  imageExtensions,
  liquidExtensions,
  markdownExtensions,
  mediaExtensions,
  scriptExtensions,
  sourceExtensions,
};
