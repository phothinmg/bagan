# Bagan

Bagan is a configurable static-site generator for building HTML websites from
Markdown and Liquid templates. It includes a development server with live
rebuilds, Sass compilation, and optional Pagefind search.

> **Status:** Bagan is under active development. Configuration and behavior may
> change between releases.

## Requirements

- Node.js (the project is tested with Node.js 24)
- npm

## Quick start

Create a project and install Bagan with its required integrations:

```sh
mkdir my-site
cd my-site
npm init -y
npm install bagan 
```

Generate a starter configuration and start the development server:

```sh
npx bagan init
npx bagan dev
```

The server runs at `http://127.0.0.1:3838` by default. Add pages to `source/`;
the development server rebuilds the site when source, data, or public assets
change.

To generate a production site, run:

```sh
npx bagan build
```

The generated site is written to `_site/` by default.

## Configuration

`bagan init` creates `site.config.mjs` when your `package.json` has
`"type": "module"`, and `site.config.cjs` otherwise. Edit the generated file to
set site details and customize paths. For example:

```js
const site = {
	title: "My Site",
	description: "A short description of my site",
	author: "Site Author",
	baseUrl: "/",
	pagefindSearch: true,
	devServer: {
		host: "127.0.0.1",
		port: 3838,
	},
};

export default site;
```

For a CommonJS project, replace the final line with
`module.exports = site;`. The title, description, author, base URL, directories,
development server, and search setting are configurable. Defaults include:

| Setting                 | Default         |
| ----------------------- | --------------- |
| `title`                 | `"SSG Site"`    |
| `description`, `author` | `""`            |
| `baseUrl`               | `"/"`           |
| `sourceDir`             | `"source"`      |
| `assetsDir`             | `"public"`      |
| `dataDir`               | `"data"`        |
| `outDir`                | `"_site"`       |
| `cacheDir`              | `".site_cache"` |
| `devServer.host`        | `"127.0.0.1"`   |
| `devServer.port`        | `3838`          |
| `pagefindSearch`        | `true`          |

## Project structure

```text
my-site/
├── data/                 # Data files used by templates
├── public/               # Static files copied to the output
├── source/               # Markdown and Liquid/HTML pages
├── theme/
│   ├── includes/         # Reusable template fragments
│   ├── layouts/          # Page layouts
│   └── sass/             # Sass stylesheets
└── site.config.mjs       # Site configuration (or site.config.cjs)
```

The build output (`_site/`) and cache (`.site_cache/`) are generated
automatically.

## Development

```sh
npm install
npm test       # Build and run the development-server tests
npm run build  # Build the package
npm run lint   # Check and format source files with Biome
```

## License

Bagan is released under the [Apache License 2.0](LICENSE).
