const menu = document.querySelector(".menu"),
  links = document.querySelector(".nav-links");
function closeMenu() {
  links.classList.remove("open");
  menu.setAttribute("aria-expanded", "false");
}
menu.onclick = () =>
  menu.setAttribute("aria-expanded", links.classList.toggle("open"));
document.addEventListener("click", (e) => {
  if (!menu.contains(e.target)) closeMenu();
});
document.addEventListener("focusin", (e) => {
  if (!e.target.closest("nav")) closeMenu();
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && links.classList.contains("open")) {
    closeMenu();
    menu.focus();
  }
});
matchMedia("(max-width:950px)").addEventListener("change", closeMenu);
const theme = document.querySelector(".theme");
try {
  document.body.classList.toggle(
    "light",
    localStorage.getItem("theme") === "light",
  );
} catch {}
theme.onclick = () => {
  const light = document.body.classList.toggle("light");
  try {
    localStorage.setItem("theme", light ? "light" : "dark");
  } catch {}
};
const reduced = matchMedia(
  "(prefers-reduced-motion: reduce), (pointer:coarse), (max-width:768px)",
).matches;
if (!reduced && "IntersectionObserver" in window) {
  const obs = new IntersectionObserver(
    (es) =>
      es.forEach((e) => {
        if (e.isIntersecting) {
          e.target.classList.add("visible");
          obs.unobserve(e.target);
        }
      }),
    { threshold: 0.08 },
  );
  document
    .querySelectorAll(
      ".sg,.tl-card,.edu-card,.cert-item,.about-grid,.contact-grid",
    )
    .forEach((e) => {
      e.classList.add("reveal");
      obs.observe(e);
    });
}
const scene = document.querySelector(".scene"),
  portrait = document.querySelector(".portrait");
if (!reduced && matchMedia("(pointer:fine)").matches) {
  portrait.addEventListener("pointermove", (e) => {
    const r = portrait.getBoundingClientRect();
    portrait.style.transform = `rotateY(${(e.clientX - r.left - r.width / 2) / 20}deg) rotateX(${-(e.clientY - r.top - r.height / 2) / 20}deg)`;
  });
  portrait.addEventListener(
    "pointerleave",
    () => (portrait.style.transform = ""),
  );
}

(() => {
  const el = document.querySelector(".profile-motion");
  if (!el || !("IntersectionObserver" in window)) return;
  let visible = false;
  const sync = () =>
    el.classList.toggle("motion-active", visible && !document.hidden);
  new IntersectionObserver(
    (entries) => {
      visible = entries[0].isIntersecting;
      sync();
    },
    { threshold: 0.15 },
  ).observe(el);
  document.addEventListener("visibilitychange", sync);
})();
