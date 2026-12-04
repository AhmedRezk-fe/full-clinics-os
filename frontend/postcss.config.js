// PostCSS pipeline — WITHOUT this file Tailwind never ran: `next build`
// passed `@tailwind` directives and `@apply` rules through to the browser
// verbatim (built CSS was 3 KB of raw directives), so every page rendered
// as unstyled HTML. This was the real root cause of the "bare" look —
// deeper than the content globs fixed in §3.0.
module.exports = {
  plugins: {
    tailwindcss: {},
    autoprefixer: {},
  },
};
