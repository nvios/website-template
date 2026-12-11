// Scroll reveals: .reveal blocks and [data-words] word-by-word blur-in. Safe fallbacks included.
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
const canObserve = "IntersectionObserver" in window;

function onVisible(el, margin, fn, fallbackMs = 1800) {
  if (!canObserve) return fn();
  const t = setTimeout(fn, fallbackMs); // never leave content hidden
  const io = new IntersectionObserver((es) => {
    if (es.some((e) => e.isIntersecting)) { clearTimeout(t); io.disconnect(); fn(); }
  }, { rootMargin: margin });
  io.observe(el);
}

document.querySelectorAll(".reveal").forEach((el) =>
  onVisible(el, "0px 0px -10% 0px", () => el.classList.add("is-visible")));

document.querySelectorAll("[data-words]").forEach((host) => {
  const words = [...host.querySelectorAll("[data-word]")];
  const show = (animate) => words.forEach((w, i) => {
    if (animate) {
      w.style.transition = "opacity 600ms cubic-bezier(.22,1,.36,1), filter 600ms cubic-bezier(.22,1,.36,1), transform 600ms cubic-bezier(.22,1,.36,1)";
      w.style.transitionDelay = `${i * 40}ms`;
    }
    w.style.opacity = "1"; w.style.filter = "blur(0)"; w.style.transform = "none";
  });
  if (reduced) return show(false);
  onVisible(host, "0px 0px -15% 0px", () => show(true));
});
