import type { Site } from "./dist/index.mjs";

const config: Site = {
  title: "Pho Thin",
  description: "Pho Thin Maung's personal site",
  author: "Pho Thin Maung",
  nav_links: [
    {
      text: "Home",
      link: "/",
    },
    {
      text: "Blog",
      link: "/blog",
    },
    {
      text: "Projects",
      link: "/#projects",
    },
    {
      text: "Crafts",
      link: "/#crafts",
    },
  ],
};

export default config;
