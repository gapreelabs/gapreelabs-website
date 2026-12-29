export default function (config) {
  config.addPassthroughCopy('src/assets');
  config.addPassthroughCopy('src/favicon.ico');
  config.addPassthroughCopy('src/robots.txt');
  config.addGlobalData('year', () => new Date().getFullYear());
  config.addGlobalData('layout', 'base.njk');
  // Fills {extensions}, {simulator}, {projects} and {tools} in a text with Gapify's numbers (src/_data/gapify.js).
  config.addFilter('nums', (text, n) => String(text ?? '').replace(/\{(extensions|simulator|projects|tools)\}/g, (m, k) => (n && n[k] != null ? n[k] : m)));

  return {
    dir: { input: 'src', output: '_site' },
    htmlTemplateEngine: 'njk',
    markdownTemplateEngine: 'njk',
  };
}
