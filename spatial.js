const backTop = document.querySelector(".up"),
  progress = document.querySelector(".reading-progress");
const navLinks = [...document.querySelectorAll(".nav-links a")];
const sections = navLinks.map((a) => document.querySelector(a.hash));
let pending = false,
  current = -2;
function updatePage() {
  pending = false;
  const max = document.documentElement.scrollHeight - innerHeight;
  const ratio = max > 0 ? Math.min(1, Math.max(0, scrollY / max)) : 0;
  let index = sections.reduce(
    (i, s, j) => (s.getBoundingClientRect().top <= innerHeight * 0.32 ? j : i),
    -1,
  );
  if (ratio >= 0.999) index = sections.length - 1;
  if (current !== index) {
    navLinks.forEach((a, i) => {
      if (index === i) a.setAttribute("aria-current", "location");
      else a.removeAttribute("aria-current");
    });
    current = index;
  }
  if (backTop.hidden !== scrollY < innerHeight * 0.7)
    backTop.hidden = scrollY < innerHeight * 0.7;
  if (innerWidth > 768) progress.style.transform = "scaleX(" + ratio + ")";
}
function queueUpdate() {
  if (!pending) {
    pending = true;
    requestAnimationFrame(updatePage);
  }
}
for (const event of ["scroll", "resize", "load"])
  addEventListener(event, queueUpdate, { passive: true });
document.addEventListener("toggle", queueUpdate, true);
updatePage();
