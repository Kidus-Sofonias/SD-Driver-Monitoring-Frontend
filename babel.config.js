module.exports = function (api) {
  api.cache(true);
  return {
    presets: [
      // three.js-adjacent deps (drei -> zustand devtools) ship `import.meta.env`
      // in their dist; Metro serves the web bundle as a classic script, so
      // polyfill import.meta to avoid a parse error.
      ["babel-preset-expo", { unstable_transformImportMeta: true }],
    ],
  };
};
