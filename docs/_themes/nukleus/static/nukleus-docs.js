(function () {
  var root = document.documentElement;
  var themeBtn = document.getElementById('nu-theme-toggle');
  var menuBtn = document.getElementById('nu-menu-toggle');
  var sidebar = document.getElementById('nu-sidebar');

  function syncThemeLabel() {
    if (!themeBtn) return;
    var isDark = root.getAttribute('data-theme') === 'dark';
    themeBtn.textContent = isDark ? 'LIGHT' : 'DARK';
  }

  syncThemeLabel();

  if (themeBtn) {
    themeBtn.addEventListener('click', function () {
      var next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      root.setAttribute('data-theme', next);
      root.classList.toggle('dark', next === 'dark');
      try {
        localStorage.setItem('nu-theme', next);
      } catch (e) {}
      syncThemeLabel();
    });
  }

  if (menuBtn && sidebar) {
    menuBtn.addEventListener('click', function () {
      var open = sidebar.classList.toggle('is-open');
      menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
  }
})();
