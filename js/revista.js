// ---- Sincronización temprana del tema (Dark por defecto / Light si está guardado) ----
(function () {
  const isLight = localStorage.getItem("kinetos-theme") === "light";
  if (isLight) {
    document.documentElement.classList.add("light-mode");
    document.body.classList.add("light-mode");
  }
})();

document.addEventListener("DOMContentLoaded", function () {
  // Año dinámico en footer
  const yearEl = document.getElementById("currentYear");
  if (yearEl) {
    yearEl.textContent = new Date().getFullYear();
  }

  // Telón Editorial con Máscara (una vez por sesión al cargar, y reproducible al pulsar KINETOS / logo INNOVART)
  const splash = document.getElementById("splash");
  let curtainLiftTimer = null;
  let curtainHideTimer = null;

  function playSplash(replay) {
    if (!splash) return;
    const prefersReduced =
      window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const alreadySeen = sessionStorage.getItem("kinetos-intro-seen") === "1";

    if (prefersReduced || (!replay && alreadySeen)) {
      splash.style.display = "none";
      return;
    }

    if (curtainLiftTimer) clearTimeout(curtainLiftTimer);
    if (curtainHideTimer) clearTimeout(curtainHideTimer);

    document.documentElement.classList.remove("skip-intro");
    splash.classList.remove("is-lifting");
    splash.style.display = "flex";

    if (replay) {
      const animatedEls = splash.querySelectorAll(".curtain-word, .curtain-line");
      animatedEls.forEach(function (el) {
        el.style.animation = "none";
        void el.offsetWidth;
        el.style.animation = "";
      });
    } else {
      sessionStorage.setItem("kinetos-intro-seen", "1");
    }

    const finishCurtain = function () {
      splash.style.display = "none";
    };

    // 0.95s: inicia el ascenso del telón (0.95s - 1.45s)
    curtainLiftTimer = setTimeout(function () {
      splash.classList.add("is-lifting");
      splash.addEventListener("transitionend", finishCurtain, { once: true });
      curtainHideTimer = setTimeout(finishCurtain, 650);
    }, 950);
  }

  if (splash) {
    playSplash(false);
  }

  document.querySelectorAll(".navbar-center-brand, .navbar-brand").forEach(function (trigger) {
    trigger.addEventListener("click", function (e) {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      if (splash) {
        e.preventDefault();
        window.scrollTo({ top: 0, behavior: "smooth" });
        playSplash(true);
      }
    });
  });

  // Toggle Dark / Light Mode sincronizado en <html> y <body>
  const themeBtn = document.getElementById("themeToggle");
  const iconMoon = document.getElementById("iconMoon");
  const iconSun = document.getElementById("iconSun");
  const themeLabel = document.getElementById("themeLabel");

  function updateThemeUI(isLight) {
    if (iconMoon) iconMoon.style.display = isLight ? "none" : "inline";
    if (iconSun) iconSun.style.display = isLight ? "inline" : "none";
    if (themeLabel) themeLabel.textContent = isLight ? "Claro" : "Oscuro";
  }

  const initialLight =
    document.documentElement.classList.contains("light-mode") ||
    document.body.classList.contains("light-mode");
  if (initialLight) {
    document.documentElement.classList.add("light-mode");
    document.body.classList.add("light-mode");
  }
  updateThemeUI(initialLight);

  if (themeBtn) {
    themeBtn.addEventListener("click", function () {
      const nextIsLight = !document.documentElement.classList.contains("light-mode");
      document.documentElement.classList.toggle("light-mode", nextIsLight);
      document.body.classList.toggle("light-mode", nextIsLight);
      localStorage.setItem("kinetos-theme", nextIsLight ? "light" : "dark");
      updateThemeUI(nextIsLight);
    });
  }

  // ---- Selector Interactivo de Carpetas 3D ----
  const folderCards = Array.from(document.querySelectorAll(".folder-3d, .folder-card"));
  const editionPanels = Array.from(document.querySelectorAll(".edition-panel"));
  const closeBtns = Array.from(document.querySelectorAll("[data-close-panel]"));

  function closeAllFolders() {
    folderCards.forEach(function (card) {
      card.classList.remove("is-open");
      card.setAttribute("aria-expanded", "false");
    });
    editionPanels.forEach(function (panel) {
      panel.classList.remove("is-visible");
      panel.setAttribute("aria-hidden", "true");
      panel.inert = true;
    });
  }

  // Estado inicial accesible: paneles cerrados no enfocables
  editionPanels.forEach(function (panel) {
    panel.setAttribute("aria-hidden", "true");
    panel.inert = true;
  });

  function toggleFolder(card) {
    const targetId = card.getAttribute("data-target");
    const targetPanel = document.getElementById(targetId);
    if (!targetPanel) return;

    const alreadyOpen = card.classList.contains("is-open");
    closeAllFolders();

    if (!alreadyOpen) {
      card.classList.add("is-open");
      card.setAttribute("aria-expanded", "true");
      targetPanel.inert = false;
      targetPanel.setAttribute("aria-hidden", "false");
      targetPanel.classList.add("is-visible");

      // Scroll suave sincronizado con el despliegue del acordeón (solo si el panel queda fuera de vista)
      setTimeout(function () {
        const rect = targetPanel.getBoundingClientRect();
        if (rect.bottom > window.innerHeight - 24) {
          targetPanel.scrollIntoView({ behavior: "smooth", block: "nearest" });
        }
      }, 220);
    }
  }

  folderCards.forEach(function (card) {
    card.addEventListener("click", function () {
      toggleFolder(card);
    });

    card.addEventListener("keydown", function (e) {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        toggleFolder(card);
      }
    });
  });

  closeBtns.forEach(function (btn) {
    btn.addEventListener("click", function () {
      closeAllFolders();
    });
  });

  // Transición suave al navegar a una sección de la revista
  const transitionLinks = document.querySelectorAll(".js-transition-link");
  transitionLinks.forEach(function (link) {
    link.addEventListener("click", function (e) {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      e.preventDefault();
      const href = this.href;
      document.body.style.transition = "opacity 0.35s ease";
      document.body.style.opacity = "0";
      setTimeout(function () {
        window.location.href = href;
      }, 360);
    });
  });

  // Efecto Typewriter en el Hero
  const twText = document.querySelector(".typewriter-text");
  if (twText) {
    const phrases = [
      "capturar las ideas en movimiento.",
      "proyectar el increíble potencial que nos rodea.",
      "ser una ventana hacia las nuevas tendencias.",
      "contar las historias que inspiran acción."
    ];
    let phraseIndex = 0;
    let charIndex = 0;
    let isDeleting = false;
    let typingSpeed = 60;

    function typeWriter() {
      const currentPhrase = phrases[phraseIndex];

      if (isDeleting) {
        twText.textContent = currentPhrase.substring(0, charIndex - 1);
        charIndex--;
        typingSpeed = 25;
      } else {
        twText.textContent = currentPhrase.substring(0, charIndex + 1);
        charIndex++;
        typingSpeed = 60;
      }

      if (!isDeleting && charIndex === currentPhrase.length) {
        typingSpeed = 2200;
        isDeleting = true;
      } else if (isDeleting && charIndex === 0) {
        isDeleting = false;
        phraseIndex = (phraseIndex + 1) % phrases.length;
        typingSpeed = 550;
      }

      setTimeout(typeWriter, typingSpeed);
    }

    setTimeout(typeWriter, 1000);
  }
});

// Evitar pantalla negra al volver con el botón Atrás del navegador (bfcache)
window.addEventListener("pageshow", function (event) {
  if (event.persisted) {
    document.body.style.opacity = "1";
    document.body.style.transform = "none";
  }
});
