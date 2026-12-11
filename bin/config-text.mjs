const configText = (isEsm = true) => {
  const exportedText = isEsm ? "export default site" : "module.exports = site";

  return `/**
 * @type {import("bagan").Site}
 */
const site = {
 // Title of your site (optional, default: SSG Site), uncomment next line to set it.
 //title: "SSG Site",
 // Short description of your site (optional, default: ""), uncomment next line to set it.
 //description: "",
 // Name of site author (optional, default: ""), uncomment next line to set it.
 //author: "",
}
${exportedText}
  `;
};

export { configText };
