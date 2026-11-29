/* Anti-flash theme bootstrap. Loaded as an external classic script (not inline) because the server's
   CSP is script-src 'self'. Must stay in step with src/theme.ts (same key, default dark). */
(function () {
  var theme = 'dark';
  try {
    if (localStorage.getItem('quotation.theme') === 'light') theme = 'light';
  } catch (e) {}
  document.documentElement.setAttribute('data-theme', theme);
})();
