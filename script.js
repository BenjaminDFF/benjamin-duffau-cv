const root = document.documentElement;
document.body.classList.add("js-enabled");

const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
const finePointerQuery = window.matchMedia("(pointer: fine)");
const cursorHalo = document.getElementById("cursor-halo");
const cursorDot = document.getElementById("cursor-dot");
const cursorInteractiveSelector = [
  "a",
  "button",
  "[role='button']",
  ".timeline-item",
  ".contact-link",
  ".btn"
].join(", ");

function initCustomCursor() {
  if (!cursorHalo || !cursorDot) return;
  if (prefersReducedMotion.matches || !finePointerQuery.matches) return;

  document.body.classList.add("cursor-enhanced");

  const state = {
    x: window.innerWidth / 2,
    y: window.innerHeight / 2,
    tx: window.innerWidth / 2,
    ty: window.innerHeight / 2,
    raf: 0,
    derniereFrame: 0
  };

  /* Constante de suivi du halo, exprimée en MILLISECONDES et non en fraction
     par frame. Un lissage `* 0.18` appliqué à chaque frame rattrape 2,4 fois
     plus vite sur un écran 144 Hz que sur un 60 Hz : l'inertie du curseur
     dépendait donc du matériel. Ici, 70 ms pour couvrir 63 % de l'écart, quel
     que soit le taux de rafraîchissement. */
  const HALO_SUIVI_MS = 70;

  const placer = (element, x, y) => {
    element.style.transform = `translate3d(${x}px, ${y}px, 0) translate(-50%, -50%)`;
  };

  const render = (temps) => {
    // Écart réel entre deux frames, plafonné : un retour d'onglet en arrière-plan
    // produit un delta de plusieurs secondes qui ferait sauter le halo.
    const dt = state.derniereFrame ? Math.min(temps - state.derniereFrame, 50) : 16.7;
    state.derniereFrame = temps;

    const k = 1 - Math.exp(-dt / HALO_SUIVI_MS);
    state.x += (state.tx - state.x) * k;
    state.y += (state.ty - state.y) * k;
    placer(cursorHalo, state.x, state.y);

    // La boucle s'arrête dès que le halo a rejoint le point : au repos, plus
    // une seule frame n'est consommée. L'ancienne version tournait indéfiniment
    // et réécrivait deux transforms par frame, souris immobile comprise.
    if (Math.abs(state.tx - state.x) < 0.1 && Math.abs(state.ty - state.y) < 0.1) {
      state.x = state.tx;
      state.y = state.ty;
      placer(cursorHalo, state.x, state.y);
      state.raf = 0;
      state.derniereFrame = 0;
      return;
    }

    state.raf = window.requestAnimationFrame(render);
  };

  document.addEventListener("pointermove", (event) => {
    state.tx = event.clientX;
    state.ty = event.clientY;

    /* Le point est positionné ICI, dans l'écouteur, et non dans la boucle rAF.
       Il est censé coller exactement au pointeur : passer par la frame suivante
       lui ajoutait jusqu'à 16 ms de retard sur chaque mouvement. Seul le halo,
       qui traîne à dessein, a besoin de la boucle. */
    placer(cursorDot, state.tx, state.ty);

    document.body.classList.add("cursor-visible");
    if (!state.raf) {
      state.derniereFrame = 0;
      state.raf = window.requestAnimationFrame(render);
    }
  }, { passive: true });

  document.addEventListener("pointerdown", () => {
    document.body.classList.add("cursor-pressing");
  });

  document.addEventListener("pointerup", () => {
    document.body.classList.remove("cursor-pressing");
  });

  document.addEventListener("pointerover", (event) => {
    const target = event.target;
    if (!(target instanceof HTMLElement)) return;
    const interactiveTarget = target.closest(cursorInteractiveSelector);
    document.body.classList.toggle("cursor-hovering", Boolean(interactiveTarget));
  });

  document.addEventListener("pointerout", (event) => {
    const related = event.relatedTarget;
    if (related instanceof HTMLElement && related.closest(cursorInteractiveSelector)) return;
    document.body.classList.remove("cursor-hovering");
  });

  document.addEventListener("mouseleave", () => {
    document.body.classList.remove("cursor-visible", "cursor-hovering", "cursor-pressing");
  });

  window.addEventListener("blur", () => {
    document.body.classList.remove("cursor-visible", "cursor-hovering", "cursor-pressing");
  });
}

const menuToggle = document.querySelector(".menu-toggle");
const menu = document.getElementById("primary-menu");
const menuLinks = document.querySelectorAll(".menu a");

function closeMenu() {
  if (!menu || !menuToggle) return;
  menu.classList.remove("open");
  menuToggle.setAttribute("aria-expanded", "false");
  menuToggle.setAttribute("aria-label", "Ouvrir le menu");
}

if (menuToggle && menu) {
  menuToggle.addEventListener("click", () => {
    const isOpen = menu.classList.toggle("open");
    menuToggle.setAttribute("aria-expanded", String(isOpen));
    menuToggle.setAttribute("aria-label", isOpen ? "Fermer le menu" : "Ouvrir le menu");
    if (isOpen) {
      menu.querySelector("a")?.focus();
    }
  });

  menuLinks.forEach((link) => {
    link.addEventListener("click", closeMenu);
  });

  document.addEventListener("click", (event) => {
    if (!menu.classList.contains("open")) return;
    const target = event.target;
    if (!(target instanceof HTMLElement)) return;
    if (target.closest(".top-nav")) return;
    closeMenu();
  });

  window.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && menu.classList.contains("open")) {
      closeMenu();
      menuToggle.focus();
    }
  });

  window.addEventListener("resize", () => {
    if (window.innerWidth > 920) {
      closeMenu();
    }
  });
}

const sectionNavigationLinks = document.querySelectorAll(
  ".top-nav a[href^='#'], .hero-content a[href^='#'], .sommaire-mobile a[href^='#']"
);
let sectionScrollFrame = 0;

function getSectionScrollTop(target) {
  if (target.id === "top") return 0;

  const scrollMarginTop = Number.parseFloat(
    window.getComputedStyle(target).scrollMarginTop
  ) || 0;

  return Math.max(
    0,
    target.getBoundingClientRect().top + window.scrollY - scrollMarginTop
  );
}

function navigateToSection(target, hash) {
  window.cancelAnimationFrame(sectionScrollFrame);

  const startY = window.scrollY;
  const targetY = getSectionScrollTop(target);
  const distance = targetY - startY;
  const duration = Math.min(240, Math.max(140, Math.abs(distance) * 0.09));

  target.classList.add("visible", "navigation-target");
  window.setTimeout(() => {
    target.classList.remove("navigation-target");
  }, duration + 80);

  if (window.location.hash !== hash) {
    window.history.pushState(null, "", hash);
  } else {
    window.history.replaceState(null, "", hash);
  }

  if (prefersReducedMotion.matches || Math.abs(distance) < 2) {
    window.scrollTo(0, targetY);
    updateActiveMenu();
    updateProgress();
    return;
  }

  const startTime = window.performance.now();
  const easeOutCubic = (progress) => 1 - Math.pow(1 - progress, 3);

  const animate = (currentTime) => {
    const progress = Math.min(1, (currentTime - startTime) / duration);
    window.scrollTo(0, startY + distance * easeOutCubic(progress));

    if (progress < 1) {
      sectionScrollFrame = window.requestAnimationFrame(animate);
      return;
    }

    sectionScrollFrame = 0;
    updateActiveMenu();
    updateProgress();
  };

  sectionScrollFrame = window.requestAnimationFrame(animate);
}

sectionNavigationLinks.forEach((link) => {
  link.addEventListener("click", (event) => {
    if (
      event.defaultPrevented ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    ) {
      return;
    }

    const hash = link.getAttribute("href");
    if (!hash || hash === "#") return;

    const target = document.querySelector(hash);
    if (!target) return;

    event.preventDefault();
    closeMenu();
    navigateToSection(target, hash);
  });
});

const experienceSection = document.getElementById("experience");
const experienceTimeline = document.getElementById("experience-timeline");
const timelineNav = document.getElementById("experience-nav");
const timelineItems = experienceTimeline ? [...experienceTimeline.querySelectorAll(".timeline-item")] : [];
const timelineToggles = experienceTimeline ? [...experienceTimeline.querySelectorAll("button.item-toggle")] : [];
const timelineNavButtons = [];

function setTimelineExpandedState(card, expanded) {
  const button = card.querySelector("button.item-toggle");
  card.classList.toggle("open", expanded);
  if (button) {
    button.setAttribute("aria-expanded", String(expanded));
  }
}

function updateTimelineNavState(activeCard) {
  timelineNavButtons.forEach((button) => {
    const active = button.dataset.targetId === activeCard.id;
    button.classList.toggle("is-active", active);
    button.setAttribute("aria-pressed", String(active));
    if (active) {
      button.setAttribute("aria-current", "step");
    } else {
      button.removeAttribute("aria-current");
    }
  });
}

function updateExperienceTimelineProgress() {
  if (!experienceTimeline || !timelineItems.length) return;

  const scrollableHeight = experienceTimeline.scrollHeight - experienceTimeline.clientHeight;
  if (scrollableHeight <= 0) {
    experienceTimeline.style.setProperty("--timeline-progress", "100%");
    return;
  }

  const progress = Math.max(0, Math.min(100, (experienceTimeline.scrollTop / scrollableHeight) * 100));

  experienceTimeline.style.setProperty("--timeline-progress", `${progress}%`);
}

function setActiveTimelineItem(card, options = {}) {
  if (!card) return;

  /* `expand` sépare « quel poste est courant » de « quel poste est déplié ».
     Les deux étaient confondus : marquer un poste actif l'ouvrait forcément,
     donc l'initialisation au chargement dépliait le premier. Un CV s'ouvre
     désormais en état neutre, tous les postes fermés (demande Benji,
     2026-08-20). */
  const { scrollPanel = false, expand = true } = options;

  timelineItems.forEach((item) => {
    const active = item === card;
    item.classList.toggle("is-active", active);
    /* `expand: false` ne TOUCHE PAS au dépliage : il ne déplace que le
       repère de position. Refermer ici serait un piège — `focusin` passe par
       cette fonction, donc tabuler à l'intérieur d'un poste ouvert le
       refermerait sous les doigts. */
    if (expand) setTimelineExpandedState(item, active);
  });

  updateTimelineNavState(card);
  updateExperienceTimelineProgress();

  if (scrollPanel && experienceTimeline) {
    const top = Math.max(0, card.offsetTop - 36);
    experienceTimeline.scrollTo({
      top,
      behavior: prefersReducedMotion.matches ? "auto" : "smooth"
    });
  }
}

function buildTimelineNav() {
  if (!timelineNav || !timelineItems.length) return;

  timelineNav.innerHTML = "";
  timelineNavButtons.length = 0;

  timelineItems.forEach((item, index) => {
    if (!item.id) {
      item.id = `experience-item-${index + 1}`;
    }

    const button = document.createElement("button");
    const year = item.dataset.timelineYear || String(index + 1);
    const label = item.dataset.timelineLabel || item.dataset.detailTitle || `Experience ${index + 1}`;
    const yearSlot = document.createElement("span");
    const labelSlot = document.createElement("span");

    button.type = "button";
    button.className = "timeline-nav__button";
    button.dataset.targetId = item.id;
    button.setAttribute("aria-controls", item.id);
    button.setAttribute("aria-pressed", "false");

    yearSlot.className = "timeline-nav__year";
    yearSlot.textContent = year;
    labelSlot.className = "timeline-nav__label";
    labelSlot.textContent = label;

    button.append(yearSlot, labelSlot);

    button.addEventListener("click", () => {
      setActiveTimelineItem(item, { scrollPanel: true });
    });

    timelineNav.append(button);
    timelineNavButtons.push(button);
  });
}

buildTimelineNav();

timelineToggles.forEach((button) => {
  button.addEventListener("click", (event) => {
    event.stopPropagation();
    const card = button.closest(".timeline-item");
    if (!card) return;

    /* Bascule : recliquer sur un poste ouvert le referme (demande Benji,
       2026-09-02). Avant, le clic ne faisait qu'ouvrir — un poste déplié ne
       pouvait plus être replié, alors que son bouton portait déjà
       `aria-expanded`, ce qui promettait les deux sens.
       L'ouverture continue de passer par `setActiveTimelineItem`, donc
       l'accordéon reste exclusif ; la fermeture ne concerne que le poste visé
       et laisse le repère de position où il est. */
    if (card.classList.contains("open")) {
      setTimelineExpandedState(card, false);
    } else {
      setActiveTimelineItem(card);
    }
  });
});

timelineItems.forEach((item) => {
  item.addEventListener("focusin", () => {
    /* Le clavier déplace le repère sans déplier : sans `expand: false`, le
       `focusin` déclenché par le clic ouvrait le poste juste avant que le
       clic ne le referme, et la bascule ne marchait plus. */
    setActiveTimelineItem(item, { expand: false });
  });
});

if (timelineItems.length) {
  /* Le premier poste est marqué comme courant — pour la frise et sa barre de
     progression — mais reste FERMÉ. L'impression n'est pas concernée :
     `prepareForPrint` ouvre tous les postes avant d'imprimer et
     `restoreAfterPrint` remet l'état d'avant. */
  setActiveTimelineItem(timelineItems[0], { expand: false });
  if (experienceTimeline) {
    experienceTimeline.addEventListener("scroll", updateExperienceTimelineProgress, { passive: true });
  }
  window.addEventListener("resize", updateExperienceTimelineProgress);
  updateExperienceTimelineProgress();
}

const revealTargets = document.querySelectorAll(".reveal");

function setVisibleIfInViewport(el) {
  const rect = el.getBoundingClientRect();
  if (rect.top <= window.innerHeight * 0.92) {
    el.classList.add("visible");
  }
}

if ("IntersectionObserver" in window) {
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("visible");
        observer.unobserve(entry.target);
      });
    },
    { threshold: 0.16 }
  );

  revealTargets.forEach((el, idx) => {
    el.style.transitionDelay = `${Math.min(idx * 40, 260)}ms`;
    setVisibleIfInViewport(el);
    observer.observe(el);
  });
} else {
  revealTargets.forEach((el) => el.classList.add("visible"));
}

const sections = document.querySelectorAll("main section, footer.section");
const topNav = document.querySelector(".top-nav");

const navOrder = ["profil", "experience", "formations"];

function updateActiveMenu() {
  const point = window.scrollY + 160;

  // Sections dans l'ordre de lecture, avec positions absolues (robuste vs offsetParent)
  const secs = navOrder
    .map((id) => {
      const el = document.getElementById(id);
      if (!el) return null;
      const r = el.getBoundingClientRect();
      return { id, top: r.top + window.scrollY, bottom: r.bottom + window.scrollY };
    })
    .filter(Boolean);
  if (!secs.length) return;

  // Regroupe les sections côte à côte (même haut = même rangée)
  const groups = [];
  secs.forEach((s) => {
    const g = groups.find((grp) => Math.abs(grp.top - s.top) < 12);
    if (g) {
      g.items.push(s);
      g.bottom = Math.max(g.bottom, s.bottom);
    } else {
      groups.push({ top: s.top, bottom: s.bottom, items: [s] });
    }
  });

  // La rangée franchie la plus basse gagne ; sous-zone = item actif dans l'ordre
  let activeId = secs[0].id;
  groups.forEach((g) => {
    if (point < g.top) return;
    const n = g.items.length;
    const band = Math.max(1, (g.bottom - g.top) / n);
    let idx = Math.floor((point - g.top) / band);
    idx = Math.min(Math.max(idx, 0), n - 1);
    activeId = g.items[idx].id;
  });

  // Bas de page : le point de déclenchement ne peut pas atteindre la dernière
  // section, on la force donc quand on touche le bas.
  if (window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 4) {
    activeId = secs[secs.length - 1].id;
  }

  menuLinks.forEach((link) => {
    const active = link.getAttribute("href") === `#${activeId}`;
    if (active) {
      link.setAttribute("aria-current", "page");
    } else {
      link.removeAttribute("aria-current");
    }
  });
}

function updateProgress() {
  const el = document.querySelector(".scroll-progress");

  const scrollTop = window.scrollY;
  const full = document.documentElement.scrollHeight - window.innerHeight;
  const ratio = full > 0 ? Math.max(0, Math.min(100, (scrollTop / full) * 100)) : 0;

  if (el) {
    el.style.width = `${ratio}%`;
  }

  if (topNav) {
    topNav.classList.toggle("scrolled", scrollTop > 8);
  }
}

window.addEventListener(
  "scroll",
  () => {
    updateActiveMenu();
    updateProgress();
  },
  { passive: true }
);

let timelineOpenSnapshot = [];

function prepareForPrint() {
  if (!timelineOpenSnapshot.length) {
    timelineOpenSnapshot = Array.from(timelineToggles).map((button) => {
      const card = button.closest(".timeline-item");
      return card ? card.classList.contains("open") : false;
    });
  }

  closeMenu();

  timelineToggles.forEach((button) => {
    const card = button.closest(".timeline-item");
    if (!card) return;
    card.classList.add("open");
    button.setAttribute("aria-expanded", "true");
  });
}

function restoreAfterPrint() {
  if (!timelineOpenSnapshot.length) return;

  timelineToggles.forEach((button, index) => {
    const card = button.closest(".timeline-item");
    if (!card) return;

    const shouldOpen = Boolean(timelineOpenSnapshot[index]);
    card.classList.toggle("open", shouldOpen);
    button.setAttribute("aria-expanded", String(shouldOpen));
  });

  timelineOpenSnapshot = [];
}

const printBtn = document.getElementById("print-cv");
if (printBtn) {
  printBtn.addEventListener("click", () => {
    prepareForPrint();
    window.print();
  });
}

window.addEventListener("beforeprint", prepareForPrint);
window.addEventListener("afterprint", restoreAfterPrint);

updateActiveMenu();
updateProgress();
initCustomCursor();

/* Tiroirs des grandes sections (2026-11-30) : le titre ouvre ou replie la section.
   Ouverture : la hauteur s'anime (0,42 s, décélération douce), puis les éléments arrivent en cascade.
   Fermeture : repli plus court (0,28 s) en fondu. L'espacement entre le titre et le contenu est
   animé lui aussi, pour que rien ne saute. « Animations réduites » : ouverture instantanée. */
const DRAWER_EASE_OPEN = "cubic-bezier(0.22, 1, 0.36, 1)";
const DRAWER_EASE_CLOSE = "cubic-bezier(0.4, 0, 0.2, 1)";
const drawerItems = (body) =>
  [...body.querySelectorAll(".expertise-row, .timeline-item, .project-card, .outils > div")].slice(0, 10);

function animateDrawer(button, body, open) {
  button.setAttribute("aria-expanded", String(open));
  body.getAnimations().forEach((a) => a.cancel());
  if (prefersReducedMotion.matches || !body.animate) {
    body.hidden = !open;
    return;
  }
  const card = body.closest(".bento-card");
  const gap = card ? parseFloat(getComputedStyle(card).rowGap) || 0 : 0;
  body.style.overflow = "hidden";
  if (open) {
    body.hidden = false;
    const height = body.scrollHeight;
    const anim = body.animate(
      [{ height: "0px", marginTop: `${-gap}px`, opacity: 0 }, { height: `${height}px`, marginTop: "0px", opacity: 1 }],
      { duration: 420, easing: DRAWER_EASE_OPEN }
    );
    anim.onfinish = () => { body.style.overflow = ""; };
    drawerItems(body).forEach((item, index) => {
      item.animate(
        [{ opacity: 0, transform: "translateY(10px)" }, { opacity: 1, transform: "none" }],
        { duration: 380, delay: 60 + index * 45, easing: DRAWER_EASE_OPEN, fill: "backwards" }
      );
    });
  } else {
    const height = body.scrollHeight;
    const anim = body.animate(
      [{ height: `${height}px`, marginTop: "0px", opacity: 1 }, { height: "0px", marginTop: `${-gap}px`, opacity: 0 }],
      { duration: 280, easing: DRAWER_EASE_CLOSE }
    );
    anim.onfinish = () => { body.hidden = true; body.style.overflow = ""; };
  }
}

document.querySelectorAll(".section-toggle").forEach((button) => {
  const body = document.getElementById(button.getAttribute("aria-controls"));
  if (!body) return;
  button.addEventListener("click", () => {
    animateDrawer(button, body, button.getAttribute("aria-expanded") !== "true");
  });
});

/* Un lien interne vers une section repliée (ex. « Voir les expériences ») l'ouvre d'abord. */
function openSectionFor(target) {
  const section = target && target.closest("section");
  const button = section && section.querySelector(".section-toggle[aria-expanded='false']");
  if (button) button.click();
}
document.addEventListener("click", (event) => {
  const link = event.target.closest("a[href^='#']");
  if (!link) return;
  const id = link.getAttribute("href").slice(1);
  if (id) openSectionFor(document.getElementById(id));
}, true);
if (location.hash) openSectionFor(document.getElementById(location.hash.slice(1)));

/* Copier l'e-mail ou le numéro (2026-11-30) : coche 2 s + annonce pour les lecteurs d'écran. */
const copyStatus = document.getElementById("copy-status");
document.querySelectorAll(".copy-btn").forEach((button) => {
  const icon = button.querySelector("use");
  button.addEventListener("click", async () => {
    const value = button.dataset.copy;
    try {
      await navigator.clipboard.writeText(value);
    } catch {
      const field = document.createElement("textarea");
      field.value = value;
      field.setAttribute("readonly", "");
      field.style.position = "fixed";
      field.style.opacity = "0";
      document.body.appendChild(field);
      field.select();
      document.execCommand("copy");
      field.remove();
    }
    button.classList.add("is-done");
    if (icon) icon.setAttribute("href", "#icon-check");
    if (copyStatus) copyStatus.textContent = `${value} copié`;
    clearTimeout(button._copyTimer);
    button._copyTimer = setTimeout(() => {
      button.classList.remove("is-done");
      if (icon) icon.setAttribute("href", "#icon-copy");
      if (copyStatus) copyStatus.textContent = "";
    }, 2000);
  });
});


/* Effet de frappe sur l'intitulé du poste (2026-11-30).
   - Le texte complet reste lisible par les lecteurs d'écran et les moteurs (copie .sr-only).
   - Chaque lettre a déjà sa place (visibility) : rien ne bouge autour pendant la frappe.
   - Réglage « animations réduites » : aucun effet, le titre s'affiche tel quel. */
(() => {
  const title = document.getElementById("profile-summary-title");
  if (!title || prefersReducedMotion.matches) return;

  const full = title.textContent.trim();
  const visual = document.createElement("span");
  visual.className = "typing";
  visual.setAttribute("aria-hidden", "true");
  const chars = [...full].map((ch) => {
    const span = document.createElement("span");
    span.className = ch === "/" ? "typing__c da-sym" : "typing__c";
    span.textContent = ch;
    visual.appendChild(span);
    return span;
  });
  const reader = document.createElement("span");
  reader.className = "sr-only";
  reader.textContent = full;

  title.classList.remove("motion-fade-up");
  title.replaceChildren(reader, visual);
  title.classList.add("is-typing");

  let i = 0;
  const step = () => {
    if (i >= chars.length) {
      title.classList.remove("is-typing");
      title.classList.add("is-typed");
      setTimeout(() => chars[chars.length - 1].classList.remove("is-caret"), 2600);
      return;
    }
    // Le curseur est dessiné sur la dernière lettre tapée : aucun élément entre les lettres,
    // donc aucune coupure de ligne au milieu d'un mot (constaté sur mobile avec un élément curseur).
    if (i > 0) chars[i - 1].classList.remove("is-caret");
    chars[i].classList.add("is-on", "is-caret");
    const ch = chars[i].textContent;
    i += 1;
    // Rythme de frappe humain : un peu irrégulier, petite pause après un espace.
    const delay = ch === " " ? 140 : 45 + Math.random() * 45;
    setTimeout(step, delay);
  };
  setTimeout(step, 250);
})();

/* Compteur sur les indicateurs du haut (2026-11-30) : 4, 200+ et 86,5 défilent jusqu'à leur
   valeur en moins d'une seconde, juste après le début de la frappe du titre.
   - Chiffres à chasse fixe ; la largeur des colonnes est donnée par les légendes, plus larges :
     rien ne bouge pendant le comptage (mesuré le 2026-11-30).
   - Réglage « animations réduites » : chiffres affichés directement. */
(() => {
  if (prefersReducedMotion.matches) return;
  const items = [...document.querySelectorAll(".profile-summary__facts strong")];
  const counters = items.map((strong) => {
    const node = strong.firstChild;
    if (!node || node.nodeType !== Node.TEXT_NODE) return null;
    const text = node.textContent.trim();
    const value = parseFloat(text.replace(",", "."));
    if (Number.isNaN(value)) return null;
    const decimals = text.includes(",") ? text.split(",")[1].length : 0;
    const span = document.createElement("span");
    span.className = "count-up";
    span.textContent = text;
    strong.replaceChild(span, node);
    span.textContent = (0).toFixed(decimals).replace(".", ",");
    return { span, value, decimals, text };
  }).filter(Boolean);

  const duration = 900;
  const ease = (t) => 1 - Math.pow(1 - t, 3);
  counters.forEach((c, index) => {
    const startAt = 650 + index * 120;
    setTimeout(() => {
      const start = performance.now();
      const tick = (now) => {
        const t = Math.min(1, (now - start) / duration);
        c.span.textContent = t < 1 ? (c.value * ease(t)).toFixed(c.decimals).replace(".", ",") : c.text;
        if (t < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    }, startAt);
  });
})();

/* Carte de section fermée : un clic n'importe où sur la carte l'ouvre (le survol couvre toute la carte). */
document.querySelectorAll(".section-toggle").forEach((button) => {
  const card = button.closest(".bento-card");
  if (!card) return;
  card.addEventListener("click", (event) => {
    if (button.getAttribute("aria-expanded") === "true") return;
    if (event.target.closest("button, a, input, select, textarea")) return;
    button.click();
  });
});



/* Mobile (2026-12-08, Benji : « pas très ergonomique ») : Compétences repliées au chargement,
   sommaire qui suit la lecture, barre d'actions quand les boutons de la colonne sortent de l'écran. */
const mobileQuery = window.matchMedia("(max-width: 620px)");

(() => {
  if (!mobileQuery.matches || location.hash === "#profil") return;
  const button = document.querySelector("#profil .section-toggle");
  const body = button && document.getElementById(button.getAttribute("aria-controls"));
  if (!button || !body) return;
  button.setAttribute("aria-expanded", "false");
  body.hidden = true;
})();

const sommaireList = document.querySelector(".sommaire-mobile ul");
const sommaireLinks = [...document.querySelectorAll(".sommaire-mobile a")];
let sommaireActive = null;
/* Section choisie au toucher : elle reste surlignée même si la page ne peut pas défiler jusqu'à elle
   (fin de page), jusqu'à ce que la personne fasse défiler elle-même. */
let sommaireChoisi = null;
sommaireLinks.forEach((link) => link.addEventListener("click", () => { sommaireChoisi = link; sommaireActive = null; updateSommaire(); }));
["touchstart", "wheel", "keydown"].forEach((type) => window.addEventListener(type, (event) => {
  if (event.target instanceof Element && event.target.closest(".sommaire-mobile")) return;
  sommaireChoisi = null;
}, { passive: true }));

function updateSommaire() {
  if (!mobileQuery.matches || !sommaireLinks.length) return;
  const line = window.scrollY + 96;
  let active = sommaireChoisi;
  if (!active) sommaireLinks.forEach((link) => {
    const section = document.querySelector(link.getAttribute("href"));
    if (section && section.getBoundingClientRect().top + window.scrollY <= line) active = link;
  });
  if (!sommaireChoisi && window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 4) {
    active = sommaireLinks[sommaireLinks.length - 1];
  }
  if (active === sommaireActive) return;
  sommaireActive = active;
  sommaireLinks.forEach((link) => {
    if (link === active) link.setAttribute("aria-current", "true");
    else link.removeAttribute("aria-current");
  });
  if (active && sommaireList) {
    sommaireList.scrollTo({ left: Math.max(0, active.offsetLeft - 12), behavior: prefersReducedMotion.matches ? "auto" : "smooth" });
  }
}

const barreActions = document.getElementById("barre-actions");
const actionsColonne = document.querySelector(".cv-sidebar__actions");
if (barreActions && actionsColonne && "IntersectionObserver" in window) {
  new IntersectionObserver(([entry]) => {
    const visible = mobileQuery.matches && !entry.isIntersecting && entry.boundingClientRect.top < 0;
    barreActions.classList.toggle("is-visible", visible);
    barreActions.inert = !visible;
  }).observe(actionsColonne);
}

window.addEventListener("scroll", updateSommaire, { passive: true });
mobileQuery.addEventListener("change", updateSommaire);
updateSommaire();
