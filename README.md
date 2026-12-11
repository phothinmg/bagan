# Bagan SSG

Bagan is a configurable static-site generator with a development server. It
builds pages from your site content, data, and theme, and copies static assets
to the generated site.

## Requirements

Bagan is distributed as an npm package and CLI. Its peer dependencies are
`peisar`, `peisar-liquid`, `peisar-sass`, `peisar-utils`, and `pagefind`.
Install Bagan and the peer dependencies in your site project:

```sh
npm install bagan peisar peisar-liquid peisar-sass peisar-utils pagefind
```

## Quick start

Create `site.config.ts` in your project root:

```ts
export default {
	title: "My Site",
	description: "A site built with Bagan",
	author: "Your Name",
};
```

Add your content under `source/`, static files under `public/`, and templates,
includes, Sass, and theme data under `theme/`. Then start the development server:

```sh
npx bagan
```

The server runs at `http://127.0.0.1:3838` by default and watches site content,
data, and assets for changes. To generate a production site, run:

```sh
npx bagan build
```

The generated site is written to `_site/` by default.

## Project layout

| Path              | Purpose                                                             |
| ----------------- | ------------------------------------------------------------------- |
| `site.config.ts`  | Site metadata, paths, theme, and development server settings        |
| `source/`         | Pages and other source content                                      |
| `data/`           | Site-wide data files (`.yml`, `.yaml`, `.json`, `.csv`, and `.tsv`) |
| `public/`         | Static assets copied to the output                                  |
| `theme/layouts/`  | Page layouts                                                        |
| `theme/includes/` | Reusable template fragments                                         |
| `theme/sass/`     | Sass stylesheets                                                    |
| `theme/data/`     | Theme-provided data, overridden by matching site data               |
| `_site/`          | Generated output                                                    |
| `.site_cache/`    | Build cache                                                         |

These paths are defaults and can be changed in `site.config.ts`. For example:

```ts
export default {
	title: "My Site",
	sourceDir: "content",
	assetsDir: "static",
	dataDir: "site-data",
	outDir: "dist-site",
	devServer: {
		host: "127.0.0.1",
		port: 3838,
	},
	theme: {
		type: "local",
		layoutsDir: "theme/layouts",
		includesDir: "theme/includes",
		assetsDir: "theme/assets",
		dataDir: "theme/data",
		sassDir: "theme/sass",
	},
};
```

## Developing Bagan

To build the package from this repository:

```sh
npm install
npm run build
```
