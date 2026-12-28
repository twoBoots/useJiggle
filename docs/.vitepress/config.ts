import { fileURLToPath, URL } from "node:url";
import { defineConfig } from "vitepress";

export default defineConfig({
  title: "useJiggle",
  description:
    "Vue 3 composable (useJiggle) for reactive oscillation-based phone jiggle and rage-shake detection.",
  base: "/useJiggle/",
  cleanUrls: true,
  themeConfig: {
    nav: [
      { text: "Guide", link: "/guide/getting-started" },
      { text: "API", link: "/guide/api" },
      { text: "Examples", link: "/guide/examples" },
      { text: "Playground", link: "/playground" },
    ],
    sidebar: [
      {
        text: "Guide",
        items: [
          { text: "Getting Started", link: "/guide/getting-started" },
          { text: "API Reference", link: "/guide/api" },
          { text: "iOS Permissions & SSR", link: "/guide/ios-and-ssr" },
          { text: "Examples & Recipes", link: "/guide/examples" },
        ],
      },
      {
        text: "Interactive",
        items: [{ text: "Live Playground", link: "/playground" }],
      },
    ],
    socialLinks: [{ icon: "github", link: "https://github.com/twoBoots/useJiggle" }],
  },
  vite: {
    resolve: {
      alias: {
        jigggle: fileURLToPath(new URL("../../src/index.ts", import.meta.url)),
      },
    },
  },
});
