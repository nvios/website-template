// Sticky nav. Sets two attributes; all visuals live in styles/global.css (section 5).
//   [data-nav-bar][data-state]  top | dark | light
//   [data-site-nav][data-tone]  onDark | onLight
// "dark" = scrolled while a [data-nav-dark="true"] section sits under the bar.
const header = document.querySelector("[data-site-nav]");
if (header) {
  const bar = header.querySelector("[data-nav-bar]");
  const sentinel = document.querySelector("[data-nav-sentinel]");
  const lightScheme = header.dataset.scheme === "light";
  const menu = header.querySelector("[data-nav-menu]");
  const burger = header.querySelector("[data-nav-burger]");
  const s = { scrolled: false, overDark: false };

  const apply = () => {
    bar.dataset.state = !s.scrolled ? "top" : s.overDark ? "dark" : "light";
    header.dataset.tone = !s.overDark && (s.scrolled || lightScheme) ? "onLight" : "onDark";
  };

  if (sentinel) new IntersectionObserver(([e]) => { s.scrolled = !e.isIntersecting; apply(); }).observe(sentinel);

  let raf = 0;
  const check = () => {
    raf = 0;
    const over = [...document.querySelectorAll('[data-nav-dark="true"]')].some((el) => {
      const r = el.getBoundingClientRect();
      return r.top < 90 && r.bottom > 0;
    });
    if (over !== s.overDark) { s.overDark = over; apply(); }
  };
  const queue = () => { if (!raf) raf = requestAnimationFrame(check); };
  addEventListener("scroll", queue, { passive: true });
  addEventListener("resize", queue, { passive: true });
  check(); apply();

  const setMenu = (open) => {
    if (!menu) return;
    menu.hidden = !open;
    burger.setAttribute("aria-expanded", String(open));
    burger.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    burger.querySelector("[data-open]").hidden = open;
    burger.querySelector("[data-close]").hidden = !open;
  };
  burger?.addEventListener("click", () => setMenu(menu.hidden));
  addEventListener("keydown", (e) => e.key === "Escape" && setMenu(false));
  header.querySelector("[data-scroll-top]")?.addEventListener("click", () => scrollTo({ top: 0, behavior: "smooth" }));
}
