export default function (eleventyConfig) {
  // Copy static assets
  eleventyConfig.addPassthroughCopy("src/assets");
  eleventyConfig.addPassthroughCopy("src/favicon.ico");

  // Copy app manifests and service workers
  eleventyConfig.addPassthroughCopy("src/notes/manifest.json");
  eleventyConfig.addPassthroughCopy("src/notes/sw.js");
  eleventyConfig.addPassthroughCopy("src/notes/icons");
  eleventyConfig.addPassthroughCopy("src/todo/manifest.json");
  eleventyConfig.addPassthroughCopy("src/todo/sw.js");
  eleventyConfig.addPassthroughCopy("src/todo/icons");
  eleventyConfig.addPassthroughCopy("src/media/manifest.json");
  eleventyConfig.addPassthroughCopy("src/media/sw.js");
  eleventyConfig.addPassthroughCopy("src/media/icons");
  eleventyConfig.addPassthroughCopy("src/habits/manifest.json");
  eleventyConfig.addPassthroughCopy("src/habits/sw.js");
  eleventyConfig.addPassthroughCopy("src/habits/icons");

  // Filters
  eleventyConfig.addFilter("readableDate", (dateObj) => {
    return dateObj.toLocaleDateString("en-US", {
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  });

  // Collections
  eleventyConfig.addCollection("posts", (collection) => {
    return collection.getFilteredByTag("posts").reverse();
  });

  return {
    dir: {
      input: "src",
      output: "_site",
      includes: "_includes",
      data: "_data",
      layoutDir: "_includes/layouts",
    },
    templateFormats: ["njk", "md", "html", "liquid"],
    htmlTemplateEngine: "njk",
    markdownTemplateEngine: "njk",
  };
}
