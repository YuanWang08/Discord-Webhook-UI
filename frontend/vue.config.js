const { defineConfig } = require("@vue/cli-service");

// PUBLIC_PATH lets the GitHub Pages workflow inject a subpath like /repo-name/
// without affecting local dev (defaults to "/"). Use "./" as a last resort if
// you want fully relative asset URLs (note: breaks service-worker registration).
const publicPath = process.env.PUBLIC_PATH || "/";

module.exports = defineConfig({
  transpileDependencies: true,
  publicPath,
  pwa: {
    workboxOptions: {
      exclude: [/\.map$/, /^manifest.*\.js$/, /^config\.json$/],
    },
  },
});
