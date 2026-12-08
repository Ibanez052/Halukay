// Runs in <head> so the saved light/dark theme is applied before the page paints (no flash).
(function () {
  var theme = 'light';
  try { theme = localStorage.getItem('halukay.theme') || 'light'; } catch (e) {}
  document.documentElement.setAttribute('data-bs-theme', theme);
})();
