const siteDefault = {
	root: process.cwd(),
	siteTitle: "SSG Site",
	siteDescription: "",
	siteAuthor: "",
	localThemeDir: "theme",
	layoutsDirName: "layouts",
	includesDirName: "includes",
	assetsDirName: "assets",
	dataDirName: "data",
	sassDirName: "sass",
	siteSourceDirName: "source",
	siteAssetsDirName: "public",
	siteOutDirName: "_site",
	siteCacheDirName: ".site_cache",
	siteBaseUrl: "/",
	ignores: ["node_modules", "README.md", ".skills", ".agents"],
};

type SiteDefault = typeof siteDefault;

export type { SiteDefault };
export { siteDefault };
