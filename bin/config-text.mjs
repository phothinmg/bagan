const configText = (isEsm = true) => {
  const exportedText = isEsm ? "export default site" : "module.exports = site";

  return `/**
 * @type {import("bagan").Site}
 */
const site = {
	// Site metadata.
	title: "SSG Site",
	// description: "",
	// author: "",
	// baseUrl: "/",

	// Theme configuration (required). Paths are relative to the project root.
	theme: {
		type: "local",
		layoutsDir: "theme/layouts",
		includesDir: "theme/includes",
	},

	// Project directories.
	// sourceDir: "source",
	// assetsDir: "public",
	// dataDir: "data",
	// outDir: "_site",
	// cacheDir: ".site_cache",

	// Development server.
	// devServer: {
	// 	host: "127.0.0.1",
	// 	port: 3838,
	// },

	// Custom Bagan plugins.
	// plugins: [],
};
${exportedText}
`;
};

export { configText };
