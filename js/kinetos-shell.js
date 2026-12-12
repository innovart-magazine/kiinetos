(function () {
  const yearEl = document.getElementById('currentYear');
  if (yearEl) {
    yearEl.textContent = new Date().getFullYear();
  }

  const themeToggle = document.getElementById('themeToggle');
  const themeIcon = document.getElementById('themeIcon');
  const iconMoon = document.getElementById('iconMoon');
  const iconSun = document.getElementById('iconSun');
  const themeLabel = document.getElementById('themeLabel');

  function applyThemeUI(isLight) {
    document.documentElement.classList.toggle('dark', !isLight);
    document.documentElement.classList.toggle('light-mode', isLight);
    if (document.body) {
      document.body.classList.toggle('light-mode', isLight);
    }
    if (iconMoon && iconSun) {
      iconMoon.style.display = isLight ? 'none' : 'inline';
      iconSun.style.display = isLight ? 'inline' : 'none';
    } else if (themeIcon) {
      themeIcon.textContent = isLight ? 'light_mode' : 'dark_mode';
    }
    if (themeLabel) themeLabel.textContent = isLight ? 'Claro' : 'Oscuro';
  }

  applyThemeUI(localStorage.getItem('kinetos-theme') === 'light');

  if (themeToggle) {
    themeToggle.addEventListener('click', function () {
      const nextIsLight = document.documentElement.classList.contains('dark');
      localStorage.setItem('kinetos-theme', nextIsLight ? 'light' : 'dark');
      applyThemeUI(nextIsLight);
    });
  }

  // Tabs (used on innovart.html)
  const tabBtns = document.querySelectorAll('.innovart-tab');
  if (tabBtns.length) {
    const tabInst = document.getElementById('tab-institucional');
    const tabEst = document.getElementById('tab-estrategia');
    const activeClasses = [
      'bg-light-primary-container',
      'dark:bg-dark-primary-container',
      'text-light-on-primary-container',
      'dark:text-dark-on-primary-container',
      'border-light-primary',
      'dark:border-dark-primary/40'
    ];
    const inactiveClasses = [
      'bg-light-surface-container',
      'dark:bg-dark-surface-container',
      'text-light-on-surface-variant',
      'dark:text-dark-on-surface-variant',
      'border-light-outline-variant',
      'dark:border-dark-outline-variant',
      'hover:bg-light-surface-container-high',
      'dark:hover:bg-dark-surface-container-high'
    ];

    tabBtns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        const target = btn.getAttribute('data-tab');
        tabBtns.forEach(function (b) {
          const isSelected = b === btn;
          b.setAttribute('aria-selected', isSelected ? 'true' : 'false');
          activeClasses.forEach(function (cls) { b.classList.toggle(cls, isSelected); });
          inactiveClasses.forEach(function (cls) { b.classList.toggle(cls, !isSelected); });
        });
        if (tabInst) tabInst.classList.toggle('hidden', target !== 'institucional');
        if (tabEst) tabEst.classList.toggle('hidden', target !== 'estrategia');
      });
    });
  }

  requestAnimationFrame(function () {
    document.body.classList.add('is-ready');
  });

  document.querySelectorAll('.js-transition-link').forEach(function (link) {
    link.addEventListener('click', function (e) {
      if (window.__kinetosMotionActive) return;
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const href = this.getAttribute('href');
      if (!href || href.startsWith('#')) return;
      e.preventDefault();
      document.body.classList.remove('is-ready');
      setTimeout(function () {
        window.location.href = href;
      }, 180);
    });
  });

  window.addEventListener('pageshow', function (event) {
    if (event.persisted) {
      document.body.classList.add('is-ready');
    }
  });
})();
