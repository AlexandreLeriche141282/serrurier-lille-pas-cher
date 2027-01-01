const navToggle = document.querySelector(".nav-toggle");
const nav = document.querySelector("#nav");
const header = document.querySelector(".header");

function closeNav() {
  if (!nav || !navToggle) return;
  nav.classList.remove("is-open");
  navToggle.setAttribute("aria-expanded", "false");
  document.body.classList.remove("nav-open");
}

navToggle?.addEventListener("click", () => {
  const open = nav.classList.toggle("is-open");
  navToggle.setAttribute("aria-expanded", String(open));
  document.body.classList.toggle("nav-open", open);
});

nav?.querySelectorAll("a").forEach((link) => {
  link.addEventListener("click", closeNav);
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") closeNav();
});

const onScroll = () => {
  header?.classList.toggle("is-stuck", window.scrollY > 8);
};
onScroll();
window.addEventListener("scroll", onScroll, { passive: true });

const clock = document.querySelector("#live-time");
if (clock) {
  const format = new Intl.DateTimeFormat("fr-FR", {
    weekday: "long",
    hour: "2-digit",
    minute: "2-digit",
  });
  const tick = () => {
    clock.textContent = format.format(new Date());
  };
  tick();
  window.setInterval(tick, 30000);
}

document.querySelectorAll(".faq-item button").forEach((button) => {
  const panel = button.nextElementSibling;
  button.addEventListener("click", () => {
    const open = button.getAttribute("aria-expanded") === "true";
    button.setAttribute("aria-expanded", String(!open));
    panel.hidden = open;
  });
});

let lastReviewSummary = "";
const reviewApp = document.querySelector(".elfsight-app-3a38633d-da03-4d12-aa4c-aab6cb495fb6");
const heroReviewApp = document.querySelector(".hero-reviews .elfsight-app-3a38633d-da03-4d12-aa4c-aab6cb495fb6");

const HERO_BADGE_STYLE_ID = "hero-review-badge-size";
const HERO_BADGE_CSS = `
  .es-compact-badge-container {
    height: 40px !important;
    min-height: 40px !important;
    padding: 8px 14px !important;
  }
  .es-compact-badge-container .es-icon-container,
  .es-compact-badge-container .es-icon-svg,
  .es-compact-badge-container svg {
    width: 20px !important;
    height: 20px !important;
  }
  .es-compact-badge-container .es-badge-rating-container,
  .es-compact-badge-container .es-badge-sources-container {
    font-size: 14px !important;
  }
`;

function collectShadowRoots(root, roots) {
  if (!root) return;
  if (root.shadowRoot) {
    roots.push(root.shadowRoot);
    collectShadowRoots(root.shadowRoot, roots);
  }
  const nodes = root.querySelectorAll ? root.querySelectorAll("*") : [];
  nodes.forEach((node) => {
    if (node.shadowRoot) {
      roots.push(node.shadowRoot);
      collectShadowRoots(node.shadowRoot, roots);
    }
  });
}

function shrinkHeroReviewBadge() {
  if (!heroReviewApp) return false;
  const roots = [];
  collectShadowRoots(heroReviewApp, roots);
  let styled = false;
  roots.forEach((shadow) => {
    if (!shadow.querySelector(".es-compact-badge-container")) return;
    if (!shadow.getElementById(HERO_BADGE_STYLE_ID)) {
      const style = document.createElement("style");
      style.id = HERO_BADGE_STYLE_ID;
      style.textContent = HERO_BADGE_CSS;
      shadow.appendChild(style);
    }
    styled = true;
  });
  return styled;
}

function collectReviewText(root, chunks) {
  if (!root) return;
  const nodes = root.querySelectorAll ? root.querySelectorAll("*") : [];
  nodes.forEach((node) => {
    const label = node.getAttribute && node.getAttribute("aria-label");
    if (label) chunks.push(label);
    if (node.shadowRoot) collectReviewText(node.shadowRoot, chunks);
  });
  if (root.textContent) chunks.push(root.textContent);
}

function syncHeroRating() {
  if (!reviewApp) return false;
  const chunks = [];
  collectReviewText(reviewApp, chunks);
  if (reviewApp.shadowRoot) collectReviewText(reviewApp.shadowRoot, chunks);
  const text = chunks.join(" ");
  const labeled = text.match(/Évaluation\s*:\s*(\d+[.,]\d)\s*sur\s*5,\s*(\d[\d\s\u00a0]*)\s*avis/i);
  const fallbackCount = text.match(/(\d[\d\s\u00a0]*)\s*avis/i);
  const fallbackRating = text.match(/(\d+[.,]\d)\s*(?:sur\s*5)?/);
  const rating = (labeled ? labeled[1] : fallbackRating && fallbackRating[1] || "").replace(".", ",");
  const count = (labeled ? labeled[2] : fallbackCount && fallbackCount[1] || "").replace(/\s|\u00a0/g, "");
  if (!rating || !count) return false;
  const summary = `${rating} · ${count} avis Google`;
  // Ne réécrire que si la valeur change, pour ne pas relancer l'observateur sans fin.
  if (summary === lastReviewSummary) return true;
  lastReviewSummary = summary;
  const schema = document.querySelector('script[type="application/ld+json"]');
  if (schema) {
    try {
      const data = JSON.parse(schema.textContent);
      if (data.aggregateRating) {
        data.aggregateRating.ratingValue = rating.replace(",", ".");
        data.aggregateRating.reviewCount = count;
        schema.textContent = JSON.stringify(data, null, 2);
      }
    } catch (error) {
      /* Le balisage reste celui de la page si la lecture échoue. */
    }
  }
  return true;
}

if (reviewApp) {
  const watchReviews = new MutationObserver(() => {
    syncHeroRating();
    shrinkHeroReviewBadge();
  });
  watchReviews.observe(reviewApp, { childList: true, subtree: true });
  let attempts = 0;
  const pollReviews = window.setInterval(() => {
    attempts += 1;
    const ratingReady = syncHeroRating();
    const badgeReady = shrinkHeroReviewBadge();
    if ((ratingReady && badgeReady) || attempts > 40) window.clearInterval(pollReviews);
  }, 400);
}

const form = document.querySelector("#devis-form");
const status = document.querySelector("#form-status");

form?.addEventListener("submit", (event) => {
  event.preventDefault();
  if (!form.checkValidity()) {
    form.reportValidity();
    return;
  }

  const data = new FormData(form);
  const photo = data.get("photo");
  const photoName = photo && photo.name ? photo.name : "";
  const lines = [
    `Prestation : ${data.get("prestation")}`,
    `Code postal : ${data.get("cp")}`,
    `Téléphone : ${data.get("telephone")}`,
    `Créneau : ${data.get("creneau")}`,
    "",
    String(data.get("message") || ""),
    "",
    photoName
      ? `Photo à joindre à cet e-mail : ${photoName}`
      : "Une photo de la serrure peut être jointe à cet e-mail.",
  ];
  const subject = encodeURIComponent(`Devis serrurerie — ${data.get("cp")}`);
  const body = encodeURIComponent(lines.join("\n"));
  if (status) {
    status.textContent = photoName
      ? "Votre messagerie s’ouvre. Joignez la photo sélectionnée : le navigateur ne peut pas l’attacher seul."
      : "Votre messagerie s’ouvre avec le message prêt à envoyer. Sinon, appelez le 06 05 00 00 65.";
  }
  window.location.href = `mailto:serrurierlillepascher.fr@gmail.com?subject=${subject}&body=${body}`;
});
