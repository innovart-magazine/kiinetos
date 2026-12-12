/**
 * KINETOS — Motor Global de Transiciones y Coreografía Editorial (anime.js)
 * - Transiciones direccionales entre páginas (adelante / atrás) con barra superior de progreso
 * - Entrada coreografiada de tarjetas y elementos editoriales (GPU-only: transform + opacity)
 * - Limpia transform al terminar para no romper position: sticky ni hover CSS
 * - Respeta prefers-reduced-motion y soporta bfcache (botón atrás del navegador)
 */
(function () {
  if (window.__kinetosMotionActive) return;
  window.__kinetosMotionActive = true;

  var NAV_KEY = "kinetos-nav-dir";
  var navigating = false;
  var prefersReduced =
    window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var hasAnime = typeof window.anime === "function";

  function clearTransform(targets) {
    var list = Array.isArray(targets) ? targets : [targets];
    list.forEach(function (el) {
      if (el && el.style) {
        el.style.transform = "";
        el.style.willChange = "";
      }
    });
  }

  // Crea barra superior discreta de progreso de transición (2px)
  function getProgressBar() {
    var bar = document.getElementById("kinetosNavBar");
    if (bar) return bar;
    bar = document.createElement("div");
    bar.id = "kinetosNavBar";
    bar.setAttribute("aria-hidden", "true");
    bar.style.cssText =
      "position:fixed;top:0;left:0;width:100%;height:2px;z-index:9998;" +
      "background:linear-gradient(90deg,#7c3aed,#a855f7,#c084fc);" +
      "transform-origin:left center;transform:scaleX(0);opacity:0;pointer-events:none;";
    document.body.appendChild(bar);
    return bar;
  }

  function getMainTarget() {
    return (
      document.querySelector("main") ||
      document.querySelector(".article-view") ||
      document.querySelector(".infographic-view") ||
      document.body
    );
  }

  function detectDirection(linkEl, href) {
    if (
      linkEl.classList.contains("back-btn") ||
      linkEl.classList.contains("kinetos-back-pill") ||
      linkEl.classList.contains("back-lobby-link") ||
      /volver|regresar|atrás/i.test(linkEl.textContent || "")
    ) {
      return "back";
    }
    if (/index\.html(\?|$|#)|ediciones\.html(\?|$|#)/i.test(href) && !/index\.html$/i.test(location.pathname)) {
      return "back";
    }
    return "forward";
  }

  function isInternalNavLink(linkEl, e) {
    if (!linkEl) return false;
    if (e.defaultPrevented) return false;
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return false;
    if (linkEl.target && linkEl.target !== "_self") return false;
    if (linkEl.hasAttribute("download")) return false;
    // Respetar el replay del telón en index.html al pulsar el brand en el header
    if (
      (linkEl.classList.contains("navbar-center-brand") || linkEl.classList.contains("navbar-brand")) &&
      document.getElementById("splash")
    ) {
      return false;
    }

    var href = linkEl.getAttribute("href");
    if (!href || href.startsWith("#") || href.startsWith("mailto:") || href.startsWith("tel:") || href.startsWith("javascript:")) {
      return false;
    }

    try {
      var url = new URL(href, window.location.href);
      if (url.origin !== window.location.origin) return false;
      // Evitar interceptar enlaces que solo cambian hash en la misma página
      if (url.pathname === window.location.pathname && url.search === window.location.search) {
        return false;
      }
      return true;
    } catch (err) {
      return false;
    }
  }

  function runEntrance() {
    document.body.classList.add("is-ready");
    var dir = sessionStorage.getItem(NAV_KEY) || "neutral";
    sessionStorage.removeItem(NAV_KEY);

    var mainEl = getMainTarget();
    if (!hasAnime || prefersReduced || !mainEl) {
      if (mainEl) {
        mainEl.style.opacity = "1";
        clearTransform(mainEl);
      }
      return;
    }

    // Evitar doble animación si está activo el telón inicial de portada
    var splash = document.getElementById("splash");
    var splashVisible =
      splash &&
      !document.documentElement.classList.contains("skip-intro") &&
      window.getComputedStyle(splash).display !== "none";
    if (splashVisible) return;

    var startX = dir === "forward" ? 18 : dir === "back" ? -18 : 0;
    var startY = dir === "neutral" ? 12 : 0;

    mainEl.style.willChange = "transform, opacity";
    window.anime({
      targets: mainEl,
      opacity: [0.01, 1],
      translateX: [startX, 0],
      translateY: [startY, 0],
      duration: 380,
      easing: "cubicBezier(0.22, 1, 0.36, 1)",
      complete: function () {
        mainEl.style.opacity = "";
        clearTransform(mainEl);
      }
    });

    // Coreografía escalonada para tarjetas visibles en catálogos / secciones / preguntas
    var cards = Array.prototype.slice.call(
      document.querySelectorAll(".kinetos-card, .qcard, .mag-pillar")
    );
    if (cards.length > 0 && cards.length <= 16) {
      cards.forEach(function (c) {
        c.style.willChange = "transform, opacity";
      });
      window.anime({
        targets: cards,
        opacity: [0, 1],
        translateY: [16, 0],
        duration: 420,
        delay: window.anime.stagger(48, { start: 70 }),
        easing: "cubicBezier(0.22, 1, 0.36, 1)",
        complete: function () {
          cards.forEach(function (c) {
            c.style.opacity = "";
            clearTransform(c);
          });
        }
      });
    }

    // Revelado suave al hacer scroll para bloques editoriales secundarios
    var revealSelectors = [
      ".spread-photo",
      ".spread-accent-box",
      ".photo-card",
      ".freddy-tile",
      ".ed2-next-nav",
      ".community-cta"
    ].join(",");
    var revealEls = Array.prototype.slice.call(document.querySelectorAll(revealSelectors));

    if (revealEls.length && "IntersectionObserver" in window) {
      var foldY = window.innerHeight * 0.96;
      var belowFold = revealEls.filter(function (el) {
        return el.getBoundingClientRect().top > foldY;
      });

      belowFold.forEach(function (el) {
        el.style.opacity = "0";
      });

      var io = new IntersectionObserver(
        function (entries) {
          var entering = [];
          entries.forEach(function (entry) {
            if (entry.isIntersecting) {
              entering.push(entry.target);
              io.unobserve(entry.target);
            }
          });
          if (entering.length) {
            window.anime({
              targets: entering,
              opacity: [0, 1],
              translateY: [14, 0],
              duration: 400,
              delay: window.anime.stagger(45),
              easing: "cubicBezier(0.22, 1, 0.36, 1)",
              complete: function () {
                entering.forEach(function (el) {
                  el.style.opacity = "";
                  clearTransform(el);
                });
              }
            });
          }
        },
        { threshold: 0.01, rootMargin: "60px 0px 60px 0px" }
      );

      belowFold.forEach(function (el) {
        io.observe(el);
      });

      // Respaldo: nunca dejar elementos invisibles si el observer no dispara
      setTimeout(function () {
        belowFold.forEach(function (el) {
          if (el.style.opacity === "0") {
            el.style.opacity = "";
            clearTransform(el);
          }
        });
      }, 2200);
    }
  }

  function setupExitNavigation() {
    document.addEventListener("click", function (e) {
      var link = e.target.closest("a[href]");
      if (!isInternalNavLink(link, e)) return;

      var href = link.getAttribute("href");
      var dir = detectDirection(link, href);
      sessionStorage.setItem(NAV_KEY, dir);

      if (!hasAnime || prefersReduced) return;

      e.preventDefault();
      if (navigating) return;
      navigating = true;

      var mainEl = getMainTarget();
      var bar = getProgressBar();
      var exitX = dir === "forward" ? -16 : 16;

      window.anime({
        targets: bar,
        opacity: [0, 1],
        scaleX: [0, 0.82],
        duration: 210,
        easing: "easeOutQuad"
      });

      if (mainEl) {
        mainEl.style.willChange = "transform, opacity";
        window.anime({
          targets: mainEl,
          opacity: [1, 0],
          translateX: [0, exitX],
          duration: 195,
          easing: "cubicBezier(0.4, 0, 1, 1)",
          complete: function () {
            window.location.href = href;
          }
        });
      } else {
        window.location.href = href;
      }

      // Respaldo de seguridad por si la animación se interrumpe
      setTimeout(function () {
        window.location.href = href;
      }, 280);
    });
  }

  // Restaurar visibilidad y desbloquear navegación al volver con Atrás/Adelante (bfcache)
  window.addEventListener("pageshow", function (event) {
    navigating = false;
    if (event.persisted) {
      document.body.classList.add("is-ready");
      var mainEl = getMainTarget();
      if (mainEl) {
        mainEl.style.opacity = "";
        clearTransform(mainEl);
      }
      document.querySelectorAll(".kinetos-card, .qcard, .mag-pillar, .spread-photo, .ed2-next-nav").forEach(function (el) {
        el.style.opacity = "";
        clearTransform(el);
      });
      var bar = document.getElementById("kinetosNavBar");
      if (bar) {
        bar.style.opacity = "0";
        bar.style.transform = "scaleX(0)";
      }
    }
  });

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", function () {
      runEntrance();
      setupExitNavigation();
    });
  } else {
    runEntrance();
    setupExitNavigation();
  }
})();
