(function () {
  let theme;
  try {
    theme = localStorage.getItem('assessment-theme');
  } catch {
    // Use the system theme when storage is unavailable.
  }
  document.documentElement.dataset.theme =
    theme === 'dark' || theme === 'light'
      ? theme
      : matchMedia('(prefers-color-scheme: dark)').matches
        ? 'dark'
        : 'light';
})();
