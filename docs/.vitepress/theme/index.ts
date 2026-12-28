import type { Theme } from "vitepress";
import DefaultTheme from "vitepress/theme";
import JigglePlayground from "../../components/JigglePlayground.vue";

const theme: Theme = {
  extends: DefaultTheme,
  enhanceApp({ app }) {
    app.component("JigglePlayground", JigglePlayground);
  },
};

export default theme;
