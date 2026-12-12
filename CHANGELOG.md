# Changelog

All notable changes to this project are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [2.0.2] 2026-12-12

### Added

- Add the `pagefindSearch` site option to enable or disable Pagefind search generation, and a `pagefind_config` Liquid tag for configuring search paths.

### Fixed

- Make the development server serve pages and assets under the configured `baseUrl`, including root pages and paths with trailing slashes.
- Include the configured `baseUrl` in the `relative_url` filter's root URL.

## [2.0.1] 2026-12-11

### Added

- Add the `bagan init` command to generate `site.config.mjs` for ESM projects or `site.config.cjs` for CommonJS projects, based on the `type` field in `package.json`.

## [2.0.0] 2026-12-11

### Notes

- This is initial release

